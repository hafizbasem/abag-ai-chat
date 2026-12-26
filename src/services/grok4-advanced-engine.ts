// GROK 4 Advanced Engine - Enhanced with Real xAI Integration
// Comprehensive service for leveraging GROK 4's full capabilities with proper xAI API

import { grok4XAIService } from './grok4-xai-service';

// Define crypto data interface compatible with the unified dashboard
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

interface GROK4EngineResponse {
  response: string;
  reasoning: string[];
  confidence: number;
  tokensUsed: number;
  processingTime: number;
}

interface MarketContext {
  cryptoData: ABAGCryptoData[];
  totalMarketCap?: number;
  dominanceBTC?: number;
  marketSentiment?: 'bullish' | 'bearish' | 'neutral';
  topGainers?: ABAGCryptoData[];
  topLosers?: ABAGCryptoData[];
}

interface AnalysisRequest {
  query: string;
  analysisType?: 'prediction' | 'analysis' | 'general' | 'philosophical';
  depth?: 'basic' | 'detailed' | 'comprehensive';
  includeMarketData?: boolean;
  confidence_threshold?: number;
}

export class GROK4AdvancedEngine {
  private isInitialized: boolean = false;
  private marketContext: MarketContext | null = null;
  private lastMarketUpdate: Date = new Date();

  async initialize(): Promise<void> {
    try {
      console.log('[GROK4 Engine] Initializing GROK 4 Advanced Engine...');
      
      // Test xAI API connection
      const connected = await grok4XAIService.testConnection();
      if (!connected) {
        throw new Error('Failed to connect to xAI API');
      }

      this.isInitialized = true;
      console.log('[GROK4 Engine] Successfully initialized with xAI GROK 4 API');
    } catch (error) {
      console.error('[GROK4 Engine] Initialization failed:', error);
      throw error;
    }
  }

  async processQuery(
    query: string, 
    cryptoData?: ABAGCryptoData[],
    options: {
      analysisType?: 'prediction' | 'analysis' | 'general' | 'philosophical';
      depth?: 'basic' | 'detailed' | 'comprehensive';
      includeReasoning?: boolean;
    } = {}
  ): Promise<GROK4EngineResponse> {
    if (!this.isInitialized) {
      throw new Error('GROK4 Engine not initialized. Call initialize() first.');
    }

    try {
      // Update market context if crypto data provided
      if (cryptoData) {
        this.updateMarketContext(cryptoData);
      }

      // Process query with GROK 4
      const response = await grok4XAIService.processQuery(query, {
        cryptoData: this.marketContext?.cryptoData,
        marketAnalysis: this.generateMarketAnalysis(),
        totalCoins: this.marketContext?.cryptoData?.length || 194
      }, {
        useRealTimeData: !!cryptoData,
        analysisDepth: options.depth || 'detailed',
        includeReasoning: options.includeReasoning !== false
      });

      return response;
    } catch (error) {
      console.error('[GROK4 Engine] Query processing failed:', error);
      return this.generateFallbackResponse(query);
    }
  }

  async performAdvancedAnalysis(request: AnalysisRequest): Promise<{
    analysis: string;
    predictions?: any[];
    marketInsights?: string[];
    confidence: number;
    recommendations?: string[];
  }> {
    const response = await this.processQuery(request.query, this.marketContext?.cryptoData, {
      analysisType: request.analysisType,
      depth: request.depth || 'comprehensive',
      includeReasoning: true
    });

    // Extract structured analysis components
    const analysis = response.response;
    const predictions = this.extractPredictions(analysis);
    const marketInsights = this.extractMarketInsights(analysis);
    const recommendations = this.extractRecommendations(analysis);

    return {
      analysis,
      predictions,
      marketInsights,
      confidence: response.confidence,
      recommendations
    };
  }

  async generateCryptoPredictions(
    symbols: string[],
    timeframes: string[] = ['1h', '3h', '6h'],
    cryptoData?: ABAGCryptoData[]
  ): Promise<Array<{
    symbol: string;
    timeframe: string;
    prediction: string;
    confidence: number;
    factors: string[];
  }>> {
    if (!cryptoData) {
      cryptoData = this.marketContext?.cryptoData || [];
    }

    const predictions = [];

    for (const symbol of symbols) {
      const crypto = cryptoData.find(c => c.symbol.toLowerCase() === symbol.toLowerCase());
      if (!crypto) continue;

      for (const timeframe of timeframes) {
        const query = `Predict ${crypto.name} (${crypto.symbol}) price movement over the next ${timeframe}. 
        Current price: $${crypto.price}, 1h change: ${crypto.change1h}%, 24h change: ${crypto.change24h}%.
        Provide detailed reasoning, confidence level, and key factors.`;

        const response = await this.processQuery(query, cryptoData, {
          analysisType: 'prediction',
          depth: 'comprehensive'
        });

        predictions.push({
          symbol: crypto.symbol,
          timeframe,
          prediction: response.response,
          confidence: response.confidence,
          factors: response.reasoning
        });
      }
    }

    return predictions;
  }

  async analyzeMarketSentiment(cryptoData: ABAGCryptoData[]): Promise<{
    overallSentiment: 'bullish' | 'bearish' | 'neutral';
    confidence: number;
    keyFactors: string[];
    analysis: string;
  }> {
    this.updateMarketContext(cryptoData);
    
    const query = `Analyze the current cryptocurrency market sentiment based on the provided real-time data. 
    Consider price movements, volume patterns, and market dynamics across all ${cryptoData.length} tracked cryptocurrencies.
    Provide overall sentiment classification and key supporting factors.`;

    const response = await this.processQuery(query, cryptoData, {
      analysisType: 'analysis',
      depth: 'comprehensive'
    });

    // Extract sentiment from response
    const sentiment = this.extractSentiment(response.response);
    
    return {
      overallSentiment: sentiment,
      confidence: response.confidence,
      keyFactors: response.reasoning,
      analysis: response.response
    };
  }

