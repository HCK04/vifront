import React, { useState } from "react";

export default function GlobalLogin({ children }) {
  const [loggedIn, setLoggedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = (e) => {
    e.preventDefault();
    if (username === "akram" && password === "akram") {
      setLoggedIn(true);
      setError("");
    } else {
      setError("Accès refusé.");
    }
  };

  if (!loggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <form
          onSubmit={handleLogin}
          className="bg-white p-8 rounded-xl shadow-lg flex flex-col gap-4 w-full max-w-xs"
        >
          <h2 className="text-xl font-bold text-center mb-2">Connexion</h2>
          <input
            type="text"
            placeholder="Nom d'utilisateur"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="border rounded px-3 py-2"
            autoFocus
          />
          <input
            type="password"
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="border rounded px-3 py-2"
          />
          <button
            type="submit"
            className="bg-blue-600 text-white font-bold py-2 rounded hover:bg-blue-700"
          >
            Se connecter
          </button>
          {error && (
            <div className="text-red-500 text-center text-sm">{error}</div>
          )}
        </form>
      </div>
    );
  }

  return <>{children}</>;
}