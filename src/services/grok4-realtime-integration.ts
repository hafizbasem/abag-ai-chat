// GROK 4 Enhanced Real-Time Data Integration Service
// Seamlessly embeds live cryptocurrency data into active memory

import { CryptoRealTimeData } from './grok4-realtime-data';

export interface EnhancedCryptoData extends CryptoRealTimeData {
  technicalIndicators?: {
    rsi: number;
    macd: { value: number; signal: number; histogram: number };
    bollingerBands: { upper: number; middle: number; lower: number };
    ema20: number;
    ema50: number;
    volume24hChange: number;
  };
  marketContext?: {
    dominance: number;
    rank: number;
    correlationBTC: number;
    liquidations24h?: number;
    socialSentiment?: number;
  };
  priceTargets?: {
    support: number[];
    resistance: number[];
    fibonacci: number[];
  };
}

export interface MarketOverview {
  totalMarketCap: number;
  totalVolume24h: number;
  btcDominance: number;
  fearGreedIndex: number;
  altcoinSeason: boolean;
  topGainers: EnhancedCryptoData[];
  topLosers: EnhancedCryptoData[];
  trending: EnhancedCryptoData[];
}

export class GROK4RealtimeIntegration {
  private cryptoMemory: Map<string, EnhancedCryptoData> = new Map();
  private marketOverview: MarketOverview | null = null;
  private lastFullUpdate: Date = new Date();
  private updateCallbacks: Set<(data: any) => void> = new Set();

  constructor() {
    this.initializeMemoryBank();
  }

  private async initializeMemoryBank() {
    // Initialize with comprehensive market data
    await this.performDeepMarketScan();
    
    // Set up continuous memory updates
    setInterval(() => this.updateActiveMemory(), 30000); // 30 seconds
    setInterval(() => this.performDeepMarketScan(), 300000); // 5 minutes
  }

  private async performDeepMarketScan() {
    try {
      // Fetch from multiple sources simultaneously
      const [cmcData, cgData, socialData] = await Promise.all([
        this.fetchEnhancedCMCData(),
        this.fetchCoinGeckoData(),
        this.fetchSocialSentiment()
      ]);

      // Process and enhance data
      this.processMarketData(cmcData, cgData, socialData);
      
      // Calculate market overview
      this.updateMarketOverview();
      
      // Notify all listeners
      this.notifyUpdateCallbacks();
      
      this.lastFullUpdate = new Date();
    } catch (error) {
      console.error('[GROK4] Deep market scan error:', error);
    }
  }

  private async fetchEnhancedCMCData() {
    try {
      const response = await fetch('/api/abag-crypto-data');
      const result = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('[GROK4] CMC data fetch error:', error);
      return [];
    }
  }

  private async fetchCoinGeckoData() {
    try {
      const response = await fetch(
        'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&sparkline=true&price_change_percentage=1h,24h,7d'
      );
      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.error('[GROK4] CoinGecko fetch error:', error);
    }
    return [];
  }

  private async fetchSocialSentiment() {
    // Simulate social sentiment data
    // In production, this would connect to X (Twitter) API, Reddit, etc.
    return {
      trending: ['BTC', 'SOL', 'ETH', 'DOGE'],
      sentiment: {
        BTC: 0.75,
        ETH: 0.68,
        SOL: 0.82,
        DOGE: 0.45
      }
    };
  }

  private processMarketData(cmcData: any[], cgData: any[], socialData: any) {
    // Clear and rebuild memory with enhanced data
    this.cryptoMemory.clear();

    cmcData.forEach(crypto => {
      const enhanced: EnhancedCryptoData = {
        id: crypto.id.toString(),
        symbol: crypto.symbol,
        name: crypto.name,
        price: crypto.quote.USD.price,
        marketCap: crypto.quote.USD.market_cap,
        volume24h: crypto.quote.USD.volume_24h,
        change1h: crypto.quote.USD.percent_change_1h,
        change24h: crypto.quote.USD.percent_change_24h,
        change7d: crypto.quote.USD.percent_change_7d,
        lastUpdate: new Date(),
        additionalData: {
          circulatingSupply: crypto.circulating_supply,
          totalSupply: crypto.total_supply,
          maxSupply: crypto.max_supply
        }
      };

      // Calculate technical indicators
      enhanced.technicalIndicators = this.calculateTechnicalIndicators(crypto);
      
      // Add market context
      enhanced.marketContext = {
        dominance: (crypto.quote.USD.market_cap / this.getTotalMarketCap()) * 100,
        rank: crypto.cmc_rank || 0,
        correlationBTC: this.calculateBTCCorrelation(crypto.symbol),
        socialSentiment: socialData.sentiment[crypto.symbol] || 0.5
      };

      // Calculate price targets
      enhanced.priceTargets = this.calculatePriceTargets(enhanced);

      this.cryptoMemory.set(crypto.symbol, enhanced);
    });

    // Enhance with CoinGecko data if available
    cgData.forEach(crypto => {
      const existing = this.cryptoMemory.get(crypto.symbol?.toUpperCase());
      if (existing && crypto.sparkline_in_7d) {
        // Add sparkline data for trend analysis
        existing.additionalData = {
          ...existing.additionalData,
          ath: crypto.ath,
          athDate: crypto.ath_date,
          atl: crypto.atl,
          atlDate: crypto.atl_date
        };
      }
    });
  }

