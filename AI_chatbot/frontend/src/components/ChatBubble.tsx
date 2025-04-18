import React, { useState } from 'react';
import { FiCopy, FiCheck } from 'react-icons/fi';
import { ReactElement, PropsWithChildren } from 'react';

interface ChatBubbleProps {
  sender: 'user' | 'ai';
  message: React.ReactNode;
  timestamp?: Date;
  showHeader?: boolean; // Optional prop to control header visibility
}

const ChatBubble: React.FC<ChatBubbleProps> = ({ 
  sender, 
  message, 
  timestamp, 
  showHeader = true // Default to true for always visible
}) => {
  const isUser = sender === 'user';
  const [copied, setCopied] = useState(false);

  const copyMessage = async () => {
    try {
      let text = '';
      
      if (typeof message === 'string') {
        text = message;
      } else if (React.isValidElement(message)) {
        text = extractTextFromReactNode(message);
      }

      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  const extractTextFromReactNode = (node: React.ReactNode): string => {
    if (typeof node === 'string') return node;
    if (Array.isArray(node)) return node.map(extractTextFromReactNode).join('');
    if (React.isValidElement(node)) {
      const element = node as React.ReactElement<PropsWithChildren<{}>>;
      return extractTextFromReactNode(element.props.children);
    }
    return '';
  };

  const formatTime = (date?: Date) => {
    if (!date) return '';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className={`relative flex ${isUser ? 'justify-end' : 'justify-start'} mb-6`}>
      {/* Fixed message header */}
      {showHeader && (
        <div className={`absolute -top-5 flex items-center gap-2 text-xs ${
          isUser ? 'right-0' : 'left-0'
        }`}>
          {timestamp && (
            <span className={`${isUser ? 'text-blue-400' : 'text-gray-500'}`}>
              {formatTime(timestamp)}
            </span>
          )}
            <button
              onClick={copyMessage}
              className={`p-1 rounded-md transition-colors ${
                isUser 
                  ? 'text-blue-300 hover:text-blue-100' 
                  : 'text-gray-400 hover:text-gray-600'
              }`}
              aria-label="Copy message"
              >
              {copied ? (
                <div className="flex items-center">
                  <FiCheck className="text-blue-500" />
                  <span className="text-xs text-blue-500 ml-1">Copied!</span>
                </div>
              ) : (
                <div className="flex items-center">
                  <FiCopy className="text-gray-600" />
                  <span className="text-xs ml-1 text-gray-600">Copy</span>
                </div>
              )}
            </button>
        </div>
      )}

      {/* Message bubble */}
      <div className={`relative max-w-[85%] rounded-2xl p-4 text-sm whitespace-pre-line shadow-sm
        ${isUser 
          ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-br-none' 
          : 'bg-white text-gray-800 rounded-bl-none border border-gray-100'}`}>
        <div className="flex-1">{message}</div>
      </div>
    </div>
  );
};

export default ChatBubble;