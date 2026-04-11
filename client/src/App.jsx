import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import io from 'socket.io-client';
import toast, { Toaster } from 'react-hot-toast'; 
import Auth from './components/Auth';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import './App.css'; 

const socket = io.connect("https://echo-backend-uoxs.onrender.com");

function App() {
  const [currentUserId, setCurrentUserId] = useState("");
  const [token, setToken] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  
  const [targetUserId, setTargetUserId] = useState("");
  const [activeChatId, setActiveChatId] = useState(null);
  const [messageList, setMessageList] = useState([]);

  const [page, setPage] = useState(1);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  
  const [contacts, setContacts] = useState([]); 
  const [onlineUsersList, setOnlineUsersList] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [typingUser, setTypingUser] = useState(null);

  const contactsRef = useRef([]); 
  useEffect(() => { contactsRef.current = contacts; }, [contacts]);

  // --- API Helpers ---
  const fetchContactsList = async (authToken) => {
    try {
      const config = { headers: { Authorization: `Bearer ${authToken}` } };
      const response = await axios.get("https://echo-backend-uoxs.onrender.com/api/chat", config);
      setContacts(response.data);
      const dbUnreadCounts = {};
      response.data.forEach(chat => {
        if (chat.unreadCount > 0) dbUnreadCounts[chat._id] = chat.unreadCount; 
      });
      setUnreadCounts(prev => ({ ...prev, ...dbUnreadCounts }));
    } catch (error) {
      console.error("Failed to fetch contacts", error);
    }
  };

  // --- Auto-Login ---
  useEffect(() => {
    const savedToken = localStorage.getItem("chat_token");
    const savedUserId = localStorage.getItem("chat_user");

    if (savedToken && savedUserId) {
      setToken(savedToken);
      setCurrentUserId(savedUserId);
      setIsLoggedIn(true);
      socket.emit("user_login", savedUserId);
      fetchContactsList(savedToken);

      const savedTargetUser = localStorage.getItem("target_user");
      const savedActiveChat = localStorage.getItem("active_chat");

      if (savedTargetUser && savedActiveChat) {
        setTargetUserId(savedTargetUser);
        setActiveChatId(savedActiveChat);
        socket.emit("join_room", savedActiveChat);
        
        const config = { headers: { Authorization: `Bearer ${savedToken}` } };
        
        // UPDATED: Ask for page 1 and use the new .then() structure
        axios.get(`https://echo-backend-uoxs.onrender.com/api/message/${savedActiveChat}?page=1&limit=20`, config)
          .then(res => {
            setMessageList(res.data.messages);
            setHasMoreMessages(res.data.hasMore);
            setPage(2);
          })
          .catch(err => console.error("Failed to restore history", err));
      }
    }
  }, []);

  // --- Sockets ---
  useEffect(() => {
    const receiveMessageHandler = (data) => {
      if (data.room === activeChatId) {
        setMessageList((list) => [...list, data]);
      } else {
        setUnreadCounts((prev) => ({ ...prev, [data.room]: (prev[data.room] || 0) + 1 }));
        toast.success(`New message from ${data.sender}`);
        const isKnownChat = contactsRef.current.some(chat => chat._id === data.room);
        if (!isKnownChat) {
          const currentToken = localStorage.getItem("chat_token");
          if (currentToken) fetchContactsList(currentToken);
        }
      }
    };

    const onlineUsersHandler = (users) => setOnlineUsersList(users);
    const handleTyping = (username) => setTypingUser(username);
    const handleStopTyping = () => setTypingUser(null);

    socket.on("receive_message", receiveMessageHandler);
    socket.on("update_online_users", onlineUsersHandler);
    socket.on("display_typing", handleTyping);
    socket.on("hide_typing", handleStopTyping);

    return () => {
      socket.off("receive_message", receiveMessageHandler);
      socket.off("update_online_users", onlineUsersHandler);
      socket.off("display_typing", handleTyping);
      socket.off("hide_typing", handleStopTyping);
    };
  }, [activeChatId]); 

  // --- Auth Actions ---
  const handleAuth = async (userId, userPassword, isLogin) => {
    const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";
    const loadingToast = toast.loading("Processing...");
    try {
      const response = await axios.post(`https://echo-backend-uoxs.onrender.com${endpoint}`, { username: userId, password: userPassword });
      localStorage.setItem("chat_token", response.data.token);
      localStorage.setItem("chat_user", userId);
      setToken(response.data.token);
      setCurrentUserId(userId);
      setIsLoggedIn(true);
      socket.emit("user_login", userId);
      fetchContactsList(response.data.token);
      toast.success(isLogin ? `Welcome back, ${userId}!` : "Account created successfully!", { id: loadingToast });
    } catch (error) {
      toast.error(error.response?.data?.error || "Authentication failed.", { id: loadingToast });
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    socket.disconnect();
    setTimeout(() => socket.connect(), 1000); 
    setIsLoggedIn(false); setToken(null); setCurrentUserId(""); setTargetUserId(""); setActiveChatId(null); setMessageList([]); setContacts([]);
    toast.success("Logged out successfully");
  };

  // --- Chat Actions ---
  const handleOpenChat = async (chatId, otherUserName) => {
    setTargetUserId(otherUserName);
    setActiveChatId(chatId);
    socket.emit("join_room", chatId);
    localStorage.setItem("target_user", otherUserName);
    localStorage.setItem("active_chat", chatId);

    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const historyResponse = await axios.get(`https://echo-backend-uoxs.onrender.com/api/message/${chatId}?page=1&limit=20`, config);
      setMessageList(historyResponse.data.messages);
      setHasMoreMessages(historyResponse.data.hasMore);
      setPage(2);

      setUnreadCounts((prev) => { const newCounts = { ...prev }; delete newCounts[chatId]; return newCounts; });
      await axios.put(`https://echo-backend-uoxs.onrender.com/api/message/mark-read/${chatId}`, {}, config);
    } catch (error) {
      toast.error("Failed to load message history.");
    }
  };

  const handleStartNewChat = async (newUserId) => {
    if (newUserId === currentUserId) return toast.error("You cannot start a chat with yourself.");
    const loadingToast = toast.loading(`Connecting to ${newUserId}...`);

    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const response = await axios.post("https://echo-backend-uoxs.onrender.com/api/chat/access", { currentUserId, targetUserId: newUserId }, config);
      const hiddenRoomId = response.data._id; 
      
      handleOpenChat(hiddenRoomId, newUserId);
      
      fetchContactsList(token); 
      toast.success("Connected!", { id: loadingToast });
    } catch (error) {
      toast.error("User not found.", { id: loadingToast });
    }
  };

  const handleSendMessage = async (msgContent) => {
    const messageData = { room: activeChatId, sender: currentUserId, content: msgContent, time: new Date().toISOString() };
    socket.emit("send_message", messageData);
    setMessageList((list) => [...list, messageData]);

    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post("https://echo-backend-uoxs.onrender.com/api/message", messageData, config);
    } catch (error) {
      toast.error("Failed to save message.");
    }
  };

  const handleSendImage = async (imageFile) => {
    const loadingToast = toast.loading("Uploading image...");
    
    try {
      // 1. Prepare the file for the backend (Multipart Form Data)
      const formData = new FormData();
      formData.append("image", imageFile); // 'image' MUST match the name in your backend multer setup

      const config = { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } };
      
      // 2. Upload to backend -> Cloudinary
      const uploadResponse = await axios.post("https://echo-backend-uoxs.onrender.com/api/upload", formData, config);
      const secureImageUrl = uploadResponse.data.imageUrl;

      // 3. Construct the message object with the new URL
      const messageData = { 
        room: activeChatId, 
        sender: currentUserId, 
        content: "📸 Image", // Fallback text
        imageUrl: secureImageUrl, // The Cloudinary link!
        time: new Date().toISOString() 
      };

      // 4. Update UI and broadcast via Socket
      socket.emit("send_message", messageData);
      setMessageList((list) => [...list, messageData]);

      // 5. Save to MongoDB
      const dbConfig = { headers: { Authorization: `Bearer ${token}` } };
      await axios.post("https://echo-backend-uoxs.onrender.com/api/message", messageData, dbConfig);
      
      toast.success("Image sent!", { id: loadingToast });
    } catch (error) {
      console.error("Upload Error:", error);
      toast.error("Failed to upload image.", { id: loadingToast });
    }
  };

  // --- Infinite Scroll Fetcher ---
  const handleLoadMoreMessages = async () => {
    if (!hasMoreMessages || !activeChatId) return;

    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const response = await axios.get(`https://echo-backend-uoxs.onrender.com/api/message/${activeChatId}?page=${page}&limit=20`, config);

      // Prepend older messages to the top of the array
      setMessageList(prev => [...response.data.messages, ...prev]);
      setHasMoreMessages(response.data.hasMore);
      setPage(prev => prev + 1);
    } catch (error) {
      console.error("Failed to load older messages", error);
    }
  };

  return (
    <>
      <Toaster position="top-center" reverseOrder={false} />
      {!isLoggedIn ? (
        <Auth onLogin={(id, pwd) => handleAuth(id, pwd, true)} onRegister={(id, pwd) => handleAuth(id, pwd, false)} />
      ) : (
        <div className="app-container">
          <Sidebar 
            currentUserId={currentUserId} contacts={contacts} onlineUsersList={onlineUsersList}
            unreadCounts={unreadCounts} activeChatId={activeChatId} onLogout={handleLogout}
            onOpenChat={handleOpenChat} onStartNewChat={handleStartNewChat}
          />
          <div className="chat-window">
            <ChatArea 
              activeChatId={activeChatId} targetUserId={targetUserId} currentUserId={currentUserId}
              messageList={messageList} typingUser={typingUser} onSendMessage={handleSendMessage}
              onTyping={() => socket.emit("typing", { room: activeChatId, username: currentUserId })}
              onStopTyping={() => socket.emit("stop_typing", activeChatId)}
              
              // NEW PROPS
              hasMoreMessages={hasMoreMessages}
              onLoadMore={handleLoadMoreMessages}
              onSendImage={handleSendImage}
            />
          </div>
        </div>
      )}
    </>
  );
}

export default App;