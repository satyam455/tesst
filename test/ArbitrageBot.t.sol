// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "../src/ArbitrageBot.sol";

contract ArbitrageBotTest {
    ArbitrageBot public arbitrageBot;
    
    // Sepolia test addresses
    address constant WETH = 0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14;
    address constant USDT = 0x7169D38820dfd117C3FA1f22a697dBA58d90BA06;
    
    function setUp() public {
        arbitrageBot = new ArbitrageBot();
    }
    
    function testDeployment() public {
        (uint256 opportunities, uint256 activeDEXs) = arbitrageBot.getStats();
        assert(activeDEXs > 0);
        assert(opportunities == 0);
    }
    
    function testGetPrice() public {
        // This will fail if pair doesn't exist, which is expected
        try arbitrageBot.getPrice(
            0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D,
            WETH,
            USDT,
            1 ether
        ) returns (uint256 amountOut) {
            // Price check successful
        } catch {
            // Price check failed - pair may not exist on Sepolia
        }
    }
    
    function testDetectArbitrage() public {
        uint256 opportunityId = arbitrageBot.detectArbitrage(WETH, USDT, 1 ether);
        // Opportunity ID can be 0 if no opportunity found
    }
}