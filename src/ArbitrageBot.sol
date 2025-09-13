// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./interfaces/IUniswapV2Router.sol";
import "./interfaces/IUniswapV2Factory.sol";
import "./interfaces/IUniswapV2Pair.sol";

contract ArbitrageBot {
    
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
    
    struct DEXInfo {
        string name;
        address router;
        address factory;
        uint256 fee;
        bool isActive;
    }
    
    mapping(address => DEXInfo) public dexInfo;
    mapping(uint256 => ArbitrageOpportunity) public opportunities;
    
    address[] public supportedDEXs;
    uint256 public opportunityCounter;
    uint256 public minProfitThreshold = 0.01 ether;
    
    event OpportunityDetected(
        uint256 indexed opportunityId,
        address indexed tokenA,
        address indexed tokenB,
        uint256 profit
    );
    
    constructor() {
        // Initialize with only Uniswap V2
        _addDEX(0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D, "Uniswap V2", 0x5C69bEe701ef814a2B6a3EDD4B1652CB9cc5aA6f, 30);
    }
    
    function _addDEX(
        address _router,
        string memory _name,
        address _factory,
        uint256 _fee
    ) internal {
        dexInfo[_router] = DEXInfo({
            name: _name,
            router: _router,
            factory: _factory,
            fee: _fee,
            isActive: true
        });
        supportedDEXs.push(_router);
    }
    
    function getPrice(
        address _dex,
        address _tokenA,
        address _tokenB,
        uint256 _amountIn
    ) public view returns (uint256 amountOut) {
        require(dexInfo[_dex].isActive, "DEX not active");
        
        IUniswapV2Factory factory = IUniswapV2Factory(dexInfo[_dex].factory);
        address pair = factory.getPair(_tokenA, _tokenB);
        require(pair != address(0), "Pair does not exist");
        
        IUniswapV2Pair pairContract = IUniswapV2Pair(pair);
        (uint112 reserve0, uint112 reserve1, ) = pairContract.getReserves();
        
        address token0 = pairContract.token0();
        (uint256 reserveA, uint256 reserveB) = _tokenA == token0 ? (reserve0, reserve1) : (reserve1, reserve0);
        
        uint256 amountInWithFee = _amountIn * (10000 - dexInfo[_dex].fee);
        uint256 numerator = amountInWithFee * reserveB;
        uint256 denominator = reserveA * 10000 + amountInWithFee;
        amountOut = numerator / denominator;
    }
    
    function detectArbitrage(
        address _tokenA,
        address _tokenB,
        uint256 _amountIn
    ) external returns (uint256 opportunityId) {
        require(_tokenA != _tokenB, "Same token");
        require(_amountIn > 0, "Invalid amount");
        
        // For now, just check if we can get a price from Uniswap V2
        address uniswapRouter = 0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D;
        
        try this.getPrice(uniswapRouter, _tokenA, _tokenB, _amountIn) returns (uint256 amountOut) {
            if (amountOut > _amountIn) {
                uint256 profit = amountOut - _amountIn;
                
                if (profit >= minProfitThreshold) {
                    opportunityCounter++;
                    opportunities[opportunityCounter] = ArbitrageOpportunity({
                        tokenA: _tokenA,
                        tokenB: _tokenB,
                        buyDex: uniswapRouter,
                        sellDex: uniswapRouter,
                        buyPrice: amountOut,
                        sellPrice: amountOut,
                        profit: profit,
                        timestamp: block.timestamp
                    });
                    
                    emit OpportunityDetected(opportunityCounter, _tokenA, _tokenB, profit);
                    return opportunityCounter;
                }
            }
        } catch {
            // Handle error silently
        }
        
        return 0;
    }
    
    function getRecentOpportunities(uint256 _limit) external view returns (ArbitrageOpportunity[] memory) {
        uint256 count = _limit > opportunityCounter ? opportunityCounter : _limit;
        ArbitrageOpportunity[] memory recent = new ArbitrageOpportunity[](count);
        
        for (uint256 i = 0; i < count; i++) {
            recent[i] = opportunities[opportunityCounter - i];
        }
        
        return recent;
    }
    
    function getStats() external view returns (uint256 totalOpportunities, uint256 activeDEXs) {
        totalOpportunities = opportunityCounter;
        activeDEXs = supportedDEXs.length;
    }
}