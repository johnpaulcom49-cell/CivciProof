// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { Test } from "forge-std/Test.sol";
import { IERC20 } from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import { CivicProofEscrow } from "../src/CivicProofEscrow.sol";
import {
    BlockableTransferToken,
    CallbackToken,
    FalseReturnToken,
    FeeOnTransferToken,
    MockERC20
} from "./mocks/MockERC20.sol";

contract RefundAttacker {
    CivicProofEscrow public immutable escrow;
    IERC20 public immutable token;
    uint256 public immutable projectId;

    bool public reentryBlocked;
    bool public reentrySucceeded;

    constructor(CivicProofEscrow escrow_, IERC20 token_, uint256 projectId_) {
        escrow = escrow_;
        token = token_;
        projectId = projectId_;
    }

    function contribute(uint256 amount) external {
        token.approve(address(escrow), amount);
        escrow.contribute(projectId, amount);
    }

    function attack() external {
        escrow.claimRefund(projectId);
    }

    function onTokenTransfer() external {
        require(msg.sender == address(token), "not token");
        try escrow.claimRefund(projectId) {
            reentrySucceeded = true;
        } catch {
            reentryBlocked = true;
        }
    }
}

contract CivicProofEscrowTest is Test {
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
    event PaymentReleased(uint256 indexed projectId, address indexed contractor, uint256 amount);
    event RefundClaimed(uint256 indexed projectId, address indexed contributor, uint256 amount);

    uint256 private constant TARGET = 1_000e6;
    uint256 private constant CHALLENGE_PERIOD = 2 days;
    uint16 private constant THRESHOLD_BPS = 6_000; // 60% => 2 of 3 verifiers

    MockERC20 private token;
    CivicProofEscrow private escrow;

    address private creator = makeAddr("creator");
    address private contractor = makeAddr("contractor");
    address private verifierOne = makeAddr("verifierOne");
    address private verifierTwo = makeAddr("verifierTwo");
    address private verifierThree = makeAddr("verifierThree");
    address private resolver = makeAddr("resolver");
    address private contributorOne = makeAddr("contributorOne");
    address private contributorTwo = makeAddr("contributorTwo");
    address private outsider = makeAddr("outsider");

    uint64 private fundingDeadline;
    uint64 private verificationDeadline;

    function setUp() public {
        token = new MockERC20();
        escrow = new CivicProofEscrow(IERC20(address(token)));

        fundingDeadline = uint64(block.timestamp + 7 days);
        verificationDeadline = uint64(block.timestamp + 21 days);

        token.mint(contributorOne, 1_000_000e6);
        token.mint(contributorTwo, 1_000_000e6);
        vm.prank(contributorOne);
        token.approve(address(escrow), type(uint256).max);
        vm.prank(contributorTwo);
        token.approve(address(escrow), type(uint256).max);
    }

    function _verifiers() private view returns (address[] memory list) {
        list = new address[](3);
        list[0] = verifierOne;
        list[1] = verifierTwo;
        list[2] = verifierThree;
    }

    function _params(uint16 thresholdBps)
        private
        view
        returns (CivicProofEscrow.CreateProjectParams memory)
    {
        return CivicProofEscrow.CreateProjectParams({
            name: "Community Borehole Restoration",
            metadataURI: "ipfs://civicproof/project-metadata",
            metadataHash: keccak256("project-metadata"),
            target: TARGET,
            fundingDeadline: fundingDeadline,
            verificationDeadline: verificationDeadline,
            challengePeriod: uint64(CHALLENGE_PERIOD),
            minimumApprovalBps: thresholdBps,
            contractor: contractor,
            disputeResolver: resolver,
            verifiers: _verifiers()
        });
    }

    function _create() private returns (uint256 projectId) {
        vm.prank(creator);
        projectId = escrow.createProject(_params(THRESHOLD_BPS));
    }

    function _fundAndSubmitEvidence() private returns (uint256 projectId) {
        projectId = _create();

        vm.prank(contributorOne);
        escrow.contribute(projectId, 600e6);

        vm.prank(contributorTwo);
        escrow.contribute(projectId, 400e6);

        vm.warp(fundingDeadline);
        escrow.closeFunding(projectId);

        vm.prank(contractor);
        escrow.submitCompletion(
            projectId, keccak256("completion-evidence"), "ipfs://civicproof/completion-evidence"
        );
    }

    function _startChallengePeriod() private returns (uint256 projectId) {
        projectId = _fundAndSubmitEvidence();

        vm.prank(verifierOne);
        escrow.voteOnCompletion(projectId, true, "ipfs://vote-one");
        vm.prank(verifierTwo);
        escrow.voteOnCompletion(projectId, true, "ipfs://vote-two");

        assertEq(
            uint8(escrow.getProject(projectId).state),
            uint8(CivicProofEscrow.ProjectState.ChallengePeriod)
        );
    }

    function test_projectCreationStoresTermsAndVerifiers() public {
        uint256 projectId = _create();
        CivicProofEscrow.Project memory project = escrow.getProject(projectId);

        assertEq(projectId, 1);
        assertEq(project.creator, creator);
        assertEq(project.contractor, contractor);
        assertEq(project.disputeResolver, resolver);
        assertEq(project.target, TARGET);
        assertEq(project.totalRaised, 0);
        assertEq(project.fundingDeadline, fundingDeadline);
        assertEq(project.verificationDeadline, verificationDeadline);
        assertEq(project.challengePeriod, CHALLENGE_PERIOD);
        assertEq(project.minimumApprovalBps, THRESHOLD_BPS);
        assertEq(uint8(project.state), uint8(CivicProofEscrow.ProjectState.Funding));
        assertEq(escrow.requiredApprovals(projectId), 2);

        address[] memory verifiers = escrow.getVerifiers(projectId);
        assertEq(verifiers.length, 3);
        assertTrue(escrow.isVerifier(projectId, verifierOne));
        assertTrue(escrow.isVerifier(projectId, verifierTwo));
        assertTrue(escrow.isVerifier(projectId, verifierThree));
        assertFalse(escrow.isVerifier(projectId, creator));
        assertFalse(escrow.isVerifier(projectId, contractor));
    }

    function test_projectCreationEmitsEvent() public {
        vm.expectEmit(true, true, true, true, address(escrow));
        emit ProjectCreated(
            1,
            creator,
            contractor,
            TARGET,
            fundingDeadline,
            verificationDeadline,
            THRESHOLD_BPS,
            3,
            keccak256("project-metadata")
        );
        _create();
    }

    function test_contributionIsRecordedAndHeldInEscrow() public {
        uint256 projectId = _create();

        vm.expectEmit(true, true, false, true, address(escrow));
        emit ContributionReceived(projectId, contributorOne, 250e6, 250e6);

        vm.prank(contributorOne);
        escrow.contribute(projectId, 250e6);

        assertEq(escrow.contributions(projectId, contributorOne), 250e6);
        assertEq(escrow.getProject(projectId).totalRaised, 250e6);
        assertEq(escrow.getProject(projectId).contributorCount, 1);
        assertEq(token.balanceOf(address(escrow)), 250e6);
        assertEq(token.balanceOf(contributorOne), 1_000_000e6 - 250e6);
    }

    function test_multipleContributionsAreAggregatedNotDuplicated() public {
        uint256 projectId = _create();

        vm.startPrank(contributorOne);
        escrow.contribute(projectId, 100e6);
        escrow.contribute(projectId, 200e6);
        vm.stopPrank();

        assertEq(escrow.contributions(projectId, contributorOne), 300e6);
        assertEq(escrow.getProject(projectId).contributorCount, 1);
        assertEq(escrow.getContributors(projectId).length, 1);
    }

    function test_fundingTargetReachedMovesToFunded() public {
        uint256 projectId = _create();

        vm.prank(contributorOne);
        escrow.contribute(projectId, TARGET);

        assertEq(
            uint8(escrow.getProject(projectId).state), uint8(CivicProofEscrow.ProjectState.Funded)
        );
    }

    function test_contributionsStopAtFundingDeadline() public {
        uint256 projectId = _create();
        vm.prank(contributorOne);
        escrow.contribute(projectId, 100e6);

        vm.warp(fundingDeadline);
        vm.prank(contributorTwo);
        vm.expectRevert(CivicProofEscrow.FundingWindowClosed.selector);
        escrow.contribute(projectId, 100e6);
    }

    function test_closeFundingBeforeDeadlineReverts() public {
        uint256 projectId = _create();
        vm.expectRevert(CivicProofEscrow.FundingWindowOpen.selector);
        escrow.closeFunding(projectId);
    }

    function test_fundingDeadlineReachedMovesToAwaitingCompletion() public {
        uint256 projectId = _create();
        vm.prank(contributorOne);
        escrow.contribute(projectId, TARGET);

        vm.warp(fundingDeadline);
        escrow.closeFunding(projectId);

        assertEq(
            uint8(escrow.getProject(projectId).state),
            uint8(CivicProofEscrow.ProjectState.AwaitingCompletion)
        );
    }

    function test_failedFundingAllowsExactRefundAndPreventsDoubleClaim() public {
        uint256 projectId = _create();

        vm.prank(contributorOne);
        escrow.contribute(projectId, 100e6);
        vm.prank(contributorTwo);
        escrow.contribute(projectId, 50e6);

        vm.warp(fundingDeadline);
        escrow.closeFunding(projectId);

        assertEq(
            uint8(escrow.getProject(projectId).state),
            uint8(CivicProofEscrow.ProjectState.Refundable)
        );

        uint256 beforeBalance = token.balanceOf(contributorOne);

        vm.expectEmit(true, true, false, true, address(escrow));
        emit RefundClaimed(projectId, contributorOne, 100e6);
        vm.prank(contributorOne);
        escrow.claimRefund(projectId);

        assertEq(token.balanceOf(contributorOne), beforeBalance + 100e6);
        assertEq(escrow.contributions(projectId, contributorOne), 0);
        assertEq(token.balanceOf(address(escrow)), 50e6);

        vm.prank(contributorOne);
        vm.expectRevert(CivicProofEscrow.NoContribution.selector);
        escrow.claimRefund(projectId);
    }

    function test_refundOnlyPaysRecordedContribution() public {
        uint256 projectId = _create();
        vm.prank(contributorOne);
        escrow.contribute(projectId, 100e6);
        vm.warp(fundingDeadline);
        escrow.closeFunding(projectId);

        uint256 beforeBalance = token.balanceOf(contributorOne);
        vm.prank(contributorOne);
        escrow.claimRefund(projectId);

        // Even if the caller asks repeatedly, only the recorded amount exists.
        assertEq(token.balanceOf(contributorOne), beforeBalance + 100e6);
        assertEq(token.balanceOf(address(escrow)), 0);
    }

    function test_onlyContractorCanSubmitCompletion() public {
        uint256 projectId = _create();
        vm.prank(contributorOne);
        escrow.contribute(projectId, TARGET);
        vm.warp(fundingDeadline);
        escrow.closeFunding(projectId);

        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.Unauthorized.selector);
        escrow.submitCompletion(projectId, keccak256("evidence"), "ipfs://evidence");

        vm.prank(outsider);
        vm.expectRevert(CivicProofEscrow.Unauthorized.selector);
        escrow.submitCompletion(projectId, keccak256("evidence"), "ipfs://evidence");
    }

    function test_contractorSubmissionStoresEvidenceAndStartsVerification() public {
        uint256 projectId = _fundAndSubmitEvidence();
        CivicProofEscrow.Project memory project = escrow.getProject(projectId);

        assertEq(project.evidenceHash, keccak256("completion-evidence"));
        assertEq(project.evidenceURI, "ipfs://civicproof/completion-evidence");
        assertEq(uint8(project.state), uint8(CivicProofEscrow.ProjectState.UnderVerification));
    }

    function test_unauthorizedVerifierCannotVote() public {
        uint256 projectId = _fundAndSubmitEvidence();

        vm.prank(outsider);
        vm.expectRevert(CivicProofEscrow.Unauthorized.selector);
        escrow.voteOnCompletion(projectId, true, "ipfs://vote");

        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.Unauthorized.selector);
        escrow.voteOnCompletion(projectId, true, "ipfs://vote");
    }

    function test_verifierCanVoteOnlyOnce() public {
        uint256 projectId = _fundAndSubmitEvidence();

        vm.prank(verifierOne);
        escrow.voteOnCompletion(projectId, true, "ipfs://vote");

        vm.prank(verifierOne);
        vm.expectRevert(CivicProofEscrow.AlreadyVoted.selector);
        escrow.voteOnCompletion(projectId, true, "ipfs://vote");
    }

    function test_approvalThresholdStartsChallengePeriod() public {
        uint256 projectId = _fundAndSubmitEvidence();

        vm.prank(verifierOne);
        escrow.voteOnCompletion(projectId, true, "ipfs://vote-one");
        assertEq(
            uint8(escrow.getProject(projectId).state),
            uint8(CivicProofEscrow.ProjectState.UnderVerification)
        );

        vm.prank(verifierTwo);
        escrow.voteOnCompletion(projectId, true, "ipfs://vote-two");

        CivicProofEscrow.Project memory project = escrow.getProject(projectId);
        assertEq(uint8(project.state), uint8(CivicProofEscrow.ProjectState.ChallengePeriod));
        assertEq(project.approvalCount, 2);
        assertEq(project.challengeEndsAt, block.timestamp + CHALLENGE_PERIOD);
    }

    function test_rejectionCanMakeVerificationImpossible() public {
        address[] memory verifiers = _verifiers();
        uint16 allApprovals = 10_000;
        CivicProofEscrow.CreateProjectParams memory params = _params(allApprovals);
        params.verifiers = verifiers;

        vm.prank(creator);
        uint256 projectId = escrow.createProject(params);

        vm.prank(contributorOne);
        escrow.contribute(projectId, TARGET);
        vm.warp(fundingDeadline);
        escrow.closeFunding(projectId);
        vm.prank(contractor);
        escrow.submitCompletion(projectId, keccak256("evidence"), "ipfs://evidence");

        vm.prank(verifierOne);
        escrow.voteOnCompletion(projectId, false, "ipfs://reject-one");

        assertEq(
            uint8(escrow.getProject(projectId).state),
            uint8(CivicProofEscrow.ProjectState.Refundable)
        );
    }

    function test_challengePeriodMustElapseBeforePayment() public {
        uint256 projectId = _startChallengePeriod();
        CivicProofEscrow.Project memory project = escrow.getProject(projectId);

        vm.warp(project.challengeEndsAt - 1);
        vm.expectRevert(CivicProofEscrow.InvalidState.selector);
        escrow.releasePayment(projectId);

        uint256 contractorBalance = token.balanceOf(contractor);
        vm.warp(project.challengeEndsAt);
        vm.expectEmit(true, true, false, true, address(escrow));
        emit PaymentReleased(projectId, contractor, TARGET);
        escrow.releasePayment(projectId);

        assertEq(token.balanceOf(contractor), contractorBalance + TARGET);
        assertEq(
            uint8(escrow.getProject(projectId).state),
            uint8(CivicProofEscrow.ProjectState.Completed)
        );
    }

    function test_disputePausesReleaseAndResolverCanRelease() public {
        uint256 projectId = _startChallengePeriod();

        vm.prank(contributorOne);
        escrow.raiseDispute(projectId, "Evidence does not match the delivered work");

        assertEq(
            uint8(escrow.getProject(projectId).state), uint8(CivicProofEscrow.ProjectState.Disputed)
        );

        vm.warp(block.timestamp + CHALLENGE_PERIOD + 1);
        vm.expectRevert(CivicProofEscrow.InvalidState.selector);
        escrow.releasePayment(projectId);

        uint256 contractorBalance = token.balanceOf(contractor);
        vm.prank(resolver);
        escrow.resolveDispute(projectId, true, "ipfs://resolution-release");

        assertEq(token.balanceOf(contractor), contractorBalance + TARGET);
        assertEq(
            uint8(escrow.getProject(projectId).state),
            uint8(CivicProofEscrow.ProjectState.Completed)
        );
    }

    function test_disputeResolverCanRefundContributors() public {
        uint256 projectId = _startChallengePeriod();

        vm.prank(verifierOne);
        escrow.raiseDispute(projectId, "Verification evidence is incomplete");

        vm.prank(resolver);
        escrow.resolveDispute(projectId, false, "ipfs://resolution-refund");

        assertEq(
            uint8(escrow.getProject(projectId).state),
            uint8(CivicProofEscrow.ProjectState.Refundable)
        );

        uint256 beforeBalance = token.balanceOf(contributorOne);
        vm.prank(contributorOne);
        escrow.claimRefund(projectId);
        assertEq(token.balanceOf(contributorOne), beforeBalance + 600e6);
        assertEq(token.balanceOf(address(escrow)), 400e6);
    }

    function test_onlyDisputeResolverCanResolve() public {
        uint256 projectId = _startChallengePeriod();
        vm.prank(contributorOne);
        escrow.raiseDispute(projectId, "dispute");

        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.Unauthorized.selector);
        escrow.resolveDispute(projectId, false, "ipfs://resolution");
    }

    function test_onlyStakeholdersCanRaiseDispute() public {
        uint256 projectId = _startChallengePeriod();

        vm.prank(outsider);
        vm.expectRevert(CivicProofEscrow.NotStakeholder.selector);
        escrow.raiseDispute(projectId, "not a stakeholder");
    }

    function test_disputeCanOnlyBeRaisedDuringChallenge() public {
        uint256 projectId = _fundAndSubmitEvidence();
        vm.prank(contributorOne);
        vm.expectRevert(CivicProofEscrow.InvalidState.selector);
        escrow.raiseDispute(projectId, "too early");
    }

    function test_verificationExpiresAfterDeadline() public {
        uint256 projectId = _fundAndSubmitEvidence();
        vm.warp(verificationDeadline + 1);

        escrow.expireVerification(projectId);
        assertEq(
            uint8(escrow.getProject(projectId).state),
            uint8(CivicProofEscrow.ProjectState.Refundable)
        );
    }

    function test_creatorCanCancelOnlyUnfundedProject() public {
        uint256 projectId = _create();

        vm.prank(outsider);
        vm.expectRevert(CivicProofEscrow.Unauthorized.selector);
        escrow.cancelProject(projectId);

        vm.prank(creator);
        escrow.cancelProject(projectId);
        assertEq(
            uint8(escrow.getProject(projectId).state),
            uint8(CivicProofEscrow.ProjectState.Cancelled)
        );

        vm.prank(contributorOne);
        vm.expectRevert(CivicProofEscrow.InvalidState.selector);
        escrow.contribute(projectId, 100e6);
    }

    function test_creatorCannotCancelAfterContribution() public {
        uint256 projectId = _create();
        vm.prank(contributorOne);
        escrow.contribute(projectId, 100e6);

        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.InvalidState.selector);
        escrow.cancelProject(projectId);
    }

    function test_invalidProjectAmountsAndDeadlines() public {
        CivicProofEscrow.CreateProjectParams memory params = _params(THRESHOLD_BPS);

        params.target = 0;
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.InvalidAmount.selector);
        escrow.createProject(params);

        params = _params(THRESHOLD_BPS);
        params.fundingDeadline = uint64(block.timestamp);
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.InvalidDeadline.selector);
        escrow.createProject(params);

        params = _params(THRESHOLD_BPS);
        params.verificationDeadline = params.fundingDeadline - 1;
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.InvalidDeadline.selector);
        escrow.createProject(params);

        params = _params(THRESHOLD_BPS);
        params.challengePeriod = 0;
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.InvalidChallengePeriod.selector);
        escrow.createProject(params);

        params = _params(THRESHOLD_BPS);
        params.challengePeriod = uint64(366 days);
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.InvalidChallengePeriod.selector);
        escrow.createProject(params);

        params = _params(0);
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.InvalidThreshold.selector);
        escrow.createProject(params);

        params = _params(10_001);
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.InvalidThreshold.selector);
        escrow.createProject(params);
    }

    function test_zeroContributionReverts() public {
        uint256 projectId = _create();
        vm.prank(contributorOne);
        vm.expectRevert(CivicProofEscrow.InvalidAmount.selector);
        escrow.contribute(projectId, 0);
    }

    function test_verifierValidation() public {
        CivicProofEscrow.CreateProjectParams memory params = _params(THRESHOLD_BPS);
        address[] memory empty = new address[](0);
        params.verifiers = empty;
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.InvalidVerifierCount.selector);
        escrow.createProject(params);

        params = _params(THRESHOLD_BPS);
        params.verifiers[0] = creator;
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.InvalidVerifier.selector);
        escrow.createProject(params);

        params = _params(THRESHOLD_BPS);
        params.verifiers[0] = contractor;
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.InvalidVerifier.selector);
        escrow.createProject(params);

        params = _params(THRESHOLD_BPS);
        params.verifiers[1] = params.verifiers[0];
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.DuplicateVerifier.selector);
        escrow.createProject(params);
    }

    function test_disputeResolverMustBeIndependent() public {
        CivicProofEscrow.CreateProjectParams memory params = _params(THRESHOLD_BPS);
        params.disputeResolver = creator;
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.InvalidDisputeResolver.selector);
        escrow.createProject(params);

        params = _params(THRESHOLD_BPS);
        params.disputeResolver = contractor;
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.InvalidDisputeResolver.selector);
        escrow.createProject(params);
    }

    function test_contractorCannotWithdrawBeforeVerification() public {
        uint256 projectId = _create();
        vm.prank(contributorOne);
        escrow.contribute(projectId, TARGET);

        vm.prank(contractor);
        vm.expectRevert(CivicProofEscrow.InvalidState.selector);
        escrow.releasePayment(projectId);

        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.InvalidState.selector);
        escrow.releasePayment(projectId);

        vm.prank(outsider);
        vm.expectRevert(CivicProofEscrow.InvalidState.selector);
        escrow.releasePayment(projectId);
    }

    function test_unauthorizedRefundAttempts() public {
        uint256 projectId = _create();
        vm.prank(contributorOne);
        escrow.contribute(projectId, 100e6);

        vm.prank(outsider);
        vm.expectRevert(CivicProofEscrow.InvalidState.selector);
        escrow.claimRefund(projectId);

        vm.warp(fundingDeadline);
        escrow.closeFunding(projectId);

        vm.prank(outsider);
        vm.expectRevert(CivicProofEscrow.NoContribution.selector);
        escrow.claimRefund(projectId);
    }

    function test_reentrancyOnRefundIsBlocked() public {
        CallbackToken callbackToken = new CallbackToken();
        CivicProofEscrow callbackEscrow = new CivicProofEscrow(IERC20(address(callbackToken)));

        vm.prank(creator);
        uint256 projectId = callbackEscrow.createProject(_params(THRESHOLD_BPS));
        RefundAttacker attacker =
            new RefundAttacker(callbackEscrow, IERC20(address(callbackToken)), projectId);

        callbackToken.mint(address(attacker), 100e6);
        attacker.contribute(100e6);

        vm.warp(fundingDeadline);
        callbackEscrow.closeFunding(projectId);

        callbackToken.armCallback(
            address(attacker), abi.encodeCall(RefundAttacker.onTokenTransfer, ())
        );

        attacker.attack();

        assertEq(callbackToken.balanceOf(address(attacker)), 100e6);
        assertEq(callbackToken.balanceOf(address(callbackEscrow)), 0);
        assertTrue(attacker.reentryBlocked());
        assertFalse(attacker.reentrySucceeded());
    }

    // ---- Prompt 9 audit additions -------------------------------------------

    function _distinctVerifiers(uint256 count) private pure returns (address[] memory list) {
        list = new address[](count);
        for (uint256 i; i < count; ++i) {
            list[i] = address(uint160(0x1000 + i));
        }
    }

    function test_requiredApprovalsRoundingIsCeilingWithMinimumOne() public {
        // (verifierCount, bps, expected required approvals)
        assertEq(_requiredFor(3, 3333), 1);
        assertEq(_requiredFor(3, 3334), 2);
        assertEq(_requiredFor(3, 6666), 2);
        assertEq(_requiredFor(3, 6667), 3);
        assertEq(_requiredFor(1, 1), 1);
        assertEq(_requiredFor(2, 5000), 1);
        assertEq(_requiredFor(2, 5001), 2);
        assertEq(_requiredFor(25, 1000), 3); // 2.5 rounds up
        assertEq(_requiredFor(25, 960), 3); // 2.4 rounds up
        assertEq(_requiredFor(25, 800), 2); // exact 2.0 stays 2
        assertEq(_requiredFor(25, 10_000), 25);
    }

    function _requiredFor(uint256 verifierCount, uint16 bps) private returns (uint256) {
        CivicProofEscrow.CreateProjectParams memory params = _params(bps);
        params.verifiers = _distinctVerifiers(verifierCount);
        vm.prank(creator);
        uint256 projectId = escrow.createProject(params);
        return escrow.requiredApprovals(projectId);
    }

    function test_zeroAddressValidation() public {
        CivicProofEscrow.CreateProjectParams memory params = _params(THRESHOLD_BPS);
        params.contractor = address(0);
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.ZeroAddress.selector);
        escrow.createProject(params);

        params = _params(THRESHOLD_BPS);
        params.disputeResolver = address(0);
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.ZeroAddress.selector);
        escrow.createProject(params);

        params = _params(THRESHOLD_BPS);
        params.verifiers[0] = address(0);
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.ZeroAddress.selector);
        escrow.createProject(params);

        // The resolver must not also be a verifier.
        params = _params(THRESHOLD_BPS);
        params.verifiers[0] = resolver;
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.InvalidVerifier.selector);
        escrow.createProject(params);

        // The escrow itself cannot be deployed against a zero token address.
        vm.expectRevert(CivicProofEscrow.InvalidToken.selector);
        new CivicProofEscrow(IERC20(address(0)));
    }

    function test_invalidProjectIdReverts() public {
        vm.expectRevert(CivicProofEscrow.InvalidProject.selector);
        escrow.getProject(0);

        vm.expectRevert(CivicProofEscrow.InvalidProject.selector);
        escrow.getProject(999);

        vm.expectRevert(CivicProofEscrow.InvalidProject.selector);
        escrow.getVerifiers(0);

        vm.prank(contributorOne);
        vm.expectRevert(CivicProofEscrow.InvalidProject.selector);
        escrow.contribute(0, 100e6);
    }

    function test_feeOnTransferContributionRevertsAndRecordsNothing() public {
        FeeOnTransferToken feeToken = new FeeOnTransferToken();
        CivicProofEscrow feeEscrow = new CivicProofEscrow(IERC20(address(feeToken)));
        feeToken.mint(contributorOne, 1_000_000e6);

        vm.prank(creator);
        uint256 projectId = feeEscrow.createProject(_params(THRESHOLD_BPS));

        vm.prank(contributorOne);
        feeToken.approve(address(feeEscrow), type(uint256).max);

        uint256 balanceBefore = feeToken.balanceOf(contributorOne);
        vm.prank(contributorOne);
        vm.expectRevert(CivicProofEscrow.UnexpectedTokenAmount.selector);
        feeEscrow.contribute(projectId, 100e6);

        // The revert rolls the fee transfer back: nothing is recorded or held.
        assertEq(feeEscrow.contributions(projectId, contributorOne), 0);
        assertEq(feeEscrow.getProject(projectId).totalRaised, 0);
        assertEq(feeToken.balanceOf(address(feeEscrow)), 0);
        assertEq(feeToken.balanceOf(contributorOne), balanceBefore);
    }

    function test_falseReturnTokenContributionReverts() public {
        FalseReturnToken falseToken = new FalseReturnToken();
        CivicProofEscrow falseEscrow = new CivicProofEscrow(IERC20(address(falseToken)));
        falseToken.mint(contributorOne, 1_000_000e6);

        vm.prank(creator);
        uint256 projectId = falseEscrow.createProject(_params(THRESHOLD_BPS));

        vm.prank(contributorOne);
        falseToken.approve(address(falseEscrow), type(uint256).max);

        vm.prank(contributorOne);
        vm.expectRevert();
        falseEscrow.contribute(projectId, 100e6);

        assertEq(falseEscrow.contributions(projectId, contributorOne), 0);
        assertEq(falseEscrow.getProject(projectId).totalRaised, 0);
    }

    function test_failedRefundTransferPreservesRecordedContribution() public {
        BlockableTransferToken blockToken = new BlockableTransferToken();
        CivicProofEscrow blockEscrow = new CivicProofEscrow(IERC20(address(blockToken)));
        blockToken.mint(contributorOne, 1_000_000e6);

        vm.prank(creator);
        uint256 projectId = blockEscrow.createProject(_params(THRESHOLD_BPS));

        vm.prank(contributorOne);
        blockToken.approve(address(blockEscrow), type(uint256).max);
        vm.prank(contributorOne);
        blockEscrow.contribute(projectId, 100e6);

        vm.warp(fundingDeadline);
        blockEscrow.closeFunding(projectId);

        // Outbound transfers now fail: the claim reverts and, because the
        // zeroing is rolled back with the transaction, the contributor keeps
        // their recorded entitlement instead of losing it.
        blockToken.setOutboundBlocked(true);
        vm.prank(contributorOne);
        vm.expectRevert();
        blockEscrow.claimRefund(projectId);

        assertEq(blockEscrow.contributions(projectId, contributorOne), 100e6);
        assertEq(blockToken.balanceOf(address(blockEscrow)), 100e6);

        blockToken.setOutboundBlocked(false);
        uint256 balanceBefore = blockToken.balanceOf(contributorOne);
        vm.prank(contributorOne);
        blockEscrow.claimRefund(projectId);
        assertEq(blockToken.balanceOf(contributorOne), balanceBefore + 100e6);
        assertEq(blockEscrow.contributions(projectId, contributorOne), 0);
    }

    function test_voteRationaleLengthBounded() public {
        uint256 projectId = _fundAndSubmitEvidence();

        bytes memory oversized = new bytes(escrow.MAX_RATIONALE_BYTES() + 1);
        for (uint256 i; i < oversized.length; ++i) {
            oversized[i] = "a";
        }

        vm.prank(verifierOne);
        vm.expectRevert(CivicProofEscrow.InvalidRationale.selector);
        escrow.voteOnCompletion(projectId, true, string(oversized));

        // The rejected vote must not consume the verifier's single vote.
        assertFalse(escrow.hasVoted(projectId, verifierOne));

        bytes memory atLimit = new bytes(escrow.MAX_RATIONALE_BYTES());
        for (uint256 i; i < atLimit.length; ++i) {
            atLimit[i] = "b";
        }
        vm.prank(verifierOne);
        escrow.voteOnCompletion(projectId, true, string(atLimit));
        assertTrue(escrow.hasVoted(projectId, verifierOne));
    }

    function test_verificationDeadlineBoundaries() public {
        // Submission exactly at the verification deadline succeeds.
        uint256 projectId = _create();
        vm.prank(contributorOne);
        escrow.contribute(projectId, TARGET);
        vm.warp(fundingDeadline);
        escrow.closeFunding(projectId);

        vm.warp(verificationDeadline);
        vm.prank(contractor);
        escrow.submitCompletion(projectId, keccak256("evidence"), "ipfs://evidence");
        assertEq(
            uint8(escrow.getProject(projectId).state),
            uint8(CivicProofEscrow.ProjectState.UnderVerification)
        );

        // Voting on the deadline succeeds; one second later it reverts and the
        // project can only be expired into refunds.
        vm.prank(verifierOne);
        escrow.voteOnCompletion(projectId, true, "ipfs://on-time");

        vm.warp(verificationDeadline + 1);
        vm.prank(verifierTwo);
        vm.expectRevert(CivicProofEscrow.VerificationWindowClosed.selector);
        escrow.voteOnCompletion(projectId, true, "ipfs://late");

        escrow.expireVerification(projectId);
        assertEq(
            uint8(escrow.getProject(projectId).state),
            uint8(CivicProofEscrow.ProjectState.Refundable)
        );
    }

    function test_expireVerificationAtExactDeadlineReverts() public {
        uint256 projectId = _fundAndSubmitEvidence();
        vm.warp(verificationDeadline);
        vm.expectRevert(CivicProofEscrow.VerificationWindowOpen.selector);
        escrow.expireVerification(projectId);
    }

    function test_overfundingIsPaidInFullToContractor() public {
        uint256 projectId = _create();
        vm.prank(contributorOne);
        escrow.contribute(projectId, TARGET);

        // The funding window stays open after the target is reached.
        vm.prank(contributorTwo);
        escrow.contribute(projectId, 250e6);
        assertEq(escrow.getProject(projectId).totalRaised, TARGET + 250e6);

        vm.warp(fundingDeadline);
        escrow.closeFunding(projectId);
        vm.prank(contractor);
        escrow.submitCompletion(projectId, keccak256("evidence"), "ipfs://evidence");

        vm.prank(verifierOne);
        escrow.voteOnCompletion(projectId, true, "ipfs://one");
        vm.prank(verifierTwo);
        escrow.voteOnCompletion(projectId, true, "ipfs://two");

        vm.warp(block.timestamp + CHALLENGE_PERIOD);
        uint256 contractorBalance = token.balanceOf(contractor);
        escrow.releasePayment(projectId);
        assertEq(token.balanceOf(contractor), contractorBalance + TARGET + 250e6);
        assertEq(token.balanceOf(address(escrow)), 0);
    }

    function test_anyoneCanReleaseAfterChallengeButOnlyToContractor() public {
        uint256 projectId = _startChallengePeriod();
        vm.warp(block.timestamp + CHALLENGE_PERIOD);

        uint256 contractorBalance = token.balanceOf(contractor);
        uint256 outsiderBalance = token.balanceOf(outsider);

        // Permissionless trigger after the challenge period; funds can only
        // ever go to the contractor recorded at creation.
        vm.prank(outsider);
        escrow.releasePayment(projectId);

        assertEq(token.balanceOf(contractor), contractorBalance + TARGET);
        assertEq(token.balanceOf(outsider), outsiderBalance);
    }

    function test_secondDisputeAndLateDisputeCannotBypassResolution() public {
        uint256 projectId = _startChallengePeriod();

        vm.prank(contributorOne);
        escrow.raiseDispute(projectId, "first dispute blocks release");

        // A second dispute while unresolved is rejected by state.
        vm.prank(creator);
        vm.expectRevert(CivicProofEscrow.InvalidState.selector);
        escrow.raiseDispute(projectId, "second dispute");

        vm.prank(resolver);
        escrow.resolveDispute(projectId, true, "ipfs://resolution");
        assertEq(
            uint8(escrow.getProject(projectId).state),
            uint8(CivicProofEscrow.ProjectState.Completed)
        );

        // After resolution, disputes can no longer be opened at all.
        vm.prank(contributorOne);
        vm.expectRevert(CivicProofEscrow.InvalidState.selector);
        escrow.raiseDispute(projectId, "too late");
    }

    function test_smallestBaseUnitContributionsAreExact() public {
        uint256 projectId = _create();

        vm.startPrank(contributorOne);
        escrow.contribute(projectId, 1);
        escrow.contribute(projectId, 1);
        escrow.contribute(projectId, 1);
        vm.stopPrank();

        // 3 base units of a 6-decimal token = 0.000003 tUSD8, recorded exactly.
        assertEq(escrow.contributions(projectId, contributorOne), 3);
        assertEq(token.balanceOf(address(escrow)), 3);

        vm.warp(fundingDeadline);
        escrow.closeFunding(projectId);

        uint256 balanceBefore = token.balanceOf(contributorOne);
        vm.prank(contributorOne);
        escrow.claimRefund(projectId);
        assertEq(token.balanceOf(contributorOne), balanceBefore + 3);
    }

    function test_contractorPaymentFailureLeavesProjectPayable() public {
        BlockableTransferToken blockToken = new BlockableTransferToken();
        CivicProofEscrow blockEscrow = new CivicProofEscrow(IERC20(address(blockToken)));
        blockToken.mint(contributorOne, 1_000_000e6);

        vm.prank(creator);
        uint256 projectId = blockEscrow.createProject(_params(THRESHOLD_BPS));

        vm.prank(contributorOne);
        blockToken.approve(address(blockEscrow), type(uint256).max);
        vm.prank(contributorOne);
        blockEscrow.contribute(projectId, TARGET);

        vm.warp(fundingDeadline);
        blockEscrow.closeFunding(projectId);
        vm.prank(contractor);
        blockEscrow.submitCompletion(projectId, keccak256("evidence"), "ipfs://evidence");
        vm.prank(verifierOne);
        blockEscrow.voteOnCompletion(projectId, true, "ipfs://one");
        vm.prank(verifierTwo);
        blockEscrow.voteOnCompletion(projectId, true, "ipfs://two");
        vm.warp(block.timestamp + CHALLENGE_PERIOD);

        // The contractor payment transfer fails: the whole release reverts, so
        // the project stays in ChallengePeriod and payment can be retried.
        blockToken.setOutboundBlocked(true);
        vm.expectRevert();
        blockEscrow.releasePayment(projectId);
        assertEq(
            uint8(blockEscrow.getProject(projectId).state),
            uint8(CivicProofEscrow.ProjectState.ChallengePeriod)
        );
        assertEq(blockToken.balanceOf(address(blockEscrow)), TARGET);

        blockToken.setOutboundBlocked(false);
        blockEscrow.releasePayment(projectId);
        assertEq(blockToken.balanceOf(contractor), TARGET);
        assertEq(
            uint8(blockEscrow.getProject(projectId).state),
            uint8(CivicProofEscrow.ProjectState.Completed)
        );
    }
}
