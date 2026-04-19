import React, { useState } from 'react';

const DEFAULT_NEGATIVE =
  'text, blurry, low quality, overexposed, harsh shadows, extra fingers deformed hands, extra hands, bad anatomy, watermark, text, logo, cartoon, anime style plastic skin, oversharpened';

export default function NegativePromptToggle({ value, onChange }) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="text-sm text-zinc-500 hover:text-violet-400 transition-colors underline underline-offset-2"
        >
          Set a Negative Prompt?
        </button>
      )}

      {open && (
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-sm font-medium text-zinc-300">Negative Prompt</label>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              Hide
            </button>
          </div>
          <textarea
            value={value || DEFAULT_NEGATIVE}
            onChange={(e) => onChange(e.target.value)}
            rows={3}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-zinc-100 text-sm placeholder-zinc-600 focus:outline-none focus:border-violet-500 resize-none"
          />
          <button
            type="button"
            onClick={() => onChange(DEFAULT_NEGATIVE)}
            className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors mt-1"
          >
            Reset to default
          </button>
        </div>
      )}
    </div>
  );
}
