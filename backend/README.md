# DeFi Arbitrage Backend

Node.js backend that finds arbitrage opportunities across multiple DEXs and tokens.

## Features

- **Multi-DEX Support**: Uniswap V2, SushiSwap, PancakeSwap
- **Multi-Token Support**: WETH, USDT, USDC, DAI, WBTC
- **Real-time Monitoring**: Updates every 30 seconds
- **REST API**: Easy integration with frontends
- **Profit Calculation**: Automatic arbitrage detection

## Quick Start

```bash
# Install dependencies
npm install

# Setup environment
cp env.example .env
# Edit .env with your RPC URL

# Start server
npm start

# Development mode
npm run dev
```

## API Endpoints

### Get Opportunities
```
GET /api/opportunities?limit=10
```

### Get Stats
```
GET /api/stats
```

### Get Tokens
```
GET /api/tokens
```

### Get DEXs
```
GET /api/dexs
```

### Health Check
```
GET /api/health
```

## Example Response

```json
{
  "success": true,
  "count": 2,
  "opportunities": [
    {
      "id": 1699123456789,
      "tokenA": "WETH",
      "tokenB": "USDT",
      "buyDex": "UNISWAP_V2",
      "sellDex": "SUSHISWAP",
      "buyPrice": "1005000000000000000",
      "sellPrice": "1010000000000000000",
      "profit": "5000000000000000",
      "profitPercentage": 0.5,
      "liquidity": "5000000000000000000",
      "timestamp": 1699123456789
    }
  ]
}
```

## Configuration

### Supported DEXs
- Uniswap V2 (0.3% fee)
- SushiSwap (0.3% fee)  
- PancakeSwap (0.25% fee)

### Supported Tokens
- WETH, USDT, USDC, DAI, WBTC

### Monitoring
- Updates every 30 seconds
- Minimum profit: 0.01 ETH
- Automatic arbitrage detection

That's it! 🚀
