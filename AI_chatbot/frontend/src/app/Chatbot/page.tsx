"use client";

import React, { useState, useRef, useEffect } from 'react';
import ChatBubble from '../../components/ChatBubble';
import axios from 'axios';
import { PaperAirplaneIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import Image from "next/image";

const Chat = () => {
    const [messages, setMessages] = useState<{ sender: string; message: string; }[]>([]);  
    const [userInput, setUserInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!userInput.trim() || isLoading) return;

    const userMessage = { sender: 'user', message: userInput };
    setMessages((prev) => [...prev, userMessage]);
    setUserInput('');
    setIsLoading(true);

    try {
      const res = await axios.post('http://localhost:8000/api/v1/chatbot/chat', {
        message: userInput
      });

      const aiMessage = { sender: 'ai', message: res.data.message };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        { sender: 'ai', message: '⚠️ Sorry, I encountered an error. Please try again.' }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <div className="p-4 shadow-sm bg-white border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="flex aspect-square size-8 items-center justify-center rounded-lg text-sidebar-primary-foreground">
            <Image src="/1500px.png" alt="" width={150} height={50} className="w-full h-auto max-w-[150px]" />        
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-800">AI Assistant</h1>
              <p className="text-xs text-gray-500">
                {isLoading ? 'Typing...' : 'Online'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto p-4 bg-gradient-to-b from-gray-50 to-gray-100">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-gray-500">
            <div className="w-16 h-16 mb-4 rounded-full bg-white border border-gray-200 flex items-center justify-center">
              <PaperAirplaneIcon className="w-8 h-8 text-blue-500 transform rotate-45" />
            </div>
            <h3 className="text-lg font-medium mb-1">How can I help you today?</h3>
            <p className="text-sm max-w-md">Ask me anything or share your thoughts. I'm here to assist you.</p>
          </div>
        ) : (
          <>
            {messages.map((msg, i) => (
            <ChatBubble key={i} sender={msg.sender as "user" | "ai"} message={msg.message} />
            ))}
            {isLoading && (
              <ChatBubble sender="ai" message={
                <div className="flex space-x-2">
                  <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce"></div>
                  <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                </div>
              } />
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input area */}
      <div className="p-4 bg-white border-t border-gray-100">
        <div className="relative">
          <textarea
            rows={1}
            className="w-full p-4 pr-12 border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Type your message..."
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onKeyDown={handleKeyPress}
          />
          <button
            onClick={sendMessage}
            disabled={isLoading || !userInput.trim()}
            className={`absolute right-3 bottom-3 p-2 rounded-full ${isLoading || !userInput.trim() ? 'text-gray-400' : 'text-white bg-blue-500 hover:bg-blue-600'}`}
          >
            <PaperAirplaneIcon className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-2 text-center">
          AI Assistant may produce inaccurate information. Consider verifying important information.
        </p>
      </div>
    </div>
  );
};

export default Chat;