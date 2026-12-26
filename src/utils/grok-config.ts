// GROK 4 Configuration Utilities

export const getGROKConfig = () => {
  // In browser environment, only NEXT_PUBLIC_ prefixed variables are accessible
  const isClient = typeof window !== 'undefined';
  
  if (isClient) {
    return {
      hasApiKey: false, // Client-side always uses simulation for security
      baseUrl: 'https://api.x.ai/v1',
      isSimulation: true
    };
  }
  
  // Server-side can access all environment variables
  return {
    hasApiKey: !!(process.env.GROK_API_KEY || process.env.NEXT_PUBLIC_GROK_API_KEY),
    baseUrl: process.env.GROK_BASE_URL || process.env.NEXT_PUBLIC_GROK_BASE_URL || 'https://api.x.ai/v1',
    isSimulation: !(process.env.GROK_API_KEY || process.env.NEXT_PUBLIC_GROK_API_KEY)
  };
}; 