import { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import {
  ArrowLeft,
  Award,
  Eye,
  Film,
  Image as ImageIcon,
  Lock,
  Mail,
  Search,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ADMIN_EMAIL, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  clearWeeklyWinner,
  declareWeeklyWinner,
  LIMITS,
  updateClubContactSettings,
} from '../lib/mediaService';
import type {
  ClubContactSettings,
  ClubUserRecord,
  MediaItem,
  WeeklySpotlight,
} from '../types';

type StudioTab = 'rankings' | 'uploads' | 'members' | 'contact';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  mediaItems: MediaItem[];
  spotlight: WeeklySpotlight | null;
  clubContact: ClubContactSettings;
  onBackToGallery: () => void;
  onOpenAuth: (reason?: string) => void;
  onPreviewMedia: (item: MediaItem) => void;
  onDeleteMedia: (item: MediaItem) => Promise<void>;
  onNotify: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

export function AdminDashboard({
  user,
  authReady,
  isAdmin,
  mediaItems,
  spotlight,
  clubContact,
  onBackToGallery,
  onOpenAuth,
  onPreviewMedia,
  onDeleteMedia,
  onNotify,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>('rankings');
  const [users, setUsers] = useState<ClubUserRecord[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [mediumFilter, setMediumFilter] = useState<'all' | 'photography' | 'video'>('all');
  const [weekLabel, setWeekLabel] = useState(() => {
    const now = new Date();
    return `Week of ${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
  });
  const [facebookInput, setFacebookInput] = useState(clubContact.facebookUrl);
  const [instagramInput, setInstagramInput] = useState(clubContact.instagramUrl);
  const [emailInput, setEmailInput] = useState(clubContact.contactEmail);
  const [savingContact, setSavingContact] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MediaItem | null>(null);

  useEffect(() => {
    setFacebookInput(clubContact.facebookUrl);
    setInstagramInput(clubContact.instagramUrl);
    setEmailInput(clubContact.contactEmail);
  }, [clubContact.facebookUrl, clubContact.instagramUrl, clubContact.contactEmail]);

  useEffect(() => {
    if (spotlight?.weekLabel) {
      setWeekLabel(spotlight.weekLabel);
    }
  }, [spotlight?.weekLabel]);

  useEffect(() => {
    if (!authReady || !isAdmin) {
      setUsers([]);
      setUsersLoading(false);
      return;
    }

    setUsersLoading(true);
    const unsubscribe = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        const list: ClubUserRecord[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            uid: String(data.uid || docSnap.id),
            displayName: String(data.displayName || 'Member'),
            email: String(data.email || ''),
            photoURL: String(data.photoURL || ''),
            role: data.role === 'admin' ? 'admin' : 'member',
            createdAt: data.createdAt ?? null,
          };
        });
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setUsers(list);
        setUsersLoading(false);
      },
      (error) => {
        setUsersLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'users');
      },
    );

    return () => unsubscribe();
  }, [authReady, isAdmin]);

  const rankedMedia = useMemo(() => {
    return [...mediaItems].sort((a, b) => {
      if (b.voteCount !== a.voteCount) return b.voteCount - a.voteCount;
      return (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0);
    });
  }, [mediaItems]);

  const filteredUploads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rankedMedia.filter((item) => {
      if (mediumFilter !== 'all' && item.category !== mediumFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.authorName.toLowerCase().includes(q) ||
        item.cameraInfo.toLowerCase().includes(q)
      );
    });
  }, [rankedMedia, searchQuery, mediumFilter]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q),
    );
  }, [users, searchQuery]);

  const uploadCountsByUid = useMemo(() => {
    return mediaItems.reduce<Record<string, number>>((acc, item) => {
      acc[item.authorUid] = (acc[item.authorUid] || 0) + 1;
      return acc;
    }, {});
  }, [mediaItems]);

  const totalVotes = useMemo(
    () => mediaItems.reduce((sum, item) => sum + item.voteCount, 0),
    [mediaItems],
  );

  const currentWinnerItem = useMemo(() => {
    if (spotlight?.featuredMediaId) {
      const found = mediaItems.find((m) => m.id === spotlight.featuredMediaId);
      if (found) return found;
    }
    return mediaItems.find((m) => m.isWeeklyWinner) || null;
  }, [mediaItems, spotlight]);

  // Restricted Access Gate
  if (!authReady) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-6">
        <p className="text-sm text-[var(--muted)]">Verifying studio permissions...</p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <main className="max-w-xl mx-auto px-6 py-24 text-center">
        <div className="liquid-glass rounded-3xl p-10">
          <div className="w-12 h-12 rounded-2xl bg-[var(--surface-tint)] border border-[var(--hairline)] text-[var(--accent)] flex items-center justify-center mx-auto mb-5">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink)] mb-2">
            Restricted Creator Studio
          </h1>
          <p className="text-sm text-[var(--body)] leading-relaxed mb-7">
            This studio route is reserved for the SPSC Photography Club administrator (
            <span className="font-mono text-xs text-[var(--ink)]">{ADMIN_EMAIL}</span>).
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {!user && (
              <button
                type="button"
                onClick={() =>
                  onOpenAuth('Sign in with the club administrator Google account to open Creator Studio.')
                }
                className="liquid-btn-primary min-h-[44px] px-6 py-2.5 rounded-full text-[13px] font-medium cursor-pointer"
              >
                Sign In with Google
              </button>
            )}
            <button
              type="button"
              onClick={onBackToGallery}
              className="liquid-glass-subtle min-h-[44px] px-6 py-2.5 rounded-full text-[13px] font-medium cursor-pointer"
            >
              Return to Gallery
            </button>
          </div>
        </div>
      </main>
    );
  }

  const handleDeclareWinner = async (item: MediaItem) => {
    if (!user) return;
    setBusyId(item.id);
    try {
      await declareWeeklyWinner(item, weekLabel, user.uid, currentWinnerItem?.id);
      onNotify(`Crowned "${item.title}" as Photo of the Week.`, 'success');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to declare weekly winner.',
        'error',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleClearWinner = async () => {
    if (!user || !currentWinnerItem) return;
    setBusyId(currentWinnerItem.id);
    try {
      await clearWeeklyWinner(currentWinnerItem.id, user.uid);
      onNotify('Cleared manual Photo of the Week selection.', 'info');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to clear selection.',
        'error',
      );
    } finally {
      setBusyId(null);
    }
  };

  const tabTitle =
    activeTab === 'rankings'
      ? 'Weekly Vote Rankings'
      : activeTab === 'uploads'
        ? 'All Club Uploads'
        : activeTab === 'members'
          ? 'Registered Members'
          : 'Club Contact & Socials';

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingContact(true);
    try {
      await updateClubContactSettings(
        {
          facebookUrl: facebookInput,
          instagramUrl: instagramInput,
          contactEmail: emailInput,
        },
        user.uid,
      );
      onNotify('Footer Facebook, Instagram, and email updated.', 'success');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to save club contact details.',
        'error',
      );
    } finally {
      setSavingContact(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-56px)] md:min-h-[calc(100dvh-70px)] flex flex-col lg:flex-row">
      {/* Frosted Studio Sidebar (256px) */}
      <aside className="liquid-glass-bar w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--hairline)] p-5 flex flex-col justify-between">
        <div>
          <p className="font-mono text-[11px] text-[var(--accent)] font-medium px-3 mb-3">
            Creator Studio
          </p>
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => {
                setActiveTab('rankings');
                setSearchQuery('');
              }}
              className={`min-h-[42px] px-4 py-2 rounded-full text-[13px] font-medium flex items-center gap-2.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'rankings'
                  ? 'bg-[var(--active-pill-bg)] text-[var(--active-pill-text)] [box-shadow:var(--active-pill-shadow)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)]'
              }`}
            >
              <Trophy className="w-4 h-4 shrink-0" />
              Weekly Rankings
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('uploads');
                setSearchQuery('');
              }}
              className={`min-h-[42px] px-4 py-2 rounded-full text-[13px] font-medium flex items-center gap-2.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'uploads'
                  ? 'bg-[var(--active-pill-bg)] text-[var(--active-pill-text)] [box-shadow:var(--active-pill-shadow)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)]'
              }`}
            >
              <ImageIcon className="w-4 h-4 shrink-0" />
              Manage Uploads
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('members');
                setSearchQuery('');
              }}
              className={`min-h-[42px] px-4 py-2 rounded-full text-[13px] font-medium flex items-center gap-2.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'members'
                  ? 'bg-[var(--active-pill-bg)] text-[var(--active-pill-text)] [box-shadow:var(--active-pill-shadow)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)]'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              Registered Members
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('contact');
                setSearchQuery('');
              }}
              className={`min-h-[42px] px-4 py-2 rounded-full text-[13px] font-medium flex items-center gap-2.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'contact'
                  ? 'bg-[var(--active-pill-bg)] text-[var(--active-pill-text)] [box-shadow:var(--active-pill-shadow)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)]'
              }`}
            >
              <Mail className="w-4 h-4 shrink-0" />
              Club Contact
            </button>
          </nav>
        </div>

        <div className="hidden lg:block pt-6 mt-6 border-t border-[var(--hairline-ink)]">
          <button
            type="button"
            onClick={onBackToGallery}
            className="w-full px-4 py-2.5 rounded-full text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Public Gallery
          </button>
        </div>
      </aside>

      {/* Main Studio Content */}
      <main className="flex-1 min-w-0 px-5 sm:px-6 lg:px-10 py-8 max-w-6xl">
        {/* Breadcrumb Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--hairline-ink)]">
          <div>
            <p className="font-mono text-[11px] text-[var(--muted)] mb-1">
              SPSC Photography Club / Creator Studio / {tabTitle}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink)] leading-tight">
              {tabTitle}
            </h1>
          </div>

          {currentWinnerItem && (
            <div className="liquid-btn-voted flex items-center gap-3 text-xs rounded-full px-4 py-2.5">
              <Award className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <div className="min-w-0">
                <p className="font-medium text-[var(--ink)] truncate max-w-[200px]">
                  Winner: {currentWinnerItem.title}
                </p>
                <p className="text-[var(--accent-ink)]">{spotlight?.weekLabel || 'Official Selection'}</p>
              </div>
              <button
                type="button"
                disabled={busyId === currentWinnerItem.id}
                onClick={handleClearWinner}
                className="text-[var(--accent)] hover:underline font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* Frosted Metric Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 my-6">
          <div className="liquid-glass rounded-3xl p-5">
            <p className="font-mono text-[11px] text-[var(--muted)]">Total Uploads</p>
            <p className="font-sans text-2xl font-bold tabular-nums text-[var(--ink)] mt-1">
              {mediaItems.length}
            </p>
          </div>
          <div className="liquid-glass rounded-3xl p-5">
            <p className="font-mono text-[11px] text-[var(--muted)]">Registered Members</p>
            <p className="font-sans text-2xl font-bold tabular-nums text-[var(--ink)] mt-1">
              {users.length}
            </p>
          </div>
          <div className="liquid-glass rounded-3xl p-5">
            <p className="font-mono text-[11px] text-[var(--muted)]">Total Votes Cast</p>
            <p className="font-sans text-2xl font-bold tabular-nums text-[var(--ink)] mt-1">
              {totalVotes}
            </p>
          </div>
          <div className="liquid-glass rounded-3xl p-5">
            <p className="font-mono text-[11px] text-[var(--muted)]">Top Entry Votes</p>
            <p className="font-sans text-2xl font-bold tabular-nums text-[var(--accent)] mt-1">
              {rankedMedia[0]?.voteCount ?? 0}
            </p>
          </div>
        </div>

        {/* Tab 1: Ranked Table of Most-Voted Photos */}
        {activeTab === 'rankings' && (
          <div className="liquid-glass rounded-3xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-[var(--ink)]">
                  Photo of the Week Leaderboard
                </h2>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  Ranked by verified member upvotes. Crown any entry to feature it in the main hero.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <label htmlFor="week-label-input" className="text-xs text-[var(--muted)] whitespace-nowrap">
                  Issue Label:
                </label>
                <input
                  id="week-label-input"
                  type="text"
                  maxLength={LIMITS.WEEK_LABEL_MAX}
                  value={weekLabel}
                  onChange={(e) => setWeekLabel(e.target.value)}
                  className="liquid-input w-44 px-3 py-1.5 rounded-lg text-xs"
                />
              </div>
            </div>

            {rankedMedia.length === 0 ? (
              <div className="p-12 text-center text-sm text-[var(--muted)]">
                No club uploads yet. Once members publish photos or videos, their vote rankings appear here.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--hairline)] bg-[var(--table-head-bg)] text-xs font-medium text-[var(--muted)]">
                      <th className="py-3 pl-5 pr-3 w-14">Rank</th>
                      <th className="py-3 px-3">Work</th>
                      <th className="py-3 px-3">Creator</th>
                      <th className="py-3 px-3">Theme</th>
                      <th className="py-3 px-3 text-right">Votes</th>
                      <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hairline)] text-sm">
                    {rankedMedia.map((item, idx) => {
                      const isWinner =
                        item.isWeeklyWinner || spotlight?.featuredMediaId === item.id;
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-[var(--table-row-hover)] transition-colors"
                        >
                          <td className="py-3 pl-5 pr-3 font-mono text-xs tabular-nums text-[var(--muted)]">
                            {String(idx + 1).padStart(2, '0')}
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-3 min-w-[200px]">
                              <button
                                type="button"
                                onClick={() => onPreviewMedia(item)}
                                className="w-12 h-9 rounded-lg overflow-hidden bg-[var(--surface-tint)] border border-[var(--hairline)] shrink-0 cursor-pointer"
                              >
                                {item.mediaType === 'video' ? (
                                  <div className="w-full h-full flex items-center justify-center text-[var(--accent-blue)]">
                                    <Film className="w-4 h-4" />
                                  </div>
                                ) : (
                                  <img
                                    src={item.mediaUrl}
                                    alt={item.title}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                )}
                              </button>
                              <div className="min-w-0">
                                <p className="font-medium text-[var(--ink)] truncate max-w-[220px]">
                                  {item.title}
                                </p>
                                {isWinner && (
                                  <p className="text-[11px] font-medium text-[var(--accent-coral)]">
                                    Crowned Photo of the Week
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-xs text-[var(--muted)] whitespace-nowrap">
                            {item.authorName}
                          </td>
                          <td className="py-3 px-3 text-xs text-[var(--muted)] whitespace-nowrap">
                            {item.theme} · {item.category === 'video' ? 'Film' : 'Photo'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-sm font-medium tabular-nums text-[var(--ink)]">
                            {item.voteCount}
                          </td>
                          <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busyId === item.id || isWinner}
                                onClick={() => handleDeclareWinner(item)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                                  isWinner
                                    ? 'liquid-btn-voted cursor-default'
                                    : 'liquid-btn-primary'
                                }`}
                              >
                                {isWinner ? 'Weekly Winner' : 'Declare Winner'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDelete(item)}
                                aria-label={`Delete ${item.title}`}
                                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--danger-hover-text)] hover:bg-[var(--danger-hover-bg)] transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Manage All Uploads */}
        {activeTab === 'uploads' && (
          <div className="liquid-glass rounded-3xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--hairline-ink)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by title, creator, or camera..."
                  className="liquid-input w-full pl-10 pr-4 py-2 rounded-full text-xs"
                />
              </div>

              <div className="liquid-glass-subtle inline-flex items-center gap-1 p-1 rounded-full">
                {(['all', 'photography', 'video'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMediumFilter(m)}
                    className={`px-3.5 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                      mediumFilter === m
                        ? 'bg-[var(--active-pill-bg)] text-[var(--active-pill-text)] [box-shadow:var(--active-pill-shadow)]'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {m === 'all' ? 'All' : m === 'photography' ? 'Photos' : 'Videos'}
                  </button>
                ))}
              </div>
            </div>

            {filteredUploads.length === 0 ? (
              <div className="p-12 text-center text-sm text-[var(--muted)]">
                No uploads match your current filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--hairline)] bg-[var(--table-head-bg)] text-xs font-medium text-[var(--muted)]">
                      <th className="py-3 pl-5 pr-3">Submission</th>
                      <th className="py-3 px-3">Creator</th>
                      <th className="py-3 px-3">Uploaded</th>
                      <th className="py-3 px-3 text-right">Votes</th>
                      <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hairline)] text-sm">
                    {filteredUploads.map((item) => (
                      <tr key={item.id} className="hover:bg-[var(--table-row-hover)] transition-colors">
                        <td className="py-3 pl-5 pr-3">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-9 rounded-lg overflow-hidden bg-[var(--surface-tint)] border border-[var(--hairline)] shrink-0">
                              {item.mediaType === 'video' ? (
                                <div className="w-full h-full flex items-center justify-center text-[var(--accent-blue)]">
                                  <Film className="w-4 h-4" />
                                </div>
                              ) : (
                                <img
                                  src={item.mediaUrl}
                                  alt={item.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-[var(--ink)] truncate max-w-[240px]">
                                {item.title}
                              </p>
                              <p className="text-xs text-[var(--muted)] truncate max-w-[240px]">
                                {item.theme} · {item.cameraInfo || (item.category === 'video' ? 'Short Film' : 'Photography')}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-[var(--muted)] whitespace-nowrap">
                          {item.authorName}
                        </td>
                        <td className="py-3 px-3 font-mono text-xs tabular-nums text-[var(--muted)] whitespace-nowrap">
                          {item.createdAt
                            ? item.createdAt.toDate().toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })
                            : 'Just now'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-[var(--ink)]">
                          {item.voteCount}
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onPreviewMedia(item)}
                              aria-label={`Preview ${item.title}`}
                              className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--accent-blue)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(item)}
                              aria-label={`Delete ${item.title}`}
                              className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--danger-hover-text)] hover:bg-[var(--danger-hover-bg)] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Registered Members Directory (Admin PII View) */}
        {activeTab === 'members' && (
          <div className="liquid-glass rounded-3xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--hairline-ink)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[var(--ink)]">
                  All Registered Club Accounts
                </h2>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  Verified Google accounts that have signed into SPSC Photography Club.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search member name or email..."
                  className="liquid-input w-full pl-10 pr-4 py-2 rounded-full text-xs"
                />
              </div>
            </div>

            {usersLoading ? (
              <div className="p-8 space-y-3 animate-pulse">
                {[1, 2, 3].map((row) => (
                  <div key={row} className="h-10 rounded-lg bg-[var(--surface-tint)]" />
                ))}
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-12 text-center text-sm text-[var(--muted)]">
                No registered members match your search.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--hairline)] bg-[var(--table-head-bg)] text-xs font-medium text-[var(--muted)]">
                      <th className="py-3 pl-5 pr-3">Member</th>
                      <th className="py-3 px-3">Email</th>
                      <th className="py-3 px-3">Role</th>
                      <th className="py-3 px-3">Joined</th>
                      <th className="py-3 pl-3 pr-5 text-right">Uploads</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hairline)] text-sm">
                    {filteredUsers.map((member) => (
                      <tr key={member.uid} className="hover:bg-[var(--table-row-hover)] transition-colors">
                        <td className="py-3 pl-5 pr-3">
                          <div className="flex items-center gap-3">
                            {member.photoURL ? (
                              <img
                                src={member.photoURL}
                                alt={member.displayName}
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 rounded-lg object-cover bg-[var(--surface-tint)] border border-[var(--hairline)] shrink-0"
                              />
                            ) : (
                              <span className="w-8 h-8 rounded-lg bg-[var(--surface-tint)] border border-[var(--hairline)] text-[var(--accent-blue)] text-xs font-semibold flex items-center justify-center shrink-0">
                                {member.displayName.charAt(0).toUpperCase()}
                              </span>
                            )}
                            <span className="font-medium text-[var(--ink)] whitespace-nowrap">
                              {member.displayName}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-[var(--muted)] whitespace-nowrap">
                          {member.email}
                        </td>
                        <td className="py-3 px-3 text-xs text-[var(--muted)] whitespace-nowrap">
                          {member.role === 'admin' ? 'Administrator' : 'Member'}
                        </td>
                        <td className="py-3 px-3 font-mono text-xs tabular-nums text-[var(--muted)] whitespace-nowrap">
                          {member.createdAt
                            ? member.createdAt.toDate().toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })
                            : 'Today'}
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right font-mono text-xs tabular-nums text-[var(--ink)]">
                          {uploadCountsByUid[member.uid] || 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Club Footer Socials & Email Settings */}
        {activeTab === 'contact' && (
          <div className="liquid-glass rounded-3xl p-6 sm:p-8 max-w-2xl">
            <h2 className="text-base font-semibold text-[var(--ink)] mb-1">
              Footer Social &amp; Contact Links
            </h2>
            <p className="text-xs text-[var(--muted)] mb-6">
              Changes appear immediately in the public SPSC Photography Club footer for all visitors.
            </p>

            <form onSubmit={handleSaveContact} className="space-y-4">
              <div>
                <label htmlFor="admin-facebook" className="block text-xs font-medium text-[var(--ink)] mb-1.5">
                  Facebook Page URL
                </label>
                <input
                  id="admin-facebook"
                  type="url"
                  value={facebookInput}
                  onChange={(e) => setFacebookInput(e.target.value)}
                  placeholder="https://facebook.com/spscphotographyclub"
                  className="liquid-input w-full px-4 py-2.5 rounded-2xl text-sm"
                />
              </div>

              <div>
                <label htmlFor="admin-instagram" className="block text-xs font-medium text-[var(--ink)] mb-1.5">
                  Instagram Profile URL
                </label>
                <input
                  id="admin-instagram"
                  type="url"
                  value={instagramInput}
                  onChange={(e) => setInstagramInput(e.target.value)}
                  placeholder="https://instagram.com/spscphotographyclub"
                  className="liquid-input w-full px-4 py-2.5 rounded-2xl text-sm"
                />
              </div>

              <div>
                <label htmlFor="admin-email" className="block text-xs font-medium text-[var(--ink)] mb-1.5">
                  Club Contact Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="club@spsc.edu"
                  className="liquid-input w-full px-4 py-2.5 rounded-2xl text-sm"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingContact}
                  className="liquid-btn-primary min-h-[44px] px-6 py-2.5 rounded-full text-[13px] font-medium disabled:opacity-60 cursor-pointer"
                >
                  {savingContact ? 'Saving...' : 'Save Footer Links'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 bg-[var(--overlay-backdrop)] backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPendingDelete(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Delete Upload"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass-strong w-full max-w-md rounded-3xl p-6"
          >
            <h3 className="font-display text-2xl font-semibold text-[var(--ink)] mb-2">
              Delete &ldquo;{pendingDelete.title}&rdquo;?
            </h3>
            <p className="text-sm text-[var(--body)] leading-relaxed mb-6">
              This removes the submission by {pendingDelete.authorName} from the gallery
              and deletes its uploaded media file permanently.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="liquid-glass-subtle min-h-[42px] px-5 py-2 rounded-full text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === pendingDelete.id}
                onClick={async () => {
                  const target = pendingDelete;
                  setBusyId(target.id);
                  try {
                    await onDeleteMedia(target);
                    setPendingDelete(null);
                  } finally {
                    setBusyId(null);
                  }
                }}
                className="min-h-[42px] px-5 py-2 rounded-full bg-[#D64B8A] text-white text-xs font-medium hover:bg-[#BF3B77] transition-colors cursor-pointer"
              >
                {busyId === pendingDelete.id ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
