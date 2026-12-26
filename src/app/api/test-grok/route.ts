import { NextResponse } from 'next/server';

export async function GET() {
  // Test if environment variables are set
  const hasGrokKey = !!(process.env.GROK_API_KEY || process.env.NEXT_PUBLIC_GROK_API_KEY);
  const grokBaseUrl = process.env.GROK_BASE_URL || process.env.NEXT_PUBLIC_GROK_BASE_URL || 'https://api.x.ai/v1';
  
  return NextResponse.json({
    status: 'GROK 4 Test Endpoint',
    hasApiKey: hasGrokKey,
    baseUrl: grokBaseUrl,
    timestamp: new Date().toISOString(),
    message: hasGrokKey 
      ? 'GROK 4 API key detected - Real API will be used' 
      : 'No API key - Using local simulation mode'
  });
} 