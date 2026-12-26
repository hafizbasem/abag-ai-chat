'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';

// Dynamically import Grok 4 to avoid SSR issues
const GROK4AdvancedChatbot = dynamic(
  () => import('./GROK4AdvancedChatbot'),
  { ssr: false }
);

interface RealCryptoData {
  symbol: string;
  name: string;
  price: number;
  change1h: number;
  change24h: number;
  marketCap: number;
  volume24h: number;
  rank: number;
  lastUpdate: string;
}

export default function RealCryptoDashboard() {
  const [cryptoData, setCryptoData] = useState<RealCryptoData[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'grok4'>('dashboard');

  useEffect(() => {
    fetchRealData();
    // Update every 30 seconds
    const interval = setInterval(fetchRealData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchRealData = async () => {
    try {
      console.log('[REAL DASHBOARD] Fetching real cryptocurrency data...');
      
      const response = await fetch('/api/real-crypto-data', {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache'
        }
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success && result.data) {
        setCryptoData(result.data);
        setLastUpdate(new Date());
        setError(null);
        console.log(`[REAL DASHBOARD] Loaded ${result.data.length} real cryptocurrencies`);
        
        // Log first few to verify real data
        result.data.slice(0, 3).forEach((crypto: RealCryptoData) => {
          console.log(`[REAL DASHBOARD] ${crypto.symbol}: $${crypto.price.toFixed(2)} (REAL)`);
        });
      } else {
        throw new Error('Invalid API response');
      }
    } catch (err) {
      console.error('[REAL DASHBOARD] Error:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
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

  const formatChange = (change: number): string => {
    return `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`;
  };

  const formatMarketCap = (marketCap: number): string => {
    if (marketCap >= 1e12) return `$${(marketCap / 1e12).toFixed(2)}T`;
    if (marketCap >= 1e9) return `$${(marketCap / 1e9).toFixed(2)}B`;
    if (marketCap >= 1e6) return `$${(marketCap / 1e6).toFixed(2)}M`;
    return `$${marketCap.toFixed(0)}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold mb-2">Loading Real Cryptocurrency Data</h2>
          <p className="text-gray-400">Fetching live prices from CoinMarketCap...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold mb-2 text-red-400">Error Loading Data</h2>
          <p className="text-gray-400 mb-4">{error}</p>
          <button 
            onClick={fetchRealData}
            className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-lg font-semibold"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white">
      {/* Header */}
      <header className="bg-black/50 backdrop-blur-sm border-b border-gray-800 p-6">
        <div className="container mx-auto">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                ABAG - REAL CRYPTO DASHBOARD
              </h1>
              <p className="text-gray-400 mt-1">100% Real Data • Powered by Grok 4 AI</p>
            </div>
            <div className="text-right">
              <div className="flex items-center space-x-2 text-green-400">
                <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                <span className="font-semibold">LIVE DATA</span>
              </div>
              <p className="text-sm text-gray-400">
                Last Update: {lastUpdate.toLocaleTimeString()}
              </p>
            </div>
          </div>
          
          {/* Tab Navigation */}
          <div className="mt-6 flex space-x-1">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
              }`}
            >
              📊 Live Prices
            </button>
            <button
              onClick={() => setActiveTab('grok4')}
              className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                activeTab === 'grok4'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
              }`}
            >
              🧠 Grok 4 AI
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto p-6">
        {activeTab === 'dashboard' ? (
          <>
            <div className="mb-6">
              <h2 className="text-2xl font-bold mb-2">Live Cryptocurrency Prices</h2>
              <p className="text-gray-400">Real-time data from CoinMarketCap • {cryptoData.length} cryptocurrencies</p>
            </div>

            {/* Cryptocurrency Table */}
            <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-900/50">
                    <tr>
                      <th className="text-left p-4 font-semibold text-gray-300">Rank</th>
                      <th className="text-left p-4 font-semibold text-gray-300">Symbol</th>
                      <th className="text-left p-4 font-semibold text-gray-300">Name</th>
                      <th className="text-right p-4 font-semibold text-gray-300">Price (USD)</th>
                      <th className="text-right p-4 font-semibold text-gray-300">1h %</th>
                      <th className="text-right p-4 font-semibold text-gray-300">24h %</th>
                      <th className="text-right p-4 font-semibold text-gray-300">Market Cap</th>
                      <th className="text-right p-4 font-semibold text-gray-300">Volume 24h</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cryptoData.map((crypto, index) => (
                      <tr 
                        key={crypto.symbol} 
                        className="border-t border-gray-700 hover:bg-gray-800/30 transition-colors"
                      >
                        <td className="p-4 text-gray-400 font-mono">{crypto.rank}</td>
                        <td className="p-4">
                          <span className="font-bold text-white">{crypto.symbol}</span>
                        </td>
                        <td className="p-4 text-gray-300">{crypto.name}</td>
                        <td className="p-4 text-right font-mono text-white font-semibold">
                          {formatPrice(crypto.price)}
                        </td>
                        <td className={`p-4 text-right font-mono font-semibold ${
                          crypto.change1h >= 0 ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {formatChange(crypto.change1h)}
                        </td>
                        <td className={`p-4 text-right font-mono font-semibold ${
                          crypto.change24h >= 0 ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {formatChange(crypto.change24h)}
                        </td>
                        <td className="p-4 text-right font-mono text-gray-300">
                          {formatMarketCap(crypto.marketCap)}
                        </td>
                        <td className="p-4 text-right font-mono text-gray-300">
                          {formatMarketCap(crypto.volume24h)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="mb-6">
              <h2 className="text-2xl font-bold mb-2">Grok 4 AI Assistant</h2>
              <p className="text-gray-400">Advanced AI-powered cryptocurrency analysis and predictions</p>
            </div>

            {/* Grok 4 Chatbot */}
            <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700 overflow-hidden h-[700px]">
              <GROK4AdvancedChatbot />
            </div>
          </>
        )}

        {/* Footer */}
        <div className="mt-8 text-center text-gray-400 text-sm">
          <p>Data source: CoinMarketCap API • AI powered by Grok 4 • Updated every 30 seconds</p>
          <p className="mt-1">ABAG Dashboard: 100% real cryptocurrency data with advanced AI analysis</p>
        </div>
      </main>
    </div>
  );
}