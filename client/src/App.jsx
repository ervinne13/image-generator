import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Home from './pages/Home';
import ProfileGallery from './pages/ProfileGallery';
import SeedConfig from './pages/SeedConfig';
import MyProfiles from './pages/MyProfiles';
import AllOutputs from './pages/AllOutputs';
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

  const guard = (el) => user ? el : <Navigate to="/login" replace />;

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login onLogin={setUser} />} />
      <Route path="/" element={guard(<Home user={user} onLogout={() => setUser(null)} />)} />
      <Route path="/profiles" element={guard(<MyProfiles user={user} />)} />
      <Route path="/gallery/:profileId" element={guard(<ProfileGallery user={user} />)} />
      <Route path="/seed" element={guard(<SeedConfig />)} />
      <Route path="/all-outputs" element={guard(<AllOutputs />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
