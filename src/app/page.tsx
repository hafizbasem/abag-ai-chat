'use client';

import dynamic from 'next/dynamic';

// Import the ABAG Unified Dashboard with all 194 cryptocurrencies and Grok 4 integration
const ABAGUnifiedDashboard = dynamic(
  () => import('@/components/ABAGUnifiedDashboard'),
  { 
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-white text-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold mb-2">Loading ABAG Dashboard</h2>
          <p className="text-gray-600">Fetching all 194 cryptocurrencies...</p>
        </div>
      </div>
    )
  }
);

export default function Home() {
  return <ABAGUnifiedDashboard />;
}
