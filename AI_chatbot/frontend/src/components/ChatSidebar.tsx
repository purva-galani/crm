// components/ChatSidebar.tsx
"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { format } from "date-fns";

type Message = {
  _id: string;
  sender: string;
  content: string;
  timestamp: string;
  edited: boolean;
  sessionId?: string;
};

export default function ChatSidebar({ onSelectMessage }: { onSelectMessage: (msg: Message) => void }) {
  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    axios.get("/api/chat/getmessages").then((res) => {
      setMessages(res.data);
    });
  }, []);

  return (
    <div className="w-64 bg-gray-900 text-white h-full overflow-y-auto border-r border-gray-800">
      <h2 className="text-xl font-bold p-4 border-b border-gray-700">Chat History</h2>
      <ul>
        {messages.map((msg) => (
          <li
            key={msg._id}
            onClick={() => onSelectMessage(msg)}
            className="p-4 hover:bg-gray-800 cursor-pointer border-b border-gray-800"
          >
            <div className="text-sm text-gray-400">
              {format(new Date(msg.timestamp), "MMM d, HH:mm")}
            </div>
            <div className="truncate">{msg.content}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
