import { useEffect, useRef, useState } from 'react';
import { Film, Image as ImageIcon, UploadCloud, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { User } from 'firebase/auth';
import { generateLowResPlaceholder } from '../lib/imageUtils';
import { LIMITS, publishMediaEntry, uploadMediaFile } from '../lib/mediaService';
import { MEDIA_THEMES, type MediaCategory, type MediaTheme } from '../types';

interface UploadDrawerProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onUploaded: (title: string) => void;
}

const ACCEPTED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
];

export function UploadDrawer({ open, user, onClose, onUploaded }: UploadDrawerProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState<MediaCategory>('photography');
  const [theme, setTheme] = useState<MediaTheme>('Street');
  const [cameraInfo, setCameraInfo] = useState('');
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onClose]);

  const resetForm = () => {
    setFile(null);
    setPreviewUrl(null);
    setTitle('');
    setCaption('');
    setCategory('photography');
    setTheme('Street');
    setCameraInfo('');
    setProgress(0);
    setError(null);
  };

  const handleSelectFile = (chosen: File | undefined) => {
    if (!chosen) return;
    setError(null);
    if (!ACCEPTED_TYPES.includes(chosen.type)) {
      setError('Please select a JPG, PNG, WebP, or AVIF photo, or an MP4, WebM, or MOV short video.');
      return;
    }
    const isVideo = chosen.type.startsWith('video/');
    const maxBytes = isVideo ? LIMITS.MAX_VIDEO_BYTES : LIMITS.MAX_IMAGE_BYTES;
    if (chosen.size > maxBytes) {
      setError(
        isVideo
          ? 'Short video files must be 25 MB or smaller.'
          : 'Photo files must be 10 MB or smaller.',
      );
      return;
    }
    setFile(chosen);
    setCategory(isVideo ? 'video' : 'photography');
    if (isVideo) {
      setTheme('Film');
    }
    if (!title.trim()) {
      const cleanName = chosen.name
        .replace(/\.[^.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .trim()
        .slice(0, LIMITS.TITLE_MAX);
      if (cleanName) setTitle(cleanName);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('Please sign in with Google before uploading.');
      return;
    }
    if (!file) {
      setError('Choose a photo or short video file to publish.');
      return;
    }
    if (!title.trim()) {
      setError('Please enter a title for your work.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setProgress(5);

    try {
      const [idToken, placeholderDataUrl] = await Promise.all([
        user.getIdToken(),
        file.type.startsWith('image/')
          ? generateLowResPlaceholder(file)
          : Promise.resolve(''),
      ]);
      const uploaded = await uploadMediaFile(file, idToken, (pct) => {
        setProgress(Math.max(10, Math.min(92, pct)));
      });
      setProgress(96);

      await publishMediaEntry({
        title: title.trim(),
        caption: caption.trim(),
        category,
        theme,
        mediaUrl: uploaded.mediaUrl,
        mediaFilename: uploaded.mediaFilename,
        mediaType: uploaded.mediaType,
        cameraInfo: cameraInfo.trim(),
        placeholderDataUrl,
        authorUid: user.uid,
        authorName: user.displayName || user.email?.split('@')[0] || 'Club Member',
        authorPhotoURL: user.photoURL || '',
      });

      setProgress(100);
      const publishedTitle = title.trim();
      resetForm();
      onUploaded(publishedTitle);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish upload.');
    } finally {
      setSubmitting(false);
    }
  };

  const isSelectedVideo = Boolean(file?.type.startsWith('video/'));

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-[var(--overlay-backdrop)] backdrop-blur-md flex justify-end"
          onClick={() => {
            if (!submitting) onClose();
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Submit Work"
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass-strong w-full max-w-lg h-[100dvh] sm:rounded-l-3xl flex flex-col pt-safe"
          >
            <div className="px-6 py-5 border-b border-[var(--hairline-ink)] flex items-center justify-between">
              <div>
                <p className="font-mono text-[11px] text-[var(--accent)] font-medium">
                  Direct Submission
                </p>
                <h2 className="font-display text-3xl font-semibold text-[var(--ink)] leading-tight mt-0.5">
                  Publish to Gallery
                </h2>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                aria-label="Close upload drawer"
                className="liquid-glass-subtle w-10 h-10 rounded-full text-[var(--muted)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto px-6 py-6 space-y-5"
            >
              {/* Drag & Drop File Zone */}
              <div>
                <label className="block text-xs font-medium text-[var(--ink)] mb-2">
                  Photo or Short Video File
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
                  onChange={(e) => handleSelectFile(e.target.files?.[0])}
                  className="hidden"
                />

                {!previewUrl ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      handleSelectFile(e.dataTransfer.files?.[0]);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    className={`rounded-3xl border border-dashed p-8 text-center transition-colors cursor-pointer ${
                      dragging
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--hairline-ink)] bg-[var(--surface-tint)] hover:border-[var(--accent-blue)] hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    <UploadCloud className="w-7 h-7 text-[var(--accent-blue)] mx-auto mb-3" />
                    <p className="text-sm font-medium text-[var(--ink)]">
                      Drop a file here or click to browse
                    </p>
                    <p className="text-xs text-[var(--muted)] mt-1">
                      Photos (JPG, PNG, WebP up to 10 MB) · Short videos (MP4, WebM, MOV up to 25 MB)
                    </p>
                  </div>
                ) : (
                  <div className="relative rounded-3xl overflow-hidden border border-[var(--hairline)] bg-[#0B0D18]">
                    {isSelectedVideo ? (
                      <video
                        src={previewUrl}
                        controls
                        muted
                        playsInline
                        className="w-full max-h-60 object-contain"
                      />
                    ) : (
                      <img
                        src={previewUrl}
                        alt="Selected preview"
                        className="w-full max-h-60 object-contain"
                      />
                    )}
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setFile(null)}
                      className="absolute top-3 right-3 px-3.5 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/25 text-xs font-medium text-white hover:bg-black/80 transition-colors cursor-pointer"
                    >
                      Change file
                    </button>
                  </div>
                )}
              </div>

              {/* Medium Selector */}
              <div>
                <label className="block text-xs font-medium text-[var(--ink)] mb-2">
                  Medium
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={submitting || isSelectedVideo}
                    onClick={() => setCategory('photography')}
                    className={`min-h-[42px] py-2 px-4 rounded-full border text-xs font-medium flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      category === 'photography'
                        ? 'bg-[var(--active-pill-bg)] border-[var(--active-pill-border)] text-[var(--active-pill-text)] [box-shadow:var(--active-pill-shadow)]'
                        : 'bg-[var(--surface-tint)] border-[var(--hairline)] text-[var(--muted)] hover:text-[var(--ink)]'
                    } disabled:opacity-50`}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    Photography
                  </button>
                  <button
                    type="button"
                    disabled={submitting || (Boolean(file) && !isSelectedVideo)}
                    onClick={() => {
                      setCategory('video');
                      setTheme('Film');
                    }}
                    className={`min-h-[42px] py-2 px-4 rounded-full border text-xs font-medium flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      category === 'video'
                        ? 'bg-[var(--active-pill-bg)] border-[var(--active-pill-border)] text-[var(--active-pill-text)] [box-shadow:var(--active-pill-shadow)]'
                        : 'bg-[var(--surface-tint)] border-[var(--hairline)] text-[var(--muted)] hover:text-[var(--ink)]'
                    } disabled:opacity-50`}
                  >
                    <Film className="w-3.5 h-3.5" />
                    Short Film
                  </button>
                </div>
              </div>

              {/* Photographic Theme Selector */}
              <div>
                <label className="block text-xs font-medium text-[var(--ink)] mb-2">
                  Theme
                </label>
                <div
                  role="radiogroup"
                  aria-label="Choose photographic theme"
                  className="flex flex-wrap gap-2"
                >
                  {MEDIA_THEMES.map((option) => {
                    const active = theme === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        disabled={submitting}
                        onClick={() => setTheme(option)}
                        className={`min-h-[38px] px-4 py-1.5 rounded-full border text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[var(--active-pill-bg)] border-[var(--active-pill-border)] text-[var(--active-pill-text)] [box-shadow:var(--active-pill-shadow)]'
                            : 'bg-[var(--surface-tint)] border-[var(--hairline)] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)]'
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="upload-title" className="text-xs font-medium text-[var(--ink)]">
                    Title
                  </label>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--muted)]">
                    {title.length}/{LIMITS.TITLE_MAX}
                  </span>
                </div>
                <input
                  id="upload-title"
                  type="text"
                  required
                  maxLength={LIMITS.TITLE_MAX}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Monsoon Reflections at Main Quad"
                  className="liquid-input w-full px-4 py-2.5 rounded-2xl text-sm"
                />
              </div>

              {/* Caption */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="upload-caption" className="text-xs font-medium text-[var(--ink)]">
                    Story or Notes <span className="text-[var(--muted)] font-normal">(optional)</span>
                  </label>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--muted)]">
                    {caption.length}/{LIMITS.CAPTION_MAX}
                  </span>
                </div>
                <textarea
                  id="upload-caption"
                  rows={3}
                  maxLength={LIMITS.CAPTION_MAX}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Share context behind the frame, location, or lighting..."
                  className="liquid-input w-full px-4 py-2.5 rounded-2xl text-sm resize-none"
                />
              </div>

              {/* Camera / Lens Info */}
              <div>
                <label htmlFor="upload-camera" className="block text-xs font-medium text-[var(--ink)] mb-1.5">
                  Camera &amp; Lens <span className="text-[var(--muted)] font-normal">(optional)</span>
                </label>
                <input
                  id="upload-camera"
                  type="text"
                  maxLength={LIMITS.CAMERA_MAX}
                  value={cameraInfo}
                  onChange={(e) => setCameraInfo(e.target.value)}
                  placeholder="e.g., Fujifilm X-T4 · 35mm f/2"
                  className="liquid-input w-full px-4 py-2.5 rounded-2xl font-mono text-xs"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-[var(--error-bg)] border border-[var(--error-border)] text-xs text-[var(--error-text)]"
                >
                  {error}
                </div>
              )}

              {submitting && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                    <span>Uploading media to archive...</span>
                    <span className="font-mono tabular-nums">{progress}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--surface-tint)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#D85A98] to-[#4580EC] transition-all duration-150"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex items-center gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={onClose}
                  className="liquid-glass-subtle min-h-[46px] px-5 py-2.5 rounded-full text-[13px] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !file || !title.trim()}
                  className="liquid-btn-primary flex-1 min-h-[46px] py-2.5 px-6 rounded-full text-[13.5px] font-medium disabled:opacity-45 cursor-pointer"
                >
                  {submitting ? 'Publishing...' : 'Publish Entry'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
