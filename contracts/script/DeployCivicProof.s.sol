// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { Script, console2 } from "forge-std/Script.sol";
import { IERC20 } from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import { CivicProofEscrow } from "../src/CivicProofEscrow.sol";

/**
 * Deploys CivicProofEscrow to the configured QDay Aevum RPC.
 *
 * Required environment:
 *   PRIVATE_KEY       dedicated testnet deployment key (never commit it)
 *   TUSD8_ADDRESS     optional override; defaults to official tUSD8
 *
 * Example:
 *   PRIVATE_KEY=0x... forge script script/DeployCivicProof.s.sol \
 *     --rpc-url aevum --broadcast
 */
contract DeployCivicProof is Script {
    address private constant OFFICIAL_TUSD8 = 0x456569838f1d43009A91ebA4263147Afd7233483;

    function run() external returns (CivicProofEscrow escrow) {
        uint256 deployerKey = vm.envUint("PRIVATE_KEY");
        address tokenAddress = vm.envOr("TUSD8_ADDRESS", OFFICIAL_TUSD8);

        vm.startBroadcast(deployerKey);

        escrow = new CivicProofEscrow(IERC20(tokenAddress));

        vm.stopBroadcast();

        console2.log("CivicProofEscrow:", address(escrow));
        console2.log("tUSD8 token:", tokenAddress);
        console2.log("Chain ID:", block.chainid);
        console2.log(
            "Add this to the frontend .env.local:",
            string.concat("VITE_CIVICPROOF_CONTRACT_ADDRESS=", vm.toString(address(escrow)))
        );
    }
}
