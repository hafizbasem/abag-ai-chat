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

interface EnhancedCryptoTableProps {
  cryptoData: CryptoData[];
  isLoading: boolean;
}

export default function EnhancedCryptoTable({ cryptoData, isLoading }: EnhancedCryptoTableProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [timeframe, setTimeframe] = useState<'1h' | '24h'>('24h');
  const [sortConfig, setSortConfig] = useState<{
    key: keyof CryptoData | string;
    direction: 'asc' | 'desc';
  }>({ key: 'cmc_rank', direction: 'asc' });

  const itemsPerPage = 20;

  const formatPrice = (price: number): string => {
    if (price >= 1) {
      return `$${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } else {
      return `$${price.toFixed(6)}`;
    }
  };

  const formatLargeNumber = (num: number): string => {
    if (num >= 1e12) return `$${(num / 1e12).toFixed(1)}T`;
    if (num >= 1e9) return `$${(num / 1e9).toFixed(1)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(1)}M`;
    return `$${num.toLocaleString()}`;
  };

  const formatPercentage = (percent: number): string => {
    const formatted = percent.toFixed(2);
    return percent >= 0 ? `+${formatted}%` : `${formatted}%`;
  };

  const handleSort = (key: string) => {
    setSortConfig({
      key,
      direction: sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc'
    });
  };

  const getSortValue = (crypto: CryptoData, key: string): number => {
    switch (key) {
      case 'rank': return crypto.cmc_rank || 999;
      case 'name': return 0;
      case 'price': return crypto.quote.USD.price;
      case '1h': return crypto.quote.USD.percent_change_1h;
      case '24h': return crypto.quote.USD.percent_change_24h;
      case '7d': return crypto.quote.USD.percent_change_7d || 0;
      case 'volume': return crypto.quote.USD.volume_24h;
      case 'marketCap': return crypto.quote.USD.market_cap;
      default: return 0;
    }
  };

  const sortedData = [...cryptoData].sort((a, b) => {
    const aValue = getSortValue(a, sortConfig.key as string);
    const bValue = getSortValue(b, sortConfig.key as string);
    
    if (sortConfig.key === 'name') {
      return sortConfig.direction === 'asc' 
        ? a.name.localeCompare(b.name)
        : b.name.localeCompare(a.name);
    }
    
    return sortConfig.direction === 'asc' ? aValue - bValue : bValue - aValue;
  });

  const filteredData = sortedData.filter(crypto =>
    crypto.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    crypto.symbol.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentData = filteredData.slice(startIndex, endIndex);

  const SortIcon = ({ column }: { column: string }) => {
    if (sortConfig.key !== column) {
      return (
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
        </svg>
      );
    }
    
    return sortConfig.direction === 'asc' ? (
      <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
      </svg>
    ) : (
      <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h9m5-4v12m0 0l-4-4m4 4l4-4" />
      </svg>
    );
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="flex items-center space-x-4">
              <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                <div className="h-3 bg-gray-100 rounded w-1/6"></div>
              </div>
              <div className="w-20 h-4 bg-gray-200 rounded"></div>
              <div className="w-16 h-4 bg-gray-200 rounded"></div>
              <div className="w-24 h-4 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <input
                type="text"
                placeholder="Search cryptocurrencies..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="input-modern pl-10"
              />
              <svg className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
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
            
            <span className="text-sm text-gray-500">
              {filteredData.length} of {cryptoData.length} assets
            </span>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="table-modern">
          <thead>
            <tr>
              <th className="cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => handleSort('rank')}>
                <div className="flex items-center gap-2">
                  <span>Rank</span>
                  <SortIcon column="rank" />
                </div>
              </th>
              <th className="cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => handleSort('name')}>
                <div className="flex items-center gap-2">
                  <span>Name</span>
                  <SortIcon column="name" />
                </div>
              </th>
              <th className="cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => handleSort('price')}>
                <div className="flex items-center gap-2">
                  <span>Price</span>
                  <SortIcon column="price" />
                </div>
              </th>
              <th className="cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => handleSort('1h')}>
                <div className="flex items-center gap-2">
                  <span>1h %</span>
                  <SortIcon column="1h" />
                </div>
              </th>
              <th className="cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => handleSort(timeframe)}>
                <div className="flex items-center gap-2">
                  <span>{timeframe.toUpperCase()} %</span>
                  <SortIcon column={timeframe} />
                </div>
              </th>
              {timeframe === '24h' && (
                <th className="cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => handleSort('7d')}>
                  <div className="flex items-center gap-2">
                    <span>7d %</span>
                    <SortIcon column="7d" />
                  </div>
                </th>
              )}
              <th className="cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => handleSort('volume')}>
                <div className="flex items-center gap-2">
                  <span>Volume (24h)</span>
                  <SortIcon column="volume" />
                </div>
              </th>
              <th className="cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => handleSort('marketCap')}>
                <div className="flex items-center gap-2">
                  <span>Market Cap</span>
                  <SortIcon column="marketCap" />
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {currentData.map((crypto) => {
              const change = timeframe === '1h' ? crypto.quote.USD.percent_change_1h : crypto.quote.USD.percent_change_24h;
              return (
                <tr key={crypto.id} className="animate-fade-in">
                  <td className="text-gray-500 font-medium">
                    {crypto.cmc_rank || '-'}
                  </td>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                        {crypto.symbol.slice(0, 2)}
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900">{crypto.name}</div>
                        <div className="text-sm text-gray-500">{crypto.symbol}</div>
                      </div>
                    </div>
                  </td>
                  <td className="font-semibold text-gray-900">
                    {formatPrice(crypto.quote.USD.price)}
                  </td>
                  <td>
                    <span className={`font-semibold ${
                      crypto.quote.USD.percent_change_1h >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {formatPercentage(crypto.quote.USD.percent_change_1h)}
                    </span>
                  </td>
                  <td>
                    <span className={`font-semibold ${
                      change >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {formatPercentage(change)}
                    </span>
                  </td>
                  {timeframe === '24h' && (
                    <td>
                      {crypto.quote.USD.percent_change_7d !== undefined ? (
                        <span className={`font-semibold ${
                          crypto.quote.USD.percent_change_7d >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {formatPercentage(crypto.quote.USD.percent_change_7d)}
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  )}
                  <td className="text-gray-600">
                    {formatLargeNumber(crypto.quote.USD.volume_24h)}
                  </td>
                  <td className="font-semibold text-gray-900">
                    {formatLargeNumber(crypto.quote.USD.market_cap)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200">
          <div className="text-sm text-gray-500">
            Showing {startIndex + 1}-{Math.min(endIndex, filteredData.length)} of {filteredData.length} results
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="btn btn-secondary btn-sm disabled:opacity-50"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Previous
            </button>
            
            <div className="flex items-center gap-1">
              {[...Array(Math.min(5, totalPages))].map((_, i) => {
                const pageNum = i + 1;
                const actualPage = currentPage <= 3 ? pageNum : currentPage - 2 + i;
                
                if (actualPage > totalPages) return null;
                
                return (
                  <button
                    key={actualPage}
                    onClick={() => setCurrentPage(actualPage)}
                    className={`w-10 h-10 text-sm rounded-lg transition-colors ${
                      currentPage === actualPage
                        ? 'bg-blue-500 text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {actualPage}
                  </button>
                );
              })}
            </div>
            
            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="btn btn-secondary btn-sm disabled:opacity-50"
            >
              Next
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
} 