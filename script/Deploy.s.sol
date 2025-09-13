// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "../src/ArbitrageBot.sol";

contract DeployScript {
    function run() external returns (ArbitrageBot) {
        ArbitrageBot arbitrageBot = new ArbitrageBot();
        return arbitrageBot;
    }
}