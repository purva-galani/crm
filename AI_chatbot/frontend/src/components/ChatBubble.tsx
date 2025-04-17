import React from 'react';

interface ChatBubbleProps {
  sender: 'user' | 'ai';
  message: React.ReactNode;
}

const ChatBubble: React.FC<ChatBubbleProps> = ({ sender, message }) => {
  const isUser = sender === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`relative max-w-[85%] rounded-2xl p-4 text-sm whitespace-pre-line shadow-sm
        ${isUser 
          ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-br-none' 
          : 'bg-white text-gray-800 rounded-bl-none border border-gray-100'}`}>
        {message}
        {isUser ? (
          <div className="absolute -right-1 bottom-0 w-3 h-3 bg-blue-500 transform skew-x-12"></div>
        ) : (
          <div className="absolute -left-1 bottom-0 w-3 h-3 bg-white border-l border-b border-gray-100 transform -skew-x-12"></div>
        )}
      </div>
    </div>
  );
};

export default ChatBubble;