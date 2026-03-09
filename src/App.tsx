import React, { useState, useEffect, useRef } from 'react';
import { Send, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Message {
  id: number;
  username: string;
  content: string;
  timestamp: string;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [username, setUsername] = useState<string | null>(localStorage.getItem('stream_username'));
  const [showUserModal, setShowUserModal] = useState(!username);
  const [tempUsername, setTempUsername] = useState('');
  
  const socketRef = useRef<WebSocket | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${protocol}//${window.location.host}`);
    socketRef.current = socket;

    socket.onmessage = (event) => {
      const parsed = JSON.parse(event.data);
      if (parsed.type === 'history') {
        setMessages(parsed.data);
      } else if (parsed.type === 'chat') {
        setMessages((prev) => [...prev, parsed.data]);
      }
    };

    return () => {
      socket.close();
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !username) return;

    const data = {
      type: 'chat',
      data: {
        username,
        content: input.trim(),
      },
    };

    socketRef.current?.send(JSON.stringify(data));
    setInput('');
  };

  const handleSetUsername = (e: React.FormEvent) => {
    e.preventDefault();
    if (tempUsername.trim()) {
      const name = tempUsername.trim();
      setUsername(name);
      localStorage.setItem('stream_username', name);
      setShowUserModal(false);
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden flex items-center justify-center p-4 md:p-8">
      {/* Background (Blue/Starry) */}
      <div className="starry-bg" />
      <div className="stars" />

      <div className="flex flex-col md:flex-row w-full h-full max-w-7xl gap-4">
        {/* Live Stream Area (Red) */}
        <div className="flex-[3] bg-black border-4 border-red-600 rounded-lg overflow-hidden shadow-2xl relative">
          <iframe 
            className="w-full h-full"
            src="https://www.youtube.com/embed/jfKfPfyJRdk?autoplay=1&mute=1&controls=1" 
            title="Live Stream"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
            allowFullScreen
          ></iframe>
        </div>

        {/* Chat Area (Green) */}
        <div className="flex-1 bg-black/40 backdrop-blur-md border-4 border-green-600 rounded-lg flex flex-col overflow-hidden shadow-2xl">
          <div className="p-3 border-b border-green-600/30 bg-green-600/10">
            <h2 className="text-sm font-bold uppercase tracking-widest text-green-400">Chat ao Vivo</h2>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg) => (
              <div key={msg.id} className="text-sm leading-relaxed">
                <span className="font-bold text-green-400">
                  {msg.username}
                </span>
                <span className="text-white/50 mx-1">:</span>
                <span className="break-words text-white">{msg.content}</span>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <div className="p-4 border-t border-green-600/30">
            {username ? (
              <form onSubmit={sendMessage} className="flex gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Diga algo..."
                  className="flex-1 bg-white/5 border border-green-600/30 rounded px-3 py-2 text-sm outline-none focus:border-green-500 transition-colors"
                />
                <button 
                  type="submit"
                  disabled={!input.trim()}
                  className="bg-green-600 hover:bg-green-500 disabled:opacity-50 p-2 rounded transition-colors"
                >
                  <Send size={18} />
                </button>
              </form>
            ) : (
              <button 
                onClick={() => setShowUserModal(true)}
                className="w-full bg-green-600 hover:bg-green-500 py-2 rounded font-bold text-sm transition-colors"
              >
                Entrar no Chat
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Nickname Modal */}
      <AnimatePresence>
        {showUserModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/90 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-[#111] w-full max-w-sm rounded-xl border-2 border-green-600 p-8 shadow-[0_0_50px_rgba(22,163,74,0.3)]"
            >
              <div className="flex flex-col items-center text-center space-y-6">
                <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center">
                  <MessageSquare size={32} className="text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Qual seu Nick?</h2>
                  <p className="text-white/50 text-sm mt-2">Identifique-se para participar do chat</p>
                </div>
                
                <form onSubmit={handleSetUsername} className="w-full space-y-4">
                  <input
                    autoFocus
                    type="text"
                    value={tempUsername}
                    onChange={(e) => setTempUsername(e.target.value)}
                    placeholder="Seu apelido..."
                    className="w-full bg-black border border-green-600/50 focus:border-green-500 rounded-lg p-3 outline-none transition-all text-center font-medium"
                    maxLength={15}
                  />
                  <button 
                    type="submit"
                    disabled={!tempUsername.trim()}
                    className="w-full bg-green-600 hover:bg-green-500 disabled:opacity-50 py-3 rounded-lg font-bold text-white transition-all"
                  >
                    Entrar
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
