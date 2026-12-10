// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { ERC20 } from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockERC20 is ERC20 {
    constructor() ERC20("Test USD8", "tUSD8") { }

    function mint(address account, uint256 amount) external {
        _mint(account, amount);
    }
}

/**
 * @dev Test-only token that attempts a callback during transfers. It catches
 * the callback result so the outer transfer can complete even when the escrow's
 * reentrancy guard rejects the nested call.
 */
contract CallbackToken is ERC20 {
    address public callbackTarget;
    bytes public callbackData;
    bool public armed;
    bool public lastCallbackSucceeded;

    constructor() ERC20("Test USD8", "tUSD8") { }

    function mint(address account, uint256 amount) external {
        _mint(account, amount);
    }

    function armCallback(address target, bytes calldata data) external {
        callbackTarget = target;
        callbackData = data;
        armed = true;
    }

    function _update(address from, address to, uint256 value) internal override {
        super._update(from, to, value);

        if (armed && callbackTarget != address(0)) {
            armed = false;
            (bool success,) = callbackTarget.call(callbackData);
            lastCallbackSucceeded = success;
        }
    }
}

/**
 * @dev Test-only token that skims a 1% fee on every transferFrom, so the
 * escrow receives less than the requested contribution amount.
 */
contract FeeOnTransferToken is ERC20 {
    address public constant FEE_SINK = address(0xdead);

    constructor() ERC20("Test USD8", "tUSD8") { }

    function mint(address account, uint256 amount) external {
        _mint(account, amount);
    }

    function transferFrom(address from, address to, uint256 value) public override returns (bool) {
        uint256 fee = value / 100;
        super.transferFrom(from, to, value - fee);
        if (fee > 0) {
            // Move the fee out of `from` with a second allowance spend.
            super.transferFrom(from, FEE_SINK, fee);
        }
        return true;
    }
}

/**
 * @dev Test-only token whose transferFrom always reports failure (false)
 * without moving funds, mimicking a non-standard ERC20.
 */
contract FalseReturnToken is ERC20 {
    constructor() ERC20("Test USD8", "tUSD8") { }

    function mint(address account, uint256 amount) external {
        _mint(account, amount);
    }

    function transferFrom(address, address, uint256) public pure override returns (bool) {
        return false;
    }
}

/**
 * @dev Test-only token whose outbound `transfer` can be blocked, so escrow
 * refunds and contractor payments fail while contributions still succeed.
 */
contract BlockableTransferToken is ERC20 {
    bool public outboundBlocked;

    constructor() ERC20("Test USD8", "tUSD8") { }

    function mint(address account, uint256 amount) external {
        _mint(account, amount);
    }

    function setOutboundBlocked(bool blocked) external {
        outboundBlocked = blocked;
    }

    function transfer(address to, uint256 value) public override returns (bool) {
        if (outboundBlocked) return false;
        return super.transfer(to, value);
    }
}
