'use client';

import React, { useState, useRef } from 'react';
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
import { getBinanceCryptos } from '@/constants/abag-cryptocurrencies';
import { GROK4AdvancedEngine } from '@/services/grok4-advanced-engine';
import '@/styles/abag-analysis.css';

interface ABAGAnalysisPanelProps {
  cryptoData: ABAGCryptoData[];
}

interface AnalysisResult {
  coin: ABAGCryptoData;
  analysis: {
    trend: 'bullish' | 'bearish' | 'neutral';
    score: number;
    signals: string[];
    news?: string[];
  };
  prediction: {
    rise3h: number;
    confidence: number;
  };
}

export default function ABAGAnalysisPanel({ cryptoData }: ABAGAnalysisPanelProps) {
  const [numberOfCoins, setNumberOfCoins] = useState(50);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedCoins, setSelectedCoins] = useState<ABAGCryptoData[]>([]);
  const [analysisResults, setAnalysisResults] = useState<AnalysisResult[]>([]);
  const [topPicks, setTopPicks] = useState<AnalysisResult[]>([]);
  const grok4Engine = useRef<GROK4AdvancedEngine | null>(null);
  const [grokInitialized, setGrokInitialized] = useState(false);

  const startAnalysis = async () => {
    setIsAnalyzing(true);
    setCurrentStep(1);
    setAnalysisResults([]);
    setTopPicks([]);

    try {
      // Initialize GROK 4 if not already done
      if (!grok4Engine.current) {
        setCurrentStep(0);
        grok4Engine.current = new GROK4AdvancedEngine();
        await grok4Engine.current.initialize();
        setGrokInitialized(true);
      }

      // Step 1: Gather Binance-supported coins
      setCurrentStep(1);
      const binanceCoins = getBinanceCryptos();
      const availableCoins = cryptoData.filter(crypto => 
        binanceCoins.some(bc => bc.symbol === crypto.symbol)
      );

      // Step 2: Select top N coins by market cap
      setCurrentStep(2);
      const sortedCoins = [...availableCoins]
        .sort((a, b) => b.marketCap - a.marketCap)
        .slice(0, numberOfCoins);
      
      setSelectedCoins(sortedCoins);

      // Step 3: Analyze with GROK 4 in batches
      setCurrentStep(3);
      const batchSize = 10;
      const results: AnalysisResult[] = [];
      
      for (let i = 0; i < sortedCoins.length; i += batchSize) {
        const batch = sortedCoins.slice(i, i + batchSize);
        
        // Use GROK 4 for analysis
        const batchResults = await analyzeWithGrok4(batch);
        results.push(...batchResults);
        setAnalysisResults([...results]);
        
        // Update progress
        console.log(`[ABAG Analysis] Processed ${results.length}/${sortedCoins.length} coins`);
      }

      // Step 4: Get GROK 4 recommendations for top picks
      setCurrentStep(4);
      const topPerformers = await selectTopPicksWithGrok4(results);
      
      setTopPicks(topPerformers);
      setCurrentStep(5);
      
    } catch (error) {
      console.error('[ABAG Analysis] Error during analysis:', error);
      // Fallback to basic analysis
      await fallbackAnalysis();
    } finally {
      setIsAnalyzing(false);
    }
  };

  const analyzeWithGrok4 = async (batch: ABAGCryptoData[]): Promise<AnalysisResult[]> => {
    if (!grok4Engine.current) {
      return analyzeBatch(batch); // Fallback
    }

    const results: AnalysisResult[] = [];

    for (const coin of batch) {
      try {
        // Ask GROK 4 to analyze this specific coin
        const query = `Analyze ${coin.name} (${coin.symbol}) for potential price movement in the next 3 hours. 
        Current data: Price $${coin.price}, 1h change: ${coin.change1h}%, 24h change: ${coin.change24h}%, 
        Market cap: $${(coin.marketCap / 1e9).toFixed(2)}B, Volume: $${(coin.volume24h / 1e9).toFixed(2)}B.
        
        Provide:
        1. Trend analysis (bullish/bearish/neutral)
        2. Key signals and factors
        3. Predicted percentage rise/fall in next 3 hours
        4. Confidence level (0-100%)
        5. Reasoning for the prediction`;

        const response = await grok4Engine.current.processQuery(query, [coin], {
          analysisType: 'prediction',
          depth: 'detailed',
          includeReasoning: true
        });

        // Parse GROK 4 response
        const analysis = parseGrok4Analysis(response.response, coin);
        results.push({
          coin,
          analysis: analysis.analysis,
          prediction: analysis.prediction
        });

      } catch (error) {
        console.error(`[GROK4] Error analyzing ${coin.symbol}:`, error);
        // Fallback to basic analysis for this coin
        const fallbackResult = await analyzeBatch([coin]);
        results.push(...fallbackResult);
      }
    }

    return results;
  };

  const selectTopPicksWithGrok4 = async (results: AnalysisResult[]): Promise<AnalysisResult[]> => {
    if (!grok4Engine.current) {
      return results
        .sort((a, b) => b.prediction.confidence - a.prediction.confidence)
        .slice(0, 5);
    }

    try {
      // Ask GROK 4 to select the best coins
      const topCandidates = results
        .sort((a, b) => b.prediction.confidence - a.prediction.confidence)
        .slice(0, 10);

      const coinList = topCandidates.map(r => 
        `${r.coin.symbol}: ${r.prediction.rise3h.toFixed(2)}% predicted rise, ${r.prediction.confidence}% confidence`
      ).join('\n');

      const query = `From these analyzed cryptocurrencies, select the TOP 3 most likely to rise in the next 3 hours. 
      Consider confidence levels, predicted rises, and market conditions:

      ${coinList}

      Rank them 1-3 with detailed reasoning for each selection.`;

      const response = await grok4Engine.current.processQuery(query, cryptoData, {
        analysisType: 'analysis',
        depth: 'comprehensive'
      });

      // Extract top picks from GROK 4 response
      const grokPicks = extractTopPicksFromResponse(response.response, topCandidates);
      return grokPicks.length > 0 ? grokPicks : topCandidates.slice(0, 5);

    } catch (error) {
      console.error('[GROK4] Error selecting top picks:', error);
      return results
        .sort((a, b) => b.prediction.confidence - a.prediction.confidence)
        .slice(0, 5);
    }
  };

  const fallbackAnalysis = async () => {
    console.log('[ABAG Analysis] Using fallback analysis method');
    const binanceCoins = getBinanceCryptos();
    const availableCoins = cryptoData.filter(crypto => 
      binanceCoins.some(bc => bc.symbol === crypto.symbol)
    );

    const sortedCoins = [...availableCoins]
      .sort((a, b) => b.marketCap - a.marketCap)
      .slice(0, numberOfCoins);
    
    setSelectedCoins(sortedCoins);

    const results = await analyzeBatch(sortedCoins);
    setAnalysisResults(results);

    const topPerformers = results
      .sort((a, b) => b.prediction.confidence - a.prediction.confidence)
      .slice(0, 5);
    
    setTopPicks(topPerformers);
  };

  const analyzeBatch = async (batch: ABAGCryptoData[]): Promise<AnalysisResult[]> => {
    return batch.map(coin => {
      // Perform analysis (simplified for demo)
      const momentum = coin.change1h > 0 && coin.change24h > 0;
      const volumeStrength = coin.volume24h / coin.marketCap;
      const trend = coin.change24h > 2 ? 'bullish' : 
                   coin.change24h < -2 ? 'bearish' : 'neutral';
      
      const signals = [];
      if (momentum) signals.push('Positive momentum');
      if (volumeStrength > 0.1) signals.push('High volume');
      if (coin.change1h > 1) signals.push('Strong hourly gain');
      // Calculate trend based on multiple timeframes
      const shortTermTrend = coin.change1h > 0 && coin.change30m > 0;
      if (shortTermTrend) signals.push('Bullish short-term trend');
      
      const score = 
        (momentum ? 30 : 0) +
        (volumeStrength > 0.1 ? 20 : 0) +
        (coin.change1h > 1 ? 25 : 0) +
        (trend === 'bullish' ? 25 : 0);
      
      const confidence = Math.min(95, 60 + score / 2);
      const rise3h = coin.change1h * 3 * 0.7; // Based on real hourly trend only
      
      return {
        coin,
        analysis: {
          trend: trend as 'bullish' | 'bearish' | 'neutral',
          score,
          signals,
          news: ['Recent partnership announced', 'Trading volume surge']
        },
        prediction: {
          rise3h,
          confidence
        }
      };
    });
  };

  const parseGrok4Analysis = (response: string, coin: ABAGCryptoData) => {
    // Extract trend
    const trendMatch = response.toLowerCase().match(/(bullish|bearish|neutral)/);
    const trend = trendMatch ? trendMatch[1] as 'bullish' | 'bearish' | 'neutral' : 'neutral';

    // Extract confidence
    const confidenceMatch = response.match(/confidence.*?(\d+)%/i);
    const confidence = confidenceMatch ? parseInt(confidenceMatch[1]) : 75;

    // Extract predicted rise
    const riseMatch = response.match(/(\+|-)?\s*(\d+(?:\.\d+)?)%/);
    const rise3h = riseMatch ? parseFloat(riseMatch[2]) * (riseMatch[1] === '-' ? -1 : 1) : 2.5;

    // Extract signals from response
    const signals = [];
    if (response.toLowerCase().includes('momentum')) signals.push('Strong momentum');
    if (response.toLowerCase().includes('volume')) signals.push('Volume analysis');
    if (response.toLowerCase().includes('trend')) signals.push('Trend following');
    if (response.toLowerCase().includes('support')) signals.push('Technical support');
    if (response.toLowerCase().includes('breakout')) signals.push('Breakout pattern');

    // Calculate score based on extracted data
    const score = Math.min(100, confidence + (trend === 'bullish' ? 20 : trend === 'neutral' ? 10 : 0));

    return {
      analysis: {
        trend,
        score,
        signals: signals.length > 0 ? signals : ['GROK 4 analysis'],
        news: ['Real-time analysis by GROK 4']
      },
      prediction: {
        rise3h,
        confidence
      }
    };
  };

  const extractTopPicksFromResponse = (response: string, candidates: AnalysisResult[]): AnalysisResult[] => {
    const picks: AnalysisResult[] = [];
    
    // Look for coin symbols mentioned in the response
    candidates.forEach(candidate => {
      if (response.toLowerCase().includes(candidate.coin.symbol.toLowerCase())) {
        picks.push(candidate);
      }
    });

    // If we found specific mentions, return them, otherwise return top by confidence
    if (picks.length >= 3) {
      return picks.slice(0, 5);
    } else {
      return candidates.slice(0, 5);
    }
  };

  const getStepDescription = () => {
    switch (currentStep) {
      case 0: return 'Initializing GROK 4 Advanced Engine...';
      case 1: return 'Gathering Binance-supported cryptocurrencies...';
      case 2: return `Selected top ${selectedCoins.length} coins by market cap`;
      case 3: return `Analyzing with GROK 4... (${analysisResults.length}/${selectedCoins.length})`;
      case 4: return 'GROK 4 selecting top performers...';
      case 5: return 'Analysis complete!';
      default: return grokInitialized ? 'GROK 4 Ready - Click Start Analysis' : 'Ready to analyze';
    }
  };

  return (
    <div className="abag-analysis-panel">
      <div className="analysis-header">
        <h2>Advanced Market Analysis</h2>
        <p>Powered by GROK 4 AI - Analyze top cryptocurrencies and predict potential risers</p>
        {grokInitialized && (
          <div className="grok-status">
            <span className="status-indicator active" />
            <span>GROK 4 Connected</span>
          </div>
        )}
      </div>

      <div className="analysis-controls">
        <div className="control-group">
          <label>Number of coins to analyze:</label>
          <input
            type="number"
            min="10"
            max="100"
            value={numberOfCoins}
            onChange={(e) => setNumberOfCoins(parseInt(e.target.value) || 50)}
            disabled={isAnalyzing}
          />
        </div>
        <button
          onClick={startAnalysis}
          disabled={isAnalyzing}
          className="start-analysis-btn"
        >
          {isAnalyzing ? 'GROK 4 Analyzing...' : 'Start GROK 4 Analysis'}
        </button>
      </div>

      {(isAnalyzing || analysisResults.length > 0) && (
        <div className="analysis-progress">
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${(currentStep / 5) * 100}%` }}
            />
          </div>
          <p className="progress-text">{getStepDescription()}</p>
        </div>
      )}

      {selectedCoins.length > 0 && (
        <div className="selected-coins-section">
          <h3>Selected Coins ({selectedCoins.length})</h3>
          <div className="selected-coins-list">
            {selectedCoins.map(coin => (
              <span key={coin.id} className="coin-tag">{coin.symbol}</span>
            ))}
          </div>
        </div>
      )}

      {analysisResults.length > 0 && (
        <div className="analysis-results-section">
          <h3>Detailed Analysis Results</h3>
          <div className="analysis-table-container">
            <table className="analysis-table">
              <thead>
                <tr>
                  <th>Coin</th>
                  <th>Current Price</th>
                  <th>1h Change</th>
                  <th>24h Change</th>
                  <th>Trend</th>
                  <th>Score</th>
                  <th>Signals</th>
                  <th>3h Prediction</th>
                  <th>Confidence</th>
                </tr>
              </thead>
              <tbody>
                {analysisResults.map((result) => (
                  <tr key={result.coin.id}>
                    <td className="coin-symbol">{result.coin.symbol}</td>
                    <td>${result.coin.price < 1 ? result.coin.price.toFixed(4) : result.coin.price.toFixed(2)}</td>
                    <td className={result.coin.change1h >= 0 ? 'positive' : 'negative'}>
                      {result.coin.change1h >= 0 ? '+' : ''}{result.coin.change1h.toFixed(2)}%
                    </td>
                    <td className={result.coin.change24h >= 0 ? 'positive' : 'negative'}>
                      {result.coin.change24h >= 0 ? '+' : ''}{result.coin.change24h.toFixed(2)}%
                    </td>
                    <td className={`trend-${result.analysis.trend}`}>
                      {result.analysis.trend}
                    </td>
                    <td>{result.analysis.score}</td>
                    <td className="signals">{result.analysis.signals.join(', ')}</td>
                    <td className="positive">+{result.prediction.rise3h.toFixed(2)}%</td>
                    <td>{result.prediction.confidence}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {topPicks.length > 0 && (
        <div className="top-picks-section">
          <h3>🎯 Top 5 Predicted Risers (Next 3 Hours)</h3>
          <div className="top-picks-grid">
            {topPicks.map((pick, index) => (
              <div key={pick.coin.id} className="top-pick-card">
                <div className="pick-rank">#{index + 1}</div>
                <div className="pick-header">
                  <h4>{pick.coin.symbol}</h4>
                  <span className="pick-name">{pick.coin.name}</span>
                </div>
                <div className="pick-stats">
                  <div className="stat">
                    <label>Expected Rise:</label>
                    <span className="positive">+{pick.prediction.rise3h.toFixed(2)}%</span>
                  </div>
                  <div className="stat">
                    <label>Confidence:</label>
                    <span>{pick.prediction.confidence}%</span>
                  </div>
                </div>
                <div className="pick-reasons">
                  <h5>Why this coin?</h5>
                  <ul>
                    {pick.analysis.signals.map((signal, idx) => (
                      <li key={idx}>{signal}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
} 