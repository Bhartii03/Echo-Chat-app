// client/src/components/Auth.jsx
import { useState } from 'react';
import EchoLogo from './EchoLogo';

const Auth = ({ onLogin, onRegister }) => {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");

  const toggleMode = () => {
    setIsLoginMode(!isLoginMode);
    setUserId("");
    setPassword("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isLoginMode) {
      onLogin(userId, password);
    } else {
      onRegister(userId, password);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-card">
        <div className="brand-logo">
          <EchoLogo size={36} />
          <h1 className="app-name-large">Echo</h1>
        </div>

        <h2 className="login-title">{isLoginMode ? 'Welcome Back' : 'Create an Account'}</h2>
        <p className="login-subtitle">
          {isLoginMode ? 'Enter your details to access the secure portal.' : 'Sign up to start secure messaging.'}
        </p>
        
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label">User ID</label>
            <input type="text" className="text-input" value={userId} onChange={(e) => setUserId(e.target.value)} required />
          </div>
          <div className="input-group">
            <label className="input-label">Password</label>
            <input type="password" className="text-input" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button type="submit" className="primary-button">{isLoginMode ? 'Log In' : 'Sign Up'}</button>
        </form>

        <div style={{ marginTop: '25px', fontSize: '14px', color: '#6c757d' }}>
          {isLoginMode ? "Don't have an account? " : "Already have an account? "}
          <span onClick={toggleMode} style={{ color: '#4F46E5', cursor: 'pointer', fontWeight: 'bold' }}>
            {isLoginMode ? 'Sign Up' : 'Log In'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default Auth;