// client/src/components/ChatArea.jsx
import { useState, useRef, useEffect } from 'react';
import EchoLogo from './EchoLogo';

// Helper function to format timestamps nicely
const formatTimeAgo = (dateInput) => {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return dateInput; 

  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return "Just now";
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  
  const diffInDays = Math.floor(diffInSeconds / 86400);
  if (diffInDays === 1) return "Yesterday";
  
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

const ChatArea = ({ activeChatId, targetUserId, currentUserId, messageList, typingUser, onSendMessage, onTyping, onStopTyping, hasMoreMessages, onLoadMore,onSendImage }) => {
  const [message, setMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  let typingTimeout = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messageList, typingUser]);

  const handleSend = () => {
    if (message.trim() !== "") {
      onSendMessage(message);
      setMessage("");
      onStopTyping();
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) return alert("File too large. Maximum size is 5MB.");
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSendFile = () => {
    if (selectedFile) {
      onSendImage(selectedFile);
      setSelectedFile(null);  
      setPreviewUrl(null);
    }
  };

  const cancelSelection = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleTyping = (e) => {
    setMessage(e.target.value);
    onTyping();
    
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      onStopTyping();
    }, 2000);
  };

  if (!activeChatId) {
    return (
      <div className="empty-state">
        <EchoLogo size={64} color="#9CA3AF" />
        <h2 style={{ marginTop: '16px' }}>Welcome to Echo</h2>
        <p>Select a recent chat or start a new conversation.</p>
      </div>
    );
  }

  const handleScroll = (e) => {
    // If the user hits the very top (scrollTop === 0)
    if (e.target.scrollTop === 0 && hasMoreMessages) {
      const scrollContainer = e.target;
      const previousScrollHeight = scrollContainer.scrollHeight;

      // Trigger the fetch in App.jsx
      onLoadMore().then(() => {
        setTimeout(() => {
          scrollContainer.scrollTop = scrollContainer.scrollHeight - previousScrollHeight;
        }, 0);
      });
    }
  };

  return (
    <>
      <div className="chat-header">
        <h2>{targetUserId}</h2>
      </div>

      <div className="messages-area" onScroll={handleScroll}>
        {/* NEW: Top Indicator */}
        {!hasMoreMessages ? (
          <div style={{ textAlign: 'center', color: '#9CA3AF', fontSize: '12px', margin: '10px 0' }}>
            This is the beginning of your conversation.
          </div>
        ) : (
          <div style={{ textAlign: 'center', color: '#4F46E5', fontSize: '12px', margin: '10px 0', opacity: 0.8 }}>
            Scroll up to load older messages...
          </div>
        )}
        {messageList.map((msg, index) => {
          const isMe = msg.sender === currentUserId;
          return (
            <div key={index} className={`message-wrapper ${isMe ? 'message-mine' : 'message-theirs'}`}>
              <span className="sender-name">{isMe ? 'You' : msg.sender}</span>
              {msg.imageUrl ? (
                <div style={{ marginTop: '4px', marginBottom: '4px' }}>
                  <img 
                    src={msg.imageUrl} 
                    alt="Chat attachment" 
                    style={{ maxWidth: '250px', borderRadius: '12px', border: '1px solid #E5E7EB' }} 
                  />
                </div>
              ) : (
                <div className="message-bubble">{msg.content}</div>
              )}
              <span className="timestamp">{formatTimeAgo(msg.time || msg.createdAt)}</span>
            </div>
          );
        })}
        
        {typingUser === targetUserId && (
          <div className={`message-wrapper message-theirs`}>
            <span className="sender-name">{typingUser}</span>
            <div className="message-bubble" style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', height: '12px' }}>
              <div className="typing-dots">
                <span style={{ backgroundColor: '#9CA3AF' }}></span>
                <span style={{ backgroundColor: '#9CA3AF' }}></span>
                <span style={{ backgroundColor: '#9CA3AF' }}></span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} /> 
      </div>

      {/* NEW: Image Preview Box (shows up above input when a file is picked) */}
      {previewUrl && (
        <div style={{ padding: '10px 16px', backgroundColor: '#F3F4F6', borderTop: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img src={previewUrl} alt="Preview" style={{ height: '60px', borderRadius: '8px' }} />
          <div style={{ flex: 1, fontSize: '14px', color: '#374151' }}>{selectedFile.name}</div>
          <button onClick={cancelSelection} style={{ padding: '4px 8px', backgroundColor: '#EF4444', color: 'white', borderRadius: '4px', border: 'none', cursor: 'pointer' }}>Cancel</button>
          <button onClick={handleSendFile} style={{ padding: '4px 12px', backgroundColor: '#4F46E5', color: 'white', borderRadius: '4px', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}>Send Image</button>
        </div>
      )}

      {/* The main input bar */}
      <div className="input-area" style={{ display: previewUrl ? 'none' : 'flex' }}>
        {/* Hidden File Input */}
        <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileSelect} style={{ display: 'none' }} />
        
        {/* Paperclip Button */}
        <button 
          onClick={() => fileInputRef.current?.click()} 
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 10px', color: '#6B7280' }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path></svg>
        </button>

        <input 
          type="text" className="chat-input" placeholder="Type your message..." 
          value={message} onChange={handleTyping} 
          onKeyPress={(e) => { if (e.key === 'Enter') handleSend(); }} 
        />
        <button className="send-btn" onClick={handleSend}>Send</button>
      </div>
    </>
  );
};

export default ChatArea;