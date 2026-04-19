import React, { useState } from 'react';

export default function ProfileActions({
  profileList,
  activeProfile,
  onProfileSelect,
  onProfileSave,
  onProfileUpdate,
  onViewGallery,
}) {
  const [showPicker, setShowPicker] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!saveName.trim()) return;
    setSaving(true);
    try {
      await onProfileSave(saveName.trim());
      setShowSaveModal(false);
      setSaveName('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Active profile indicator */}
      {activeProfile && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-zinc-500">Profile:</span>
          <span className="text-violet-300 font-medium">{activeProfile.name}</span>
        </div>
      )}

      {/* Toggle picker link */}
      <button
        type="button"
        onClick={() => setShowPicker(!showPicker)}
        className="text-sm text-zinc-500 hover:text-violet-400 transition-colors underline underline-offset-2"
      >
        {showPicker ? 'Hide profiles' : activeProfile ? 'Switch profile' : 'Use a saved profile?'}
      </button>

      {/* Inline profile list */}
      {showPicker && (
        <div className="bg-zinc-800/60 border border-zinc-700 rounded-xl overflow-hidden">
          {profileList.length === 0 && (
            <p className="text-sm text-zinc-500 px-4 py-3">No saved profiles yet.</p>
          )}

          {profileList.length > 0 && (
            <>
              {activeProfile && (
                <button
                  className="w-full text-left px-4 py-3 text-sm text-zinc-400 hover:bg-zinc-700 transition-colors border-b border-zinc-700"
                  onClick={() => { onProfileSelect(null); setShowPicker(false); }}
                >
                  Clear profile selection
                </button>
              )}
              {profileList.map((p) => (
                <button
                  key={p.id}
                  className={`w-full text-left px-4 py-3 hover:bg-zinc-700 transition-colors border-b border-zinc-700 last:border-0 ${activeProfile?.id === p.id ? 'bg-zinc-700/60' : ''}`}
                  onClick={() => { onProfileSelect(p); setShowPicker(false); }}
                >
                  <div className="text-sm font-medium text-zinc-200">{p.name}</div>
                  <div className="text-xs text-zinc-500 mt-0.5 line-clamp-2">{p.prompt.slice(0, 100)}</div>
                </button>
              ))}
            </>
          )}
        </div>
      )}

      {/* Actions row */}
      <div className="flex flex-wrap gap-2">
        {activeProfile ? (
          <>
            <button
              type="button"
              onClick={onProfileUpdate}
              className="text-sm bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-300 transition-colors"
            >
              Update profile
            </button>
            <button
              type="button"
              onClick={onViewGallery}
              className="text-sm bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-300 transition-colors"
            >
              View gallery
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setShowSaveModal(true)}
            className="text-sm bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-300 transition-colors"
          >
            Save as profile
          </button>
        )}
      </div>

      {/* Save name modal (bottom sheet) */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-black/70 flex items-end justify-center z-50 px-4 pb-8">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-6 w-full max-w-sm">
            <h3 className="font-semibold text-zinc-100 mb-4">Save Profile</h3>
            <input
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="Profile name"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-zinc-100 focus:outline-none focus:border-violet-500 mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={() => setShowSaveModal(false)}
                className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 py-2.5 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !saveName.trim()}
                className="flex-1 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white py-2.5 rounded-xl transition-colors"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
