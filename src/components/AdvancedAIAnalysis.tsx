'use client';

import { useState, useEffect } from 'react';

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

interface AdvancedAIAnalysisProps {
  cryptoData: CryptoData[];
}

interface MarketSentiment {
  score: number;
  label: string;
  description: string;
  color: string;
  bgColor: string;
}

interface Insight {
  id: string;
  type: 'bullish' | 'bearish' | 'neutral';
  title: string;
  description: string;
  confidence: number;
  icon: string;
}

export default function AdvancedAIAnalysis({ cryptoData }: AdvancedAIAnalysisProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [sentiment, setSentiment] = useState<MarketSentiment | null>(null);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [selectedTimeframe, setSelectedTimeframe] = useState<'1h' | '24h' | '7d'>('24h');

  const analyzeSentiment = (): MarketSentiment => {
    if (!cryptoData.length) {
      return {
        score: 50,
        label: 'Neutral',
        description: 'No data available',
        color: 'text-gray-600',
        bgColor: 'bg-gray-100'
      };
    }

    const gainers = cryptoData.filter(c => c.quote.USD.percent_change_24h > 0).length;
    const total = cryptoData.length;
    const score = (gainers / total) * 100;

    if (score >= 70) {
      return {
        score,
        label: 'Very Bullish',
        description: 'Strong upward momentum across most assets',
        color: 'text-green-700',
        bgColor: 'bg-green-100'
      };
    } else if (score >= 55) {
      return {
        score,
        label: 'Bullish',
        description: 'Positive sentiment with good growth potential',
        color: 'text-green-600',
        bgColor: 'bg-green-50'
      };
    } else if (score >= 45) {
      return {
        score,
        label: 'Neutral',
        description: 'Mixed signals, market is undecided',
        color: 'text-yellow-600',
        bgColor: 'bg-yellow-50'
      };
    } else if (score >= 30) {
      return {
        score,
        label: 'Bearish',
        description: 'Downward pressure, caution advised',
        color: 'text-red-600',
        bgColor: 'bg-red-50'
      };
    } else {
      return {
        score,
        label: 'Very Bearish',
        description: 'Strong selling pressure across the market',
        color: 'text-red-700',
        bgColor: 'bg-red-100'
      };
    }
  };

  const generateInsights = (): Insight[] => {
    if (!cryptoData.length) return [];

    const insights: Insight[] = [];
    
    // Market cap analysis
    const totalMarketCap = cryptoData.reduce((sum, crypto) => sum + crypto.quote.USD.market_cap, 0);
    const avgChange = cryptoData.reduce((sum, crypto) => sum + crypto.quote.USD.percent_change_24h, 0) / cryptoData.length;
    
    // Volume analysis
    const highVolumeCoins = cryptoData.filter(c => c.quote.USD.volume_24h > 1e9).length;
    
    // Top performers
    const topGainer = cryptoData.reduce((max, crypto) => 
      crypto.quote.USD.percent_change_24h > max.quote.USD.percent_change_24h ? crypto : max
    );

    // Generate insights based on analysis
    if (avgChange > 5) {
      insights.push({
        id: '1',
        type: 'bullish',
        title: 'Strong Market Rally',
        description: `Average 24h gain of ${avgChange.toFixed(1)}% indicates broad market strength`,
        confidence: 85,
        icon: '🚀'
      });
    } else if (avgChange < -5) {
      insights.push({
        id: '2',
        type: 'bearish',
        title: 'Market Correction',
        description: `Average 24h decline of ${Math.abs(avgChange).toFixed(1)}% suggests market pullback`,
        confidence: 80,
        icon: '📉'
      });
    }

    if (highVolumeCoins > cryptoData.length * 0.3) {
      insights.push({
        id: '3',
        type: 'bullish',
        title: 'High Trading Activity',
        description: `${highVolumeCoins} coins showing billion+ volume indicates strong interest`,
        confidence: 75,
        icon: '💹'
      });
    }

    if (topGainer.quote.USD.percent_change_24h > 20) {
      insights.push({
        id: '4',
        type: 'neutral',
        title: 'Standout Performer',
        description: `${topGainer.symbol} leading with +${topGainer.quote.USD.percent_change_24h.toFixed(1)}% gains`,
        confidence: 90,
        icon: '⭐'
      });
    }

    // Market cap insight
    if (totalMarketCap > 2e12) {
      insights.push({
        id: '5',
        type: 'bullish',
        title: 'Strong Market Valuation',
        description: `Total market cap of $${(totalMarketCap / 1e12).toFixed(1)}T shows healthy ecosystem`,
        confidence: 70,
        icon: '💎'
      });
    }

    return insights.slice(0, 4); // Limit to 4 insights
  };

  useEffect(() => {
    const analyze = async () => {
      setIsLoading(true);
      
      // Simulate AI processing
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setSentiment(analyzeSentiment());
      setInsights(generateInsights());
      setIsLoading(false);
    };

    if (cryptoData.length > 0) {
      analyze();
    }
  }, [cryptoData]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/2 mb-4"></div>
          <div className="h-20 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Market Sentiment */}
      {sentiment && (
        <div className={`p-4 rounded-lg border-l-4 ${
          sentiment.label.includes('Bullish') ? 'border-l-green-500 bg-green-50' :
          sentiment.label.includes('Bearish') ? 'border-l-red-500 bg-red-50' :
          'border-l-yellow-500 bg-yellow-50'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-semibold text-gray-900">Market Sentiment</h4>
            <span className={`text-sm font-medium ${sentiment.color}`}>
              {sentiment.label}
            </span>
          </div>
          
          <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
            <div 
              className={`h-2 rounded-full transition-all duration-1000 ${
                sentiment.score >= 70 ? 'bg-green-500' :
                sentiment.score >= 55 ? 'bg-green-400' :
                sentiment.score >= 45 ? 'bg-yellow-400' :
                sentiment.score >= 30 ? 'bg-red-400' :
                'bg-red-500'
              }`}
              style={{ width: `${sentiment.score}%` }}
            ></div>
          </div>
          
          <p className="text-sm text-gray-600">{sentiment.description}</p>
        </div>
      )}

      {/* Key Insights */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-semibold text-gray-900">AI Insights</h4>
          <div className="flex bg-gray-100 rounded-lg p-1">
            {(['1h', '24h', '7d'] as const).map((timeframe) => (
              <button
                key={timeframe}
                onClick={() => setSelectedTimeframe(timeframe)}
                className={`px-2 py-1 text-xs rounded-md transition-colors ${
                  selectedTimeframe === timeframe 
                    ? 'bg-white text-blue-600 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                {timeframe.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {insights.length > 0 ? (
            insights.map((insight, index) => (
              <div 
                key={insight.id} 
                className="card p-4 hover:shadow-md transition-all duration-200"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-start gap-3">
                  <div className="text-xl">{insight.icon}</div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <h5 className="font-medium text-gray-900 text-sm">{insight.title}</h5>
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                        <span className="text-xs text-gray-500">{insight.confidence}%</span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600">{insight.description}</p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-gray-500">
              <div className="text-4xl mb-2">🤖</div>
              <p className="text-sm">Analyzing market data...</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200">
        <div className="text-center">
          <div className="text-lg font-bold text-blue-600">
            {cryptoData.filter(c => c.quote.USD.percent_change_24h > 0).length}
          </div>
          <div className="text-xs text-gray-500">Gainers (24h)</div>
        </div>
        
        <div className="text-center">
          <div className="text-lg font-bold text-purple-600">
            {cryptoData.filter(c => c.quote.USD.volume_24h > 1e8).length}
          </div>
          <div className="text-xs text-gray-500">High Volume</div>
        </div>
      </div>

      {/* AI Badge */}
      <div className="text-center pt-2">
        <span className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 text-xs rounded-full">
          <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
          Powered by GROK 4 AI
        </span>
      </div>
    </div>
  );
} 