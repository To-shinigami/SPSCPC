import { useEffect, useState } from 'react';
import { ArrowUp, Camera, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { MediaItem } from '../types';

interface MediaLightboxProps {
  item: MediaItem | null;
  hasVoted: boolean;
  votingBusy: boolean;
  canDelete: boolean;
  isOfficialWinner: boolean;
  onClose: () => void;
  onSelectAuthor: (uid: string) => void;
  onToggleVote: (item: MediaItem) => void;
  onDelete: (item: MediaItem) => Promise<void>;
}

export function MediaLightbox({
  item,
  hasVoted,
  votingBusy,
  canDelete,
  isOfficialWinner,
  onClose,
  onSelectAuthor,
  onToggleVote,
  onDelete,
}: MediaLightboxProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setConfirmingDelete(false);
    setDeleting(false);
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  const formattedDate = item?.createdAt
    ? item.createdAt.toDate().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Recently uploaded';

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-[var(--overlay-lightbox)] backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={item.title}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass-strong w-full max-w-5xl max-h-[92dvh] rounded-3xl overflow-y-auto lg:overflow-hidden grid grid-cols-1 lg:grid-cols-12"
          >
            {/* Darkroom Media Viewport */}
            <div className="lg:col-span-8 bg-[#0B0D18] flex items-center justify-center relative min-h-[260px] max-h-[52dvh] lg:max-h-[92dvh]">
              {item.mediaType === 'video' ? (
                <video
                  src={item.mediaUrl}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full max-h-[52dvh] lg:max-h-[90dvh] object-contain"
                />
              ) : (
                <img
                  src={item.mediaUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full max-h-[52dvh] lg:max-h-[90dvh] object-contain"
                />
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Close lightbox"
                className="lg:hidden absolute top-3 right-3 w-11 h-11 rounded-full bg-black/65 backdrop-blur-md border border-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Frosted Glass Inspection Sidebar */}
            <div className="lg:col-span-4 p-6 sm:p-7 flex flex-col justify-between overflow-y-auto">
              <div>
                <div className="flex items-start justify-between gap-4 pb-5 border-b border-[var(--hairline-ink)]">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectAuthor(item.authorUid);
                    }}
                    className="flex items-center gap-3 min-w-0 text-left group cursor-pointer"
                  >
                    {item.authorPhotoURL ? (
                      <img
                        src={item.authorPhotoURL}
                        alt={item.authorName}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover bg-[var(--media-well)] border border-[var(--hairline)] shrink-0"
                      />
                    ) : (
                      <span className="w-10 h-10 rounded-full bg-[var(--surface-tint)] border border-[var(--hairline)] text-[var(--accent)] font-display text-lg font-semibold flex items-center justify-center shrink-0">
                        {item.authorName.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--accent-blue)] transition-colors truncate">
                        {item.authorName}
                      </p>
                      <p className="text-xs text-[var(--muted)] truncate">{formattedDate}</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close lightbox"
                    className="liquid-glass-subtle hidden lg:flex w-9 h-9 rounded-full text-[var(--muted)] hover:text-[var(--ink)] items-center justify-center shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="py-5 space-y-4">
                  {(item.isWeeklyWinner || isOfficialWinner) && (
                    <p className="font-mono text-[11px] font-medium text-[var(--accent)]">
                      Photo of the Week · {item.winnerWeekLabel || 'Official Selection'}
                    </p>
                  )}

                  <h2 className="font-display text-3xl font-semibold text-[var(--ink)] leading-tight">
                    {item.title}
                  </h2>

                  {item.caption && (
                    <p className="text-sm text-[var(--body)] leading-relaxed whitespace-pre-line">
                      {item.caption}
                    </p>
                  )}

                  <div className="pt-2 text-xs text-[var(--muted)]">
                    <div className="flex items-center justify-between py-2.5 border-t border-[var(--hairline-ink)]">
                      <span>Theme</span>
                      <span className="text-[var(--accent-blue)] font-mono font-medium">
                        {item.theme}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2.5 border-t border-[var(--hairline-ink)]">
                      <span>Medium</span>
                      <span className="text-[var(--ink)] font-medium">
                        {item.category === 'video' ? 'Short Film' : 'Photography'}
                      </span>
                    </div>
                    {item.cameraInfo && (
                      <div className="flex items-center justify-between py-2.5 border-t border-[var(--hairline-ink)] gap-4">
                        <span className="inline-flex items-center gap-1.5 shrink-0">
                          <Camera className="w-3.5 h-3.5 text-[var(--accent)]" />
                          Gear / Notes
                        </span>
                        <span className="font-mono text-[var(--ink)] text-right truncate">
                          {item.cameraInfo}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Footer */}
              <div className="pt-5 pb-safe border-t border-[var(--hairline-ink)] space-y-3">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  disabled={votingBusy}
                  onClick={() => onToggleVote(item)}
                  className={`w-full min-h-[46px] py-2.5 px-5 rounded-full text-[13.5px] font-medium flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    hasVoted ? 'liquid-btn-voted' : 'liquid-btn-primary'
                  }`}
                >
                  <ArrowUp className="w-4 h-4" />
                  <span>{hasVoted ? 'Upvoted for Photo of the Week' : 'Upvote Entry'}</span>
                  <span className="font-mono tabular-nums ml-1">({item.voteCount})</span>
                </motion.button>

                {canDelete && (
                  <div className="pt-1">
                    {!confirmingDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmingDelete(true)}
                        className="w-full py-2 px-3 rounded-full text-xs font-medium text-[var(--muted)] hover:text-[var(--danger-hover-text)] hover:bg-[var(--danger-hover-bg)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete Submission
                      </button>
                    ) : (
                      <div className="p-3.5 rounded-2xl bg-[var(--error-bg)] border border-[var(--error-border)] space-y-2.5">
                        <p className="text-xs text-[var(--error-text)] text-center">
                          Permanently delete this entry and its media file?
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={deleting}
                            onClick={() => setConfirmingDelete(false)}
                            className="flex-1 py-2 rounded-full liquid-glass-subtle text-xs font-medium cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={deleting}
                            onClick={async () => {
                              setDeleting(true);
                              try {
                                await onDelete(item);
                                onClose();
                              } finally {
                                setDeleting(false);
                              }
                            }}
                            className="flex-1 py-2 rounded-full bg-[#D64B8A] text-white text-xs font-medium hover:bg-[#BF3B77] transition-colors cursor-pointer"
                          >
                            {deleting ? 'Deleting...' : 'Confirm Delete'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
