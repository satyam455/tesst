const express = require('express');
const { ethers } = require('ethers');
const axios = require('axios');

const app = express();
app.use(express.json());

// Configuration
const RPC_URL = 'https://eth-mainnet.g.alchemy.com/v2/5kgI7ge-qk3WuMji0QvObz3tnSENzDo7';
const provider = new ethers.JsonRpcProvider(RPC_URL);

// Token addresses (mainnet) - CORRECTED ADDRESSES
const TOKENS = {
    WETH: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
    USDC: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
    USDT: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    DAI: '0x6B175474E89094C44Da98b954EedeAC495271d0F',
    UNI: '0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984',
    LINK: '0x514910771AF9Ca656af840dff83E8264EcF986CA',
    WBTC: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',
    AAVE: '0x7Fc66500c84A76Ad7e9c93437bFc5Ac33E2DDaE9'
};

// DEX Router addresses
const DEX_ROUTERS = {
    UNISWAP_V2: '0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D',
    UNISWAP_V3: '0xE592427A0AEce92De3Edee1F18E0157C05861564',
    SUSHISWAP: '0xd9e1cE17f2641f24aE83637ab66a2cca9C378B9F',
    BALANCER_V2: '0xBA12222222228d8Ba445958a75a0704d566BF2C8'
};

// Uniswap V2 Router ABI (simplified)
const UNISWAP_V2_ABI = [
    "function getAmountsOut(uint amountIn, address[] calldata path) external view returns (uint[] memory amounts)"
];

// Uniswap V3 Quoter ABI (simplified)
const UNISWAP_V3_QUOTER_ABI = [
    "function quoteExactInputSingle(address tokenIn, address tokenOut, uint24 fee, uint256 amountIn, uint160 sqrtPriceLimitX96) external returns (uint256 amountOut)"
];

const UNISWAP_V3_QUOTER = '0xb27308f9F90D607463bb33eA1BeBb41C27CE5AB6';

// ERC20 ABI (for decimals)
const ERC20_ABI = [
    "function decimals() external view returns (uint8)",
    "function symbol() external view returns (string)"
];

class ArbitrageBot {
    constructor() {
        this.prices = new Map();
        this.arbitrageOpportunities = [];
        this.tokenDecimals = new Map();
        this.initializeContracts();
    }

    async initializeContracts() {
        this.uniswapV2Router = new ethers.Contract(DEX_ROUTERS.UNISWAP_V2, UNISWAP_V2_ABI, provider);
        this.uniswapV3Quoter = new ethers.Contract(UNISWAP_V3_QUOTER, UNISWAP_V3_QUOTER_ABI, provider);
        this.sushiswapRouter = new ethers.Contract(DEX_ROUTERS.SUSHISWAP, UNISWAP_V2_ABI, provider);

        // Get token decimals
        await this.getTokenDecimals();
    }

    async getTokenDecimals() {
        for (const [symbol, address] of Object.entries(TOKENS)) {
            try {
                const contract = new ethers.Contract(address, ERC20_ABI, provider);
                const decimals = await contract.decimals();
                this.tokenDecimals.set(address, decimals);
                console.log(`${symbol}: ${decimals} decimals`);
            } catch (error) {
                console.error(`Error getting decimals for ${symbol}:`, error.message);
                this.tokenDecimals.set(address, 18); // Default to 18
            }
        }
    }

    async getUniswapV2Price(tokenIn, tokenOut, amountIn) {
        try {
            const path = [tokenIn, tokenOut];
            const amounts = await this.uniswapV2Router.getAmountsOut(amountIn, path);
            return amounts[1];
        } catch (error) {
            console.error('Uniswap V2 price error:', error.message);
            return null;
        }
    }

    async getUniswapV3Price(tokenIn, tokenOut, amountIn, fee = 3000) {
        try {
            // Note: This is a view function but might require a call
            const quotedAmount = await this.uniswapV3Quoter.quoteExactInputSingle.staticCall(
                tokenIn,
                tokenOut,
                fee,
                amountIn,
                0
            );
            return quotedAmount;
        } catch (error) {
            console.error('Uniswap V3 price error:', error.message);
            return null;
        }
    }

