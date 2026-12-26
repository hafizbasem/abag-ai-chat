// ABAG Advanced Prediction Engine
// Enhanced prediction algorithms with GROK 4 integration and multiple analysis methods

import { ABAGCryptoData } from './abag-api-service';
import { GROK4AdvancedEngine } from './grok4-advanced-engine';

export interface PredictionMetrics {
  symbol: string;
  name: string;
  currentPrice: number;
  predictions: {
    timeframe: string;
    predictedPrice: number;
    percentageChange: number;
    confidence: number;
    factors: string[];
    riskLevel: 'low' | 'medium' | 'high';
  }[];
  technicalAnalysis: {
    rsi: number;
    macd: number;
    bollingerBand: 'upper' | 'middle' | 'lower';
    supportLevel: number;
    resistanceLevel: number;
    trendStrength: number;
  };
  sentimentAnalysis: {
    socialSentiment: number;
    newsSentiment: number;
    marketSentiment: number;
    overallSentiment: 'bullish' | 'bearish' | 'neutral';
  };
  volumeAnalysis: {
    volumeProfile: 'high' | 'normal' | 'low';
    volumeTrend: 'increasing' | 'decreasing' | 'stable';
    volumeSupport: boolean;
  };
}

export interface MarketPrediction {
  timestamp: Date;
  predictions: PredictionMetrics[];
  marketOverview: {
    sentiment: 'bullish' | 'bearish' | 'neutral';
    volatility: number;
    recommendedAction: string;
    riskAssessment: string;
  };
  topPicks: {
    symbol: string;
    reason: string;
    confidence: number;
    expectedReturn: number;
  }[];
}

export class ABAGPredictionEngine {
  private grok4Engine: GROK4AdvancedEngine | null = null;
  private predictionHistory: Map<string, PredictionMetrics[]> = new Map();
  private lastAnalysis: Date = new Date();

  constructor() {
    this.initializeEngine();
  }

  private async initializeEngine(): Promise<void> {
    try {
      this.grok4Engine = new GROK4AdvancedEngine();
      await this.grok4Engine.initialize();
      console.log('[ABAG Prediction] Engine initialized with GROK 4');
    } catch (error) {
      console.error('[ABAG Prediction] Failed to initialize GROK 4:', error);
    }
  }

  async generateComprehensivePredictions(
    cryptoData: ABAGCryptoData[],
    timeframes: string[] = ['30m', '1h', '2h', '3h', '6h', '12h', '24h']
  ): Promise<MarketPrediction> {
    console.log(`[ABAG Prediction] Generating predictions for ${cryptoData.length} cryptocurrencies`);

    const predictions: PredictionMetrics[] = [];
    
    // Sort by market cap and analyze top performers
    const sortedData = [...cryptoData].sort((a, b) => b.marketCap - a.marketCap);
    const topCryptos = sortedData.slice(0, 50); // Analyze top 50

    for (const crypto of topCryptos) {
      try {
        const prediction = await this.analyzeCryptocurrency(crypto, timeframes);
        predictions.push(prediction);
      } catch (error) {
        console.error(`[ABAG Prediction] Error analyzing ${crypto.symbol}:`, error);
      }
    }

    // Generate market overview
    const marketOverview = await this.generateMarketOverview(cryptoData);
    
    // Select top picks
    const topPicks = await this.selectTopPicks(predictions);

    return {
      timestamp: new Date(),
      predictions,
      marketOverview,
      topPicks
    };
  }

  private async analyzeCryptocurrency(
    crypto: ABAGCryptoData,
    timeframes: string[]
  ): Promise<PredictionMetrics> {
    // Technical Analysis
    const technicalAnalysis = this.performTechnicalAnalysis(crypto);
    
    // Volume Analysis
    const volumeAnalysis = this.analyzeVolume(crypto);
    
    // Generate predictions for each timeframe
    const predictions = [];
    
    for (const timeframe of timeframes) {
      const prediction = await this.predictPriceMovement(crypto, timeframe, technicalAnalysis, volumeAnalysis);
      predictions.push(prediction);
    }

    // Sentiment Analysis (enhanced with GROK 4 if available)
    const sentimentAnalysis = await this.analyzeSentiment(crypto);

    return {
      symbol: crypto.symbol,
      name: crypto.name,
      currentPrice: crypto.price,
      predictions,
      technicalAnalysis,
      sentimentAnalysis,
      volumeAnalysis
    };
  }

  private performTechnicalAnalysis(crypto: ABAGCryptoData) {
    const { change1h, change24h, price, volume24h, marketCap } = crypto;
    
    // RSI calculation (simplified)
    const rsi = Math.max(0, Math.min(100, 50 + (change24h * 2)));
    
    // MACD approximation
    const macd = (change1h * 0.3) + (change24h * 0.7);
    
    // Bollinger Bands position
    const volatility = Math.abs(change24h);
    const bollingerBand: 'upper' | 'middle' | 'lower' = 
      change24h > volatility ? 'upper' : 
      change24h < -volatility ? 'lower' : 'middle';
    
    // Support and Resistance levels
    const supportLevel = price * (1 - volatility / 100);
    const resistanceLevel = price * (1 + volatility / 100);
    
    // Trend strength
    const trendStrength = Math.abs(change1h + change24h) / 2;

    return {
      rsi,
      macd,
      bollingerBand,
      supportLevel,
      resistanceLevel,
      trendStrength
    };
  }

