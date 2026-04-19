import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Home from './pages/Home';
import ProfileGallery from './pages/ProfileGallery';
import SeedConfig from './pages/SeedConfig';
import { auth } from './api';

export default function App() {
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    auth.me().then(setUser).catch(() => setUser(null));
  }, []);

  if (user === undefined) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login onLogin={setUser} />}
      />
      <Route
        path="/"
        element={user ? <Home user={user} onLogout={() => setUser(null)} /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/gallery/:profileId"
        element={user ? <ProfileGallery user={user} /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/seed"
        element={user ? <SeedConfig /> : <Navigate to="/login" replace />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
