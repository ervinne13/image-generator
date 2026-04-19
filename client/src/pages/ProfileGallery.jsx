import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { profiles as profilesApi, images as imagesApi } from '../api';

export default function ProfileGallery() {
  const { profileId } = useParams();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    Promise.all([profilesApi.get(profileId), profilesApi.runs(profileId)])
      .then(([p, r]) => { setProfile(p); setRuns(r); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [profileId]);

  const allImages = runs.flatMap((run) =>
    (run.output_files || []).map((f) => ({ ...f, runId: run.id, ranAt: run.ran_at }))
  );

  return (
    <div className="min-h-screen pb-8">
      <div className="sticky top-0 z-30 bg-zinc-950/90 backdrop-blur border-b border-zinc-800 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-zinc-400 hover:text-zinc-200">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h1 className="font-semibold text-zinc-100 leading-tight">{profile?.name || 'Gallery'}</h1>
          <p className="text-xs text-zinc-500">{allImages.length} image{allImages.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center pt-16">
          <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {!loading && allImages.length === 0 && (
        <div className="text-center pt-16 text-zinc-500">
          <p>No outputs yet.</p>
          <p className="text-sm mt-1">Run this profile to generate images.</p>
        </div>
      )}

      {!loading && allImages.length > 0 && (
        <div className="grid grid-cols-2 gap-1 p-1">
          {allImages.map((img, i) => (
            <button
              key={i}
              onClick={() => setSelected(img)}
              className="aspect-square overflow-hidden bg-zinc-800"
            >
              <img
                src={imagesApi.outputUrl(img.filename, img.subfolder, img.type)}
                alt="Output"
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
              />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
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
              <p className="text-xs text-zinc-400">
                {new Date(selected.ranAt).toLocaleString()}
              </p>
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