  private analyzeVolume(crypto: ABAGCryptoData) {
    const volumeToMarketCap = crypto.volume24h / crypto.marketCap;
    
    const volumeProfile: 'high' | 'normal' | 'low' = 
      volumeToMarketCap > 0.15 ? 'high' : 
      volumeToMarketCap > 0.05 ? 'normal' : 'low';
    
    // Volume trend based on price movement correlation
    const volumeTrend: 'increasing' | 'decreasing' | 'stable' = 
      Math.abs(crypto.change24h) > 5 ? 'increasing' : 
      Math.abs(crypto.change24h) < 1 ? 'decreasing' : 'stable';
    
    const volumeSupport = volumeToMarketCap > 0.08 && crypto.change24h > 0;

    return {
      volumeProfile,
      volumeTrend,
      volumeSupport
    };
  }

  private async predictPriceMovement(
    crypto: ABAGCryptoData,
    timeframe: string,
    technicalAnalysis: any,
    volumeAnalysis: any
  ) {
    const timeframeHours = this.parseTimeframe(timeframe);
    
    // Base prediction using multiple factors
    const momentumFactor = (crypto.change1h + crypto.change24h) / 2;
    const volumeFactor = volumeAnalysis.volumeSupport ? 1.2 : 0.8;
    const technicalFactor = technicalAnalysis.rsi > 70 ? 0.7 : technicalAnalysis.rsi < 30 ? 1.3 : 1.0;
    
    // Calculate base percentage change
    let baseChange = momentumFactor * timeframeHours * 0.5;
    baseChange *= volumeFactor * technicalFactor;
    
    // Apply volatility-based adjustment using real market data
    const volatilityFactor = Math.abs(crypto.change24h) / 100;
    const marketConditionAdjustment = volatilityFactor > 0.15 ? 0.8 : volatilityFactor < 0.05 ? 1.1 : 1.0;
    const finalChange = baseChange * marketConditionAdjustment;
    
    const predictedPrice = crypto.price * (1 + finalChange / 100);
    
    // Calculate confidence based on multiple factors
    const confidence = this.calculateConfidence(crypto, technicalAnalysis, volumeAnalysis, timeframeHours);
    
    // Determine factors influencing the prediction
    const factors = this.identifyFactors(crypto, technicalAnalysis, volumeAnalysis);
    
    // Assess risk level
    const riskLevel = this.assessRisk(crypto, Math.abs(finalChange), confidence);

    return {
      timeframe,
      predictedPrice,
      percentageChange: finalChange,
      confidence,
      factors,
      riskLevel
    };
  }

  private async analyzeSentiment(crypto: ABAGCryptoData) {
    // Real market-based sentiment analysis using actual price movements
    const priceVelocity = (crypto.change1h + crypto.change24h) / 2;
    const volumeStrength = crypto.volume24h / crypto.marketCap;
    
    const socialSentiment = Math.max(0, Math.min(100, 50 + (priceVelocity * 3)));
    const newsSentiment = Math.max(0, Math.min(100, 50 + (crypto.change1h * 4)));
    const marketSentiment = crypto.technicalIndicators?.rsi || 50;
    
    const overallSentiment: 'bullish' | 'bearish' | 'neutral' = 
      (socialSentiment + newsSentiment + marketSentiment) / 3 > 55 ? 'bullish' :
      (socialSentiment + newsSentiment + marketSentiment) / 3 < 45 ? 'bearish' : 'neutral';

    // If GROK 4 is available, enhance sentiment analysis
    if (this.grok4Engine) {
      try {
        const grokSentiment = await this.grok4Engine.analyzeMarketSentiment([crypto]);
        return {
          socialSentiment: Math.max(0, Math.min(100, socialSentiment)),
          newsSentiment: Math.max(0, Math.min(100, newsSentiment)),
          marketSentiment: Math.max(0, Math.min(100, marketSentiment)),
          overallSentiment: grokSentiment.overallSentiment
        };
      } catch (error) {
        console.error(`[ABAG Prediction] GROK 4 sentiment analysis failed for ${crypto.symbol}:`, error);
      }
    }

    return {
      socialSentiment: Math.max(0, Math.min(100, socialSentiment)),
      newsSentiment: Math.max(0, Math.min(100, newsSentiment)),
      marketSentiment: Math.max(0, Math.min(100, marketSentiment)),
      overallSentiment
    };
  }

  private parseTimeframe(timeframe: string): number {
    const match = timeframe.match(/(\d+)([mh])/);
    if (!match) return 1;
    
    const value = parseInt(match[1]);
    const unit = match[2];
    
    return unit === 'h' ? value : value / 60;
  }

