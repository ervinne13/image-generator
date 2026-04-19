import React, { useState } from 'react';

export default function PromptInput({ value, onChange, savedPrompts = [] }) {
  const [showHistory, setShowHistory] = useState(false);

  return (
    <div className="relative">
      <div className="flex items-center justify-between mb-1">
        <label className="text-sm font-medium text-zinc-300">Prompt</label>
        {savedPrompts.length > 0 && (
          <button
            type="button"
            onClick={() => setShowHistory(!showHistory)}
            className="text-xs text-violet-400 hover:text-violet-300 transition-colors"
          >
            {showHistory ? 'Hide' : 'Saved prompts'}
          </button>
        )}
      </div>

      {showHistory && (
        <div className="mb-2 bg-zinc-800 border border-zinc-700 rounded-xl overflow-hidden shadow-xl max-h-48 overflow-y-auto">
          {savedPrompts.map((p) => (
            <button
              key={p.id}
              className="w-full text-left px-3 py-2 hover:bg-zinc-700 transition-colors"
              onClick={() => {
                onChange(p.prompt);
                setShowHistory(false);
              }}
            >
              <div className="text-xs font-medium text-violet-300">{p.name}</div>
              <div className="text-xs text-zinc-400 truncate">{p.prompt.slice(0, 80)}…</div>
            </button>
          ))}
        </div>
      )}

      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Describe what you want to generate..."
        rows={5}
        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-zinc-100 text-sm placeholder-zinc-600 focus:outline-none focus:border-violet-500 resize-none"
      />
    </div>
  );
}
