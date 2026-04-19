import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { admin, images as imagesApi } from '../api';

export default function AllOutputs() {
  const navigate = useNavigate();
  const [outputs, setOutputs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    admin.allOutputs().then(setOutputs).catch(console.error).finally(() => setLoading(false));
  }, []);

  const groupedByProfile = outputs.reduce((acc, img) => {
    const key = img.profileName;
    if (!acc[key]) acc[key] = { profileId: img.profileId, items: [] };
    acc[key].items.push(img);
    return acc;
  }, {});

  return (
    <div className="min-h-screen pb-8">
      <div className="sticky top-0 z-30 bg-zinc-950/90 backdrop-blur border-b border-zinc-800 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate('/')} className="text-zinc-400 hover:text-zinc-200">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h1 className="font-semibold text-zinc-100">All Outputs</h1>
          <p className="text-xs text-zinc-500">{outputs.length} image{outputs.length !== 1 ? 's' : ''} total</p>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center pt-16">
          <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {!loading && outputs.length === 0 && (
        <div className="text-center pt-16 text-zinc-500">No outputs yet.</div>
      )}

      {!loading && outputs.length > 0 && (
        <div className="space-y-6 py-4">
          {Object.entries(groupedByProfile).map(([profileName, { profileId, items }]) => (
            <div key={profileName}>
              <div className="flex items-center justify-between px-4 mb-2">
                <h2 className="text-sm font-semibold text-zinc-300">{profileName}</h2>
                <button
                  onClick={() => navigate(`/gallery/${profileId}`)}
                  className="text-xs text-violet-400 hover:text-violet-300 transition-colors"
                >
                  View gallery →
                </button>
              </div>
              <div className="grid grid-cols-3 gap-0.5 px-0">
                {items.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setSelected(img)}
                    className="aspect-square overflow-hidden bg-zinc-800"
                  >
                    <img
                      src={imagesApi.outputUrl(img.filename, img.subfolder, img.type)}
                      alt={img.profileName}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                    />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div className="relative max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
            <img
              src={imagesApi.outputUrl(selected.filename, selected.subfolder, selected.type)}
              alt="Output"
              className="w-full rounded-2xl"
            />
            <div className="flex items-center justify-between mt-3">
              <div>
                <p className="text-sm text-zinc-300 font-medium">{selected.profileName}</p>
                <p className="text-xs text-zinc-500">{selected.username} · {new Date(selected.ranAt).toLocaleString()}</p>
              </div>
              <div className="flex gap-2">
                <a
                  href={imagesApi.outputUrl(selected.filename, selected.subfolder, selected.type)}
                  download={selected.filename}
                  className="text-sm bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-1.5 rounded-lg transition-colors"
                >
                  Download
                </a>
                <button
                  onClick={() => setSelected(null)}
                  className="text-sm bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-1.5 rounded-lg transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
