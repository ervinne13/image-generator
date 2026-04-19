import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export default function SeedConfig() {
  const navigate = useNavigate();
  const location = useLocation();

  const existing = location.state || {};
  const [seedLocked, setSeedLocked] = useState(existing.seedLocked || false);
  const [seedValue, setSeedValue] = useState(existing.seedValue || '');

  const save = () => {
    const val = seedLocked ? parseInt(seedValue, 10) : null;
    if (seedLocked && (isNaN(val) || val < 0)) {
      alert('Please enter a valid positive integer seed value.');
      return;
    }
    navigate('/', { state: { seedLocked, seedValue: val } });
  };

  return (
    <div className="min-h-screen px-4 py-6 max-w-lg mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="text-zinc-400 hover:text-zinc-200">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-xl font-bold">Seed Configuration</h1>
      </div>

      <div className="space-y-6">
        <div className="bg-zinc-800 rounded-xl p-4">
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <div className="font-medium text-zinc-100">Lock Seed</div>
              <div className="text-sm text-zinc-400">Disable randomization and use a fixed seed</div>
            </div>
            <div
              className={`w-12 h-6 rounded-full transition-colors relative ${seedLocked ? 'bg-violet-600' : 'bg-zinc-600'}`}
              onClick={() => setSeedLocked(!seedLocked)}
            >
              <div
                className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${seedLocked ? 'translate-x-6' : 'translate-x-0.5'}`}
              />
            </div>
          </label>
        </div>

        {seedLocked && (
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1">Seed Value</label>
            <input
              type="number"
              min="0"
              value={seedValue}
              onChange={(e) => setSeedValue(e.target.value)}
              placeholder="Enter a positive integer"
              className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-zinc-100 focus:outline-none focus:border-violet-500"
            />
          </div>
        )}

        {!seedLocked && (
          <p className="text-sm text-zinc-500">
            A random 15-digit seed will be generated on each run.
          </p>
        )}

        <button
          onClick={save}
          className="w-full bg-violet-600 hover:bg-violet-500 text-white font-medium py-3 rounded-xl transition-colors"
        >
          Save
        </button>
      </div>
    </div>
  );
}
