// GROK 4 Prediction Engine
// Advanced cryptocurrency price prediction with multi-factor analysis

import { GROK4AdvancedEngine } from './grok4-advanced-engine';

export interface PredictionResult {
  symbol: string;
  currentPrice: number;
  predictions: {
    timeframe: string;
    price: number;
    confidence: number;
    reasoning: string[];
    indicators: Record<string, any>;
  }[];
  marketAnalysis: {
    trend: 'bullish' | 'bearish' | 'neutral';
    volatility: number;
    support: number[];
    resistance: number[];
    volume: number;
  };
}

export class GROK4PredictionEngine {
  private engine: GROK4AdvancedEngine;
  private historicalData: Map<string, any[]> = new Map();

  constructor(engine: GROK4AdvancedEngine) {
    this.engine = engine;
  }

  async predictPrice(
    symbol: string, 
    timeframes: string[] = ['3h', '6h', '24h'],
    cryptoData?: any[]
  ): Promise<PredictionResult> {
    // Get crypto data from context or engine
    const marketContext = this.engine.getMarketContext();
    const dataSource = cryptoData || marketContext?.cryptoData || [];
    
    const crypto = dataSource.find((c: any) => c.symbol === symbol);
    
    if (!crypto) {
      throw new Error(`Cryptocurrency ${symbol} not found`);
    }

    const currentPrice = crypto.price || crypto.quote?.USD?.price || 0;
    const marketAnalysis = this.analyzeMarket(crypto);
    
    const predictions = await Promise.all(
      timeframes.map(tf => this.generatePrediction(crypto, tf, marketAnalysis))
    );

    return {
      symbol,
      currentPrice,
      predictions,
      marketAnalysis
    };
  }

  private analyzeMarket(crypto: any): PredictionResult['marketAnalysis'] {
    // Handle both CMC format and simplified format
    const price = crypto.price || crypto.quote?.USD?.price || 0;
    const change24h = crypto.change24h || crypto.quote?.USD?.percent_change_24h || 0;
    const volume = crypto.volume24h || crypto.quote?.USD?.volume_24h || 0;
    
    // Calculate support and resistance levels
    const volatility = Math.abs(change24h) / 100;
    
    const support = [
      price * 0.95,
      price * 0.90,
      price * 0.85
    ];
    
    const resistance = [
      price * 1.05,
      price * 1.10,
      price * 1.15
    ];
    
    const trend = change24h > 5 ? 'bullish' : 
                  change24h < -5 ? 'bearish' : 'neutral';

    return {
      trend,
      volatility,
      support,
      resistance,
      volume
    };
  }

  private async generatePrediction(
    crypto: any,
    timeframe: string,
    marketAnalysis: PredictionResult['marketAnalysis']
  ) {
    const currentPrice = crypto.price || crypto.quote?.USD?.price || 0;
    const change24h = crypto.change24h || crypto.quote?.USD?.percent_change_24h || 0;
    const volume = crypto.volume24h || crypto.quote?.USD?.volume_24h || 0;
    const marketCap = crypto.marketCap || crypto.quote?.USD?.market_cap || 0;
    
    // Calculate technical indicators
    const indicators = this.calculateIndicators(crypto);
    
    // Generate prediction based on multiple factors
    const timeMultiplier = this.getTimeMultiplier(timeframe);
    const trendFactor = marketAnalysis.trend === 'bullish' ? 1.02 : 
                       marketAnalysis.trend === 'bearish' ? 0.98 : 1;
    
    const volatilityFactor = 1 + (marketAnalysis.volatility * timeMultiplier * 0.1);
    const volumeFactor = volume > marketCap * 0.1 ? 1.01 : 0.99;
    
    const predictedPrice = currentPrice * trendFactor * volatilityFactor * volumeFactor;
    
    // Calculate confidence based on market conditions
    const confidence = this.calculateConfidence(marketAnalysis, indicators);
    
    // Generate reasoning
    const reasoning = this.generateReasoning(
      crypto, 
      marketAnalysis, 
      indicators, 
      predictedPrice
    );

    return {
      timeframe,
      price: predictedPrice,
      confidence,
      reasoning,
      indicators
    };
  }

