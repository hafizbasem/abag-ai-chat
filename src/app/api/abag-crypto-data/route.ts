import { NextResponse } from 'next/server';
import { getCMCIds } from '@/constants/abag-cryptocurrencies';

// ABAG API Configuration
const CMC_API_KEY = '54eae4fb-b861-413e-8c2e-924012ccbf7d';
const CMC_BASE_URL = 'https://pro-api.coinmarketcap.com/v1';

export async function GET() {
  try {
    const ids = getCMCIds();
    
    // Fetch from CoinMarketCap with the provided API key
    const response = await fetch(
      `${CMC_BASE_URL}/cryptocurrency/quotes/latest?id=${ids}&convert=USD`,
      {
        headers: {
          'X-CMC_PRO_API_KEY': CMC_API_KEY,
          'Accept': 'application/json',
          'Accept-Encoding': 'deflate, gzip',
          'Cache-Control': 'no-cache'
        },
        cache: 'no-store'
      }
    );

    if (!response.ok) {
      console.error('CMC API Error:', response.status, response.statusText);
      throw new Error('Failed to fetch from CoinMarketCap');
    }

    const data = await response.json();
    
    return NextResponse.json({
      success: true,
      data: data.data,
      status: data.status,
      source: 'CoinMarketCap',
      timestamp: new Date().toISOString()
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
        'Surrogate-Control': 'no-store'
      }
    });
    
  } catch (error) {
    console.error('ABAG API Error:', error);
    
    // Return error response
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch cryptocurrency data',
      message: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
} 