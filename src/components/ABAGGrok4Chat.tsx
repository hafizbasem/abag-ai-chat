'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ABAGCryptoData } from '@/services/abag-api-service';
import { GROK4AdvancedEngine } from '@/services/grok4-advanced-engine';
import '@/styles/abag-grok-chat.css';

interface ABAGGrok4ChatProps {
  cryptoData: ABAGCryptoData[];
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  metadata?: {
    reasoning?: string[];
    confidence?: number;
    tokensUsed?: number;
    dataSource?: string;
  };
}

export default function ABAGGrok4Chat({ cryptoData }: ABAGGrok4ChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GROK4AdvancedEngine | undefined>(undefined);

  useEffect(() => {
    initializeEngine();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const initializeEngine = async () => {
    try {
      engineRef.current = new GROK4AdvancedEngine();
      await engineRef.current.initialize();
      
      // Add welcome message
      setMessages([{
        id: '1',
        role: 'assistant',
        content: `Welcome to ABAG Grok 4 Assistant!

I'm your advanced AI assistant with real-time access to all 194 tracked cryptocurrencies. I can:

• Provide instant prices and market data
• Generate detailed price predictions
• Analyze market trends and patterns
• Answer general knowledge questions
• Engage in philosophical discussions

All cryptocurrency data is embedded in my memory from CoinMarketCap and CoinGecko APIs, updated every 30 seconds.

Try asking:
- "What's the current price of Bitcoin?"
- "Predict Solana price in 3 hours"
- "Why is Ethereum declining today?"
- "How tall is a giraffe?"
- "Does technology grant more freedom?"

How can I assist you today?`,
        timestamp: new Date()
      }]);
    } catch (error) {
      console.error('Failed to initialize ABAG Grok 4:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!input.trim() || isProcessing || !engineRef.current) return;

    const userMessage = input.trim();
    setInput('');
    setIsProcessing(true);

    // Add user message
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: userMessage,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMsg]);

    try {
      // Inject current crypto data into the query context
      const enrichedQuery = enrichQueryWithCryptoData(userMessage, cryptoData);
      
      // Process with GROK 4
      const response = await engineRef.current.processQuery(enrichedQuery);
      
      // Add assistant response
      const assistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.response,
        timestamp: new Date(),
        metadata: {
          reasoning: response.reasoning,
          confidence: response.confidence,
          tokensUsed: response.tokensUsed,
          dataSource: 'ABAG Real-time APIs (CMC + CG)'
        }
      };
      setMessages(prev => [...prev, assistantMsg]);
      
    } catch (error) {
      console.error('Error processing message:', error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'I apologize, but I encountered an error processing your request. Please try again.',
        timestamp: new Date()
      }]);
    } finally {
      setIsProcessing(false);
    }
  };

  const enrichQueryWithCryptoData = (query: string, data: ABAGCryptoData[]): string => {
    // Check if query mentions any cryptocurrency
    const lowerQuery = query.toLowerCase();
    let enrichedQuery = query;
    
    // Add context for mentioned cryptocurrencies
    data.forEach(crypto => {
      if (lowerQuery.includes(crypto.symbol.toLowerCase()) || 
          lowerQuery.includes(crypto.name.toLowerCase())) {
        enrichedQuery += `\n[ABAG Real-time Data: ${crypto.symbol} - Price: $${crypto.price}, 1h: ${crypto.change1h}%, 24h: ${crypto.change24h}%, MC: $${crypto.marketCap / 1e9}B]`;
      }
    });
    
    // Add general market context for broad queries
    if (lowerQuery.includes('market') || lowerQuery.includes('crypto')) {
      const topGainers = data.sort((a, b) => b.change24h - a.change24h).slice(0, 3);
      const topLosers = data.sort((a, b) => a.change24h - b.change24h).slice(0, 3);
      
      enrichedQuery += `\n[ABAG Market Context: Top Gainers: ${topGainers.map(c => `${c.symbol} +${c.change24h.toFixed(2)}%`).join(', ')}. Top Losers: ${topLosers.map(c => `${c.symbol} ${c.change24h.toFixed(2)}%`).join(', ')}]`;
    }
    
    return enrichedQuery;
  };

  const formatTimestamp = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="abag-grok-chat">
      <div className="chat-header">
        <h2>Grok 4 Assistant</h2>
        <span className="chat-status">
          {isProcessing ? 'Processing...' : 'Ready'}
        </span>
      </div>
      
      <div className="chat-messages">
        {messages.map((message) => (
          <div key={message.id} className={`message ${message.role}`}>
            <div className="message-header">
              <span className="message-role">
                {message.role === 'user' ? 'You' : 'Grok 4'}
              </span>
              <span className="message-time">{formatTimestamp(message.timestamp)}</span>
            </div>
            <div className="message-content">{message.content}</div>
            {message.metadata && (
              <div className="message-metadata">
                {message.metadata.confidence && (
                  <span>Confidence: {message.metadata.confidence}%</span>
                )}
                {message.metadata.tokensUsed && (
                  <span>Tokens: {message.metadata.tokensUsed}</span>
                )}
                {message.metadata.dataSource && (
                  <span>Source: {message.metadata.dataSource}</span>
                )}
              </div>
            )}
          </div>
        ))}
        {isProcessing && (
          <div className="message assistant processing">
            <div className="processing-dots">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      
      <div className="chat-input-container">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
          placeholder="Ask about crypto prices, predictions, or any general topic..."
          disabled={isProcessing}
          className="chat-input"
        />
        <button
          onClick={handleSendMessage}
          disabled={isProcessing || !input.trim()}
          className="chat-send-button"
        >
          Send
        </button>
      </div>
    </div>
  );
} 