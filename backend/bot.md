# DEX Arbitrage Bot

A simple Node.js bot that monitors price differences across Ethereum DEXs to find arbitrage opportunities.

## What it does

Checks token prices on Uniswap V2, V3, and SushiSwap every 30 seconds. When the same token has different prices on different exchanges, it shows you the potential profit.

## Quick Start

```bash
git clone <this-repo>
cd backend
npm install
npm start
```

Open http://localhost:3000/api/arbitrage to see opportunities.

## Requirements

- Node.js 18+
- Ethereum RPC URL (Alchemy/Infura)

## API Endpoints

- `GET /api/arbitrage` - Current opportunities
- `GET /api/prices` - Latest prices
- `POST /api/start-monitoring` - Start auto-scanning
- `GET /api/health` - Bot status

## Tokens Monitored

WETH, USDC, USDT, DAI, UNI, LINK, WBTC, AAVE

## Example Output

```json
{
  "opportunities": [{
    "pair": "WETH/USDC",
    "buyFrom": "sushiswap",
    "sellTo": "uniswapV2",
    "profitPercentage": "0.45"
  }]
}
```

## Configuration

Change RPC URL in `bot.js`:
```javascript
const RPC_URL = 'your-ethereum-rpc-url';
```

## Note

This bot only **finds** opportunities, it doesn't execute trades. You'd need to manually trade or add execution logic.

## Dependencies

- express - Web server
- ethers - Ethereum interactions
- axios - API calls

---

*Built for educational purposes. Use at your own risk.*