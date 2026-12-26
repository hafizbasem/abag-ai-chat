'use client';

import { useState } from 'react';

interface CryptoData {
  id: number;
  name: string;
  symbol: string;
  quote: {
    USD: {
      price: number;
      percent_change_1h: number;
      percent_change_24h: number;
      percent_change_7d?: number;
      volume_24h: number;
      market_cap: number;
      circulating_supply?: number;
      total_supply?: number;
      max_supply?: number;
    };
  };
  cmc_rank?: number;
  last_updated?: string;
}

interface EnhancedTopMoversProps {
  cryptoData: CryptoData[];
}

export default function EnhancedTopMovers({ cryptoData }: EnhancedTopMoversProps) {
  const [timeframe, setTimeframe] = useState<'1h' | '24h'>('24h');

  const formatPrice = (price: number): string => {
    if (price >= 1) {
      return `$${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } else {
      return `$${price.toFixed(6)}`;
    }
  };

  const formatPercentage = (percent: number): string => {
    const formatted = percent.toFixed(2);
    return percent >= 0 ? `+${formatted}%` : `${formatted}%`;
  };

  const formatMarketCap = (marketCap: number): string => {
    if (marketCap >= 1e12) return `$${(marketCap / 1e12).toFixed(1)}T`;
    if (marketCap >= 1e9) return `$${(marketCap / 1e9).toFixed(1)}B`;
    if (marketCap >= 1e6) return `$${(marketCap / 1e6).toFixed(1)}M`;
    return `$${marketCap.toLocaleString()}`;
  };

  const getMoversData = () => {
    if (!cryptoData || cryptoData.length === 0) return { gainers: [], losers: [] };

    const changeKey = timeframe === '1h' ? 'percent_change_1h' : 'percent_change_24h';
    
    const sortedGainers = [...cryptoData]
      .filter(crypto => crypto.quote.USD[changeKey] > 0)
      .sort((a, b) => b.quote.USD[changeKey] - a.quote.USD[changeKey])
      .slice(0, 6);

    const sortedLosers = [...cryptoData]
      .filter(crypto => crypto.quote.USD[changeKey] < 0)
      .sort((a, b) => a.quote.USD[changeKey] - b.quote.USD[changeKey])
      .slice(0, 6);

    return { gainers: sortedGainers, losers: sortedLosers };
  };

  const { gainers, losers } = getMoversData();

  const CryptoCard = ({ crypto, type }: { crypto: CryptoData; type: 'gainer' | 'loser' }) => {
    const change = timeframe === '1h' ? crypto.quote.USD.percent_change_1h : crypto.quote.USD.percent_change_24h;
    const isPositive = change >= 0;
    
    return (
      <div className="card p-4 hover:shadow-lg transition-all duration-200 border-l-4 border-l-blue-500">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold ${
              isPositive ? 'bg-gradient-to-br from-green-400 to-green-600' : 'bg-gradient-to-br from-red-400 to-red-600'
            }`}>
              {crypto.symbol.slice(0, 2)}
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 text-sm">{crypto.name}</h4>
              <p className="text-xs text-gray-500">{crypto.symbol}</p>
            </div>
          </div>
          
          <div className="text-right">
            <div className="font-semibold text-gray-900 text-sm">{formatPrice(crypto.quote.USD.price)}</div>
            <span className={`text-xs font-medium ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
              {formatPercentage(change)}
            </span>
          </div>
        </div>
        
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>Market Cap</span>
          <span className="font-medium">{formatMarketCap(crypto.quote.USD.market_cap)}</span>
        </div>
        
        <div className="mt-2 w-full bg-gray-200 rounded-full h-1.5">
          <div 
            className={`h-1.5 rounded-full transition-all duration-1000 ${
              isPositive ? 'bg-gradient-to-r from-green-400 to-green-600' : 'bg-gradient-to-r from-red-400 to-red-600'
            }`}
            style={{ width: `${Math.min(Math.abs(change) * 5, 100)}%` }}
          ></div>
        </div>
      </div>
    );
  };

  if (!cryptoData || cryptoData.length === 0) {
    return (
      <div className="p-6 text-center">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-1/3 mx-auto"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Timeframe Selector */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="heading-3 text-gray-900">Market Movers</h3>
          <p className="text-small text-gray-500 mt-1">Top performing cryptocurrencies</p>
        </div>
        
        <div className="flex bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setTimeframe('1h')}
            className={`px-3 py-1 text-sm rounded-md transition-colors ${
              timeframe === '1h' 
                ? 'bg-white text-blue-600 shadow-sm' 
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            1H
          </button>
          <button
            onClick={() => setTimeframe('24h')}
            className={`px-3 py-1 text-sm rounded-md transition-colors ${
              timeframe === '24h' 
                ? 'bg-white text-blue-600 shadow-sm' 
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            24H
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Gainers */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <h4 className="font-semibold text-gray-900">Top Gainers</h4>
            <span className="badge badge-success">{gainers.length}</span>
          </div>
          
          <div className="space-y-3">
            {gainers.length > 0 ? (
              gainers.map((crypto, index) => (
                <div key={crypto.id} className="animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
                  <CryptoCard crypto={crypto} type="gainer" />
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <div className="text-4xl mb-2">📈</div>
                <p>No gainers found for {timeframe} timeframe</p>
              </div>
            )}
          </div>
        </div>

        {/* Top Losers */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
            <h4 className="font-semibold text-gray-900">Top Losers</h4>
            <span className="badge badge-danger">{losers.length}</span>
          </div>
          
          <div className="space-y-3">
            {losers.length > 0 ? (
              losers.map((crypto, index) => (
                <div key={crypto.id} className="animate-fade-in" style={{ animationDelay: `${(index + 6) * 100}ms` }}>
                  <CryptoCard crypto={crypto} type="loser" />
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <div className="text-4xl mb-2">📉</div>
                <p>No losers found for {timeframe} timeframe</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Market Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-gray-200">
        <div className="text-center">
          <div className="text-2xl font-bold text-green-600">{gainers.length}</div>
          <div className="text-xs text-gray-500">Gainers</div>
        </div>
        
        <div className="text-center">
          <div className="text-2xl font-bold text-red-600">{losers.length}</div>
          <div className="text-xs text-gray-500">Losers</div>
        </div>
        
        <div className="text-center">
          <div className="text-2xl font-bold text-blue-600">
            {gainers.length > 0 ? `+${gainers[0].quote.USD[timeframe === '1h' ? 'percent_change_1h' : 'percent_change_24h'].toFixed(1)}%` : '0%'}
          </div>
          <div className="text-xs text-gray-500">Top Gain</div>
        </div>
        
        <div className="text-center">
          <div className="text-2xl font-bold text-purple-600">
            {((gainers.length / (gainers.length + losers.length)) * 100).toFixed(0)}%
          </div>
          <div className="text-xs text-gray-500">Bull Ratio</div>
        </div>
      </div>
    </div>
  );
} 