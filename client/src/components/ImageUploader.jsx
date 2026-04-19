import React, { useRef, useState } from 'react';
import { images as imagesApi } from '../api';

function ImageSlot({ label, value, onSet, onClear, imageHistory }) {
  const fileRef = useRef();
  const [showHistory, setShowHistory] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const result = await imagesApi.upload(file);
      onSet({ filename: result.filename, path: result.path, label: result.original_name });
    } catch (err) {
      alert(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const preview = value?.path
    ? value.path
    : value?.filename
    ? imagesApi.fileUrl(value.filename)
    : null;

  return (
    <div>
      {/* Upload area */}
      <div
        className="relative w-full aspect-video bg-zinc-800 border-2 border-dashed border-zinc-600 rounded-xl overflow-hidden flex flex-col items-center justify-center cursor-pointer hover:border-violet-500 transition-colors"
        onClick={() => !value && fileRef.current.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFile(e.dataTransfer.files[0]);
        }}
      >
        {preview ? (
          <img src={preview} alt={label} className="w-full h-full object-contain" />
        ) : uploading ? (
          <div className="flex flex-col items-center gap-2 text-zinc-400">
            <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs">Uploading...</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-zinc-500 p-4 text-center">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
            </svg>
            <span className="text-sm font-medium">{label}</span>
            <span className="text-xs">Tap to upload or drag & drop</span>
          </div>
        )}
      </div>

      {/* Controls below image */}
      {value && (
        <div className="flex gap-2 mt-2">
          <button
            onClick={() => fileRef.current.click()}
            className="flex-1 text-xs text-zinc-400 hover:text-zinc-200 bg-zinc-800 rounded-lg py-1.5 px-2 transition-colors"
          >
            Change
          </button>
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="flex-1 text-xs text-zinc-400 hover:text-zinc-200 bg-zinc-800 rounded-lg py-1.5 px-2 transition-colors"
          >
            {showHistory ? 'Hide history' : 'History'}
          </button>
          <button
            onClick={onClear}
            className="text-xs text-red-400 hover:text-red-300 bg-zinc-800 rounded-lg py-1.5 px-2 transition-colors"
          >
            Remove
          </button>
        </div>
      )}

      {!value && imageHistory?.length > 0 && (
        <button
          onClick={() => setShowHistory(!showHistory)}
          className="w-full mt-2 text-xs text-violet-400 hover:text-violet-300 transition-colors"
        >
          {showHistory ? 'Hide history' : 'Pick from history'}
        </button>
      )}

      {showHistory && imageHistory?.length > 0 && (
        <div className="mt-2 bg-zinc-800 border border-zinc-700 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
          {imageHistory.map((img) => (
            <button
              key={img.id}
              className="w-full flex items-center gap-3 px-3 py-2 hover:bg-zinc-700 transition-colors text-left border-b border-zinc-700 last:border-0"
              onClick={() => {
                onSet({ filename: img.filename, path: imagesApi.fileUrl(img.filename), label: img.original_name });
                setShowHistory(false);
              }}
            >
              <img
                src={imagesApi.fileUrl(img.filename)}
                alt={img.original_name}
                className="w-10 h-10 object-cover rounded"
              />
              <span className="text-xs text-zinc-300 truncate">{img.original_name}</span>
            </button>
          ))}
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => handleFile(e.target.files[0])}
      />
    </div>
  );
}

export default function ImageUploader({ image1, image2, onImage1Change, onImage2Change, imageHistory }) {
  const [showSecond, setShowSecond] = useState(!!image2);

  // Sync showSecond when a profile loads image2 externally
  React.useEffect(() => {
    if (image2) setShowSecond(true);
  }, [image2]);

  const handleClearImage2 = () => {
    onImage2Change(null);
    setShowSecond(false);
  };

  const handleClearImage1 = () => {
    onImage1Change(null);
    onImage2Change(null);
    setShowSecond(false);
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-zinc-300">Image</label>

      <ImageSlot
        label="Upload image"
        value={image1}
        onSet={onImage1Change}
        onClear={handleClearImage1}
        imageHistory={imageHistory}
      />

      {image1 && !showSecond && (
        <button
          type="button"
          onClick={() => setShowSecond(true)}
          className="text-sm text-zinc-500 hover:text-violet-400 transition-colors underline underline-offset-2"
        >
          Add another image?
        </button>
      )}

      {image1 && showSecond && (
        <div className="space-y-1">
          <label className="block text-sm font-medium text-zinc-400">Second image</label>
          <ImageSlot
            label="Upload second image"
            value={image2}
            onSet={onImage2Change}
            onClear={handleClearImage2}
            imageHistory={imageHistory}
          />
        </div>
      )}
    </div>
  );
}
