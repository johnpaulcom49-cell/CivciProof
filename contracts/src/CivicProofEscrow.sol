// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { IERC20 } from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import { SafeERC20 } from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import { ReentrancyGuard } from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title CivicProofEscrow
 * @notice Holds tUSD8 contributions for community infrastructure projects and
 *         releases them only after independent verification and a challenge
 *         period. Failed projects can be refunded to their contributors.
 *
 * Payment model:
 *  - One project = one escrow balance funded by tUSD8 contributions.
 *  - A contribution is recorded exactly in token base units.
 *  - The contractor never receives money directly from contributors.
 *  - Verifiers approve or reject the contractor's completion evidence.
 *  - Reaching the approval threshold starts a challenge period.
 *  - A dispute pauses release until the named resolver decides.
 *  - If funding or verification fails, each contributor can withdraw exactly
 *    the amount they contributed. Refunds are zeroed before the transfer.
 *
 * The contract intentionally has no owner and no upgrade path. All roles are
 * fixed per project at creation time.
 */
contract CivicProofEscrow is ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant MAX_VERIFIERS = 25;
    uint256 public constant MAX_METADATA_URI_BYTES = 8192;
    uint256 public constant MAX_EVIDENCE_URI_BYTES = 4096;
    uint256 public constant MAX_REASON_BYTES = 1024;
    uint256 public constant MAX_RESOLUTION_URI_BYTES = 4096;
    uint256 public constant MAX_RATIONALE_BYTES = 4096;
    uint256 public constant MAX_CHALLENGE_PERIOD = 365 days;

    enum ProjectState {
        Funding,
        Funded,
        AwaitingCompletion,
        UnderVerification,
        ChallengePeriod,
        Disputed,
        Completed,
        Refundable,
        Cancelled
    }

    struct CreateProjectParams {
        string name;
        string metadataURI;
        bytes32 metadataHash;
        uint256 target;
        uint64 fundingDeadline;
        uint64 verificationDeadline;
        uint64 challengePeriod;
        uint16 minimumApprovalBps;
        address contractor;
        address disputeResolver;
        address[] verifiers;
    }

    struct Project {
        address creator;
        address contractor;
        address disputeResolver;
        uint64 fundingDeadline;
        uint64 verificationDeadline;
        uint64 challengePeriod;
        uint64 challengeEndsAt;
        uint16 minimumApprovalBps;
        ProjectState state;
        bytes32 metadataHash;
        bytes32 evidenceHash;
        uint256 target;
        uint256 totalRaised;
        uint256 contributorCount;
        uint256 approvalCount;
        uint256 rejectionCount;
        string name;
        string metadataURI;
        string evidenceURI;
        string disputeReason;
        string resolutionURI;
    }

    IERC20 public immutable token;
    uint256 public projectCount;

    mapping(uint256 projectId => Project) private _projects;
    mapping(uint256 projectId => address[]) private _verifiers;
    mapping(uint256 projectId => address[]) private _contributors;
    mapping(uint256 projectId => mapping(address verifier => bool)) public isVerifier;
    mapping(uint256 projectId => mapping(address verifier => bool)) public hasVoted;
    mapping(uint256 projectId => mapping(address contributor => uint256)) public contributions;

    event ProjectCreated(
        uint256 indexed projectId,
        address indexed creator,
        address indexed contractor,
        uint256 target,
        uint64 fundingDeadline,
        uint64 verificationDeadline,
        uint16 minimumApprovalBps,
        uint256 verifierCount,
        bytes32 metadataHash
    );
    event ContributionReceived(
        uint256 indexed projectId, address indexed contributor, uint256 amount, uint256 totalRaised
    );
    event FundingTargetReached(uint256 indexed projectId, uint256 totalRaised);
    event FundingClosed(uint256 indexed projectId, ProjectState state);
    event FundingFailed(uint256 indexed projectId, uint256 totalRaised);
    event CompletionSubmitted(
        uint256 indexed projectId,
        address indexed contractor,
        bytes32 evidenceHash,
        string evidenceURI
    );
    event VerifierVoted(
        uint256 indexed projectId,
        address indexed verifier,
        bool approve,
        string rationaleURI,
        uint256 approvals,
        uint256 rejections
    );
    event VerificationPassed(uint256 indexed projectId, uint256 challengeEndsAt);
    event VerificationFailed(uint256 indexed projectId);
    event VerificationExpired(uint256 indexed projectId);
    event DisputeRaised(uint256 indexed projectId, address indexed raisedBy, string reason);
    event DisputeResolved(
        uint256 indexed projectId, address indexed resolver, bool releaseFunds, string resolutionURI
    );
    event PaymentReleased(uint256 indexed projectId, address indexed contractor, uint256 amount);
    event RefundClaimed(uint256 indexed projectId, address indexed contributor, uint256 amount);
    event ProjectCancelled(uint256 indexed projectId, address indexed creator);

    error ZeroAddress();
    error InvalidToken();
    error InvalidProject();
    error InvalidState();
    error InvalidMetadata();
    error InvalidAmount();
    error InvalidDeadline();
    error InvalidChallengePeriod();
    error InvalidThreshold();
    error InvalidVerifierCount();
    error DuplicateVerifier();
    error InvalidVerifier();
    error InvalidDisputeResolver();
    error Unauthorized();
    error FundingWindowClosed();
    error FundingWindowOpen();
    error TargetNotReached();
    error VerificationWindowClosed();
    error VerificationWindowOpen();
    error AlreadyVoted();
    error NoContribution();
    error NotStakeholder();
    error UnexpectedTokenAmount();
    error InsufficientEscrowBalance();
    error InvalidEvidence();
    error InvalidDisputeReason();
    error InvalidResolution();
    error InvalidRationale();

    modifier nonZeroAddress(address account) {
        if (account == address(0)) revert ZeroAddress();
        _;
    }

    constructor(IERC20 token_) {
        if (address(token_) == address(0)) revert InvalidToken();
        token = token_;
    }

    /**
     * @notice Creates a project and registers its independent verifier group.
     * @dev The creator and contractor cannot be verifiers. The dispute resolver
     *      must be independent from both as well.
     */
    function createProject(CreateProjectParams calldata params)
        external
        returns (uint256 projectId)
    {
        _validateProjectParams(params);

        projectId = ++projectCount;
        Project storage project = _projects[projectId];

        project.creator = msg.sender;
        project.contractor = params.contractor;
        project.disputeResolver = params.disputeResolver;
        project.fundingDeadline = params.fundingDeadline;
        project.verificationDeadline = params.verificationDeadline;
        project.challengePeriod = params.challengePeriod;
        project.minimumApprovalBps = params.minimumApprovalBps;
        project.metadataHash = params.metadataHash;
        project.target = params.target;
        project.name = params.name;
        project.metadataURI = params.metadataURI;
        project.state = ProjectState.Funding;

        uint256 verifierCount = params.verifiers.length;
        for (uint256 i; i < verifierCount; ++i) {
            address verifier = params.verifiers[i];
            isVerifier[projectId][verifier] = true;
            _verifiers[projectId].push(verifier);
        }

        emit ProjectCreated(
            projectId,
            msg.sender,
            params.contractor,
            params.target,
            params.fundingDeadline,
            params.verificationDeadline,
            params.minimumApprovalBps,
            verifierCount,
            params.metadataHash
        );
    }

    /**
     * @notice Contributes tUSD8 to a project that is still accepting funds.
     * @dev A second contribution from the same wallet is allowed and aggregated.
     *      The state moves to Funded as soon as the target is reached, but funds
     *      may still be added until the deadline.
     */
    function contribute(uint256 projectId, uint256 amount) external nonReentrant {
        Project storage project = _getProject(projectId);

        if (project.state != ProjectState.Funding && project.state != ProjectState.Funded) {
            revert InvalidState();
        }
        if (block.timestamp >= project.fundingDeadline) {
            revert FundingWindowClosed();
        }
        if (amount == 0) revert InvalidAmount();

        uint256 balanceBefore = token.balanceOf(address(this));
        token.safeTransferFrom(msg.sender, address(this), amount);
        uint256 received = token.balanceOf(address(this)) - balanceBefore;
        if (received != amount) revert UnexpectedTokenAmount();

        if (contributions[projectId][msg.sender] == 0) {
            _contributors[projectId].push(msg.sender);
            project.contributorCount += 1;
        }

        contributions[projectId][msg.sender] += amount;
        project.totalRaised += amount;

        emit ContributionReceived(projectId, msg.sender, amount, project.totalRaised);

        if (project.state == ProjectState.Funding && project.totalRaised >= project.target) {
            project.state = ProjectState.Funded;
            emit FundingTargetReached(projectId, project.totalRaised);
        }
    }

    /**
     * @notice Finalises funding after the deadline. Anyone may call this.
     */
    function closeFunding(uint256 projectId) external {
        Project storage project = _getProject(projectId);

        if (project.state != ProjectState.Funding && project.state != ProjectState.Funded) {
            revert InvalidState();
        }
        if (block.timestamp < project.fundingDeadline) {
            revert FundingWindowOpen();
        }

        if (project.totalRaised >= project.target) {
            project.state = ProjectState.AwaitingCompletion;
            emit FundingClosed(projectId, project.state);
        } else {
            project.state = ProjectState.Refundable;
            emit FundingFailed(projectId, project.totalRaised);
            emit FundingClosed(projectId, project.state);
        }
    }

    /**
     * @notice The contractor submits completion evidence.
     * @dev If funding closed but the state was not explicitly advanced, the
     *      contract advances it here after the deadline.
     */
    function submitCompletion(uint256 projectId, bytes32 evidenceHash, string calldata evidenceURI)
        external
        nonReentrant
    {
        Project storage project = _getProject(projectId);

        if (msg.sender != project.contractor) revert Unauthorized();
        if (evidenceHash == bytes32(0) || bytes(evidenceURI).length == 0) {
            revert InvalidEvidence();
        }
        if (bytes(evidenceURI).length > MAX_EVIDENCE_URI_BYTES) {
            revert InvalidEvidence();
        }
        if (block.timestamp > project.verificationDeadline) {
            revert VerificationWindowClosed();
        }

        if (project.state == ProjectState.Funded) {
            if (block.timestamp < project.fundingDeadline) revert InvalidState();
            project.state = ProjectState.AwaitingCompletion;
            emit FundingClosed(projectId, project.state);
        }
        if (project.state != ProjectState.AwaitingCompletion) {
            revert InvalidState();
        }

        project.evidenceHash = evidenceHash;
        project.evidenceURI = evidenceURI;
        project.state = ProjectState.UnderVerification;

        emit CompletionSubmitted(projectId, msg.sender, evidenceHash, evidenceURI);
    }

    /**
     * @notice A registered verifier casts a single approve/reject vote.
     * @dev Approval starts the challenge period. If the remaining verifiers can
     *      no longer reach the threshold, the project becomes refundable.
     */
    function voteOnCompletion(uint256 projectId, bool approve, string calldata rationaleURI)
        external
    {
        Project storage project = _getProject(projectId);

        if (project.state != ProjectState.UnderVerification) {
            revert InvalidState();
        }
        if (!isVerifier[projectId][msg.sender]) revert Unauthorized();
        if (msg.sender == project.contractor || msg.sender == project.creator) {
            revert Unauthorized();
        }
        if (hasVoted[projectId][msg.sender]) revert AlreadyVoted();
        if (bytes(rationaleURI).length > MAX_RATIONALE_BYTES) revert InvalidRationale();
        if (block.timestamp > project.verificationDeadline) {
            revert VerificationWindowClosed();
        }

        hasVoted[projectId][msg.sender] = true;

        uint256 approvals = project.approvalCount;
        uint256 rejections = project.rejectionCount;

        if (approve) {
            approvals += 1;
            project.approvalCount = approvals;
        } else {
            rejections += 1;
            project.rejectionCount = rejections;
        }

        emit VerifierVoted(projectId, msg.sender, approve, rationaleURI, approvals, rejections);

        uint256 required = requiredApprovals(projectId);

        if (approvals >= required) {
            project.state = ProjectState.ChallengePeriod;
            project.challengeEndsAt = uint64(block.timestamp) + project.challengePeriod;
            emit VerificationPassed(projectId, project.challengeEndsAt);
            return;
        }

        uint256 remaining = _verifiers[projectId].length - approvals - rejections;
        if (approvals + remaining < required) {
            project.state = ProjectState.Refundable;
            emit VerificationFailed(projectId);
        }
    }

    /**
     * @notice Moves an unfinished verification to refundable after its deadline.
     */
    function expireVerification(uint256 projectId) external {
        Project storage project = _getProject(projectId);

        if (
            project.state != ProjectState.AwaitingCompletion
                && project.state != ProjectState.UnderVerification
        ) revert InvalidState();
        if (block.timestamp <= project.verificationDeadline) {
            revert VerificationWindowOpen();
        }

        project.state = ProjectState.Refundable;
        emit VerificationExpired(projectId);
    }

    /**
     * @notice Pauses release during the challenge period.
     * @dev Only the creator, contractor, a registered verifier or a contributor
     *      may raise a dispute.
     */
    function raiseDispute(uint256 projectId, string calldata reason) external {
        Project storage project = _getProject(projectId);

        if (project.state != ProjectState.ChallengePeriod) {
            revert InvalidState();
        }
        if (!_isStakeholder(projectId, msg.sender, project)) {
            revert NotStakeholder();
        }
        if (bytes(reason).length == 0 || bytes(reason).length > MAX_REASON_BYTES) {
            revert InvalidDisputeReason();
        }

        project.state = ProjectState.Disputed;
        project.disputeReason = reason;

        emit DisputeRaised(projectId, msg.sender, reason);
    }

    /**
     * @notice The named resolver releases the escrow or opens refunds.
     */
    function resolveDispute(uint256 projectId, bool releaseFunds, string calldata resolutionURI)
        external
        nonReentrant
    {
        Project storage project = _getProject(projectId);

        if (msg.sender != project.disputeResolver) revert Unauthorized();
        if (project.state != ProjectState.Disputed) revert InvalidState();
        if (
            bytes(resolutionURI).length == 0
                || bytes(resolutionURI).length > MAX_RESOLUTION_URI_BYTES
        ) revert InvalidResolution();

        project.resolutionURI = resolutionURI;
        emit DisputeResolved(projectId, msg.sender, releaseFunds, resolutionURI);

        if (releaseFunds) {
            _completeAndPay(projectId, project);
        } else {
            project.state = ProjectState.Refundable;
        }
    }

    /**
     * @notice Releases funds after the challenge period has elapsed.
     */
    function releasePayment(uint256 projectId) external nonReentrant {
        Project storage project = _getProject(projectId);

        if (project.state != ProjectState.ChallengePeriod) {
            revert InvalidState();
        }
        if (block.timestamp < project.challengeEndsAt) {
            revert InvalidState();
        }

        _completeAndPay(projectId, project);
    }

    /**
     * @notice Claims the caller's own contribution after a failed project.
     */
    function claimRefund(uint256 projectId) external nonReentrant {
        Project storage project = _getProject(projectId);

        if (project.state != ProjectState.Refundable) revert InvalidState();

        uint256 amount = contributions[projectId][msg.sender];
        if (amount == 0) revert NoContribution();

        // Checks-effects-interactions: zero the recorded contribution before
        // calling the token so a second claim sees nothing to withdraw.
        contributions[projectId][msg.sender] = 0;

        token.safeTransfer(msg.sender, amount);

        emit RefundClaimed(projectId, msg.sender, amount);
    }

    /**
     * @notice Cancels an unfunded project before it receives any contribution.
     */
    function cancelProject(uint256 projectId) external {
        Project storage project = _getProject(projectId);

        if (msg.sender != project.creator) revert Unauthorized();
        if (project.state != ProjectState.Funding) revert InvalidState();
        if (project.totalRaised != 0) revert InvalidState();

        project.state = ProjectState.Cancelled;
        emit ProjectCancelled(projectId, msg.sender);
    }

    function getProject(uint256 projectId) external view returns (Project memory) {
        return _getProject(projectId);
    }

    function getVerifiers(uint256 projectId) external view returns (address[] memory) {
        _getProject(projectId);
        return _verifiers[projectId];
    }

    function getContributors(uint256 projectId) external view returns (address[] memory) {
        _getProject(projectId);
        return _contributors[projectId];
    }

    function requiredApprovals(uint256 projectId) public view returns (uint256) {
        Project storage project = _getProject(projectId);
        uint256 count = _verifiers[projectId].length;
        // ceil(count * bps / 10_000); at least one approval is always needed.
        uint256 required = (count * project.minimumApprovalBps + 9_999) / 10_000;
        return required == 0 ? 1 : required;
    }

    function _completeAndPay(uint256 projectId, Project storage project) private {
        uint256 amount = project.totalRaised;
        if (amount == 0) revert InvalidAmount();
        if (token.balanceOf(address(this)) < amount) {
            revert InsufficientEscrowBalance();
        }

        project.state = ProjectState.Completed;

        token.safeTransfer(project.contractor, amount);

        emit PaymentReleased(projectId, project.contractor, amount);
    }

    function _isStakeholder(uint256 projectId, address account, Project storage project)
        private
        view
        returns (bool)
    {
        return account == project.creator || account == project.contractor
            || isVerifier[projectId][account] || contributions[projectId][account] != 0;
    }

    function _getProject(uint256 projectId) private view returns (Project storage project) {
        if (projectId == 0 || projectId > projectCount) {
            revert InvalidProject();
        }
        return _projects[projectId];
    }

    function _validateProjectParams(CreateProjectParams calldata params) private view {
        if (bytes(params.name).length == 0 || bytes(params.name).length > 100) {
            revert InvalidMetadata();
        }
        if (
            bytes(params.metadataURI).length == 0
                || bytes(params.metadataURI).length > MAX_METADATA_URI_BYTES
        ) revert InvalidMetadata();
        if (params.metadataHash == bytes32(0)) revert InvalidMetadata();
        if (params.target == 0) revert InvalidAmount();
        if (params.fundingDeadline <= block.timestamp) {
            revert InvalidDeadline();
        }
        if (params.verificationDeadline <= params.fundingDeadline) {
            revert InvalidDeadline();
        }
        if (params.challengePeriod == 0 || params.challengePeriod > MAX_CHALLENGE_PERIOD) {
            revert InvalidChallengePeriod();
        }
        if (params.minimumApprovalBps == 0 || params.minimumApprovalBps > 10_000) {
            revert InvalidThreshold();
        }
        if (params.contractor == address(0)) revert ZeroAddress();
        if (params.disputeResolver == address(0)) revert ZeroAddress();
        if (params.disputeResolver == msg.sender) {
            revert InvalidDisputeResolver();
        }
        if (params.disputeResolver == params.contractor) {
            revert InvalidDisputeResolver();
        }

        uint256 verifierCount = params.verifiers.length;
        if (verifierCount == 0 || verifierCount > MAX_VERIFIERS) {
            revert InvalidVerifierCount();
        }

        for (uint256 i; i < verifierCount; ++i) {
            address verifier = params.verifiers[i];
            if (verifier == address(0)) revert ZeroAddress();
            if (
                verifier == msg.sender || verifier == params.contractor
                    || verifier == params.disputeResolver
            ) revert InvalidVerifier();
            for (uint256 j; j < i; ++j) {
                if (params.verifiers[j] == verifier) {
                    revert DuplicateVerifier();
                }
            }
        }
    }
}
