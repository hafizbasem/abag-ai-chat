'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
// Define crypto data interface (compatible with the unified dashboard data)
interface ABAGCryptoData {
  id: number;
  symbol: string;
  name: string;
  price: number;
  change30m: number;
  change1h: number;
  change2h: number;
  change3h: number;
  change24h: number;
  marketCap: number;
  volume24h: number;
  rank: number;
  lastUpdate: string;
  source: string;
}

interface MarketAnalysis {
  totalMarketCap: number;
  totalVolume: number;
  dominance: Record<string, number>;
  sentiment: 'bullish' | 'bearish' | 'neutral';
  topGainers1h?: ABAGCryptoData[];
  topLosers1h?: ABAGCryptoData[];
  topGainers30m?: ABAGCryptoData[];
  topLosers30m?: ABAGCryptoData[];
  topGainers2h?: ABAGCryptoData[];
  topLosers2h?: ABAGCryptoData[];
  topGainers3h?: ABAGCryptoData[];
  topLosers3h?: ABAGCryptoData[];
  topGainers24h?: ABAGCryptoData[];
  topLosers24h?: ABAGCryptoData[];
}
import { abagNotificationService, NotificationAlert } from '@/services/abag-notification-service';
import ABAGGrok4Chat from './ABAGGrok4Chat';
import ABAGAnalysisPanel from './ABAGAnalysisPanel';
import '@/styles/abag-dashboard.css';