  private updateMarketContext(cryptoData: ABAGCryptoData[]): void {
    const totalMarketCap = cryptoData.reduce((sum, crypto) => sum + crypto.marketCap, 0);
    const btcData = cryptoData.find(crypto => crypto.symbol === 'BTC');
    const dominanceBTC = btcData ? (btcData.marketCap / totalMarketCap) * 100 : 0;

    // Calculate market sentiment
    const gainers = cryptoData.filter(crypto => crypto.change24h > 0).length;
    const losers = cryptoData.filter(crypto => crypto.change24h < 0).length;
    let marketSentiment: 'bullish' | 'bearish' | 'neutral' = 'neutral';
    
    if (gainers > losers * 1.5) marketSentiment = 'bullish';
    else if (losers > gainers * 1.5) marketSentiment = 'bearish';

    // Get top movers
    const sortedByChange = [...cryptoData].sort((a, b) => b.change24h - a.change24h);
    const topGainers = sortedByChange.slice(0, 10);
    const topLosers = sortedByChange.slice(-10).reverse();

    this.marketContext = {
      cryptoData,
      totalMarketCap,
      dominanceBTC,
      marketSentiment,
      topGainers,
      topLosers
    };

    this.lastMarketUpdate = new Date();
  }

  private generateMarketAnalysis(): any {
    if (!this.marketContext) return null;

    return {
      topGainers1h: this.marketContext.topGainers,
      topLosers1h: this.marketContext.topLosers,
      marketSentiment: this.marketContext.marketSentiment,
      totalMarketCap: this.marketContext.totalMarketCap,
      dominanceBTC: this.marketContext.dominanceBTC,
      lastUpdate: this.lastMarketUpdate.toISOString()
    };
  }

  private extractPredictions(analysis: string): any[] {
    // Extract prediction data from GROK 4 response
    const predictions = [];
    const predictionRegex = /(?:predict|forecast|expect).*?(\d+(?:\.\d+)?%.*?)(?:\.|$)/gi;
    const matches = analysis.match(predictionRegex);
    
    if (matches) {
      matches.forEach((match, index) => {
        predictions.push({
          id: index + 1,
          prediction: match.trim(),
          extracted: true
        });
      });
    }

    return predictions;
  }

  private extractMarketInsights(analysis: string): string[] {
    // Extract key market insights
    const insights = [];
    const insightPatterns = [
      /(?:key insight|important|notable|significant):[^\n.]*/gi,
      /(?:trend|pattern|signal):[^\n.]*/gi,
      /(?:factor|driver|catalyst):[^\n.]*/gi
    ];

    insightPatterns.forEach(pattern => {
      const matches = analysis.match(pattern);
      if (matches) {
        insights.push(...matches.map(m => m.trim()));
      }
    });

    return insights.length > 0 ? insights : ['Market analysis insights extracted'];
  }

  private extractRecommendations(analysis: string): string[] {
    // Extract actionable recommendations
    const recommendations = [];
    const recommendationPatterns = [
      /(?:recommend|suggest|advise|should):[^\n.]*/gi,
      /(?:strategy|approach|consider):[^\n.]*/gi
    ];

    recommendationPatterns.forEach(pattern => {
      const matches = analysis.match(pattern);
      if (matches) {
        recommendations.push(...matches.map(m => m.trim()));
      }
    });

    return recommendations.length > 0 ? recommendations : ['General market monitoring recommended'];
  }

  private extractSentiment(analysis: string): 'bullish' | 'bearish' | 'neutral' {
    const lowerAnalysis = analysis.toLowerCase();
    
    const bullishIndicators = ['bullish', 'positive', 'optimistic', 'upward', 'growth', 'rally'];
    const bearishIndicators = ['bearish', 'negative', 'pessimistic', 'downward', 'decline', 'drop'];
    
    const bullishCount = bullishIndicators.reduce((count, indicator) => 
      count + (lowerAnalysis.match(new RegExp(indicator, 'g')) || []).length, 0);
    const bearishCount = bearishIndicators.reduce((count, indicator) => 
      count + (lowerAnalysis.match(new RegExp(indicator, 'g')) || []).length, 0);

    if (bullishCount > bearishCount * 1.5) return 'bullish';
    if (bearishCount > bullishCount * 1.5) return 'bearish';
    return 'neutral';
  }

  private generateFallbackResponse(query: string): GROK4EngineResponse {
    return {
      response: `I apologize, but I'm experiencing temporary issues with the advanced GROK 4 processing systems. Your query "${query}" has been noted, and I can provide basic assistance. The system is monitoring ${this.marketContext?.cryptoData?.length || 194} cryptocurrencies with real-time data integration. Please try again shortly for full GROK 4 capabilities.`,
      reasoning: ['Fallback response due to processing issues'],
      confidence: 45,
      tokensUsed: 75,
      processingTime: 100
    };
  }

  // Utility methods
  getMarketContext(): MarketContext | null {
    return this.marketContext;
  }

  getLastUpdateTime(): Date {
    return this.lastMarketUpdate;
  }

  isReady(): boolean {
    return this.isInitialized;
  }
}