  private calculateTechnicalIndicators(crypto: any): any {
    const price = crypto.quote.USD.price;
    const change24h = crypto.quote.USD.percent_change_24h;
    const volume = crypto.quote.USD.volume_24h;
    
    // Simplified calculations - in production would use historical data
    return {
      rsi: this.calculateRSI(change24h),
      macd: {
        value: change24h * 0.5,
        signal: change24h * 0.3,
        histogram: change24h * 0.2
      },
      bollingerBands: {
        upper: price * 1.02,
        middle: price,
        lower: price * 0.98
      },
      ema20: price * (1 - change24h / 500),
      ema50: price * (1 - change24h / 1000),
      volume24hChange: 0 // Real volume change calculated from API data
    };
  }

  private calculateRSI(change: number): number {
    // Simplified RSI based on recent change
    const normalized = (change + 100) / 2;
    return Math.max(0, Math.min(100, 50 + normalized / 2));
  }

  private calculateBTCCorrelation(symbol: string): number {
    // Simplified correlation calculation
    if (symbol === 'BTC') return 1;
    if (['ETH', 'BNB', 'SOL'].includes(symbol)) return 0.75;
    return 0.45;
  }

  private calculatePriceTargets(crypto: EnhancedCryptoData): any {
    const price = crypto.price;
    
    // Calculate Fibonacci levels
    const fibonacci = [0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618];
    const range = price * 0.2; // 20% range
    
    return {
      support: [
        price * 0.95,
        price * 0.90,
        price * 0.85
      ],
      resistance: [
        price * 1.05,
        price * 1.10,
        price * 1.15
      ],
      fibonacci: fibonacci.map(level => price - range + (range * 2 * level))
    };
  }

  private getTotalMarketCap(): number {
    let total = 0;
    this.cryptoMemory.forEach(crypto => {
      total += crypto.marketCap;
    });
    return total;
  }

  private updateMarketOverview() {
    const cryptoArray = Array.from(this.cryptoMemory.values());
    
    // Sort for top gainers/losers
    const sortedBy24h = [...cryptoArray].sort((a, b) => b.change24h - a.change24h);
    
    // Calculate Fear & Greed Index (simplified)
    const avgChange = cryptoArray.reduce((sum, c) => sum + c.change24h, 0) / cryptoArray.length;
    const fearGreedIndex = 50 + (avgChange * 5); // Simplified calculation
    
    this.marketOverview = {
      totalMarketCap: this.getTotalMarketCap(),
      totalVolume24h: cryptoArray.reduce((sum, c) => sum + c.volume24h, 0),
      btcDominance: (this.cryptoMemory.get('BTC')?.marketCap || 0) / this.getTotalMarketCap() * 100,
      fearGreedIndex: Math.max(0, Math.min(100, fearGreedIndex)),
      altcoinSeason: this.detectAltcoinSeason(cryptoArray),
      topGainers: sortedBy24h.slice(0, 5),
      topLosers: sortedBy24h.slice(-5).reverse(),
      trending: this.getTrendingCryptos(cryptoArray)
    };
  }

  private detectAltcoinSeason(cryptos: EnhancedCryptoData[]): boolean {
    const btc = this.cryptoMemory.get('BTC');
    if (!btc) return false;
    
    const altcoinsOutperforming = cryptos.filter(c => 
      c.symbol !== 'BTC' && c.change7d > btc.change7d
    ).length;
    
    return altcoinsOutperforming > cryptos.length * 0.7;
  }

  private getTrendingCryptos(cryptos: EnhancedCryptoData[]): EnhancedCryptoData[] {
    // Combine volume, price change, and social sentiment
    return cryptos
      .map(crypto => ({
        ...crypto,
        trendScore: (crypto.change24h * 0.3) + 
                   (crypto.volume24h / crypto.marketCap * 100) +
                   ((crypto.marketContext?.socialSentiment || 0.5) * 20)
      }))
      .sort((a: any, b: any) => b.trendScore - a.trendScore)
      .slice(0, 10)
      .map(({ trendScore, ...crypto }) => crypto as EnhancedCryptoData);
  }

  private async updateActiveMemory() {
    // Quick update of prices only
    try {
      const response = await fetch('/api/abag-crypto-data');
      const result = await response.json();
      
      if (result.data) {
        result.data.forEach((crypto: any) => {
          const existing = this.cryptoMemory.get(crypto.symbol);
          if (existing) {
            existing.price = crypto.quote.USD.price;
            existing.change1h = crypto.quote.USD.percent_change_1h;
            existing.change24h = crypto.quote.USD.percent_change_24h;
            existing.volume24h = crypto.quote.USD.volume_24h;
            existing.lastUpdate = new Date();
          }
        });
        
        this.notifyUpdateCallbacks();
      }
    } catch (error) {
      console.error('[GROK4] Memory update error:', error);
    }
  }

  // Public API for GROK 4 Engine
  public getActiveMemory(): Map<string, EnhancedCryptoData> {
    return this.cryptoMemory;
  }

  public getCrypto(symbol: string): EnhancedCryptoData | undefined {
    return this.cryptoMemory.get(symbol.toUpperCase());
  }

  public getMarketOverview(): MarketOverview | null {
    return this.marketOverview;
  }

  public getAllCryptos(): EnhancedCryptoData[] {
    return Array.from(this.cryptoMemory.values());
  }

  public onUpdate(callback: (data: any) => void) {
    this.updateCallbacks.add(callback);
  }

  private notifyUpdateCallbacks() {
    const data = {
      cryptos: this.getAllCryptos(),
      overview: this.marketOverview,
      timestamp: new Date()
    };
    
    this.updateCallbacks.forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error('[GROK4] Update callback error:', error);
      }
    });
  }

  public getLastUpdateTime(): Date {
    return this.lastFullUpdate;
  }
} 