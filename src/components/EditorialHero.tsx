import { ArrowUp, ArrowUpRight, Play, Upload } from 'lucide-react';
import { motion } from 'motion/react';
import type { MediaItem, WeeklySpotlight } from '../types';
import { ProgressiveImage } from './ProgressiveImage';

interface EditorialHeroProps {
  spotlightItem: MediaItem | null;
  spotlightMeta: WeeklySpotlight | null;
  isOfficialWinner: boolean;
  totalWorks: number;
  totalMembers: number;
  totalVotes: number;
  hasVotedSpotlight: boolean;
  votingBusyId: string | null;
  onUploadClick: () => void;
  onBrowseGallery: () => void;
  onSelectMedia: (item: MediaItem) => void;
  onSelectAuthor: (uid: string) => void;
  onToggleVote: (item: MediaItem) => void;
}

export function EditorialHero({
  spotlightItem,
  spotlightMeta,
  isOfficialWinner,
  totalWorks,
  totalMembers,
  totalVotes,
  hasVotedSpotlight,
  votingBusyId,
  onUploadClick,
  onBrowseGallery,
  onSelectMedia,
  onSelectAuthor,
  onToggleVote,
}: EditorialHeroProps) {
  const weekLabel =
    spotlightItem?.winnerWeekLabel ||
    spotlightMeta?.weekLabel ||
    'Weekly Selection';

  return (
    <section id="spotlight" className="relative">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 pt-10 pb-10 sm:pt-14 sm:pb-12 lg:pt-16 lg:pb-14">
        {/* Balanced 12-Column Frosted Glass Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Typographic Column */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-center"
          >
            <p className="font-mono text-xs text-[var(--muted)] tracking-[0.04em] mb-5 flex items-center gap-2">
              <span className="text-[var(--accent)] font-medium">Issue 01</span>
              <span aria-hidden="true" className="text-[var(--divider-tick)]">/</span>
              <span>Weekly Visual Archive</span>
            </p>

            <h1 className="mb-6">
              <span className="block font-sans font-bold text-[clamp(2.65rem,5vw,4.35rem)] tracking-[-0.04em] text-[var(--ink)] leading-[0.98]">
                Aperture open.
              </span>
              <span className="block font-display italic font-medium text-[clamp(3rem,5.5vw,4.85rem)] tracking-[-0.015em] bg-gradient-to-r from-[#D64B8A] via-[#7B74E8] to-[#3A6FE2] bg-clip-text text-transparent leading-[1.06] mt-1">
                Frame the story.
              </span>
            </h1>

            <p className="text-[15.5px] sm:text-base text-[var(--body)] leading-[1.7] max-w-[30rem] mb-8">
              The SPSC Photography Club digital archive. Members publish curated
              photography, short films, and visual stories; the community votes to
              crown each week&apos;s standout frame.
            </p>

            {/* Smooth Rounded Glossy Action Row */}
            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onUploadClick}
                className="liquid-btn-primary min-h-[46px] inline-flex items-center gap-2.5 px-6 py-3 rounded-full text-[13.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <Upload className="w-4 h-4" />
                Submit Work
              </button>

              <button
                type="button"
                onClick={onBrowseGallery}
                className="liquid-glass-subtle min-h-[46px] inline-flex items-center gap-1.5 px-6 py-3 rounded-full text-[13.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <span>Explore Gallery</span>
                <ArrowUpRight className="w-4 h-4 text-[var(--accent-blue)]" />
              </button>
            </div>
          </motion.div>

          {/* Right Column: Layered Frosted & Glossy Photo of the Week Showcase */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex items-stretch"
          >
            <div className="viewfinder-frame w-full flex">
              <span aria-hidden="true" className="viewfinder-corner viewfinder-corner-tl z-20" />
              <span aria-hidden="true" className="viewfinder-corner viewfinder-corner-tr z-20" />
              <span aria-hidden="true" className="viewfinder-corner viewfinder-corner-bl z-20" />
              <span aria-hidden="true" className="viewfinder-corner viewfinder-corner-br z-20" />

              {spotlightItem ? (
                <article className="liquid-glass w-full rounded-3xl p-4 sm:p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-4 pb-3 mb-3.5 border-b border-[var(--hairline-ink)] text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[11px] font-medium text-[var(--accent)] whitespace-nowrap">
                        Photo of the Week
                      </span>
                      <span aria-hidden="true" className="text-[var(--divider-tick)]">/</span>
                      <span className="text-[var(--muted)] truncate">
                        {isOfficialWinner ? weekLabel : 'Leading Vote'}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--muted)] shrink-0">
                      {spotlightItem.voteCount}{' '}
                      {spotlightItem.voteCount === 1 ? 'vote' : 'votes'}
                    </span>
                  </div>

                  <div
                    onClick={() => onSelectMedia(spotlightItem)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectMedia(spotlightItem);
                      }
                    }}
                    className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[var(--media-well)] group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                  >
                    {spotlightItem.mediaType === 'video' ? (
                      <>
                        <video
                          src={spotlightItem.mediaUrl}
                          muted
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-center justify-center">
                          <span className="w-12 h-12 rounded-full bg-white/30 backdrop-blur-md border border-white/50 text-white flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-105">
                            <Play className="w-4 h-4 fill-current ml-0.5" />
                          </span>
                        </div>
                      </>
                    ) : (
                      <ProgressiveImage
                        src={spotlightItem.mediaUrl}
                        alt={spotlightItem.title}
                        placeholderSrc={spotlightItem.placeholderDataUrl}
                        priority
                        fallbackTitle={spotlightItem.title}
                        imgClassName="group-hover:scale-[1.02]"
                      />
                    )}
                  </div>

                  <div className="pt-4 flex items-end justify-between gap-4">
                    <div className="min-w-0">
                      <h2
                        onClick={() => onSelectMedia(spotlightItem)}
                        className="font-display text-2xl font-semibold text-[var(--ink)] leading-tight truncate cursor-pointer hover:text-[var(--accent-blue)] transition-colors"
                      >
                        {spotlightItem.title}
                      </h2>
                      <p className="text-xs text-[var(--muted)] mt-1 flex items-center gap-1.5 truncate">
                        <button
                          type="button"
                          onClick={() => onSelectAuthor(spotlightItem.authorUid)}
                          className="hover:text-[var(--ink)] hover:underline transition-colors cursor-pointer truncate"
                        >
                          {spotlightItem.authorName}
                        </button>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0">{spotlightItem.theme}</span>
                        {spotlightItem.cameraInfo && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[11px] truncate">
                              {spotlightItem.cameraInfo}
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      disabled={votingBusyId === spotlightItem.id}
                      onClick={() => onToggleVote(spotlightItem)}
                      aria-label={
                        hasVotedSpotlight ? 'Remove upvote' : 'Upvote Photo of the Week'
                      }
                      className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        hasVotedSpotlight
                          ? 'liquid-btn-voted'
                          : 'liquid-glass-subtle'
                      }`}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                      <span className="font-mono tabular-nums">
                        {spotlightItem.voteCount}
                      </span>
                    </motion.button>
                  </div>
                </article>
              ) : (
                /* Frosted Glossy Focusing Plate (Awaiting First Frame) */
                <div className="liquid-glass relative w-full rounded-3xl px-8 py-14 sm:px-12 sm:py-16 min-h-[330px] flex flex-col items-center justify-center text-center overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    <div className="w-32 h-32 rounded-full border border-[var(--reticle-color)]" />
                    <div className="absolute w-44 h-px bg-[var(--reticle-color)]" />
                    <div className="absolute h-44 w-px bg-[var(--reticle-color)]" />
                  </div>

                  <div className="relative z-10 flex flex-col items-center max-w-xs">
                    <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-[var(--accent)] mb-3">
                      Photo of the Week
                    </p>

                    <h2 className="font-display text-3xl sm:text-[2.1rem] font-semibold tracking-[-0.01em] text-[var(--ink)] mb-2.5">
                      Awaiting First Frame
                    </h2>

                    <p className="text-[13.5px] text-[var(--body)] leading-relaxed mb-6">
                      Sign in with Google as a club member to publish the inaugural
                      photograph or short film for public voting.
                    </p>

                    <button
                      type="button"
                      onClick={onUploadClick}
                      className="liquid-glass-subtle min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-medium cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-[var(--accent)]" />
                      Submit First Frame
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* Layered Frosted Glass Archive Metrics Bar */}
        <div className="mt-10 liquid-glass rounded-3xl px-6 sm:px-8 py-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x divide-[var(--hairline-ink)]">
            <div className="lg:pr-8">
              <p className="font-mono text-[11px] text-[var(--muted)]">Submissions</p>
              <div className="flex items-baseline gap-2.5 mt-1">
                <span className="font-sans text-2xl sm:text-[1.75rem] font-bold tabular-nums text-[var(--ink)]">
                  {totalWorks}
                </span>
                <span className="text-xs text-[var(--muted)] truncate">
                  Archived frames
                </span>
              </div>
            </div>

            <div className="lg:px-8">
              <p className="font-mono text-[11px] text-[var(--muted)]">Public Votes</p>
              <div className="flex items-baseline gap-2.5 mt-1">
                <span className="font-sans text-2xl sm:text-[1.75rem] font-bold tabular-nums text-[var(--ink)]">
                  {totalVotes}
                </span>
                <span className="text-xs text-[var(--muted)] truncate">
                  Verified tallies
                </span>
              </div>
            </div>

            <div className="lg:px-8">
              <p className="font-mono text-[11px] text-[var(--muted)]">Photographers</p>
              <div className="flex items-baseline gap-2.5 mt-1">
                <span className="font-sans text-2xl sm:text-[1.75rem] font-bold tabular-nums text-[var(--ink)]">
                  {totalMembers}
                </span>
                <span className="text-xs text-[var(--muted)] truncate">
                  Active roster
                </span>
              </div>
            </div>

            <div className="lg:pl-8 flex flex-col justify-between">
              <p className="font-mono text-[11px] text-[var(--muted)]">Weekly Poll</p>
              <div className="flex items-baseline justify-between gap-2 mt-1">
                <span className="font-sans text-lg sm:text-xl font-bold text-[var(--ink)]">
                  Open
                </span>
                <button
                  type="button"
                  onClick={onUploadClick}
                  className="text-xs font-semibold text-[var(--accent)] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Enter frame ↗
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
