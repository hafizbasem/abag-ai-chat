'use client';

import { useState, useEffect, useCallback } from 'react';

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
    };
  };
}

interface TopMoversProps {
  cryptoData: CryptoData[];
}

export default function TopMovers({ cryptoData }: TopMoversProps) {
  const [topGainers, setTopGainers] = useState<CryptoData[]>([]);
  const [topLosers, setTopLosers] = useState<CryptoData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(() => {
    if (!cryptoData || cryptoData.length === 0) {
      setIsLoading(true);
      return;
    }

    try {
      // Filter out cryptocurrencies with extreme changes (likely data errors)
      const validData = cryptoData.filter(crypto => 
        Math.abs(crypto.quote.USD.percent_change_24h) < 1000
      );

      // Get top 5 gainers
      const gainers = validData
        .filter(crypto => crypto.quote.USD.percent_change_24h > 0)
        .sort((a, b) => b.quote.USD.percent_change_24h - a.quote.USD.percent_change_24h)
        .slice(0, 5);

      // Get top 5 losers
      const losers = validData
        .filter(crypto => crypto.quote.USD.percent_change_24h < 0)
        .sort((a, b) => a.quote.USD.percent_change_24h - b.quote.USD.percent_change_24h)
        .slice(0, 5);

      setTopGainers(gainers);
      setTopLosers(losers);
      setIsLoading(false);
    } catch (error) {
      console.error('Error processing top movers:', error);
      setIsLoading(false);
    }
  }, [cryptoData]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const formatPrice = (price: number): string => {
    if (price >= 1) {
      return `$${price.toLocaleString(undefined, { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
      })}`;
    }
    return `$${price.toFixed(6)}`;
  };

  const formatMarketCap = (marketCap: number): string => {
    if (marketCap >= 1e9) {
      return `$${(marketCap / 1e9).toFixed(2)}B`;
    } else if (marketCap >= 1e6) {
      return `$${(marketCap / 1e6).toFixed(2)}M`;
    }
    return `$${marketCap.toLocaleString()}`;
  };

  const renderCryptoCard = (crypto: CryptoData, isGainer: boolean) => (
    <div key={crypto.id} className="p-4 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${
            isGainer ? 'bg-green-500' : 'bg-red-500'
          }`}>
            {crypto.symbol.charAt(0)}
          </div>
          <div>
            <div className="font-medium text-white text-sm">{crypto.name}</div>
            <div className="text-xs text-gray-400">{crypto.symbol}</div>
          </div>
        </div>
        <div className={`text-sm font-bold ${
          isGainer ? 'text-green-400' : 'text-red-400'
        }`}>
          {isGainer ? '+' : ''}{crypto.quote.USD.percent_change_24h.toFixed(2)}%
        </div>
      </div>
      
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <span className="text-gray-400">Price:</span>
          <span className="text-white font-mono">{formatPrice(crypto.quote.USD.price)}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-gray-400">Market Cap:</span>
          <span className="text-gray-300">{formatMarketCap(crypto.quote.USD.market_cap)}</span>
        </div>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h3 className="text-xl font-bold text-white mb-4">Top Movers (24h)</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h4 className="text-lg font-semibold text-green-400 mb-3">Top Gainers</h4>
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-20 bg-gray-700 rounded-lg"></div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h4 className="text-lg font-semibold text-red-400 mb-3">Top Losers</h4>
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-20 bg-gray-700 rounded-lg"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-white">Top Movers (24h)</h3>
        <div className="flex items-center space-x-2 text-xs text-gray-400">
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
          <span>Live Updates</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Gainers */}
        <div>
          <div className="flex items-center space-x-2 mb-4">
            <h4 className="text-lg font-semibold text-green-400">Top Gainers</h4>
            <div className="bg-green-500/20 text-green-400 px-2 py-1 rounded-full text-xs font-medium">
              {topGainers.length}
            </div>
          </div>
          <div className="space-y-3">
            {topGainers.length > 0 ? (
              topGainers.map(crypto => renderCryptoCard(crypto, true))
            ) : (
              <div className="text-center py-8 text-gray-400">
                <div className="text-4xl mb-2">📈</div>
                <div>No significant gainers today</div>
              </div>
            )}
          </div>
        </div>

        {/* Top Losers */}
        <div>
          <div className="flex items-center space-x-2 mb-4">
            <h4 className="text-lg font-semibold text-red-400">Top Losers</h4>
            <div className="bg-red-500/20 text-red-400 px-2 py-1 rounded-full text-xs font-medium">
              {topLosers.length}
            </div>
          </div>
          <div className="space-y-3">
            {topLosers.length > 0 ? (
              topLosers.map(crypto => renderCryptoCard(crypto, false))
            ) : (
              <div className="text-center py-8 text-gray-400">
                <div className="text-4xl mb-2">📉</div>
                <div>No significant losers today</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="mt-6 pt-4 border-t border-gray-700">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-green-400">{topGainers.length}</div>
            <div className="text-xs text-gray-400">Gainers</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-red-400">{topLosers.length}</div>
            <div className="text-xs text-gray-400">Losers</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-blue-400">
              {topGainers.length > 0 ? topGainers[0].quote.USD.percent_change_24h.toFixed(1) : '0'}%
            </div>
            <div className="text-xs text-gray-400">Top Gain</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-yellow-400">
              {topLosers.length > 0 ? Math.abs(topLosers[0].quote.USD.percent_change_24h).toFixed(1) : '0'}%
            </div>
            <div className="text-xs text-gray-400">Top Loss</div>
          </div>
        </div>
      </div>
    </div>
  );
} 