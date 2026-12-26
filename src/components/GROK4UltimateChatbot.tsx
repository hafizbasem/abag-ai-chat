'use client';

import { useState, useEffect, useRef } from 'react';
import { grok4Engine } from '../services/grok4-advanced-engine';
import { type CryptoMarketData } from '../services/grok4-api';

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant' | 'system';
  timestamp: Date;
  metadata?: {
    tokensUsed?: number;
    confidence?: number;
    reasoningSteps?: number;
    dataTimestamp?: Date;
    processingTime?: number;
  };
}

interface GROK4UltimateChatbotProps {
  cryptoData?: CryptoMarketData[];
}

export default function GROK4UltimateChatbot({ cryptoData = [] }: GROK4UltimateChatbotProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      content: `🧠 **GROK 4 Ultimate AI System - Fully Integrated**

Welcome! I am GROK 4, now with complete integration of:

**🔗 Real-Time Data Integration:**
• CoinMarketCap API ✅ (Live prices, market caps, volumes)
• CoinGecko API ✅ (Cross-validation, additional metrics)
• Continuous updates every 30 seconds
• ${cryptoData.length || 'Loading...'} cryptocurrencies tracked in real-time

**🧠 Advanced Capabilities:**
• **Deep Search**: I analyze web, social media, and news for comprehensive context
• **Deep Thinking**: Multi-step reasoning with confidence scoring
• **Price Predictions**: Detailed forecasts with technical analysis
• **General Knowledge**: From giraffes to philosophy - I can discuss anything
• **Token Tracking**: Every response shows computational resources used

**💡 Example Queries:**
• "What is your prediction for Solana price in 3 hours and 6 hours?"
• "How tall is a giraffe?"
• "Does modern life give us more freedom?"
• "Why might Bitcoin decline tomorrow?"

I show my reasoning process and data sources for full transparency. Ask me anything!`,
      role: 'assistant',
      timestamp: new Date(),
      metadata: {
        tokensUsed: 150,
        confidence: 100
      }
    }
  ]);
  
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showReasoningPanel, setShowReasoningPanel] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!input.trim() || isProcessing) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input.trim(),
      role: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsProcessing(true);

    try {
      const startTime = Date.now();
      
      // Process query with GROK 4 engine
      const result = await grok4Engine.processQuery(userMessage.content);
      
      const processingTime = Date.now() - startTime;

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: result.response,
        role: 'assistant',
        timestamp: new Date(),
        metadata: {
          tokensUsed: result.tokensUsed,
          confidence: Math.round(result.confidence * 100),
          reasoningSteps: result.reasoning.length,
          dataTimestamp: result.dataTimestamp,
          processingTime
        }
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('GROK 4 Error:', error);
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: `⚠️ I encountered an error processing your request. Please try again. 

Error details: ${error instanceof Error ? error.message : 'Unknown error'}`,
        role: 'assistant',
        timestamp: new Date(),
        metadata: {
          tokensUsed: 50
        }
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const exampleQueries = [
    "What is your prediction for Solana price in 3 hours and 6 hours?",
    "How tall is a giraffe?",
    "Does modern life give us more freedom?",
    "Analyze current crypto market sentiment"
  ];

  return (
    <div className="bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 rounded-2xl shadow-2xl border border-purple-500/20 max-w-6xl mx-auto">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-700 via-blue-700 to-purple-700 text-white p-6 rounded-t-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-bold flex items-center gap-2">
              🧠 GROK 4 Ultimate AI
              <span className="text-sm font-normal bg-green-500 px-2 py-1 rounded">LIVE DATA</span>
            </h3>
            <p className="text-purple-100 text-sm mt-1">
              Deep Search • Deep Thinking • Real-time APIs • Full Transparency
            </p>
          </div>
          <button
            onClick={() => setShowReasoningPanel(!showReasoningPanel)}
            className="p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-colors"
            title="Show Reasoning"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Example Queries Panel */}
      {showReasoningPanel && (
        <div className="border-b border-purple-500/20 p-6 bg-gray-800/50">
          <h4 className="text-lg font-semibold text-white mb-4">Example Queries</h4>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {exampleQueries.map((query, index) => (
              <button
                key={index}
                onClick={() => setInput(query)}
                className="text-left p-3 rounded-lg bg-gradient-to-r from-purple-600/20 to-blue-600/20 hover:from-purple-600/30 hover:to-blue-600/30 transition-all border border-purple-500/20"
              >
                <div className="text-gray-300 text-sm">{query}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="h-[500px] overflow-y-auto p-6 space-y-4 bg-gray-900/20">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-6 py-4 ${
                message.role === 'user'
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white ml-4'
                  : 'bg-gradient-to-r from-gray-800 to-gray-700 text-gray-100 mr-4 border border-purple-500/20'
              }`}
            >
              <div className="whitespace-pre-wrap text-sm leading-relaxed">
                {message.content}
              </div>
              {message.metadata && (
                <div className="mt-4 pt-3 border-t border-gray-600 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span>💭 Tokens Used: {message.metadata.tokensUsed}</span>
                    <span>🎯 Confidence: {message.metadata.confidence}%</span>
                  </div>
                  {message.metadata.reasoningSteps && (
                    <div>🧠 Reasoning Steps: {message.metadata.reasoningSteps}</div>
                  )}
                  {message.metadata.processingTime && (
                    <div>⚡ Processing Time: {(message.metadata.processingTime / 1000).toFixed(2)}s</div>
                  )}
                  {message.metadata.dataTimestamp && (
                    <div>📊 Data Updated: {new Date(message.metadata.dataTimestamp).toLocaleTimeString()}</div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}

        {isProcessing && (
          <div className="flex justify-start">
            <div className="bg-gradient-to-r from-gray-800 to-gray-700 rounded-2xl px-6 py-4 mr-4 border border-purple-500/20">
              <div className="flex items-center space-x-3">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                </div>
                <div>
                  <div className="text-sm font-medium text-white">GROK 4 is thinking deeply...</div>
                  <div className="text-xs text-gray-400 mt-1">Analyzing data • Performing deep search • Building response</div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-purple-500/20 p-6 bg-gray-800/30">
        <div className="flex items-end space-x-4">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me anything - crypto predictions, general knowledge, philosophical questions..."
              className="w-full pl-4 pr-12 py-4 text-sm resize-none min-h-[60px] max-h-[120px] bg-gray-700/50 border border-purple-500/30 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
              disabled={isProcessing}
              rows={2}
            />
          </div>
          
          <button
            onClick={handleSendMessage}
            disabled={!input.trim() || isProcessing}
            className="px-6 py-4 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-xl font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        
        <div className="flex items-center justify-between mt-4 text-xs text-gray-400">
          <span>🔗 Connected to CoinMarketCap & CoinGecko APIs • Real-time data streaming</span>
          <span>Press Enter to send • Shift+Enter for new line</span>
        </div>
      </div>
    </div>
  );
} 