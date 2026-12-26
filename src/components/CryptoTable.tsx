'use client';

import { useState, useMemo } from 'react';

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

interface CryptoTableProps {
  cryptoData: CryptoData[];
  isLoading: boolean;
}

export default function CryptoTable({ cryptoData, isLoading }: CryptoTableProps) {
  const [sortConfig, setSortConfig] = useState<{
    key: keyof CryptoData | 'price' | 'change24h' | 'marketCap' | 'volume';
    direction: 'asc' | 'desc';
  }>({
    key: 'id',
    direction: 'asc'
  });

  const sortedData = useMemo(() => {
    if (!cryptoData) return [];
    
    const sortableData = [...cryptoData];
    
    sortableData.sort((a, b) => {
      let aValue: number | string;
      let bValue: number | string;
      
      switch (sortConfig.key) {
        case 'price':
          aValue = a.quote.USD.price;
          bValue = b.quote.USD.price;
          break;
        case 'change24h':
          aValue = a.quote.USD.percent_change_24h;
          bValue = b.quote.USD.percent_change_24h;
          break;
        case 'marketCap':
          aValue = a.quote.USD.market_cap;
          bValue = b.quote.USD.market_cap;
          break;
        case 'volume':
          aValue = a.quote.USD.volume_24h;
          bValue = b.quote.USD.volume_24h;
          break;
        default:
          aValue = a[sortConfig.key] as number | string;
          bValue = b[sortConfig.key] as number | string;
      }
      
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortConfig.direction === 'asc' 
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }
      
      const numA = Number(aValue);
      const numB = Number(bValue);
      
      return sortConfig.direction === 'asc' ? numA - numB : numB - numA;
    });
    
    return sortableData;
  }, [cryptoData, sortConfig]);

  const handleSort = (key: typeof sortConfig.key) => {
    setSortConfig(prevConfig => ({
      key,
      direction: prevConfig.key === key && prevConfig.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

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
    if (marketCap >= 1e12) {
      return `$${(marketCap / 1e12).toFixed(2)}T`;
    } else if (marketCap >= 1e9) {
      return `$${(marketCap / 1e9).toFixed(2)}B`;
    } else if (marketCap >= 1e6) {
      return `$${(marketCap / 1e6).toFixed(2)}M`;
    }
    return `$${marketCap.toLocaleString()}`;
  };

  const formatVolume = (volume: number): string => {
    if (volume >= 1e9) {
      return `$${(volume / 1e9).toFixed(2)}B`;
    } else if (volume >= 1e6) {
      return `$${(volume / 1e6).toFixed(2)}M`;
    } else if (volume >= 1e3) {
      return `$${(volume / 1e3).toFixed(2)}K`;
    }
    return `$${volume.toLocaleString()}`;
  };

  if (isLoading) {
    return (
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-700 rounded mb-4"></div>
          <div className="space-y-3">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="h-12 bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-900">
            <tr>
              <th 
                className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-800 transition-colors"
                onClick={() => handleSort('id')}
              >
                <div className="flex items-center space-x-1">
                  <span>Rank</span>
                  {sortConfig.key === 'id' && (
                    <span className="text-blue-400">
                      {sortConfig.direction === 'asc' ? '↑' : '↓'}
                    </span>
                  )}
                </div>
              </th>
              <th 
                className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-800 transition-colors"
                onClick={() => handleSort('name')}
              >
                <div className="flex items-center space-x-1">
                  <span>Name</span>
                  {sortConfig.key === 'name' && (
                    <span className="text-blue-400">
                      {sortConfig.direction === 'asc' ? '↑' : '↓'}
                    </span>
                  )}
                </div>
              </th>
              <th 
                className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-800 transition-colors"
                onClick={() => handleSort('price')}
              >
                <div className="flex items-center space-x-1">
                  <span>Price</span>
                  {sortConfig.key === 'price' && (
                    <span className="text-blue-400">
                      {sortConfig.direction === 'asc' ? '↑' : '↓'}
                    </span>
                  )}
                </div>
              </th>
              <th 
                className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-800 transition-colors"
                onClick={() => handleSort('change24h')}
              >
                <div className="flex items-center space-x-1">
                  <span>24h Change</span>
                  {sortConfig.key === 'change24h' && (
                    <span className="text-blue-400">
                      {sortConfig.direction === 'asc' ? '↑' : '↓'}
                    </span>
                  )}
                </div>
              </th>
              <th 
                className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-800 transition-colors"
                onClick={() => handleSort('marketCap')}
              >
                <div className="flex items-center space-x-1">
                  <span>Market Cap</span>
                  {sortConfig.key === 'marketCap' && (
                    <span className="text-blue-400">
                      {sortConfig.direction === 'asc' ? '↑' : '↓'}
                    </span>
                  )}
                </div>
              </th>
              <th 
                className="px-6 py-4 text-left text-xs font-medium text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-800 transition-colors"
                onClick={() => handleSort('volume')}
              >
                <div className="flex items-center space-x-1">
                  <span>24h Volume</span>
                  {sortConfig.key === 'volume' && (
                    <span className="text-blue-400">
                      {sortConfig.direction === 'asc' ? '↑' : '↓'}
                    </span>
                  )}
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="bg-gray-800 divide-y divide-gray-700">
            {sortedData.map((crypto) => (
              <tr key={crypto.id} className="hover:bg-gray-750 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                  {crypto.cmc_rank || crypto.id}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div>
                      <div className="text-sm font-medium text-white">{crypto.name}</div>
                      <div className="text-sm text-gray-400">{crypto.symbol}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-white font-medium">
                  {formatPrice(crypto.quote.USD.price)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span className={`font-medium ${
                    crypto.quote.USD.percent_change_24h >= 0 
                      ? 'text-green-400' 
                      : 'text-red-400'
                  }`}>
                    {crypto.quote.USD.percent_change_24h >= 0 ? '+' : ''}
                    {crypto.quote.USD.percent_change_24h.toFixed(2)}%
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                  {formatMarketCap(crypto.quote.USD.market_cap)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                  {formatVolume(crypto.quote.USD.volume_24h)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {sortedData.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400">No cryptocurrency data available</div>
        </div>
      )}
    </div>
  );
} 