    async getSushiswapPrice(tokenIn, tokenOut, amountIn) {
        try {
            const path = [tokenIn, tokenOut];
            const amounts = await this.sushiswapRouter.getAmountsOut(amountIn, path);
            return amounts[1];
        } catch (error) {
            console.error('Sushiswap price error:', error.message);
            return null;
        }
    }

    async get1InchPrice(tokenIn, tokenOut, amountIn) {
        // Temporarily disabled - 1inch now requires API key
        console.log('1inch pricing temporarily disabled');
        return null;
    }

    async getCoinGeckoPrice(tokenSymbol) {
        try {
            const response = await axios.get(
                `https://api.coingecko.com/api/v3/simple/price?ids=${tokenSymbol}&vs_currencies=usd`
            );
            return response.data[tokenSymbol]?.usd || null;
        } catch (error) {
            console.error('CoinGecko price error:', error.message);
            return null;
        }
    }

    async fetchAllPrices(tokenPairs, amount = ethers.parseEther('1')) {
        const results = [];

        for (const pair of tokenPairs) {
            const { tokenIn, tokenOut, symbolIn, symbolOut } = pair;

            // Adjust amount based on token decimals
            const decimalsIn = this.tokenDecimals.get(tokenIn) || 18;
            const adjustedAmount = ethers.parseUnits('1', decimalsIn);

            console.log(`Fetching prices for ${symbolIn}/${symbolOut}...`);

            const prices = {
                pair: `${symbolIn}/${symbolOut}`,
                tokenIn,
                tokenOut,
                amount: adjustedAmount.toString(),
                timestamp: Date.now(),
                prices: {}
            };

            // Fetch from all DEXs (excluding 1inch for now)
            const [uniV2Price, uniV3Price, sushiPrice] = await Promise.all([
                this.getUniswapV2Price(tokenIn, tokenOut, adjustedAmount),
                this.getUniswapV3Price(tokenIn, tokenOut, adjustedAmount),
                this.getSushiswapPrice(tokenIn, tokenOut, adjustedAmount)
            ]);

            if (uniV2Price) prices.prices.uniswapV2 = uniV2Price.toString();
            if (uniV3Price) prices.prices.uniswapV3 = uniV3Price.toString();
            if (sushiPrice) prices.prices.sushiswap = sushiPrice.toString();

            results.push(prices);
        }

        return results;
    }

    findArbitrageOpportunities(pricesData) {
        const opportunities = [];

        for (const priceData of pricesData) {
            const { pair, prices, tokenIn, tokenOut, amount } = priceData;
            const dexPrices = Object.entries(prices).map(([dex, price]) => ({
                dex,
                price: BigInt(price)
            }));

            if (dexPrices.length < 2) continue;

            // Sort by price (highest first for selling, lowest first for buying)
            const sortedPrices = dexPrices.sort((a, b) => a.price > b.price ? -1 : 1);

            const highest = sortedPrices[0];
            const lowest = sortedPrices[sortedPrices.length - 1];

            if (highest.price > lowest.price) {
                const priceDiff = highest.price - lowest.price;
                const profitPercentage = (priceDiff * BigInt(10000) / lowest.price) / BigInt(100);

                if (Number(profitPercentage) > 0.1) { // Only show opportunities > 0.1%
                    opportunities.push({
                        pair,
                        tokenIn,
                        tokenOut,
                        buyFrom: lowest.dex,
                        sellTo: highest.dex,
                        buyPrice: lowest.price.toString(),
                        sellPrice: highest.price.toString(),
                        profit: priceDiff.toString(),
                        profitPercentage: (Number(profitPercentage) / 100).toFixed(2),
                        amount,
                        timestamp: Date.now()
                    });
                }
            }
        }

        return opportunities.sort((a, b) => parseFloat(b.profitPercentage) - parseFloat(a.profitPercentage));
    }

