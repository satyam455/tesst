# Setup

## Install Foundry
```bash
curl -L https://foundry.paradigm.xyz | bash
foundryup
```

## Get Sepolia ETH
1. Go to https://sepoliafaucet.com/
2. Enter your wallet address
3. Get free test ETH

## Deploy
```bash
# Build
forge build

# Deploy
forge create src/ArbitrageBot.sol:ArbitrageBot --rpc-url sepolia --private-key YOUR_KEY --broadcast
```

## Test
```bash
# Check stats
cast call CONTRACT_ADDRESS "getStats()" --rpc-url sepolia

# Find arbitrage
cast send CONTRACT_ADDRESS "detectArbitrage(address,address,uint256)" WETH USDT 1000000000000000000 --rpc-url sepolia --private-key YOUR_KEY
```

Done! 🎯