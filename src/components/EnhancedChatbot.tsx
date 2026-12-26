'use client';

import { useState, useEffect, useRef } from 'react';

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  type?: 'text' | 'command' | 'error';
}

interface CryptoData {
  id: number;
  name: string;
  symbol: string;
  quote: {
    USD: {
      price: number;
      percent_change_30m?: number;
      percent_change_1h: number;
      percent_change_2h?: number;
      percent_change_3h?: number;
      percent_change_24h: number;
      volume_24h: number;
      market_cap: number;
    };
  };
}

interface EnhancedChatbotProps {
  cryptoData: CryptoData[];
}

export default function EnhancedChatbot({ cryptoData = [] }: EnhancedChatbotProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      content: '🤖 Hello! I\'m GROK 4, your advanced cryptocurrency AI assistant. I have real-time access to data for all 194 tracked cryptocurrencies. Ask me about:\n\n• Live prices and market data\n• Technical analysis\n• Market trends and predictions\n• Portfolio recommendations\n• Risk assessments\n\nTry commands like "/price BTC" or "/trending" for quick insights!',
      role: 'assistant',
      timestamp: new Date(),
      type: 'text'
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const quickCommands = [
    { command: '/price BTC', description: 'Get Bitcoin price' },
    { command: '/trending', description: 'Show trending coins' },
    { command: '/market', description: 'Market overview' },
    { command: '/compare BTC ETH', description: 'Compare coins' },
    { command: '/top gainers', description: 'Top gainers today' },
    { command: '/portfolio', description: 'Portfolio advice' }
  ];

  const suggestions = [
    'What is the current price of Bitcoin?',
    'Show me the top 5 gainers today',
    'Compare Bitcoin and Ethereum',
    'What are the most volatile cryptocurrencies?',
    'Give me a market sentiment analysis',
    'Which coins have the highest volume?'
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const formatPrice = (price: number): string => {
    if (price >= 1) {
      return `$${price.toLocaleString(undefined, { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
      })}`;
    } else {
      return `$${price.toFixed(6)}`;
    }
  };

  const formatLargeNumber = (num: number): string => {
    if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
    if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    if (num >= 1e3) return `$${(num / 1e3).toFixed(2)}K`;
    return `$${num.toFixed(2)}`;
  };

  const formatPercentage = (percent: number): string => {
    const isPositive = percent >= 0;
    return `${isPositive ? '+' : ''}${percent.toFixed(2)}%`;
  };

  const findCrypto = (query: string): CryptoData | null => {
    const normalizedQuery = query.toLowerCase().trim();
    return cryptoData.find(crypto => 
      crypto.symbol.toLowerCase() === normalizedQuery ||
      crypto.name.toLowerCase().includes(normalizedQuery)
    ) || null;
  };

  const handleSlashCommand = (command: string): string => {
    const parts = command.toLowerCase().split(' ');
    const cmd = parts[0];
    const args = parts.slice(1);

    switch (cmd) {
      case '/price':
        if (args.length === 0) return '❌ Please specify a cryptocurrency symbol. Example: /price BTC';
        const crypto = findCrypto(args[0]);
        if (!crypto) return `❌ Cryptocurrency "${args[0]}" not found in our database.`;
        const change24h = formatPercentage(crypto.quote.USD.percent_change_24h);
        const changeColor = crypto.quote.USD.percent_change_24h >= 0 ? '🟢' : '🔴';
        return `💰 **${crypto.name} (${crypto.symbol})**\n\n• Price: ${formatPrice(crypto.quote.USD.price)}\n• 24h Change: ${changeColor} ${change24h}\n• 1h Change: ${formatPercentage(crypto.quote.USD.percent_change_1h)}\n• Market Cap: ${formatLargeNumber(crypto.quote.USD.market_cap)}\n• Volume: ${formatLargeNumber(crypto.quote.USD.volume_24h)}`;

      case '/trending':
        const topGainers = cryptoData
          .sort((a, b) => b.quote.USD.percent_change_24h - a.quote.USD.percent_change_24h)
          .slice(0, 5);
        return '📈 **Top 5 Trending (24h Gainers):**\n\n' + 
          topGainers.map((coin, i) => 
            `${i + 1}. **${coin.symbol}** ${formatPrice(coin.quote.USD.price)} (${formatPercentage(coin.quote.USD.percent_change_24h)})`
          ).join('\n');

      case '/market':
        const totalMarketCap = cryptoData.reduce((sum, coin) => sum + coin.quote.USD.market_cap, 0);
        const gainers = cryptoData.filter(coin => coin.quote.USD.percent_change_24h > 0).length;
        const losers = cryptoData.filter(coin => coin.quote.USD.percent_change_24h < 0).length;
        const avgChange = cryptoData.reduce((sum, coin) => sum + coin.quote.USD.percent_change_24h, 0) / cryptoData.length;
        
        return `📊 **Market Overview:**\n\n• Total Market Cap: ${formatLargeNumber(totalMarketCap)}\n• Gainers: 🟢 ${gainers} coins\n• Losers: 🔴 ${losers} coins\n• Average Change: ${formatPercentage(avgChange)}\n• Tracked Assets: ${cryptoData.length} cryptocurrencies`;

      case '/compare':
        if (args.length < 2) return '❌ Please specify two cryptocurrencies. Example: /compare BTC ETH';
        const crypto1 = findCrypto(args[0]);
        const crypto2 = findCrypto(args[1]);
        if (!crypto1) return `❌ "${args[0]}" not found.`;
        if (!crypto2) return `❌ "${args[1]}" not found.`;
        
        return `⚖️ **Comparison: ${crypto1.symbol} vs ${crypto2.symbol}**\n\n**${crypto1.name}**\n• Price: ${formatPrice(crypto1.quote.USD.price)}\n• 24h: ${formatPercentage(crypto1.quote.USD.percent_change_24h)}\n• Market Cap: ${formatLargeNumber(crypto1.quote.USD.market_cap)}\n\n**${crypto2.name}**\n• Price: ${formatPrice(crypto2.quote.USD.price)}\n• 24h: ${formatPercentage(crypto2.quote.USD.percent_change_24h)}\n• Market Cap: ${formatLargeNumber(crypto2.quote.USD.market_cap)}`;

      case '/top':
        if (args[0] === 'gainers') {
          const gainers = cryptoData
            .filter(coin => coin.quote.USD.percent_change_24h > 0)
            .sort((a, b) => b.quote.USD.percent_change_24h - a.quote.USD.percent_change_24h)
            .slice(0, 5);
          return '🚀 **Top 5 Gainers (24h):**\n\n' + 
            gainers.map((coin, i) => 
              `${i + 1}. **${coin.symbol}** ${formatPercentage(coin.quote.USD.percent_change_24h)}`
            ).join('\n');
        }
        break;

      case '/volatile':
        const volatile = cryptoData
          .sort((a, b) => Math.abs(b.quote.USD.percent_change_24h) - Math.abs(a.quote.USD.percent_change_24h))
          .slice(0, 5);
        return '⚡ **Most Volatile (24h):**\n\n' + 
          volatile.map((coin, i) => 
            `${i + 1}. **${coin.symbol}** ${formatPercentage(coin.quote.USD.percent_change_24h)}`
          ).join('\n');

      case '/portfolio':
        const lowRisk = cryptoData.filter(coin => 
          coin.quote.USD.market_cap > 10e9 && Math.abs(coin.quote.USD.percent_change_24h) < 5
        ).slice(0, 3);
        return '💼 **Portfolio Recommendations:**\n\n**Low Risk (Large Cap, Stable):**\n' + 
          lowRisk.map(coin => `• ${coin.symbol} - ${formatPrice(coin.quote.USD.price)}`).join('\n') +
          '\n\n💡 *Diversify across different market caps and sectors for optimal risk management.*';

      default:
        return '❌ Unknown command. Try /price, /trending, /market, /compare, /top gainers, /volatile, or /portfolio';
    }

    return '❌ Command not recognized.';
  };

  const generateResponse = (userInput: string): string => {
    const input = userInput.toLowerCase().trim();

    // Handle slash commands
    if (input.startsWith('/')) {
      return handleSlashCommand(input);
    }

    // Price queries
    if (input.includes('price') || input.includes('cost')) {
      const crypto = cryptoData.find(c => 
        input.includes(c.symbol.toLowerCase()) || input.includes(c.name.toLowerCase())
      );
      if (crypto) {
        const change = formatPercentage(crypto.quote.USD.percent_change_24h);
        const icon = crypto.quote.USD.percent_change_24h >= 0 ? '📈' : '📉';
        return `${icon} **${crypto.name} (${crypto.symbol})** is currently trading at ${formatPrice(crypto.quote.USD.price)} with a 24h change of ${change}.`;
      }
    }

    // Market sentiment
    if (input.includes('sentiment') || input.includes('market mood')) {
      const gainers = cryptoData.filter(c => c.quote.USD.percent_change_24h > 0).length;
      const total = cryptoData.length;
      const bullishPercent = (gainers / total) * 100;
      
      if (bullishPercent > 60) {
        return `🚀 Market sentiment is **BULLISH**! ${gainers} out of ${total} tracked cryptocurrencies are in the green (${bullishPercent.toFixed(1)}%).`;
      } else if (bullishPercent > 40) {
        return `⚖️ Market sentiment is **NEUTRAL**. ${gainers} out of ${total} cryptocurrencies are positive (${bullishPercent.toFixed(1)}%).`;
      } else {
        return `🐻 Market sentiment is **BEARISH**. Only ${gainers} out of ${total} cryptocurrencies are positive (${bullishPercent.toFixed(1)}%).`;
      }
    }

    // Top performers
    if (input.includes('top') || input.includes('best') || input.includes('gainer')) {
      const topGainers = cryptoData
        .sort((a, b) => b.quote.USD.percent_change_24h - a.quote.USD.percent_change_24h)
        .slice(0, 3);
      return '🏆 **Top 3 Performers Today:**\n\n' + 
        topGainers.map((coin, i) => 
          `${i + 1}. **${coin.symbol}** ${formatPercentage(coin.quote.USD.percent_change_24h)}`
        ).join('\n');
    }

    // Worst performers
    if (input.includes('worst') || input.includes('loser') || input.includes('down')) {
      const topLosers = cryptoData
        .sort((a, b) => a.quote.USD.percent_change_24h - b.quote.USD.percent_change_24h)
        .slice(0, 3);
      return '📉 **Biggest Losers Today:**\n\n' + 
        topLosers.map((coin, i) => 
          `${i + 1}. **${coin.symbol}** ${formatPercentage(coin.quote.USD.percent_change_24h)}`
        ).join('\n');
    }

    // Help
    if (input.includes('help') || input.includes('command')) {
      return `🤖 **Available Commands:**\n\n**Quick Commands:**\n• /price [SYMBOL] - Get current price\n• /trending - Top gainers\n• /market - Market overview\n• /compare [COIN1] [COIN2] - Compare cryptocurrencies\n• /top gainers - Best performers\n• /volatile - Most volatile coins\n• /portfolio - Investment recommendations\n\n**Natural Language:**\nAsk me about prices, market trends, comparisons, or sentiment analysis!`;
    }

    // Default responses
    const responses = [
      `🤔 I can help you with cryptocurrency data! Try asking about specific coin prices, market trends, or use commands like "/price BTC" for quick info.`,
      `💡 I have access to real-time data for ${cryptoData.length} cryptocurrencies. Ask me about prices, comparisons, or market analysis!`,
      `🔍 Looking for crypto insights? I can analyze prices, trends, and provide market sentiment. What would you like to know?`,
      `📊 I'm here to help with cryptocurrency analysis! Try "/help" to see all available commands, or ask me anything about the market.`,
      `🚀 Ready to explore the crypto market? I can provide prices, trends, comparisons, and investment insights for all tracked assets.`
    ];

    return responses[0]; // Use first response consistently
  };

  const handleSendMessage = async () => {
    if (!input.trim() || isTyping) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input.trim(),
      role: 'user',
      timestamp: new Date(),
      type: input.startsWith('/') ? 'command' : 'text'
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);
    setShowSuggestions(false);

    // Simulate AI processing time
    const processingTime = 1500; // Fixed processing time
    
    try {
      await new Promise(resolve => setTimeout(resolve, processingTime));
      
      const response = generateResponse(userMessage.content);
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: response,
        role: 'assistant',
        timestamp: new Date(),
        type: 'text'
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error generating response:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: '❌ Sorry, I encountered an error processing your request. Please try again or rephrase your question.',
        role: 'assistant',
        timestamp: new Date(),
        type: 'error'
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const insertCommand = (command: string) => {
    setInput(command);
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const insertSuggestion = (suggestion: string) => {
    setInput(suggestion);
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  return (
    <div className="card-premium h-96 flex flex-col">
      {/* Chat Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center animate-pulse-glow">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          </div>
          <div>
            <h3 className="font-semibold gradient-text">GROK 4 Assistant</h3>
            <p className="text-xs text-gray-400">AI-powered crypto analysis</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            <span className="text-xs text-gray-400">Online</span>
          </div>
          
          <button
            onClick={() => setShowSuggestions(!showSuggestions)}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            title="Show suggestions"
          >
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                message.role === 'user'
                  ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white ml-4'
                  : message.type === 'error'
                  ? 'bg-red-500/10 border border-red-500/20 text-red-300 mr-4'
                  : 'bg-gray-800/50 text-gray-100 mr-4 border border-white/10'
              } ${message.role === 'user' ? 'animate-slideInRight' : 'animate-slideInLeft'}`}
            >
              <div className="text-sm whitespace-pre-wrap">{message.content}</div>
              <div className={`text-xs mt-2 ${
                message.role === 'user' ? 'text-white/70' : 'text-gray-400'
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
            <div className="bg-gray-800/50 text-gray-100 max-w-[80%] rounded-2xl px-4 py-3 mr-4 border border-white/10 animate-fadeInUp">
              <div className="flex items-center space-x-2">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce delay-100"></div>
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce delay-200"></div>
                </div>
                <span className="text-sm text-gray-400">GROK 4 is thinking...</span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestions Panel */}
      {showSuggestions && (
        <div className="border-t border-white/10 p-4 space-y-3 animate-fadeInUp">
          <div>
            <h4 className="text-sm font-semibold text-gray-300 mb-2">Quick Commands</h4>
            <div className="grid grid-cols-2 gap-2">
              {quickCommands.map((cmd, index) => (
                <button
                  key={index}
                  onClick={() => insertCommand(cmd.command)}
                  className="text-left p-2 rounded-lg bg-gray-800/50 hover:bg-gray-700/50 transition-colors"
                >
                  <div className="text-xs font-mono text-purple-400">{cmd.command}</div>
                  <div className="text-xs text-gray-400">{cmd.description}</div>
                </button>
              ))}
            </div>
          </div>
          
          <div>
            <h4 className="text-sm font-semibold text-gray-300 mb-2">Suggestions</h4>
            <div className="space-y-1">
              {suggestions.slice(0, 3).map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => insertSuggestion(suggestion)}
                  className="w-full text-left p-2 rounded-lg bg-gray-800/30 hover:bg-gray-700/50 transition-colors text-sm text-gray-300"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Input */}
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center space-x-3">
          <div className="flex-1 relative">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask about crypto prices, trends, or use /commands..."
              className="input-premium w-full pl-4 pr-12 py-3 text-sm"
              disabled={isTyping}
            />
            
            {input && (
              <button
                onClick={() => setInput('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
          
          <button
            onClick={handleSendMessage}
            disabled={!input.trim() || isTyping}
            className="btn-premium px-4 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        
        <div className="flex items-center justify-between mt-2">
          <div className="text-xs text-gray-400">
            Powered by GROK 4 • {cryptoData.length} cryptocurrencies available
          </div>
          <div className="text-xs text-gray-400">
            Press Enter to send
          </div>
        </div>
      </div>
    </div>
  );
} 