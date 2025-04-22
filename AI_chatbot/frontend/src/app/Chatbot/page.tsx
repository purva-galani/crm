'use client';

import React, { useEffect, useRef, useState } from 'react';
import ChatBubble from '../../components/ChatBubble';
import axios from 'axios';
import { PaperAirplaneIcon, ArrowPathIcon, ChevronDownIcon } from '@heroicons/react/24/outline';
import Image from 'next/image';
import { MicrophoneIcon, PaperClipIcon } from '@heroicons/react/24/solid';

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const Chat = () => {
  const [messages, setMessages] = useState<{ sender: string; message: string }[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editMessageRef = useRef<HTMLDivElement>(null);
  const [isVoiceInputActive, setIsVoiceInputActive] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const [scrollLockIndex, setScrollLockIndex] = useState<number | null>(null);

  useEffect(() => {
    if (editMessageRef.current) {
      editMessageRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      editMessageRef.current = null;
    } else if (scrollLockIndex === null) {
      scrollToBottom(); 
    }
  }, [messages]);
  

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleScroll = () => {
    const container = chatContainerRef.current;
    if (container) {
      const atBottom = container.scrollHeight - container.scrollTop <= container.clientHeight + 50;
      setShowScrollButton(!atBottom);
    }
  };

  const sendMessage = async (messageToSend: string, insertAfterIndex?: number) => {
    const userMessage = { sender: 'user', message: messageToSend };
    const newMessages = [...messages];
  
    let editScrollIndex = null;
  
    if (insertAfterIndex !== undefined) {
      newMessages.splice(insertAfterIndex + 1, 0, userMessage);
      setScrollLockIndex(insertAfterIndex + 1);
      editScrollIndex = insertAfterIndex + 1;
    } else {
      newMessages.push(userMessage);
      setScrollLockIndex(null); // allow scroll to bottom
    }    
  
    setMessages(newMessages);
  
    // 🔽 Save user message to backend
    try {
      await axios.post('http://localhost:8000/api/v1/chatMessages/messages', {
        sender: 'user',
        content: messageToSend,
      });
    } catch (err) {
      console.error('Error saving user message:', err);
    }
  
    setIsLoading(true);
    try {
      const res = await axios.post('http://localhost:8000/api/v1/chatbot/chat', {
        message: messageToSend,
      });
  
      const aiReply = res.data.message;
      const aiMessage = { sender: 'ai', message: aiReply };
  
      setMessages((prev) => {
        const updated = [...prev];
        if (insertAfterIndex !== undefined) {
          updated.splice(insertAfterIndex + 2, 0, aiMessage);
        } else {
          updated.push(aiMessage);
        }
        return updated;
      });
  
      // 🔽 Save AI response to backend
      try {
        await axios.post('http://localhost:8000/api/v1/chatMessages/messages', {
          sender: 'ai',
          content: aiReply,
        });
      } catch (err) {
        console.error('Error saving AI message:', err);
      }
  
      setTimeout(() => {
        if (editScrollIndex !== null) {
          const bubble = document.getElementById(`msg-${editScrollIndex}`);
          if (bubble) bubble.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
    } catch (err) {
      console.error('AI API error:', err);
    } finally {
      setIsLoading(false);
    }
  };  

  const handleEditMessage = (text: string, index: number) => {
    editMessageRef.current = document.getElementById(`msg-${index + 2}`) as HTMLDivElement | null;
    sendMessage(text, index + 1);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(userInput);
      setUserInput('');
    }
  };

  const autoResizeTextarea = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      const newHeight = Math.min(textarea.scrollHeight, 180);
      textarea.style.height = `${newHeight}px`;
      textarea.style.overflowY = newHeight >= 180 ? 'auto' : 'hidden';
    }
  };

  useEffect(() => {
    autoResizeTextarea();
  }, [userInput]);

  const refreshChat = () => {
    setMessages([]);
  };

  const startRecordingTimer = () => {
    setRecordingTime(0);
    recordingIntervalRef.current = setInterval(() => {
      setRecordingTime(prev => prev + 1);
    }, 1000);
  };

  const stopRecordingTimer = () => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
    setRecordingTime(0);
  };

  const handleVoiceInput = () => {
    if (isVoiceInputActive) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsVoiceInputActive(false);
      stopRecordingTimer();
      return;
    }
  
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition not supported in your browser');
      return;
    }
  
    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;
    recognitionRef.current.lang = 'en-US';
  
    recognitionRef.current.onstart = () => {
      setIsVoiceInputActive(true);
      startRecordingTimer();
    };
  
    recognitionRef.current.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0])
        .map((result) => result.transcript)
        .join('');
      setUserInput(transcript);
    };
  
    recognitionRef.current.onerror = (event: any) => {
      setIsVoiceInputActive(false);
      stopRecordingTimer();
    };
  
    recognitionRef.current.onend = () => {
      setIsVoiceInputActive(false);
      stopRecordingTimer();
    };
  
    recognitionRef.current.start();
  };

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    };
  }, []);

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <div className="p-4 shadow-sm bg-white border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="flex aspect-square size-8 items-center justify-center rounded-lg text-sidebar-primary-foreground">
              <Image src="/logo.png" alt="" width={150} height={50} className="w-full h-auto max-w-[150px]" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-800">AI Assistant</h1>
              <p className="text-xs text-gray-500">{isLoading ? 'Typing...' : 'Online'}</p>
            </div>
          </div>
          <button
            onClick={refreshChat}
            className="text-blue-500 hover:bg-blue-100 p-2 rounded-full transition"
          >
            <ArrowPathIcon className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Chat messages */}
      <div
        className="flex-1 overflow-y-auto px-4 py-6"
        ref={chatContainerRef}
        onScroll={handleScroll}
      >
        <div className="max-w-3xl mx-auto w-full">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[calc(100vh-200px)] text-center text-gray-500">
              <div className="w-16 h-16 mb-4 rounded-full bg-white border border-gray-200 flex items-center justify-center">
                <PaperAirplaneIcon className="w-8 h-8 text-blue-500 transform rotate-45" />
              </div>
              <h3 className="text-lg font-medium mb-1">How can I help you today?</h3>
              <p className="text-sm max-w-md">Ask me anything or share your thoughts. I'm here to assist you.</p>
            </div>
          ) : (
            <>
              {messages.map((msg, i) => (
                <div key={i} id={`msg-${i}`}>
                  <ChatBubble
                    sender={msg.sender as 'user' | 'ai'}
                    message={msg.message}
                    onEdit={msg.sender === 'user' ? (text) => handleEditMessage(text, i) : undefined}
                  />
                </div>
              ))}
              {isLoading && (
                <ChatBubble
                  sender="ai"
                  message={
                    <div className="flex space-x-1 animate-pulse">
                      <div className="w-2 h-2 rounded-full bg-gray-400" />
                      <div className="w-2 h-2 rounded-full bg-gray-400" />
                      <div className="w-2 h-2 rounded-full bg-gray-400" />
                    </div>
                  }
                />
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>
        {showScrollButton && (
          <button
            className="fixed bottom-28 right-6 bg-white border border-gray-300 rounded-full shadow-md p-2 hover:bg-blue-50 transition"
            onClick={scrollToBottom}
          >
            <ChevronDownIcon className="w-5 h-5 text-blue-600" />
          </button>
        )}
      </div>


      {/* User input */}
      <div className="p-4 border-t border-gray-200 bg-white">
        <div className="max-w-3xl mx-auto w-full">
          <div className="mb-2">
            <textarea
              ref={textareaRef}
              rows={1}
              className="w-full p-4 border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              style={{ maxHeight: '180px', minHeight: '44px', overflowY: 'hidden' }}
              placeholder="Type your message..."
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyDown={handleKeyPress}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex space-x-2">
              <button className="p-2 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200">
                <PaperClipIcon className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex items-center space-x-2">
              {isVoiceInputActive && (
                <div className="flex items-center text-sm text-red-500">
                  <span className="mr-2">{formatTime(recordingTime)}</span>
                  <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></div>
                </div>
              )}
              <button
                onClick={handleVoiceInput}
                className={`p-2 rounded-full ${
                  isVoiceInputActive 
                    ? 'bg-red-500 text-white hover:bg-red-600' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
                title={isVoiceInputActive ? 'Stop recording' : 'Start recording'}
              >
                <MicrophoneIcon className="w-5 h-5" />
              </button>
              <button
                onClick={() => {
                  if (isVoiceInputActive && recognitionRef.current) {
                    recognitionRef.current.stop();
                  }                  
                  sendMessage(userInput);
                  setUserInput('');
                }}
                disabled={isLoading || !userInput.trim()}
                className={`p-2 rounded-full ${
                  isLoading || !userInput.trim()
                    ? 'bg-gray-100 text-gray-400'
                    : 'bg-blue-500 text-white hover:bg-blue-600'
                }`}
              >
                <PaperAirplaneIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
             
          <p className="text-xs text-gray-500 mt-2 text-center">
            AI Assistant may produce inaccurate information. Consider verifying important info.
          </p>
        </div>
      </div>
    </div>
  );

  function formatTime(seconds: number) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }
};

export default Chat;