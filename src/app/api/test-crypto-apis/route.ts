import { NextResponse } from 'next/server';

export async function GET() {
  const results = {
    coinMarketCap: { status: 'unknown', error: null },
    coinGecko: { status: 'unknown', error: null }
  };

  // Test CoinMarketCap API
  try {
    const cmcResponse = await fetch(
      'https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?id=1&convert=USD',
      {
        headers: {
          'X-CMC_PRO_API_KEY': '54eae4fb-b861-413e-8c2e-924012ccbf7d',
          'Accept': 'application/json'
        }
      }
    );
    
    if (cmcResponse.ok) {
      const data = await cmcResponse.json();
      results.coinMarketCap = { 
        status: 'success', 
        error: null,
        btcPrice: data.data['1']?.quote?.USD?.price || 'N/A'
      };
    } else {
      results.coinMarketCap = { 
        status: 'failed', 
        error: `Status: ${cmcResponse.status}` 
      };
    }
  } catch (error) {
    results.coinMarketCap = { 
      status: 'error', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }

  // Test CoinGecko API
  try {
    const cgResponse = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd',
      {
        headers: {
          'x-cg-demo-api-key': 'CG-MiHtKkddx5bEpqpBpLcZcyah',
          'Accept': 'application/json'
        }
      }
    );
    
    if (cgResponse.ok) {
      const data = await cgResponse.json();
      results.coinGecko = { 
        status: 'success', 
        error: null,
        btcPrice: data.bitcoin?.usd || 'N/A'
      };
    } else {
      results.coinGecko = { 
        status: 'failed', 
        error: `Status: ${cgResponse.status}` 
      };
    }
  } catch (error) {
    results.coinGecko = { 
      status: 'error', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }

  return NextResponse.json({
    timestamp: new Date().toISOString(),
    results
  });
}