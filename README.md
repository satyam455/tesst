# DeFi Arbitrage Bot

Simple bot that finds price differences between DEXs. Built with Solidity + Foundry.

## What it does

1. **Gets prices** from Uniswap V2
2. **Finds arbitrage** when price difference > fees
3. **Stores results** on-chain
4. **Returns data** via API

## Quick Start

```bash
# Install Foundry
curl -L https://foundry.paradigm.xyz | bash
foundryup

# Build & Deploy
forge build
forge create src/ArbitrageBot.sol:ArbitrageBot --rpc-url sepolia --private-key YOUR_KEY --broadcast

# Test it
cast send CONTRACT_ADDRESS "detectArbitrage(address,address,uint256)" WETH USDT 1000000000000000000 --rpc-url sepolia --private-key YOUR_KEY
```

## How it works

### Price Calculation
Uses Uniswap V2 formula:
```
amountOut = (amountIn * 997 * reserveB) / (reserveA * 1000 + amountIn * 997)
```

### Arbitrage Logic
```solidity
1. Get price from Uniswap V2
2. Calculate profit = amountOut - amountIn  
3. If profit > 0.01 ETH, store opportunity
4. Return opportunity ID or 0
```

### Key Functions
- `detectArbitrage()` - Find opportunities
- `getPrice()` - Get DEX price
- `getStats()` - Get contract stats
- `getRecentOpportunities()` - Get stored data

## Contract Address
`0x2DaE5b42Bb91A44610d79Fb7050078047FCFa46a` on Sepolia

## Files
- `src/ArbitrageBot.sol` - Main contract
- `src/interfaces/` - Uniswap V2 interfaces
- `script/Deploy.s.sol` - Deployment script

That's it! 🚀