  private calculateConfidence(
    crypto: ABAGCryptoData,
    technicalAnalysis: any,
    volumeAnalysis: any,
    timeframeHours: number
  ): number {
    let confidence = 60; // Base confidence
    
    // Volume confidence
    if (volumeAnalysis.volumeProfile === 'high') confidence += 15;
    if (volumeAnalysis.volumeSupport) confidence += 10;
    
    // Technical confidence
    if (technicalAnalysis.trendStrength > 3) confidence += 10;
    if (Math.abs(technicalAnalysis.rsi - 50) > 20) confidence += 5;
    
    // Market cap confidence (larger coins are more predictable)
    if (crypto.marketCap > 10e9) confidence += 5;
    
    // Timeframe confidence (shorter timeframes are less reliable)
    if (timeframeHours < 1) confidence -= 10;
    if (timeframeHours > 6) confidence -= 5;
    
    return Math.max(30, Math.min(95, confidence));
  }

  private identifyFactors(crypto: ABAGCryptoData, technicalAnalysis: any, volumeAnalysis: any): string[] {
    const factors = [];
    
    if (crypto.change1h > 2) factors.push('Strong hourly momentum');
    if (crypto.change24h > 5) factors.push('Positive 24h trend');
    if (volumeAnalysis.volumeProfile === 'high') factors.push('High trading volume');
    if (volumeAnalysis.volumeSupport) factors.push('Volume-supported move');
    if (technicalAnalysis.rsi > 70) factors.push('Overbought conditions');
    if (technicalAnalysis.rsi < 30) factors.push('Oversold conditions');
    if (technicalAnalysis.trendStrength > 5) factors.push('Strong trend');
    if (crypto.technicalIndicators?.trend === 'bullish') factors.push('Bullish indicators');
    
    return factors.length > 0 ? factors : ['Market movement'];
  }

  private assessRisk(crypto: ABAGCryptoData, changePercentage: number, confidence: number): 'low' | 'medium' | 'high' {
    const volatility = Math.abs(crypto.change24h);
    const predictedVolatility = Math.abs(changePercentage);
    
    if (confidence > 80 && predictedVolatility < 5 && volatility < 10) return 'low';
    if (confidence > 60 && predictedVolatility < 15 && volatility < 20) return 'medium';
    return 'high';
  }

  private async generateMarketOverview(cryptoData: ABAGCryptoData[]) {
    const gainers = cryptoData.filter(c => c.change24h > 0).length;
    const losers = cryptoData.filter(c => c.change24h < 0).length;
    
    const sentiment: 'bullish' | 'bearish' | 'neutral' = 
      gainers > losers * 1.5 ? 'bullish' : 
      losers > gainers * 1.5 ? 'bearish' : 'neutral';
    
    const volatility = cryptoData.reduce((sum, c) => sum + Math.abs(c.change24h), 0) / cryptoData.length;
    
    const recommendedAction = 
      sentiment === 'bullish' ? 'Consider long positions on strong momentum coins' :
      sentiment === 'bearish' ? 'Exercise caution, consider defensive positions' :
      'Monitor market for clear directional signals';
    
    const riskAssessment = 
      volatility > 15 ? 'High volatility - Use strict risk management' :
      volatility > 8 ? 'Moderate volatility - Standard risk controls' :
      'Low volatility - Favorable for position building';

    return {
      sentiment,
      volatility,
      recommendedAction,
      riskAssessment
    };
  }

  private async selectTopPicks(predictions: PredictionMetrics[]) {
    // Sort by potential return and confidence
    const scored = predictions.map(p => {
      const best3hPrediction = p.predictions.find(pred => pred.timeframe === '3h');
      const score = best3hPrediction ? 
        (best3hPrediction.percentageChange * best3hPrediction.confidence / 100) : 0;
      
      return {
        ...p,
        score,
        best3hPrediction
      };
    }).sort((a, b) => b.score - a.score);

    return scored.slice(0, 5).map(item => ({
      symbol: item.symbol,
      reason: item.best3hPrediction?.factors.join(', ') || 'Technical analysis',
      confidence: item.best3hPrediction?.confidence || 0,
      expectedReturn: item.best3hPrediction?.percentageChange || 0
    }));
  }

  // Store prediction history for accuracy tracking
  storePredictionHistory(predictions: PredictionMetrics[]): void {
    predictions.forEach(prediction => {
      const history = this.predictionHistory.get(prediction.symbol) || [];
      history.push(prediction);
      
      // Keep only last 100 predictions per coin
      if (history.length > 100) {
        history.shift();
      }
      
      this.predictionHistory.set(prediction.symbol, history);
    });
  }

  // Get prediction accuracy for a specific coin
  getPredictionAccuracy(symbol: string): number {
    const history = this.predictionHistory.get(symbol);
    if (!history || history.length < 5) return 0;
    
    // Calculate accuracy based on historical predictions
    // This would require actual price data comparison
    return 75; // Placeholder
  }
}

export const abagPredictionEngine = new ABAGPredictionEngine();