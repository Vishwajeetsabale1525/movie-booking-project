/* eslint-disable no-useless-escape */
import React, { useState, useRef, useEffect } from 'react';
import './ChatBotUi.css';

const ChatBotUI = () => {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(true);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Function to format bot responses with better styling
  const formatBotResponse = (text) => {
    if (!text) return text;

    // Convert markdown-style formatting to HTML
    let formattedText = text
      // Bold text with **
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      // Bullet points with * or -
      .replace(/^[\*\-]\s+(.+)$/gm, '• $1')
      // Numbered lists
      .replace(/^(\d+)\.\s+(.+)$/gm, '$1. $2')
      // Multiple newlines to proper spacing
      .replace(/\n\n/g, '<br/><br/>')
      // Single newlines
      .replace(/\n/g, '<br/>');

    return formattedText;
  };

  const handleSend = async () => {
    if (!inputValue.trim()) return;

    const userMessage = {
      id: Date.now(),
      text: inputValue,
      isUser: true,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await sendToServer(inputValue);

      const botMessage = {
        id: Date.now() + 1,
        text: response,
        isUser: false,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error('Error sending message:', error);

      const errorMessage = {
        id: Date.now() + 2,
        text: getErrorMessage(error),
        isUser: false,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const getErrorMessage = (error) => {
    if (error.message.includes('Failed to fetch')) {
      return "Unable to connect to the movie database. Please check your connection and try again.";
    } else if (error.message.includes('400')) {
      return "I couldn't process your request. Please try rephrasing your question about movies or bookings.";
    } else if (error.message.includes('500')) {
      return "The movie database is currently unavailable. Please try again in a few moments.";
    } else {
      return "I'm experiencing technical difficulties. Please try again later.";
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const sendToServer = async (message) => {
    const backendUrl = 'http://localhost:8000';
    
    const res = await fetch(`${backendUrl}/cinebot/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt: message }),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(`HTTP ${res.status}: ${errorData.detail || 'Request failed'}`);
    }

    const data = await res.json();
    return data.response;
  };

  const toggleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  const clearChat = () => {
    setMessages([]);
  };

  if (isMinimized) {
    return (
      <div className="chatbot-widget minimized" onClick={toggleMinimize}>
        <div className="minimized-chat">
          <div className="bot-avatar">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-6h2v6zm4 0h-2v-6h2v6z"/>
            </svg>
          </div>
          <span>Movie Assistant</span>
          {messages.length > 0 && (
            <div className="message-badge">{messages.length}</div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="chatbot-widget">
      <div className="chatbot-container">
        <div className="chatbot-header">
          <div className="header-left">
            <div className="bot-avatar">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-6h2v6zm4 0h-2v-6h2v6z"/>
              </svg>
            </div>
            <div className="header-text">
              <h3>Movie Booking Assistant</h3>
              <span className="status-indicator">Online</span>
            </div>
          </div>
          <div className="header-actions">
            <button className="clear-btn" onClick={clearChat} title="Clear chat">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
              </svg>
            </button>
            <button className="minimize-btn" onClick={toggleMinimize} title="Minimize">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 13H5v-2h14v2z"/>
              </svg>
            </button>
          </div>
        </div>

        <div className="messages-container">
          {messages.length === 0 && (
            <div className="welcome-message">
              <div className="welcome-icon">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 9h-2V5h2v6zm0 4h-2v-2h2v2z"/>
                </svg>
              </div>
              <h4>Welcome to Movie Assistant!</h4>
              <p>Ask me about movie showtimes, booking, or recommendations.</p>
              <div className="suggestions">
                <div className="suggestion-pill">What movies are playing today?</div>
                <div className="suggestion-pill">Find theaters in Bangalore</div>
                <div className="suggestion-pill">Showtimes for Oppenheimer</div>
              </div>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`message-wrapper ${message.isUser ? 'user' : 'bot'}`}
            >
              <div className="message-bubble">
                {!message.isUser && (
                  <div className="bot-icon">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-6h2v6zm4 0h-2v-6h2v6z"/>
                    </svg>
                  </div>
                )}
                <div 
                  className="message-content"
                  dangerouslySetInnerHTML={{ 
                    __html: message.isUser ? message.text : formatBotResponse(message.text) 
                  }}
                />
                <div className="timestamp">{message.timestamp}</div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="message-wrapper bot">
              <div className="message-bubble">
                <div className="bot-icon">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-6h2v6zm4 0h-2v-6h2v6z"/>
                  </svg>
                </div>
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="input-container">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask about movies, showtimes, or booking..."
            className="message-input"
            maxLength={1000}
          />
          <button
            onClick={handleSend}
            disabled={!inputValue.trim() || isLoading}
            className="send-button"
          >
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatBotUI;