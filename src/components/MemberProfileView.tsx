import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Award,
  Camera,
  Edit3,
  ExternalLink,
  Play,
  Upload,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { MediaItem, MemberProfile } from '../types';
import { ProgressiveImage } from './ProgressiveImage';

type ProfileTab = 'published' | 'upvoted';

interface MemberProfileViewProps {
  profile: MemberProfile | null;
  profileUid: string;
  isOwnProfile: boolean;
  mediaItems: MediaItem[];
  votedIds: Set<string>;
  votingBusyId: string | null;
  officialWinnerId: string | null;
  onBackToGallery: () => void;
  onSelectMedia: (item: MediaItem) => void;
  onToggleVote: (item: MediaItem) => void;
  onOpenEditProfile: () => void;
  onOpenUpload: () => void;
}

export function MemberProfileView({
  profile,
  profileUid,
  isOwnProfile,
  mediaItems,
  votedIds,
  votingBusyId,
  officialWinnerId,
  onBackToGallery,
  onSelectMedia,
  onToggleVote,
  onOpenEditProfile,
  onOpenUpload,
}: MemberProfileViewProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>('published');

  const authoredWorks = useMemo(() => {
    return mediaItems
      .filter((item) => item.authorUid === profileUid)
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  }, [mediaItems, profileUid]);

  const upvotedWorks = useMemo(() => {
    if (!isOwnProfile) return [];
    return mediaItems
      .filter((item) => votedIds.has(item.id))
      .sort((a, b) => b.voteCount - a.voteCount);
  }, [mediaItems, votedIds, isOwnProfile]);

  const totalVotesReceived = useMemo(
    () => authoredWorks.reduce((sum, item) => sum + item.voteCount, 0),
    [authoredWorks],
  );

  const weeklyAwardsCount = useMemo(
    () =>
      authoredWorks.filter(
        (item) => item.isWeeklyWinner || item.id === officialWinnerId,
      ).length,
    [authoredWorks, officialWinnerId],
  );

  const displayName =
    profile?.displayName || authoredWorks[0]?.authorName || 'Club Member';
  const photoURL = profile?.photoURL || authoredWorks[0]?.authorPhotoURL || '';
  const joinedLabel = profile?.joinedAt
    ? profile.joinedAt.toDate().toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      })
    : 'Club Member';

  const displayedWorks =
    activeTab === 'upvoted' && isOwnProfile ? upvotedWorks : authoredWorks;

  return (
    <main className="flex-1 pb-24 md:pb-16">
      {/* Layered Frosted Glass Profile Header */}
      <section className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 pt-8 pb-6">
        <button
          type="button"
          onClick={onBackToGallery}
          className="liquid-glass-subtle min-h-[40px] inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Gallery
        </button>

        <div className="liquid-glass rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="flex flex-col sm:flex-row items-start gap-6">
              {photoURL ? (
                <img
                  src={photoURL}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-24 h-24 rounded-3xl object-cover bg-[var(--media-well)] border border-[var(--hairline)] shrink-0"
                />
              ) : (
                <div className="w-24 h-24 rounded-3xl bg-[var(--surface-tint)] border border-[var(--hairline)] text-[var(--accent)] font-display text-4xl font-semibold flex items-center justify-center shrink-0">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="min-w-0">
                <p className="font-mono text-xs text-[var(--accent-blue)] font-medium mb-1.5">
                  {profile?.specialty || 'Photography'}
                  {profile?.department ? ` · ${profile.department}` : ''}
                </p>

                <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.015em] text-[var(--ink)] leading-none">
                  {displayName}
                </h1>

                <p className="text-xs text-[var(--muted)] mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>Joined {joinedLabel}</span>
                  {profile?.instagramHandle && (
                    <>
                      <span aria-hidden="true">·</span>
                      <a
                        href={`https://instagram.com/${encodeURIComponent(profile.instagramHandle)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline font-medium"
                      >
                        @{profile.instagramHandle}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </>
                  )}
                </p>

                {profile?.bio && (
                  <p className="text-sm text-[var(--body)] leading-relaxed mt-4 max-w-2xl">
                    {profile.bio}
                  </p>
                )}
              </div>
            </div>

            {isOwnProfile && (
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onOpenEditProfile}
                  className="liquid-glass-subtle min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-medium cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={onOpenUpload}
                  className="liquid-btn-primary min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-medium cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Submit Work
                </button>
              </div>
            )}
          </div>

          <div className="mt-8 pt-6 border-t border-[var(--hairline-ink)] grid grid-cols-3 gap-6">
            <div>
              <p className="font-sans text-2xl sm:text-3xl font-bold tabular-nums text-[var(--ink)]">
                {authoredWorks.length}
              </p>
              <p className="font-mono text-[11px] text-[var(--muted)] mt-1">
                Published Works
              </p>
            </div>
            <div>
              <p className="font-sans text-2xl sm:text-3xl font-bold tabular-nums text-[var(--ink)]">
                {totalVotesReceived}
              </p>
              <p className="font-mono text-[11px] text-[var(--muted)] mt-1">
                Votes Received
              </p>
            </div>
            <div>
              <p className="font-sans text-2xl sm:text-3xl font-bold tabular-nums text-[var(--accent)]">
                {weeklyAwardsCount}
              </p>
              <p className="font-mono text-[11px] text-[var(--muted)] mt-1">
                Weekly Spotlights
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Member Portfolio Grid */}
      <section className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 pt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink)] leading-none">
            {activeTab === 'upvoted' && isOwnProfile ? 'Upvoted Works' : 'Portfolio Archive'}
          </h2>

          {isOwnProfile && (
            <div
              role="tablist"
              aria-label="Profile gallery view"
              className="liquid-glass-subtle inline-flex items-center p-1 rounded-full self-start sm:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'published'}
                onClick={() => setActiveTab('published')}
                className={`min-h-[36px] px-4 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === 'published'
                    ? 'bg-[var(--active-pill-bg)] text-[var(--active-pill-text)] [box-shadow:var(--active-pill-shadow)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                My Uploads ({authoredWorks.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'upvoted'}
                onClick={() => setActiveTab('upvoted')}
                className={`min-h-[36px] px-4 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === 'upvoted'
                    ? 'bg-[var(--active-pill-bg)] text-[var(--active-pill-text)] [box-shadow:var(--active-pill-shadow)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                My Votes ({upvotedWorks.length})
              </button>
            </div>
          )}
        </div>

        {displayedWorks.length === 0 ? (
          <div className="liquid-glass rounded-3xl p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[var(--surface-tint)] border border-[var(--hairline)] text-[var(--accent)] flex items-center justify-center mx-auto mb-3.5">
              {activeTab === 'upvoted' ? (
                <Award className="w-5 h-5" />
              ) : (
                <Camera className="w-5 h-5" />
              )}
            </div>
            <h3 className="font-display text-2xl font-semibold text-[var(--ink)] mb-1.5">
              {activeTab === 'upvoted'
                ? 'No upvoted entries yet'
                : isOwnProfile
                  ? 'Your portfolio is ready for its first frame'
                  : 'No published works yet'}
            </h3>
            <p className="text-sm text-[var(--body)] max-w-md mx-auto mb-6">
              {activeTab === 'upvoted'
                ? 'Browse the gallery and upvote your favorite frames for Photo of the Week.'
                : isOwnProfile
                  ? 'Upload a photograph or short film to build your SPSC Photography Club portfolio.'
                  : `${displayName} hasn't published a submission yet.`}
            </p>
            {isOwnProfile && activeTab === 'published' && (
              <button
                type="button"
                onClick={onOpenUpload}
                className="liquid-btn-primary min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-medium cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload First Work
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedWorks.map((item, idx) => {
              const isVoted = votedIds.has(item.id);
              const isCrowned = item.isWeeklyWinner || item.id === officialWinnerId;

              return (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.3,
                    delay: Math.min(idx * 0.04, 0.2),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="group glass-gallery-card rounded-3xl p-4 flex flex-col"
                >
                  <div className="flex items-center justify-between gap-2 px-1 pb-2.5 text-[11px] font-mono tabular-nums text-[var(--muted)]">
                    <span>
                      {String(idx + 1).padStart(2, '0')} · {item.theme}
                    </span>
                    {isCrowned && (
                      <span className="text-[var(--accent)] font-medium">
                        Photo of the Week
                      </span>
                    )}
                  </div>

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
                    className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[var(--media-well)] cursor-pointer"
                  >
                    {item.mediaType === 'video' ? (
                      <>
                        <video
                          src={item.mediaUrl}
                          muted
                          loop
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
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
                        fallbackTitle={item.title}
                        imgClassName="group-hover:scale-[1.03]"
                      />
                    )}
                  </div>

                  <div className="pt-4 px-1 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3
                        onClick={() => onSelectMedia(item)}
                        className="font-display text-[1.4rem] font-semibold text-[var(--ink)] leading-snug truncate cursor-pointer hover:text-[var(--accent-blue)] transition-colors"
                      >
                        {item.title}
                      </h3>
                      <p className="text-xs text-[var(--muted)] mt-0.5 truncate">
                        {item.theme} · {item.category === 'video' ? 'Short Film' : 'Photography'}
                        {item.cameraInfo ? ` · ${item.cameraInfo}` : ''}
                      </p>
                    </div>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.93 }}
                      disabled={votingBusyId === item.id}
                      onClick={() => onToggleVote(item)}
                      aria-pressed={isVoted}
                      className={`min-h-[40px] min-w-[54px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        isVoted ? 'liquid-btn-voted' : 'liquid-glass-subtle'
                      }`}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                      <span className="font-mono tabular-nums">{item.voteCount}</span>
                    </motion.button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
