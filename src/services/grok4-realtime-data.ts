// GROK 4 Real-Time Data Service
// Provides real-time cryptocurrency data integration for GROK 4 AI

interface RealTimeDataConfig {
  updateInterval: number;
  maxRetries: number;
}

interface CryptoDataPoint {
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
  timestamp: string;
}

export class GROK4RealTimeDataService {
  private config: RealTimeDataConfig;
  private updateInterval: NodeJS.Timeout | null = null;
  private lastUpdate: Date | null = null;
  private cryptoData: CryptoDataPoint[] = [];
  private subscribers: Array<(data: CryptoDataPoint[]) => void> = [];

  constructor(config: RealTimeDataConfig) {
    this.config = config;
  }

  async startRealTimeUpdates(): Promise<void> {
    console.log('[GROK4 DATA] Starting real-time cryptocurrency data updates...');
    
    // Initial data fetch
    await this.fetchLatestData();
    
    // Set up periodic updates
    this.updateInterval = setInterval(async () => {
      await this.fetchLatestData();
    }, this.config.updateInterval);
  }

  stopRealTimeUpdates(): void {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
    console.log('[GROK4 DATA] Stopped real-time updates');
  }

  private async fetchLatestData(): Promise<void> {
    try {
      const response = await fetch('/api/real-crypto-data', {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' }
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success && result.data) {
        this.cryptoData = result.data.map((crypto: any) => ({
          symbol: crypto.symbol,
          name: crypto.name,
          price: crypto.price,
          change30m: crypto.change30m || 0,
          change1h: crypto.change1h || 0,
          change2h: crypto.change2h || 0,
          change3h: crypto.change3h || 0,
          change24h: crypto.change24h || 0,
          marketCap: crypto.marketCap || 0,
          volume24h: crypto.volume24h || 0,
          rank: crypto.rank || 999,
          timestamp: new Date().toISOString()
        }));

        this.lastUpdate = new Date();
        this.notifySubscribers();
        
        console.log(`[GROK4 DATA] Updated ${this.cryptoData.length} cryptocurrencies`);
      }
    } catch (error) {
      console.error('[GROK4 DATA] Error fetching data:', error);
    }
  }

  subscribe(callback: (data: CryptoDataPoint[]) => void): void {
    this.subscribers.push(callback);
  }

  unsubscribe(callback: (data: CryptoDataPoint[]) => void): void {
    this.subscribers = this.subscribers.filter(sub => sub !== callback);
  }

  private notifySubscribers(): void {
    this.subscribers.forEach(callback => {
      try {
        callback([...this.cryptoData]);
      } catch (error) {
        console.error('[GROK4 DATA] Subscriber error:', error);
      }
    });
  }

  getCurrentData(): CryptoDataPoint[] {
    return [...this.cryptoData];
  }

  getCoinData(symbol: string): CryptoDataPoint | undefined {
    return this.cryptoData.find(crypto => 
      crypto.symbol.toLowerCase() === symbol.toLowerCase()
    );
  }

  getTopGainers(timeframe: '30m' | '1h' | '2h' | '3h' | '24h', limit: number = 10): CryptoDataPoint[] {
    const changeField = `change${timeframe}` as keyof CryptoDataPoint;
    return this.cryptoData
      .filter(crypto => (crypto[changeField] as number) > 0)
      .sort((a, b) => (b[changeField] as number) - (a[changeField] as number))
      .slice(0, limit);
  }

  getTopLosers(timeframe: '30m' | '1h' | '2h' | '3h' | '24h', limit: number = 10): CryptoDataPoint[] {
    const changeField = `change${timeframe}` as keyof CryptoDataPoint;
    return this.cryptoData
      .filter(crypto => (crypto[changeField] as number) < 0)
      .sort((a, b) => (a[changeField] as number) - (b[changeField] as number))
      .slice(0, limit);
  }

  getMarketOverview(): {
    totalCoins: number;
    totalMarketCap: number;
    totalVolume: number;
    avgChange24h: number;
    dominantCoin: CryptoDataPoint | undefined;
    lastUpdate: Date | null;
  } {
    const totalMarketCap = this.cryptoData.reduce((sum, crypto) => sum + crypto.marketCap, 0);
    const totalVolume = this.cryptoData.reduce((sum, crypto) => sum + crypto.volume24h, 0);
    const avgChange24h = this.cryptoData.reduce((sum, crypto) => sum + crypto.change24h, 0) / this.cryptoData.length;
    const dominantCoin = this.cryptoData.find(crypto => crypto.rank === 1);

    return {
      totalCoins: this.cryptoData.length,
      totalMarketCap,
      totalVolume,
      avgChange24h,
      dominantCoin,
      lastUpdate: this.lastUpdate
    };
  }

  isDataFresh(): boolean {
    if (!this.lastUpdate) return false;
    const now = new Date();
    const timeDiff = now.getTime() - this.lastUpdate.getTime();
    return timeDiff < (this.config.updateInterval * 2); // Consider fresh if within 2x update interval
  }

  getDataAge(): number {
    if (!this.lastUpdate) return Infinity;
    return Date.now() - this.lastUpdate.getTime();
  }
}