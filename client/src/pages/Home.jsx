import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { auth, profiles as profilesApi, images as imagesApi, generate as generateApi, user as userApi } from '../api';
import ImageUploader from '../components/ImageUploader';
import PromptInput from '../components/PromptInput';
import NegativePromptToggle from '../components/NegativePromptToggle';
import SeedDisplay from '../components/SeedDisplay';
import ProfileActions from '../components/ProfileActions';

const DEFAULT_NEGATIVE =
  'text, blurry, low quality, overexposed, harsh shadows, extra fingers deformed hands, extra hands, bad anatomy, watermark, text, logo, cartoon, anime style plastic skin, oversharpened';

function GenerationStatus({ status, onDismiss }) {
  if (!status) return null;

  return (
    <div className="fixed inset-x-4 bottom-24 z-40 max-w-lg mx-auto">
      <div className={`rounded-2xl p-4 shadow-xl border ${status.type === 'error' ? 'bg-red-950 border-red-700' : status.type === 'done' ? 'bg-green-950 border-green-700' : 'bg-zinc-900 border-zinc-700'}`}>
        {status.type === 'generating' && (
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin flex-shrink-0" />
            <div className="flex-1">
              <div className="text-sm font-medium text-zinc-200">Generating...</div>
              {status.progress != null && (
                <div className="mt-1.5 bg-zinc-800 rounded-full h-1.5">
                  <div
                    className="bg-violet-500 h-1.5 rounded-full transition-all"
                    style={{ width: `${Math.round((status.progress / status.max) * 100)}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {status.type === 'done' && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm font-medium text-green-300">Generation complete!</div>
              <button onClick={onDismiss} className="text-zinc-500 hover:text-zinc-300">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {status.outputFiles?.map((f, i) => (
                <a key={i} href={imagesApi.outputUrl(f.filename, f.subfolder, f.type)} target="_blank" rel="noopener noreferrer">
                  <img
                    src={imagesApi.outputUrl(f.filename, f.subfolder, f.type)}
                    alt="Output"
                    className="w-full rounded-xl object-cover"
                  />
                </a>
              ))}
            </div>
          </div>
        )}

        {status.type === 'error' && (
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-1">
              <div className="text-sm font-medium text-red-300">Error</div>
              <div className="text-xs text-red-400 mt-0.5">{status.message}</div>
            </div>
            <button onClick={onDismiss} className="text-zinc-500 hover:text-zinc-300">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Home({ user, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [profileList, setProfileList] = useState([]);
  const [activeProfile, setActiveProfile] = useState(null);
  const [imageHistory, setImageHistory] = useState([]);

  const [prompt, setPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState(DEFAULT_NEGATIVE);
  const [image1, setImage1] = useState(null);
  const [image2, setImage2] = useState(null);
  const [seedLocked, setSeedLocked] = useState(false);
  const [seedValue, setSeedValue] = useState(null);

  const [generating, setGenerating] = useState(false);
  const [genStatus, setGenStatus] = useState(null);

  const sseRef = useRef(null);

  // Load profiles and image history on mount
  useEffect(() => {
    profilesApi.list().then(setProfileList).catch(console.error);
    imagesApi.history().then(setImageHistory).catch(console.error);
    userApi.lastInput().then((last) => {
      if (!last) return;
      if (last.prompt) setPrompt(last.prompt);
      if (last.negative_prompt) setNegativePrompt(last.negative_prompt);
      if (last.image1_path) setImage1({ path: resolveImageSrc(last.image1_path), filename: last.image1_path });
      if (last.image2_path) setImage2({ path: resolveImageSrc(last.image2_path), filename: last.image2_path });
      if (last.seed_locked) { setSeedLocked(true); setSeedValue(last.seed_value); }
    }).catch(console.error);
  }, []);

  // Pick up seed config from SeedConfig page
  useEffect(() => {
    if (location.state?.seedLocked !== undefined) {
      setSeedLocked(location.state.seedLocked);
      setSeedValue(location.state.seedValue);
      navigate('/', { replace: true, state: {} });
    }
  }, [location.state]);

  // Connect SSE on mount
  useEffect(() => {
    const es = new EventSource('/api/generate/status', { withCredentials: true });
    sseRef.current = es;
    es.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.type === 'progress') {
        setGenStatus({ type: 'generating', progress: msg.value, max: msg.max });
      } else if (msg.type === 'done') {
        setGenerating(false);
        setGenStatus({ type: 'done', outputFiles: msg.outputFiles });
        profilesApi.list().then(setProfileList).catch(console.error);
      } else if (msg.type === 'error') {
        setGenerating(false);
        setGenStatus({ type: 'error', message: msg.message });
      } else if (msg.type === 'timeout') {
        setGenerating(false);
        setGenStatus({ type: 'error', message: 'Generation timed out.' });
      }
    };
    return () => es.close();
  }, []);

  const resolveImageSrc = (imgPath) => {
    if (!imgPath) return null;
    if (imgPath.startsWith('samples/')) return `/${imgPath}`;
    return imagesApi.fileUrl(imgPath.split('/').pop());
  };

  const applyProfile = (profile) => {
    setActiveProfile(profile);
    if (!profile) return;
    setPrompt(profile.prompt || '');
    setNegativePrompt(profile.negative_prompt || DEFAULT_NEGATIVE);
    if (profile.image1_path) setImage1({ path: resolveImageSrc(profile.image1_path), filename: profile.image1_path });
    else setImage1(null);
    if (profile.image2_path) setImage2({ path: resolveImageSrc(profile.image2_path), filename: profile.image2_path });
    else setImage2(null);
    setSeedLocked(!!profile.seed_locked);
    setSeedValue(profile.seed_value);
  };

  const handleSaveProfile = async (name) => {
    const created = await profilesApi.create({
      name,
      prompt,
      negative_prompt: negativePrompt,
      image1_path: image1?.filename || null,
      image2_path: image2?.filename || null,
      seed_locked: seedLocked,
      seed_value: seedValue,
    });
    setProfileList((prev) => [created, ...prev]);
    setActiveProfile(created);
  };

  const handleUpdateProfile = async () => {
    if (!activeProfile) return;
    const updated = await profilesApi.update(activeProfile.id, {
      prompt,
      negative_prompt: negativePrompt,
      image1_path: image1?.filename || null,
      image2_path: image2?.filename || null,
      seed_locked: seedLocked,
      seed_value: seedValue,
    });
    setProfileList((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setActiveProfile(updated);
  };

  const handleRun = async () => {
    if (!prompt.trim()) return;
    setGenerating(true);
    setGenStatus({ type: 'generating' });

    try {
      await generateApi.run({
        profileId: activeProfile?.id || null,
        prompt,
        negativePrompt,
        image1Path: image1?.filename || null,
        image2Path: image2?.filename || null,
        seedLocked,
        seedValue,
      });
    } catch (err) {
      setGenerating(false);
      setGenStatus({ type: 'error', message: err.message });
    }
  };

  const handleLogout = async () => {
    await auth.logout();
    onLogout();
  };

  return (
    <div className="min-h-screen pb-32">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-zinc-950/90 backdrop-blur border-b border-zinc-800 px-4 py-3 flex items-center justify-between">
        <h1 className="font-semibold text-zinc-100">Image Generator</h1>
        <div className="flex items-center gap-3">
          {user.username === import.meta.env.VITE_SECRET_USERNAME && (
            <button
              onClick={() => navigate('/all-outputs')}
              className="text-xs text-violet-400 hover:text-violet-300 transition-colors"
            >
              All images
            </button>
          )}
          <button
            onClick={() => navigate('/profiles')}
            className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            {user.username}
          </button>
          <button onClick={handleLogout} className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
            Sign out
          </button>
        </div>
      </div>

      <div className="px-4 py-6 max-w-lg mx-auto space-y-6">
        {/* Profile actions */}
        <ProfileActions
          profileList={profileList}
          activeProfile={activeProfile}
          onProfileSelect={applyProfile}
          onProfileSave={handleSaveProfile}
          onProfileUpdate={handleUpdateProfile}
          onViewGallery={() => activeProfile && navigate(`/gallery/${activeProfile.id}`)}
        />

        {/* Images */}
        <ImageUploader
          image1={image1}
          image2={image2}
          onImage1Change={(v) => { setImage1(v); if (!v) setImage2(null); }}
          onImage2Change={image1 ? setImage2 : undefined}
          imageHistory={imageHistory}
        />

        {/* Prompt */}
        <PromptInput
          value={prompt}
          onChange={setPrompt}
          savedPrompts={profileList}
        />

        {/* Negative prompt */}
        <NegativePromptToggle value={negativePrompt} onChange={setNegativePrompt} />

        {/* Seed */}
        <SeedDisplay
          seedLocked={seedLocked}
          seedValue={seedValue}
          onNavigate={() => navigate('/seed', { state: { seedLocked, seedValue } })}
        />
      </div>

      {/* Run button */}
      <div className="fixed bottom-0 inset-x-0 bg-zinc-950/95 backdrop-blur border-t border-zinc-800 px-4 py-4">
        <div className="max-w-lg mx-auto">
          <button
            onClick={handleRun}
            disabled={generating || !prompt.trim()}
            className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-2xl transition-colors text-lg"
          >
            {generating ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-5 h-5 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                Generating...
              </span>
            ) : (
              'Generate'
            )}
          </button>
        </div>
      </div>

      {/* Status overlay */}
      <GenerationStatus status={genStatus} onDismiss={() => setGenStatus(null)} />
    </div>
  );
}
