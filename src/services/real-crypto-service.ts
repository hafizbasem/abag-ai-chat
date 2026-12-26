// REAL CRYPTOCURRENCY SERVICE - ZERO FAKE DATA
// Built from scratch to eliminate all mock/fake data sources

export interface RealCryptoData {
  symbol: string;
  name: string;
  price: number;
  change1h: number;
  change24h: number;
  marketCap: number;
  volume24h: number;
  rank: number;
  lastUpdate: Date;
}

class RealCryptoService {
  private cache: Map<string, RealCryptoData> = new Map();
  private lastFetch: Date | null = null;
  private readonly CMC_API_KEY = '54eae4fb-b861-413e-8c2e-924012ccbf7d';
  
  constructor() {
    console.log('[REAL CRYPTO] Service initialized - ZERO fake data');
    this.fetchRealData();
    // Update every 30 seconds
    setInterval(() => this.fetchRealData(), 30000);
  }

  private async fetchRealData(): Promise<void> {
    try {
      console.log('[REAL CRYPTO] Fetching fresh data from CoinMarketCap...');
      
      // Top 20 cryptocurrencies IDs for CoinMarketCap
      const cryptoIds = '1,2,52,825,1839,5426,3408,74,1958,2010,512,1975,1831,4642,5805,3077,11840,6636,8916,3635';
      
      const response = await fetch(
        `https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?id=${cryptoIds}&convert=USD`,
        {
          headers: {
            'X-CMC_PRO_API_KEY': this.CMC_API_KEY,
            'Accept': 'application/json'
          }
        }
      );

      if (!response.ok) {
        throw new Error(`CoinMarketCap API failed: ${response.status}`);
      }

      const data = await response.json();
      console.log('[REAL CRYPTO] API Response status:', data.status);

      // Clear cache and populate with REAL data only
      this.cache.clear();
      
      Object.values(data.data).forEach((crypto: any) => {
        const realData: RealCryptoData = {
          symbol: crypto.symbol,
          name: crypto.name,
          price: crypto.quote.USD.price,
          change1h: crypto.quote.USD.percent_change_1h || 0,
          change24h: crypto.quote.USD.percent_change_24h || 0,
          marketCap: crypto.quote.USD.market_cap || 0,
          volume24h: crypto.quote.USD.volume_24h || 0,
          rank: crypto.cmc_rank || 999,
          lastUpdate: new Date()
        };
        
        this.cache.set(crypto.symbol, realData);
        console.log(`[REAL CRYPTO] Cached ${crypto.symbol}: $${crypto.quote.USD.price.toFixed(2)} (REAL DATA)`);
      });

      this.lastFetch = new Date();
      console.log(`[REAL CRYPTO] Successfully cached ${this.cache.size} real cryptocurrencies`);
      
    } catch (error) {
      console.error('[REAL CRYPTO] Error fetching real data:', error);
    }
  }

  getAllRealData(): RealCryptoData[] {
    const data = Array.from(this.cache.values()).sort((a, b) => a.rank - b.rank);
    console.log(`[REAL CRYPTO] Returning ${data.length} real cryptocurrencies`);
    return data;
  }

  getRealCrypto(symbol: string): RealCryptoData | null {
    return this.cache.get(symbol.toUpperCase()) || null;
  }

  getLastUpdateTime(): Date | null {
    return this.lastFetch;
  }

  getCacheSize(): number {
    return this.cache.size;
  }
}

// Export singleton instance
export const realCryptoService = new RealCryptoService();