  private calculateIndicators(crypto: any): Record<string, any> {
    const price = crypto.price || crypto.quote?.USD?.price || 0;
    const change24h = crypto.change24h || crypto.quote?.USD?.percent_change_24h || 0;
    
    return {
      rsi: 50 + (change24h * 2), // Simplified RSI
      macd: change24h > 0 ? 'bullish' : 'bearish',
      movingAverage: price * (1 - change24h / 200),
      bollingerBands: {
        upper: price * 1.02,
        middle: price,
        lower: price * 0.98
      },
      volumeIndicator: 'normal',
      momentum: change24h
    };
  }

  private calculateConfidence(
    marketAnalysis: PredictionResult['marketAnalysis'],
    indicators: Record<string, any>
  ): number {
    let confidence = 70; // Base confidence
    
    // Adjust based on trend strength
    if (marketAnalysis.trend === 'bullish' && indicators.rsi < 70) {
      confidence += 10;
    } else if (marketAnalysis.trend === 'bearish' && indicators.rsi > 30) {
      confidence += 10;
    }
    
    // Adjust based on volatility
    if (marketAnalysis.volatility < 0.05) {
      confidence += 15;
    } else if (marketAnalysis.volatility > 0.15) {
      confidence -= 10;
    }
    
    return Math.min(95, Math.max(40, confidence));
  }

  private generateReasoning(
    crypto: any,
    marketAnalysis: PredictionResult['marketAnalysis'],
    indicators: Record<string, any>,
    predictedPrice: number
  ): string[] {
    const reasons = [];
    const currentPrice = crypto.price || crypto.quote?.USD?.price || 0;
    const change24h = crypto.change24h || crypto.quote?.USD?.percent_change_24h || 0;
    const marketCap = crypto.marketCap || crypto.quote?.USD?.market_cap || 0;
    const priceChange = ((predictedPrice - currentPrice) / currentPrice) * 100;
    
    // Market trend reasoning
    if (marketAnalysis.trend === 'bullish') {
      reasons.push(`🟢 Strong bullish momentum detected with ${change24h.toFixed(2)}% gain in 24h`);
    } else if (marketAnalysis.trend === 'bearish') {
      reasons.push(`🔴 Bearish pressure observed with ${Math.abs(change24h).toFixed(2)}% decline in 24h`);
    } else {
      reasons.push('⚪ Market showing neutral consolidation pattern');
    }
    
    // Volume analysis
    if (marketAnalysis.volume > marketCap * 0.1) {
      reasons.push('📊 High trading volume indicates strong market interest');
    }
    
    // Technical indicators
    if (indicators.rsi > 70) {
      reasons.push('⚠️ RSI indicates overbought conditions, potential correction ahead');
    } else if (indicators.rsi < 30) {
      reasons.push('🎯 RSI shows oversold conditions, bounce potential exists');
    }
    
    // Support/Resistance
    if (currentPrice > marketAnalysis.resistance[0] * 0.98) {
      reasons.push(`🚀 Price approaching resistance at $${marketAnalysis.resistance[0].toFixed(2)}`);
    } else if (currentPrice < marketAnalysis.support[0] * 1.02) {
      reasons.push(`🛡️ Price near support level at $${marketAnalysis.support[0].toFixed(2)}`);
    }
    
    // Price prediction summary
    reasons.push(`📈 Expected price movement: ${priceChange > 0 ? '+' : ''}${priceChange.toFixed(2)}%`);
    
    return reasons;
  }

  private getTimeMultiplier(timeframe: string): number {
    const multipliers: Record<string, number> = {
      '1h': 0.01,
      '3h': 0.03,
      '6h': 0.05,
      '12h': 0.08,
      '24h': 0.12,
      '7d': 0.35,
      '30d': 0.80
    };
    
    return multipliers[timeframe] || 0.1;
  }
} 