export default function ABAGDashboard() {
  const [cryptoData, setCryptoData] = useState<ABAGCryptoData[]>([]);
  const [marketAnalysis, setMarketAnalysis] = useState<MarketAnalysis | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [activeView, setActiveView] = useState<'overview' | 'analysis' | 'chat'>('overview');
  const [selectedCoins, setSelectedCoins] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<NotificationAlert[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    const updateData = async () => {
      try {
        // Fetch data from the unified API endpoint
        const response = await fetch('/api/real-crypto-data', {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' }
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data) {
            const data = result.data;
            setCryptoData(data);
            
            // Generate market analysis from the data
            const totalMarketCap = data.reduce((sum: number, crypto: any) => sum + crypto.marketCap, 0);
            const totalVolume = data.reduce((sum: number, crypto: any) => sum + crypto.volume24h, 0);
            const gainers = data.filter((crypto: any) => crypto.change24h > 0).length;
            const losers = data.filter((crypto: any) => crypto.change24h < 0).length;
            
            const analysis: MarketAnalysis = {
              totalMarketCap,
              totalVolume,
              dominance: {
                BTC: ((data.find((c: any) => c.symbol === 'BTC')?.marketCap || 0) / totalMarketCap) * 100
              },
              sentiment: gainers > losers * 1.5 ? 'bullish' : losers > gainers * 1.5 ? 'bearish' : 'neutral',
              topGainers1h: data
                .filter((crypto: any) => crypto.change1h > 0)
                .sort((a: any, b: any) => b.change1h - a.change1h)
                .slice(0, 10),
              topLosers1h: data
                .filter((crypto: any) => crypto.change1h < 0)
                .sort((a: any, b: any) => a.change1h - b.change1h)
                .slice(0, 10),
              topGainers30m: data
                .filter((crypto: any) => crypto.change30m > 0)
                .sort((a: any, b: any) => b.change30m - a.change30m)
                .slice(0, 10),
              topLosers30m: data
                .filter((crypto: any) => crypto.change30m < 0)
                .sort((a: any, b: any) => a.change30m - b.change30m)
                .slice(0, 10),
              topGainers2h: data
                .filter((crypto: any) => crypto.change2h > 0)
                .sort((a: any, b: any) => b.change2h - a.change2h)
                .slice(0, 10),
              topLosers2h: data
                .filter((crypto: any) => crypto.change2h < 0)
                .sort((a: any, b: any) => a.change2h - b.change2h)
                .slice(0, 10),
              topGainers3h: data
                .filter((crypto: any) => crypto.change3h > 0)
                .sort((a: any, b: any) => b.change3h - a.change3h)
                .slice(0, 10),
              topLosers3h: data
                .filter((crypto: any) => crypto.change3h < 0)
                .sort((a: any, b: any) => a.change3h - b.change3h)
                .slice(0, 10),
              topGainers24h: data
                .filter((crypto: any) => crypto.change24h > 0)
                .sort((a: any, b: any) => b.change24h - a.change24h)
                .slice(0, 10),
              topLosers24h: data
                .filter((crypto: any) => crypto.change24h < 0)
                .sort((a: any, b: any) => a.change24h - b.change24h)
                .slice(0, 10)
            };
            
            setMarketAnalysis(analysis);
            setLastUpdate(new Date());
            
            // Process notifications for significant market changes
            if (data.length > 0) {
              abagNotificationService.processMarketData(data);
              setNotifications(abagNotificationService.getAlerts());
            }
          }
        }
      } catch (error) {
        console.error('[ABAG] Error updating data:', error);
      }
    };

    updateData();
    const interval = setInterval(updateData, 1000); // Update UI every second

    // Subscribe to new notifications
    const unsubscribeNotifications = abagNotificationService.onAlert((alert) => {
      setNotifications(prev => [alert, ...prev.slice(0, 49)]); // Keep last 50 notifications
    });

    return () => {
      clearInterval(interval);
      unsubscribeNotifications();
    };
  }, []);

  // Memoized formatting functions for better performance
  const formatPrice = useCallback((price: number): string => {
    if (price < 0.01) return price.toFixed(6);
    if (price < 1) return price.toFixed(4);
    if (price < 100) return price.toFixed(3);
    return price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }, []);

  const formatChange = useCallback((change: number): string => {
    return `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`;
  }, []);

  // Memoized filtered and sorted data
  const displayedCryptoData = useMemo(() => {
    return cryptoData
      .filter(crypto => crypto.price > 0 && crypto.marketCap > 0)
      .sort((a, b) => (b.rank || 999) - (a.rank || 999))
      .slice(0, 100); // Limit to top 100 for performance
  }, [cryptoData]);

  // Memoized market statistics
  const marketStats = useMemo(() => {
    if (!marketAnalysis || !cryptoData.length) return null;
    
    return {
      totalMarketCap: marketAnalysis.totalMarketCap,
      sentiment: marketAnalysis.sentiment,
      volatility: 0.1, // Calculate this from price volatility later
      activeCoins: cryptoData.length,
      gainersCount: cryptoData.filter(c => c.change24h > 0).length,
      losersCount: cryptoData.filter(c => c.change24h < 0).length
    };
  }, [marketAnalysis, cryptoData]);

  return (
    <div className="abag-dashboard">
      {/* Header */}
      <header className="abag-header">
        <div className="abag-title">
          <h1>ABAG</h1>
          <span className="abag-subtitle">AL BLACK ARAKANIAN GUY - Advanced Blockchain Analytics Gateway</span>
        </div>
        <div className="abag-status">
          <span className="status-indicator active" />
          <span>Live Data</span>
          <span className="update-time">Updated: {lastUpdate.toLocaleTimeString()}</span>
          <button 
            className="notification-btn"
            onClick={() => setShowNotifications(!showNotifications)}
            title="View Notifications"
          >
            🔔 {notifications.filter(n => !n.read).length > 0 && (
              <span className="notification-badge">{notifications.filter(n => !n.read).length}</span>
            )}
          </button>
        </div>
      </header>

      {/* Navigation */}
      <nav className="abag-nav">
        <button 
          className={`nav-button ${activeView === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveView('overview')}
        >
          Market Overview
        </button>
        <button 
          className={`nav-button ${activeView === 'analysis' ? 'active' : ''}`}
          onClick={() => setActiveView('analysis')}
        >
          Analysis Center
        </button>
        <button 
          className={`nav-button ${activeView === 'chat' ? 'active' : ''}`}
          onClick={() => setActiveView('chat')}
        >
          Grok 4 Assistant
        </button>
      </nav>

      {/* Notifications Panel */}
      {showNotifications && (
        <div className="notifications-panel">
          <div className="notifications-header">
            <h3>Market Alerts</h3>
            <button onClick={() => abagNotificationService.markAllAsRead()}>Mark All Read</button>
          </div>
          <div className="notifications-list">
            {notifications.slice(0, 10).map((notification) => (
              <div 
                key={notification.id} 
                className={`notification-item ${notification.read ? 'read' : 'unread'} severity-${notification.severity}`}
                onClick={() => abagNotificationService.markAsRead(notification.id)}
              >
                <div className="notification-title">{notification.title}</div>
                <div className="notification-message">{notification.message}</div>
                <div className="notification-time">{notification.timestamp.toLocaleTimeString()}</div>
              </div>
            ))}
            {notifications.length === 0 && (
              <div className="no-notifications">No alerts yet</div>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="abag-main">
        {activeView === 'overview' && (
          <div className="overview-container">
            {/* Market Performance Overview */}
            <section className="data-section">
              <h2>Market Performance Overview</h2>
              {marketStats && (
                <div className="market-stats-grid">
                  <div className="market-stat-card">
                    <h4>Total Market Cap</h4>
                    <p className="stat-value">${(marketStats.totalMarketCap / 1e12).toFixed(2)}T</p>
                    <p className="stat-subtitle">Real-time global crypto market</p>
                  </div>
                  <div className="market-stat-card">
                    <h4>Market Sentiment</h4>
                    <p className={`stat-value sentiment-${marketStats.sentiment}`}>
                      {marketStats.sentiment.toUpperCase()}
                    </p>
                    <p className="stat-subtitle">
                      {marketStats.gainersCount} gainers, {marketStats.losersCount} losers
                    </p>
                  </div>
                  <div className="market-stat-card">
                    <h4>Volatility Index</h4>
                    <p className="stat-value">{marketStats.volatility.toFixed(1)}%</p>
                    <p className="stat-subtitle">Average price volatility</p>
                  </div>
                  <div className="market-stat-card">
                    <h4>Active Coins</h4>
                    <p className="stat-value">{marketStats.activeCoins}</p>
                    <p className="stat-subtitle">Tracked cryptocurrencies</p>
                  </div>
                </div>
              )}
            </section>

            {/* Live Prices Table */}
            <section className="data-section">
              <h2>Live Cryptocurrency Prices</h2>
              <div className="table-container">
                <table className="crypto-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Symbol</th>
                      <th>Name</th>
                      <th>Price (USD)</th>
                      <th>30m %</th>
                      <th>1h %</th>
                      <th>2h %</th>
                      <th>3h %</th>
                      <th>24h %</th>
                      <th>Market Cap</th>
                      <th>Volume 24h</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedCryptoData.map((crypto) => (
                      <tr key={crypto.id}>
                        <td>{crypto.rank || '-'}</td>
                        <td className="symbol">{crypto.symbol}</td>
                        <td>{crypto.name}</td>
                        <td className="price">${formatPrice(crypto.price)}</td>
                        <td className={crypto.change30m && crypto.change30m >= 0 ? 'positive' : 'negative'}>
                          {crypto.change30m ? formatChange(crypto.change30m) : '-'}
                        </td>
                        <td className={crypto.change1h >= 0 ? 'positive' : 'negative'}>
                          {formatChange(crypto.change1h)}
                        </td>
                        <td className={crypto.change2h && crypto.change2h >= 0 ? 'positive' : 'negative'}>
                          {crypto.change2h ? formatChange(crypto.change2h) : '-'}
                        </td>
                        <td className={crypto.change3h && crypto.change3h >= 0 ? 'positive' : 'negative'}>
                          {crypto.change3h ? formatChange(crypto.change3h) : '-'}
                        </td>
                        <td className={crypto.change24h >= 0 ? 'positive' : 'negative'}>
                          {formatChange(crypto.change24h)}
                        </td>
                        <td>${(crypto.marketCap / 1e9).toFixed(2)}B</td>
                        <td>${(crypto.volume24h / 1e9).toFixed(2)}B</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Market Movers */}
            {marketAnalysis && (
              <>
                <div className="movers-grid">
                  {/* Top Gainers 1h */}
                  <section className="data-section compact">
                    <h3>Top 10 Gainers (1 Hour)</h3>
                    <div className="movers-list">
                      {marketAnalysis.topGainers1h?.map((crypto, idx) => (
                        <div key={crypto.id} className="mover-item gain">
                          <span className="rank">#{idx + 1}</span>
                          <span className="symbol">{crypto.symbol}</span>
                          <span className="change">{formatChange(crypto.change1h)}</span>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Top Losers 1h */}
                  <section className="data-section compact">
                    <h3>Top 10 Losers (1 Hour)</h3>
                    <div className="movers-list">
                      {marketAnalysis.topLosers1h?.map((crypto, idx) => (
                        <div key={crypto.id} className="mover-item loss">
                          <span className="rank">#{idx + 1}</span>
                          <span className="symbol">{crypto.symbol}</span>
                          <span className="change">{formatChange(crypto.change1h)}</span>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Top Gainers 30m */}
                  <section className="data-section compact">
                    <h3>Top 10 Gainers (30 Minutes)</h3>
                    <div className="movers-list">
                      {marketAnalysis.topGainers30m?.map((crypto, idx) => (
                        <div key={crypto.id} className="mover-item gain">
                          <span className="rank">#{idx + 1}</span>
                          <span className="symbol">{crypto.symbol}</span>
                          <span className="change">{crypto.change30m ? formatChange(crypto.change30m) : 'N/A'}</span>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Top Losers 30m */}
                  <section className="data-section compact">
                    <h3>Top 10 Losers (30 Minutes)</h3>
                    <div className="movers-list">
                      {marketAnalysis.topLosers30m?.map((crypto, idx) => (
                        <div key={crypto.id} className="mover-item loss">
                          <span className="rank">#{idx + 1}</span>
                          <span className="symbol">{crypto.symbol}</span>
                          <span className="change">{crypto.change30m ? formatChange(crypto.change30m) : 'N/A'}</span>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Top Gainers 2h */}
                  <section className="data-section compact">
                    <h3>Top 10 Gainers (2 Hours)</h3>
                    <div className="movers-list">
                      {marketAnalysis.topGainers2h?.map((crypto, idx) => (
                        <div key={crypto.id} className="mover-item gain">
                          <span className="rank">#{idx + 1}</span>
                          <span className="symbol">{crypto.symbol}</span>
                          <span className="change">{formatChange(crypto.change2h || 0)}</span>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Top Losers 2h */}
                  <section className="data-section compact">
                    <h3>Top 10 Losers (2 Hours)</h3>
                    <div className="movers-list">
                      {marketAnalysis.topLosers2h?.map((crypto, idx) => (
                        <div key={crypto.id} className="mover-item loss">
                          <span className="rank">#{idx + 1}</span>
                          <span className="symbol">{crypto.symbol}</span>
                          <span className="change">{formatChange(crypto.change2h || 0)}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                {/* Predictions Tables */}
                <div className="predictions-grid">
                  {/* 1 Hour Predictions */}
                  <section className="data-section">
                    <h3>Predicted Risers - Next 1 Hour</h3>
                    <table className="predictions-table">
                      <thead>
                        <tr>
                          <th>Coin</th>
                          <th>Expected Rise</th>
                          <th>Confidence</th>
                          <th>Reasons</th>
                        </tr>
                      </thead>
                      <tbody>
                        {marketAnalysis.predictions1h.map((pred) => (
                          <tr key={pred.crypto.id}>
                            <td>{pred.crypto.symbol}</td>
                            <td className="positive">+{pred.expectedRise.toFixed(2)}%</td>
                            <td>{pred.confidence}%</td>
                            <td className="reasons">{pred.reasons.join(', ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </section>

                  {/* 2 Hour Predictions */}
                  <section className="data-section">
                    <h3>Predicted Risers - Next 2 Hours</h3>
                    <table className="predictions-table">
                      <thead>
                        <tr>
                          <th>Coin</th>
                          <th>Expected Rise</th>
                          <th>Confidence</th>
                          <th>Reasons</th>
                        </tr>
                      </thead>
                      <tbody>
                        {marketAnalysis.predictions2h.map((pred) => (
                          <tr key={pred.crypto.id}>
                            <td>{pred.crypto.symbol}</td>
                            <td className="positive">+{pred.expectedRise.toFixed(2)}%</td>
                            <td>{pred.confidence}%</td>
                            <td className="reasons">{pred.reasons.join(', ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </section>

                  {/* 3 Hour Predictions */}
                  <section className="data-section">
                    <h3>Predicted Risers - Next 3 Hours</h3>
                    <table className="predictions-table">
                      <thead>
                        <tr>
                          <th>Coin</th>
                          <th>Expected Rise</th>
                          <th>Confidence</th>
                          <th>Reasons</th>
                        </tr>
                      </thead>
                      <tbody>
                        {marketAnalysis.predictions3h.map((pred) => (
                          <tr key={pred.crypto.id}>
                            <td>{pred.crypto.symbol}</td>
                            <td className="positive">+{pred.expectedRise.toFixed(2)}%</td>
                            <td>{pred.confidence}%</td>
                            <td className="reasons">{pred.reasons.join(', ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </section>
                </div>
              </>
            )}
          </div>
        )}

        {activeView === 'analysis' && (
          <ABAGAnalysisPanel cryptoData={cryptoData} />
        )}

        {activeView === 'chat' && (
          <ABAGGrok4Chat cryptoData={cryptoData} />
        )}
      </main>

      {/* Footer */}
      <footer className="abag-footer">
        <p>ABAG System • Real-time data from CoinMarketCap & CoinGecko APIs</p>
        <p className="footer-info">
          Tracking {cryptoData.length} cryptocurrencies • Live updates every 30 seconds
        </p>
      </footer>
    </div>
  );
} 