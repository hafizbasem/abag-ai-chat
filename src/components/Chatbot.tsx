'use client';

import { useState, useRef, useEffect } from 'react';

interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
}

interface CryptoData {
  id: number;
  name: string;
  symbol: string;
  quote: {
    USD: {
      price: number;
      percent_change_1h: number;
      percent_change_24h: number;
      volume_24h: number;
      market_cap: number;
    };
  };
}

interface ChatbotProps {
  cryptoData: CryptoData[];
}

export default function Chatbot({ cryptoData }: ChatbotProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      content: `Hello! I&apos;m GROK 4, your advanced AI assistant. I can help you with:

🔹 Real-time cryptocurrency analysis
🔹 Market trends and predictions  
🔹 Price alerts and notifications
🔹 Portfolio recommendations
🔹 Technical analysis

Currently tracking ${cryptoData?.length || 0} cryptocurrencies. How can I assist you today?`,
      isUser: false,
      timestamp: new Date()
    }
  ]);
  
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!input.trim() || isTyping) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input.trim(),
      isUser: true,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    // Simulate AI response
    setTimeout(() => {
      const response = generateResponse(userMessage.content);
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: response,
        isUser: false,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, aiMessage]);
      setIsTyping(false);
    }, 1500); // Fixed response time
  };

  const generateResponse = (input: string): string => {
    const lowerInput = input.toLowerCase();
    
    // Price queries
    if (lowerInput.includes('price') && (lowerInput.includes('bitcoin') || lowerInput.includes('btc'))) {
      const btc = cryptoData?.find(crypto => crypto.symbol === 'BTC');
      if (btc) {
        return `Bitcoin (BTC) is currently trading at $${btc.quote.USD.price.toLocaleString()} with a 24h change of ${btc.quote.USD.percent_change_24h.toFixed(2)}%. The market cap is $${(btc.quote.USD.market_cap / 1e9).toFixed(1)}B.`;
      }
    }
    
    if (lowerInput.includes('price') && (lowerInput.includes('ethereum') || lowerInput.includes('eth'))) {
      const eth = cryptoData?.find(crypto => crypto.symbol === 'ETH');
      if (eth) {
        return `Ethereum (ETH) is currently priced at $${eth.quote.USD.price.toLocaleString()} with a 24h change of ${eth.quote.USD.percent_change_24h.toFixed(2)}%. The market cap is $${(eth.quote.USD.market_cap / 1e9).toFixed(1)}B.`;
      }
    }

    // Market queries
    if (lowerInput.includes('market') && (lowerInput.includes('overview') || lowerInput.includes('summary'))) {
      if (cryptoData && cryptoData.length > 0) {
        const gainers = cryptoData.filter(crypto => crypto.quote.USD.percent_change_24h > 0).length;
        const losers = cryptoData.filter(crypto => crypto.quote.USD.percent_change_24h < 0).length;
        const totalMarketCap = cryptoData.reduce((sum, crypto) => sum + crypto.quote.USD.market_cap, 0);
        
        return `Current market overview: Tracking ${cryptoData.length} cryptocurrencies with a total market cap of $${(totalMarketCap / 1e12).toFixed(2)}T. Today we have ${gainers} gainers and ${losers} losers. The market sentiment appears ${gainers > losers ? 'bullish' : gainers < losers ? 'bearish' : 'neutral'}.`;
      }
    }

    // Top gainers/losers
    if (lowerInput.includes('top') && lowerInput.includes('gainer')) {
      if (cryptoData && cryptoData.length > 0) {
        const topGainer = cryptoData.reduce((max, crypto) => 
          crypto.quote.USD.percent_change_24h > max.quote.USD.percent_change_24h ? crypto : max
        );
        return `The top gainer today is ${topGainer.name} (${topGainer.symbol}) with a 24h gain of ${topGainer.quote.USD.percent_change_24h.toFixed(2)}%. Current price: $${topGainer.quote.USD.price.toLocaleString()}.`;
      }
    }

    if (lowerInput.includes('top') && lowerInput.includes('loser')) {
      if (cryptoData && cryptoData.length > 0) {
        const topLoser = cryptoData.reduce((min, crypto) => 
          crypto.quote.USD.percent_change_24h < min.quote.USD.percent_change_24h ? crypto : min
        );
        return `The top loser today is ${topLoser.name} (${topLoser.symbol}) with a 24h decline of ${topLoser.quote.USD.percent_change_24h.toFixed(2)}%. Current price: $${topLoser.quote.USD.price.toLocaleString()}.`;
      }
    }

    // Help queries
    if (lowerInput.includes('help') || lowerInput.includes('what can you do')) {
      return `I can help you with:

📊 **Market Data**: Get real-time prices, market caps, and trading volumes
📈 **Analysis**: Market trends, technical analysis, and predictions
🔔 **Alerts**: Price movements and market notifications
💼 **Portfolio**: Investment recommendations and risk assessment
🎯 **Specific Queries**: Ask about any cryptocurrency by name or symbol

Try asking me things like:
• "What&apos;s the price of Bitcoin?"
• "Show me top gainers today"
• "How is the market performing?"
• "Analyze Ethereum for me"`;
    }

    // Default responses
    const defaultResponses = [
      "That&apos;s an interesting question! I&apos;m processing the latest market data to give you the most accurate answer.",
      `I understand you&apos;re asking about "${input}". Based on current market conditions with ${cryptoData?.length || 0} tracked cryptocurrencies, let me provide some insights.`,
      "Great question! The cryptocurrency market is always evolving. Let me analyze the current trends for you.",
      "I&apos;m analyzing real-time data to provide you with the most up-to-date information on this topic.",
      `Thanks for your question about "${input}". The market is showing interesting patterns today that I can help you understand.`
    ];

    return defaultResponses[0]; // Use first response consistently
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatPrice = (price: number): string => {
    if (price >= 1) {
      return `$${price.toLocaleString(undefined, { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
      })}`;
    }
    return `$${price.toFixed(6)}`;
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6 border border-gray-700 flex flex-col" style={{ height: '500px' }}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-4l-4 4z" />
            </svg>
          </div>
          <div>
            <h3 className="text-xl font-bold text-white">GROK 4 Assistant</h3>
            <p className="text-sm text-gray-400">AI-powered crypto analysis</p>
          </div>
        </div>
        <div className="flex items-center space-x-2 bg-green-500/10 px-3 py-1 rounded-full">
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
          <span className="text-green-400 text-sm">Online</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 mb-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-lg px-4 py-2 ${
                message.isUser
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-gray-100'
              }`}
            >
              <div className="text-sm whitespace-pre-wrap">{message.content}</div>
              <div className={`text-xs mt-1 ${
                message.isUser ? 'text-blue-200' : 'text-gray-400'
              }`}>
                {message.timestamp.toLocaleTimeString([], { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </div>
            </div>
          </div>
        ))}
        
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-gray-700 text-gray-100 rounded-lg px-4 py-2 max-w-[80%]">
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      <div className="flex items-center space-x-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Ask about crypto prices, market trends, or analysis..."
          className="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white placeholder-gray-400 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          rows={2}
          disabled={isTyping}
        />
        <button
          onClick={handleSendMessage}
          disabled={!input.trim() || isTyping}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded-lg px-4 py-2 font-medium transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </button>
      </div>
      
      <div className="text-xs text-gray-500 mt-2 text-center">
        Powered by GROK 4 • {cryptoData?.length || 0} cryptocurrencies tracked
      </div>
    </div>
  );
} 