    async scanForArbitrage() {
        // Define trading pairs
        const tokenPairs = [
            { tokenIn: TOKENS.WETH, tokenOut: TOKENS.USDC, symbolIn: 'WETH', symbolOut: 'USDC' },
            { tokenIn: TOKENS.WETH, tokenOut: TOKENS.USDT, symbolIn: 'WETH', symbolOut: 'USDT' },
            { tokenIn: TOKENS.WETH, tokenOut: TOKENS.DAI, symbolIn: 'WETH', symbolOut: 'DAI' },
            { tokenIn: TOKENS.USDC, tokenOut: TOKENS.USDT, symbolIn: 'USDC', symbolOut: 'USDT' },
            { tokenIn: TOKENS.USDC, tokenOut: TOKENS.DAI, symbolIn: 'USDC', symbolOut: 'DAI' },
            { tokenIn: TOKENS.WETH, tokenOut: TOKENS.UNI, symbolIn: 'WETH', symbolOut: 'UNI' },
            { tokenIn: TOKENS.WETH, tokenOut: TOKENS.LINK, symbolIn: 'WETH', symbolOut: 'LINK' },
            { tokenIn: TOKENS.WETH, tokenOut: TOKENS.WBTC, symbolIn: 'WETH', symbolOut: 'WBTC' },
            { tokenIn: TOKENS.WETH, tokenOut: TOKENS.AAVE, symbolIn: 'WETH', symbolOut: 'AAVE' }
        ];

        try {
            console.log('Starting arbitrage scan...');
            const pricesData = await this.fetchAllPrices(tokenPairs);
            const opportunities = this.findArbitrageOpportunities(pricesData);

            this.arbitrageOpportunities = opportunities;
            this.prices.set('latest', pricesData);

            console.log(`Found ${opportunities.length} arbitrage opportunities`);
            return { pricesData, opportunities };
        } catch (error) {
            console.error('Error scanning for arbitrage:', error);
            throw error;
        }
    }
}

// Initialize the arbitrage bot
const bot = new ArbitrageBot();

// Routes
app.get('/api/prices', async (req, res) => {
    try {
        const tokenPairs = [
            { tokenIn: TOKENS.WETH, tokenOut: TOKENS.USDC, symbolIn: 'WETH', symbolOut: 'USDC' },
            { tokenIn: TOKENS.WETH, tokenOut: TOKENS.USDT, symbolIn: 'WETH', symbolOut: 'USDT' },
            { tokenIn: TOKENS.USDC, tokenOut: TOKENS.USDT, symbolIn: 'USDC', symbolOut: 'USDT' }
        ];

        const pricesData = await bot.fetchAllPrices(tokenPairs);
        res.json({ success: true, data: pricesData });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/arbitrage', async (req, res) => {
    try {
        const result = await bot.scanForArbitrage();
        res.json({
            success: true,
            opportunities: result.opportunities,
            totalOpportunities: result.opportunities.length,
            bestOpportunity: result.opportunities[0] || null
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/opportunities', (req, res) => {
    res.json({
        success: true,
        opportunities: bot.arbitrageOpportunities,
        lastUpdated: bot.prices.get('latest')?.[0]?.timestamp || null
    });
});

app.get('/api/tokens', (req, res) => {
    res.json({ success: true, tokens: TOKENS });
});

app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        status: 'running',
        timestamp: Date.now(),
        rpcUrl: RPC_URL
    });
});

// Start continuous monitoring (every 30 seconds)
let monitoringInterval;

app.post('/api/start-monitoring', (req, res) => {
    if (monitoringInterval) {
        clearInterval(monitoringInterval);
    }

    const intervalMs = req.body.interval || 30000; // Default 30 seconds

    monitoringInterval = setInterval(async () => {
        try {
            console.log('Running scheduled arbitrage scan...');
            await bot.scanForArbitrage();
        } catch (error) {
            console.error('Scheduled scan error:', error.message);
        }
    }, intervalMs);

    res.json({
        success: true,
        message: `Monitoring started with ${intervalMs}ms interval`
    });
});

app.post('/api/stop-monitoring', (req, res) => {
    if (monitoringInterval) {
        clearInterval(monitoringInterval);
        monitoringInterval = null;
    }

    res.json({
        success: true,
        message: 'Monitoring stopped'
    });
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, async () => {
    console.log(`Arbitrage backend running on port ${PORT}`);
    console.log('Initializing bot...');
    console.log('USDC Address being used:', TOKENS.USDC);

    try {
        // Initialize token decimals on startup
        setTimeout(async () => {
            console.log('Running initial arbitrage scan...');
            await bot.scanForArbitrage();
            console.log('Initial scan completed!');
        }, 5000);
    } catch (error) {
        console.error('Initialization error:', error.message);
    }
});

module.exports = app;