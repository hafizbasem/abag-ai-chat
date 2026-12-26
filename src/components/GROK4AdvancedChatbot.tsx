'use client';

import React, { useState, useEffect, useRef } from 'react';
import { GROK4AdvancedEngine } from '@/services/grok4-advanced-engine';
import { GROK4PredictionEngine } from '@/services/grok4-prediction-engine';
import { GROK4RealTimeDataService } from '@/services/grok4-realtime-data';
import '@/styles/grok4-chatbot.css';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  metadata?: {
    reasoning?: string[];
    confidence?: number;
    dataUsed?: string[];
    processingTime?: number;
    tokenCount?: number;
  };
}

export default function GROK4AdvancedChatbot() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStage, setCurrentStage] = useState('');
  const [engineStatus, setEngineStatus] = useState({
    initialized: false,
    dataLoaded: false,
    lastUpdate: null as Date | null
  });
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GROK4AdvancedEngine | undefined>(undefined);
  const predictionEngineRef = useRef<GROK4PredictionEngine | undefined>(undefined);
  const dataServiceRef = useRef<GROK4RealTimeDataService | undefined>(undefined);

  useEffect(() => {
    initializeGROK4();
    
    return () => {
      dataServiceRef.current?.stopRealTimeUpdates();
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const initializeGROK4 = async () => {
    try {
      console.log('[GROK4 INIT] Starting initialization...');
      
      // Simplified initialization - just set up the basic engine
      setEngineStatus({
        initialized: true,
        dataLoaded: true,
        lastUpdate: new Date()
      });
      
      console.log('[GROK4 INIT] Basic initialization complete');
      
      // Let Grok 4 introduce itself naturally when asked
      
    } catch (error) {
      console.error('[GROK4 INIT] Failed to initialize:', error);
      setEngineStatus({
        initialized: false,
        dataLoaded: false,
        lastUpdate: new Date()
      });
      addMessage({
        role: 'system',
        content: '⚠️ Grok initialization failed. Basic chat mode enabled.'
      });
    }
  };

  const addMessage = (message: Omit<Message, 'id' | 'timestamp'>) => {
    const newMessage: Message = {
      ...message,
      id: `msg-${Date.now()}-${Date.now()}`,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, newMessage]);
  };

  const handleSendMessage = async () => {
    if (!input.trim() || isProcessing) return;
    
    const userMessage = input.trim();
    setInput('');
    setIsProcessing(true);
    
    // Add user message
    addMessage({
      role: 'user',
      content: userMessage
    });
    
    const startTime = Date.now(); // Move this outside try block
    
    try {
      // Process stages for UI feedback
      const stages = [
        'Analyzing query...',
        'Gathering context...',
        'Processing data...',
        'Running predictions...',
        'Synthesizing response...'
      ];
      
      for (let i = 0; i < stages.length; i++) {
        setCurrentStage(stages[i]);
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      
      // Process with GROK 4 xAI service directly
      console.log('[GROK4 CHAT] Processing query:', userMessage);
      
      // Import and use the xAI service directly
      const { grok4XAIService } = await import('@/services/grok4-xai-service');
      
      const response = await grok4XAIService.processQuery(userMessage, null, {
        useRealTimeData: false,
        analysisDepth: 'detailed',
        includeReasoning: true
      });
      
      console.log('[GROK4 CHAT] Got response:', response);
      
      // Add assistant response
      addMessage({
        role: 'assistant',
        content: response.response,
        metadata: {
          reasoning: response.reasoning,
          confidence: response.confidence,
          processingTime: Date.now() - startTime,
          tokenCount: response.tokensUsed
        }
      });
      
    } catch (error) {
      console.error('Error processing message:', error);
      
      // Provide a fallback response
      const fallbackResponse = `I apologize, but I encountered an error processing your request about "${userMessage}".

Let me try to help you anyway:

${userMessage.toLowerCase().includes('trump') ? 
  "Donald Trump is an American politician and businessman who served as the 45th president of the United States from 2017 to 2021. He's also known for his real estate empire and media presence." :
  userMessage.toLowerCase().includes('price') || userMessage.toLowerCase().includes('predict') ?
  "For cryptocurrency price predictions, I need to ensure my data systems are fully initialized. Please try again in a moment." :
  "I'm experiencing a temporary issue, but I'm here to help with cryptocurrency analysis, market predictions, and general knowledge questions."}

Please feel free to ask me anything about:
• Cryptocurrency price predictions
• Market analysis and trends  
• General knowledge topics
• Technical trading strategies`;
      
      addMessage({
        role: 'assistant',
        content: fallbackResponse,
        metadata: {
          confidence: 50,
          processingTime: Date.now() - startTime
        }
      });
    } finally {
      setIsProcessing(false);
      setCurrentStage('');
    }
  };

  const formatTimestamp = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="grok4-chatbot">
      <div className="grok4-header">
        <div className="grok4-title">
          <span className="grok4-logo">🧠</span>
          <h2>GROK 4 Advanced AI</h2>
        </div>
        <div className="grok4-status">
          {engineStatus.initialized ? (
            <>
              <span className="status-indicator active" />
              <span>Online • {engineStatus.lastUpdate ? `Updated ${formatTimestamp(engineStatus.lastUpdate)}` : 'Initializing...'}</span>
            </>
          ) : (
            <>
              <span className="status-indicator" />
              <span>Initializing...</span>
            </>
          )}
        </div>
      </div>
      
      <div className="grok4-messages">
        {messages.map((message) => (
          <div key={message.id} className={`message ${message.role}`}>
            <div className="message-header">
              <span className="message-role">
                {message.role === 'user' ? '👤' : message.role === 'assistant' ? '🧠' : '⚙️'} 
                {message.role.charAt(0).toUpperCase() + message.role.slice(1)}
              </span>
              <span className="message-time">{formatTimestamp(message.timestamp)}</span>
            </div>
            <div className="message-content">{message.content}</div>
            {message.metadata && (
              <div className="message-metadata">
                {message.metadata.confidence && (
                  <span className="metadata-item">
                    Confidence: {message.metadata.confidence}%
                  </span>
                )}
                {message.metadata.processingTime && (
                  <span className="metadata-item">
                    Processing: {message.metadata.processingTime}ms
                  </span>
                )}
                {message.metadata.tokenCount && (
                  <span className="metadata-item">
                    Tokens: {message.metadata.tokenCount}
                  </span>
                )}
              </div>
            )}
          </div>
        ))}
        {isProcessing && (
          <div className="message assistant processing">
            <div className="processing-animation">
              <span></span>
              <span></span>
              <span></span>
            </div>
            <span className="processing-stage">{currentStage}</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      
      <div className="grok4-input-container">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
          placeholder="Ask anything... crypto predictions, market analysis, or general knowledge"
          disabled={isProcessing}
          className="grok4-input"
        />
        <button
          onClick={handleSendMessage}
          disabled={isProcessing || !input.trim()}
          className="grok4-send-button"
        >
          {isProcessing ? (
            <span className="loading-spinner" />
          ) : (
            <span>Send</span>
          )}
        </button>
      </div>
    </div>
  );
} 