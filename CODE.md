# Source Code

## Main Contract: ArbitrageBot.sol

### Core Logic
```solidity
// Get price from Uniswap V2
function getPrice(address _dex, address _tokenA, address _tokenB, uint256 _amountIn) 
    public view returns (uint256 amountOut) {
    
    // Get pair reserves
    (uint112 reserve0, uint112 reserve1, ) = pairContract.getReserves();
    
    // Apply Uniswap V2 formula
    uint256 amountInWithFee = _amountIn * (10000 - fee);
    uint256 numerator = amountInWithFee * reserveB;
    uint256 denominator = reserveA * 10000 + amountInWithFee;
    amountOut = numerator / denominator;
}
```

### Arbitrage Detection
```solidity
function detectArbitrage(address _tokenA, address _tokenB, uint256 _amountIn) 
    external returns (uint256 opportunityId) {
    
    // Get price
    uint256 amountOut = getPrice(uniswapRouter, _tokenA, _tokenB, _amountIn);
    
    // Calculate profit
    if (amountOut > _amountIn) {
        uint256 profit = amountOut - _amountIn;
        
        // Check threshold
        if (profit >= minProfitThreshold) {
            // Store opportunity
            opportunityCounter++;
            opportunities[opportunityCounter] = ArbitrageOpportunity({...});
            return opportunityCounter;
        }
    }
    
    return 0; // No opportunity
}
```

### Data Structures
```solidity
struct ArbitrageOpportunity {
    address tokenA;
    address tokenB;
    address buyDex;
    address sellDex;
    uint256 buyPrice;
    uint256 sellPrice;
    uint256 profit;
    uint256 timestamp;
}
```

## Key Points

- **Uniswap V2 only** - Simple and reliable
- **0.3% fee** - Standard DEX fee
- **0.01 ETH threshold** - Minimum profit
- **No real trading** - Simulation only
- **Gas optimized** - Minimal storage

## Math

**Price Formula:**
```
amountOut = (amountIn * 997 * reserveB) / (reserveA * 1000 + amountIn * 997)
```

**Profit Calculation:**
```
profit = amountOut - amountIn
```

**Threshold Check:**
```
if (profit >= 0.01 ether) { store_opportunity(); }
```

That's the whole thing! 🤖
