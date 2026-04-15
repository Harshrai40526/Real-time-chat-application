import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Send } from 'lucide-react';
import { useSocket } from '../contexts/SocketContext';
import './ChatLayout.css';

const ChatBox = ({ chatUser, currentUser }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const socket = useSocket();

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const token = localStorage.getItem('chatToken');
        const { data } = await axios.get(`http://${window.location.hostname}:5000/api/messages/${chatUser._id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setMessages(data);
      } catch (error) {
        console.error('Error fetching messages:', error);
      }
    };
    if (chatUser) {
      fetchMessages();
      setIsTyping(false);
    }
  }, [chatUser]);

  useEffect(() => {
    if (!socket) return;

    const handleReceive = (data) => {
      if (data.senderId === chatUser._id || data.receiverId === chatUser._id) {
        setMessages(prev => [...prev, data]);
      }
    };

    const handleTyping = (data) => {
      if (data.senderId === chatUser._id) {
        setIsTyping(true);
        setTimeout(() => setIsTyping(false), 2000);
      }
    };

    socket.on('receive_message', handleReceive);
    socket.on('typing', handleTyping);

    return () => {
      socket.off('receive_message', handleReceive);
      socket.off('typing', handleTyping);
    };
  }, [socket, chatUser]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      const token = localStorage.getItem('chatToken');
      const { data } = await axios.post(`http://${window.location.hostname}:5000/api/messages`, {
        receiverId: chatUser._id,
        text: newMessage
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      socket.emit('send_message', data);
      setMessages(prev => [...prev, data]);
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleTypingEvent = () => {
    socket.emit('typing', { senderId: currentUser._id, receiverId: chatUser._id });
  };

  return (
    <div className="chat-box glass-panel">
      <div className="chat-header">
        <div className="avatar secondary-bg">{chatUser.username.charAt(0).toUpperCase()}</div>
        <div className="chat-header-info">
          <h3>{chatUser.username}</h3>
          <span className="status-text">{chatUser.isOnline ? 'Online' : 'Offline'}</span>
        </div>
      </div>

      <div className="messages-container">
        {messages.map((msg, idx) => (
          <div key={idx} className={`message-wrapper ${msg.senderId === currentUser._id ? 'sent' : 'received'}`}>
            <div className={`message-bubble ${msg.senderId === currentUser._id ? 'bg-gradient' : 'bg-received'}`}>
              <p>{msg.text}</p>
              <span className="timestamp">
                {new Date(msg.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="typing-indicator">
            <span className="dot"></span><span className="dot"></span><span className="dot"></span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="message-input-area" onSubmit={sendMessage}>
        <input 
          type="text" 
          placeholder="Type a message..." 
          value={newMessage}
          onChange={(e) => {
            setNewMessage(e.target.value);
            handleTypingEvent();
          }}
        />
        <button type="submit" disabled={!newMessage.trim()} className="send-btn">
          <Send size={20} />
        </button>
      </form>
    </div>
  );
};

export default ChatBox;
