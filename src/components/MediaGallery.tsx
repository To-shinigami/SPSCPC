import { useMemo, useState } from 'react';
import { ArrowUp, Camera, Play, Upload } from 'lucide-react';
import { motion } from 'motion/react';
import { MEDIA_THEMES, type MediaItem, type MediaTheme } from '../types';
import { ProgressiveImage } from './ProgressiveImage';

type ThemeFilter = 'all' | MediaTheme;
type SortMode = 'votes' | 'newest';

interface MediaGalleryProps {
  items: MediaItem[];
  loading: boolean;
  votedIds: Set<string>;
  votingBusyId: string | null;
  officialWinnerId: string | null;
  onSelectMedia: (item: MediaItem) => void;
  onSelectAuthor: (uid: string) => void;
  onToggleVote: (item: MediaItem) => void;
  onUploadClick: () => void;
}

function formatEditorialDate(item: MediaItem): string {
  if (!item.createdAt) return 'Just now';
  try {
    return item.createdAt.toDate().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return 'Recent';
  }
}

export function MediaGallery({
  items,
  loading,
  votedIds,
  votingBusyId,
  officialWinnerId,
  onSelectMedia,
  onSelectAuthor,
  onToggleVote,
  onUploadClick,
}: MediaGalleryProps) {
  const [selectedTheme, setSelectedTheme] = useState<ThemeFilter>('all');
  const [sortBy, setSortBy] = useState<SortMode>('votes');

  const themeCounts = useMemo(() => {
    const counts: Record<string, number> = { all: items.length };
    for (const theme of MEDIA_THEMES) {
      counts[theme] = 0;
    }
    for (const item of items) {
      counts[item.theme] = (counts[item.theme] || 0) + 1;
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    const subset =
      selectedTheme === 'all'
        ? items
        : items.filter((item) => {
            if (selectedTheme === 'Film') {
              return item.theme === 'Film' || item.category === 'video';
            }
            return item.theme === selectedTheme;
          });

    return [...subset].sort((a, b) => {
      if (sortBy === 'votes') {
        if (b.voteCount !== a.voteCount) return b.voteCount - a.voteCount;
      }
      const aTime = a.createdAt?.toMillis?.() ?? 0;
      const bTime = b.createdAt?.toMillis?.() ?? 0;
      return bTime - aTime;
    });
  }, [items, selectedTheme, sortBy]);

  const filterTabs: { key: ThemeFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    ...MEDIA_THEMES.map((t) => ({ key: t as ThemeFilter, label: t })),
  ];

  return (
    <section
      id="gallery"
      className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-12 sm:py-16"
    >
      {/* Header & Frosted Category Filter Controls */}
      <div className="flex flex-col gap-5 pb-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-[var(--accent)] font-medium mb-1.5">
              01. Contact Sheet
            </p>
            <h2 className="font-display text-4xl sm:text-[2.75rem] font-semibold tracking-[-0.015em] text-[var(--ink)] leading-none">
              Selected Works
            </h2>
          </div>

          {/* Smooth Frosted Sort Pill Toggle */}
          <div className="liquid-glass-subtle inline-flex items-center p-1 rounded-full self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setSortBy('votes')}
              className={`min-h-[38px] sm:min-h-[34px] px-4 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                sortBy === 'votes'
                  ? 'bg-[var(--active-pill-bg)] text-[var(--active-pill-text)] [box-shadow:var(--active-pill-shadow)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Most Voted
            </button>
            <button
              type="button"
              onClick={() => setSortBy('newest')}
              className={`min-h-[38px] sm:min-h-[34px] px-4 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                sortBy === 'newest'
                  ? 'bg-[var(--active-pill-bg)] text-[var(--active-pill-text)] [box-shadow:var(--active-pill-shadow)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Latest
            </button>
          </div>
        </div>

        {/* Smooth Rounded Frosted Glass Category Filter Capsule */}
        <div className="flex items-center">
          <div
            role="tablist"
            aria-label="Filter gallery by photographic theme"
            className="liquid-glass-subtle inline-flex items-center gap-1 p-1.5 rounded-full max-w-full overflow-x-auto"
          >
            {filterTabs.map((tab) => {
              const active = selectedTheme === tab.key;
              const count = themeCounts[tab.key] ?? 0;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedTheme(tab.key)}
                  className={`relative min-h-[38px] sm:min-h-[34px] px-4 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'text-[var(--active-pill-text)] font-semibold'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="galleryThemeGlassPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[var(--active-pill-bg)] border border-[var(--active-pill-border)] [box-shadow:var(--active-pill-shadow)]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                  <span
                    className={`relative z-10 font-mono text-[10.5px] tabular-nums ${
                      active
                        ? 'text-[var(--active-pill-count)]'
                        : 'text-[var(--muted-soft)]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Layered Frosted Glass Gallery Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="glass-gallery-card rounded-3xl p-4 animate-pulse">
              <div className="aspect-[4/3] w-full rounded-2xl bg-[var(--surface-tint)]" />
              <div className="mt-4 flex items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="h-5 w-2/3 bg-[var(--surface-tint)] rounded-full" />
                  <div className="h-3.5 w-1/2 bg-[var(--surface-tint)] rounded-full" />
                </div>
                <div className="h-9 w-16 bg-[var(--surface-tint)] rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="viewfinder-frame">
          <span aria-hidden="true" className="viewfinder-corner viewfinder-corner-tl z-20" />
          <span aria-hidden="true" className="viewfinder-corner viewfinder-corner-tr z-20" />
          <span aria-hidden="true" className="viewfinder-corner viewfinder-corner-bl z-20" />
          <span aria-hidden="true" className="viewfinder-corner viewfinder-corner-br z-20" />

          <div className="liquid-glass rounded-3xl px-6 py-14 sm:p-16 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[var(--surface-tint)] border border-[var(--hairline)] text-[var(--accent)] flex items-center justify-center mx-auto mb-4">
              <Camera className="w-5 h-5" />
            </div>
            <h3 className="font-display text-3xl font-semibold text-[var(--ink)] mb-2">
              {items.length === 0
                ? 'The contact sheet is open'
                : `No ${selectedTheme} frames yet`}
            </h3>
            <p className="text-sm text-[var(--body)] max-w-md mx-auto mb-7 leading-relaxed">
              {items.length === 0
                ? 'Sign in with Google to publish photographs or short films directly from your device and begin community voting.'
                : `Switch themes above or submit the first ${selectedTheme.toLowerCase()} work to this collection.`}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {selectedTheme !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedTheme('all')}
                  className="liquid-glass-subtle min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-medium cursor-pointer"
                >
                  View All Themes
                </button>
              )}
              <button
                type="button"
                onClick={onUploadClick}
                className="liquid-btn-primary min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-medium cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Work
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item, idx) => {
            const isVoted = votedIds.has(item.id);
            const isCrowned = item.isWeeklyWinner || item.id === officialWinnerId;
            const frameNumber = String(idx + 1).padStart(2, '0');

            return (
              <motion.article
                key={item.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.34,
                  delay: Math.min(idx * 0.04, 0.22),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="group glass-gallery-card rounded-3xl p-4 flex flex-col justify-between"
              >
                <div>
                  {/* Quiet Contact-Sheet Margin Index */}
                  <div className="flex items-center justify-between gap-2 px-1 pb-2.5 text-[11px] font-mono tabular-nums text-[var(--muted)]">
                    <span>{frameNumber}</span>
                    {isCrowned ? (
                      <span className="text-[var(--accent)] font-medium">
                        Photo of the Week
                      </span>
                    ) : (
                      <span className="truncate max-w-[70%] text-right">
                        {item.cameraInfo || item.theme}
                      </span>
                    )}
                  </div>

                  {/* Smooth Rounded Nested Media Frame */}
                  <div
                    onClick={() => onSelectMedia(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectMedia(item);
                      }
                    }}
                    className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[var(--media-well)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                  >
                    {item.mediaType === 'video' ? (
                      <>
                        <video
                          src={item.mediaUrl}
                          muted
                          loop
                          playsInline
                          preload="metadata"
                          onMouseEnter={(e) => {
                            void e.currentTarget.play().catch(() => {});
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.pause();
                            e.currentTarget.currentTime = 0;
                          }}
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end justify-between p-3.5">
                          <span className="font-mono text-[11px] text-white/95">
                            Short Film
                          </span>
                          <span className="w-8 h-8 rounded-full bg-white/30 backdrop-blur-md border border-white/45 text-white flex items-center justify-center">
                            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                          </span>
                        </div>
                      </>
                    ) : (
                      <ProgressiveImage
                        src={item.mediaUrl}
                        alt={item.title}
                        placeholderSrc={item.placeholderDataUrl}
                        priority={idx < 3}
                        fallbackTitle={item.title}
                        imgClassName="group-hover:scale-[1.03]"
                      />
                    )}
                  </div>

                  {/* Clean High-Contrast Card Footer */}
                  <div className="pt-4 px-1 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3
                        onClick={() => onSelectMedia(item)}
                        className="font-display text-[1.4rem] font-semibold text-[var(--ink)] leading-snug truncate cursor-pointer hover:text-[var(--accent-blue)] transition-colors"
                      >
                        {item.title}
                      </h3>
                      <p className="text-xs text-[var(--muted)] mt-0.5 flex items-center gap-1.5 truncate">
                        <button
                          type="button"
                          onClick={() => onSelectAuthor(item.authorUid)}
                          className="truncate hover:text-[var(--ink)] hover:underline transition-colors cursor-pointer"
                        >
                          {item.authorName}
                        </button>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0">{item.theme}</span>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0">{formatEditorialDate(item)}</span>
                      </p>
                    </div>

                    {/* Smooth Pill Upvote Button */}
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.93 }}
                      disabled={votingBusyId === item.id}
                      onClick={() => onToggleVote(item)}
                      aria-pressed={isVoted}
                      aria-label={
                        isVoted
                          ? `Remove vote from ${item.title}`
                          : `Upvote ${item.title}`
                      }
                      className={`min-h-[40px] min-w-[54px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] ${
                        isVoted ? 'liquid-btn-voted' : 'liquid-glass-subtle'
                      }`}
                    >
                      <ArrowUp
                        className={`w-3.5 h-3.5 transition-transform duration-150 ${
                          isVoted ? '-translate-y-0.5' : ''
                        }`}
                      />
                      <span className="font-mono tabular-nums">{item.voteCount}</span>
                    </motion.button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
