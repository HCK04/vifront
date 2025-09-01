import React, { useState } from 'react';
import './LoginProtection.css';

const LoginProtection = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    if (username === 'akram' && password === 'akram') {
      setIsAuthenticated(true);
      setError('');
    } else {
      setError('Nom d\'utilisateur ou mot de passe incorrect');
      setUsername('');
      setPassword('');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="login-protection-container">
        <div className="login-protection-content">
          {/* Vi-Santé Logo */}
          <div className="login-logo-container">
            <div className="login-logo">
              <span className="login-logo-text">Vi-Santé</span>
            </div>
          </div>

          {/* Login Form */}
          <div className="login-form-container">
            <h2 className="login-form-title">Connexion requise</h2>
            <form onSubmit={handleLogin} className="login-form">
              <div className="login-form-group">
                <input
                  type="text"
                  placeholder="Nom d'utilisateur"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="login-form-input"
                  required
                />
              </div>
              <div className="login-form-group">
                <input
                  type="password"
                  placeholder="Mot de passe"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="login-form-input"
                  required
                />
              </div>
              {error && <div className="login-error-message">{error}</div>}
              <button type="submit" className="login-form-button">
                Se connecter
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return children;
};

export default LoginProtection;
