import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { profiles as profilesApi, images as imagesApi } from '../api';

export default function MyProfiles({ user }) {
  const navigate = useNavigate();
  const [profileList, setProfileList] = useState([]);
  const [previews, setPreviews] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    profilesApi.list().then(async (list) => {
      setProfileList(list);
      setLoading(false);

      // Load last output image for each profile as a preview
      const previewMap = {};
      await Promise.all(
        list.map(async (p) => {
          try {
            const runs = await profilesApi.runs(p.id);
            for (const run of runs) {
              if (run.output_files?.length) {
                previewMap[p.id] = run.output_files[0];
                break;
              }
            }
          } catch {}
        })
      );
      setPreviews(previewMap);
    }).catch(console.error);
  }, []);

  return (
    <div className="min-h-screen pb-8">
      <div className="sticky top-0 z-30 bg-zinc-950/90 backdrop-blur border-b border-zinc-800 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate('/')} className="text-zinc-400 hover:text-zinc-200">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h1 className="font-semibold text-zinc-100">{user.username}</h1>
          <p className="text-xs text-zinc-500">Saved profiles</p>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center pt-16">
          <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {!loading && profileList.length === 0 && (
        <div className="text-center pt-16 px-4 text-zinc-500">
          <p>No saved profiles yet.</p>
          <p className="text-sm mt-1">Create one from the main screen.</p>
        </div>
      )}

      {!loading && profileList.length > 0 && (
        <div className="max-w-lg mx-auto divide-y divide-zinc-800">
          {profileList.map((p) => {
            const preview = previews[p.id];
            return (
              <button
                key={p.id}
                onClick={() => navigate(`/gallery/${p.id}`)}
                className="w-full flex items-center gap-4 px-4 py-4 hover:bg-zinc-900 transition-colors text-left"
              >
                {/* Preview thumbnail */}
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-zinc-800 flex-shrink-0">
                  {preview ? (
                    <img
                      src={imagesApi.outputUrl(preview.filename, preview.subfolder, preview.type)}
                      alt={p.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <svg className="w-6 h-6 text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="font-medium text-zinc-100">{p.name}</div>
                  <div className="text-xs text-zinc-500 mt-0.5 line-clamp-2">{p.prompt}</div>
                  {p.updated_at && (
                    <div className="text-xs text-zinc-600 mt-1">
                      Updated {new Date(p.updated_at).toLocaleDateString()}
                    </div>
                  )}
                </div>

                <svg className="w-4 h-4 text-zinc-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
