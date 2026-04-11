// client/src/components/Sidebar.jsx
import { useState } from 'react';
import EchoLogo from './EchoLogo';

const Sidebar = ({ currentUserId, contacts, onlineUsersList, unreadCounts, activeChatId, onLogout, onOpenChat, onStartNewChat }) => {
  const [newChatInput, setNewChatInput] = useState("");

  const handleStartChat = (e) => {
    e.preventDefault();
    onStartNewChat(newChatInput);
    setNewChatInput("");
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="brand-small">
          <EchoLogo size={24} />
          <h2>Echo</h2>
        </div>
        <div className="profile-header">
          <div>
            <span className="user-id-badge">@{currentUserId}</span>
            <div className="status-indicator">
              <span className="status-dot"></span> Online
            </div>
          </div>
          <button className="logout-btn" onClick={onLogout}>Logout</button>
        </div>
      </div>
      
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
        <h4 style={{ fontSize: '12px', color: '#6B7280', textTransform: 'uppercase', marginBottom: '12px', letterSpacing: '0.5px' }}>
          Recent Chats
        </h4>
        
        {contacts.length === 0 ? (
          <p style={{ fontSize: '14px', color: '#9CA3AF', textAlign: 'center', marginTop: '20px' }}>No recent chats.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {contacts.map((chat) => {
              const otherUser = chat.participants.find(p => p.username !== currentUserId);
              if (!otherUser) return null;
              
              const isSelected = activeChatId === chat._id;
              const isOnline = onlineUsersList.includes(otherUser.username);

              return (
                <div 
                  key={chat._id}
                  onClick={() => onOpenChat(chat._id, otherUser.username)}
                  style={{
                    padding: '12px', borderRadius: '8px',
                    backgroundColor: isSelected ? '#EEF2FF' : 'transparent',
                    border: isSelected ? '1px solid #C7D2FE' : '1px solid transparent',
                    cursor: 'pointer', transition: 'all 0.2s ease', display: 'flex', alignItems: 'center', gap: '12px'
                  }}
                >
                  <div style={{ position: 'relative' }}> 
                    <div style={{ 
                      width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#4F46E5', color: 'white', 
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '14px',
                      border: isOnline ? '2px solid #10B981' : 'none'
                    }}>
                      {otherUser.username.charAt(0).toUpperCase()}
                    </div>
                    {isOnline && <div style={{ position: 'absolute', bottom: 0, right: 0, width: '10px', height: '10px', backgroundColor: '#10B981', border: '2px solid #fff', borderRadius: '50%' }}></div>}
                  </div>
                  <div style={{ flex: 1, fontWeight: isSelected ? '600' : '500', color: isSelected ? '#4F46E5' : '#374151', fontSize: '15px' }}>
                    {otherUser.username}
                  </div>
                  {unreadCounts[chat._id] > 0 && (
                    <div style={{ backgroundColor: '#EF4444', color: 'white', fontSize: '11px', fontWeight: 'bold', padding: '2px 8px', borderRadius: '12px' }}>
                      {unreadCounts[chat._id]}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div style={{ padding: '16px', borderTop: '1px solid #E5E7EB', backgroundColor: '#F9FAFB' }}>
        <h4 style={{ fontSize: '12px', color: '#6B7280', textTransform: 'uppercase', marginBottom: '12px' }}>Start New Chat</h4>
        <form onSubmit={handleStartChat} style={{ display: 'flex', gap: '8px' }}>
          <input 
            type="text" className="text-input" placeholder="User ID..." 
            value={newChatInput} onChange={(e) => setNewChatInput(e.target.value)} 
            style={{ padding: '10px', fontSize: '14px' }} required 
          />
          <button type="submit" className="primary-button" style={{ padding: '10px', width: 'auto' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          </button>
        </form>
      </div>
    </div>
  );
};

export default Sidebar;