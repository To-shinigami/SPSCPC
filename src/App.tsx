import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { Award, Images, Mail, Upload, Users } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthPromptModal } from './components/AuthPromptModal';
import { EditorialHero } from './components/EditorialHero';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MediaGallery } from './components/MediaGallery';
import { MediaLightbox } from './components/MediaLightbox';
import { MemberProfileView } from './components/MemberProfileView';
import { MembersSection } from './components/MembersSection';
import { Navbar } from './components/Navbar';
import { ProfileModal } from './components/ProfileModal';
import { UploadDrawer } from './components/UploadDrawer';
import { ViewfinderRibbon } from './components/ViewfinderRibbon';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isUserAdmin,
  OperationType,
} from './lib/firebase';
import {
  DEFAULT_CLUB_CONTACT,
  deleteMediaSubmission,
  syncUserProfileOnSignIn,
  toggleVoteAtomic,
} from './lib/mediaService';
import { applyTheme, getInitialTheme, type ThemeMode } from './lib/theme';
import {
  MEDIA_THEMES,
  type ClubContactSettings,
  type MediaItem,
  type MediaTheme,
  type MemberProfile,
  type ToastMessage,
  type WeeklySpotlight,
} from './types';

function ClubApplication() {
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [currentPath, setCurrentPath] = useState<string>(
    () => window.location.pathname || '/',
  );
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [mediaLoading, setMediaLoading] = useState(true);
  const [memberProfiles, setMemberProfiles] = useState<MemberProfile[]>([]);
  const [spotlight, setSpotlight] = useState<WeeklySpotlight | null>(null);
  const [clubContact, setClubContact] = useState<ClubContactSettings>({
    ...DEFAULT_CLUB_CONTACT,
  });
  const [votedIds, setVotedIds] = useState<Set<string>>(new Set());

  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [votingBusyId, setVotingBusyId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isAdmin = useMemo(() => isUserAdmin(user), [user]);

  const notify = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    [],
  );

  // History navigation for "/", "/profile/:uid", and "/admin"
  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string, hash?: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
      setCurrentPath(path);
    }
    if (hash) {
      window.setTimeout(() => {
        const target = document.querySelector(hash);
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Auth listener & profile synchronization
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        void syncUserProfileOnSignIn(firebaseUser).catch((err) => {
          console.error('Profile sync failed:', err);
        });
      }
    });
    return () => unsubscribe();
  }, []);

  // Public Gallery Listener (Open to all visitors)
  useEffect(() => {
    const mediaQuery = query(
      collection(db, 'media'),
      where('isPublic', '==', true),
    );
    const unsubscribe = onSnapshot(
      mediaQuery,
      (snapshot) => {
        const docs: MediaItem[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const category = d.category === 'video' ? 'video' : 'photography';
          const rawTheme = String(d.theme || '');
          const resolvedTheme: MediaTheme = (MEDIA_THEMES as readonly string[]).includes(
            rawTheme,
          )
            ? (rawTheme as MediaTheme)
            : category === 'video'
              ? 'Film'
              : 'Street';
          return {
            id: docSnap.id,
            title: String(d.title || 'Untitled'),
            caption: String(d.caption || ''),
            category,
            theme: resolvedTheme,
            mediaUrl: String(d.mediaUrl || ''),
            mediaFilename: String(d.mediaFilename || ''),
            mediaType: d.mediaType === 'video' ? 'video' : 'image',
            cameraInfo: String(d.cameraInfo || ''),
            authorUid: String(d.authorUid || ''),
            authorName: String(d.authorName || 'Club Member'),
            authorPhotoURL: String(d.authorPhotoURL || ''),
            voteCount: typeof d.voteCount === 'number' ? d.voteCount : 0,
            isWeeklyWinner: Boolean(d.isWeeklyWinner),
            winnerWeekLabel: String(d.winnerWeekLabel || ''),
            placeholderDataUrl: String(d.placeholderDataUrl || ''),
            isPublic: true,
            createdAt: d.createdAt ?? null,
          };
        });
        setMediaItems(docs);
        setMediaLoading(false);
      },
      (error) => {
        setMediaLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'media');
      },
    );
    return () => unsubscribe();
  }, []);

  // Public Member Profiles Listener (Non-PII directory)
  useEffect(() => {
    const profilesQuery = query(
      collection(db, 'memberProfiles'),
      where('isPublic', '==', true),
    );
    const unsubscribe = onSnapshot(
      profilesQuery,
      (snapshot) => {
        const docs: MemberProfile[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            uid: String(d.uid || docSnap.id),
            displayName: String(d.displayName || 'Club Member'),
            photoURL: String(d.photoURL || ''),
            bio: String(d.bio || ''),
            specialty: String(d.specialty || 'Photography'),
            department: String(d.department || ''),
            instagramHandle: String(d.instagramHandle || ''),
            isPublic: true,
            joinedAt: d.joinedAt ?? null,
            updatedAt: d.updatedAt ?? null,
          };
        });
        docs.sort((a, b) => (b.joinedAt?.toMillis?.() ?? 0) - (a.joinedAt?.toMillis?.() ?? 0));
        setMemberProfiles(docs);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'memberProfiles');
      },
    );
    return () => unsubscribe();
  }, []);

  // Public Weekly Spotlight Singleton Listener
  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'clubSettings', 'spotlight'),
      (docSnap) => {
        if (docSnap.exists()) {
          const d = docSnap.data();
          setSpotlight({
            featuredMediaId: String(d.featuredMediaId || ''),
            weekLabel: String(d.weekLabel || 'Weekly Selection'),
            updatedBy: String(d.updatedBy || ''),
            updatedAt: d.updatedAt ?? null,
          });
        } else {
          setSpotlight(null);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'clubSettings/spotlight');
      },
    );
    return () => unsubscribe();
  }, []);

  // Public Club Contact & Social Links Listener
  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'clubSettings', 'contact'),
      (docSnap) => {
        if (docSnap.exists()) {
          const d = docSnap.data();
          setClubContact({
            facebookUrl:
              typeof d.facebookUrl === 'string' && d.facebookUrl
                ? d.facebookUrl
                : DEFAULT_CLUB_CONTACT.facebookUrl,
            instagramUrl:
              typeof d.instagramUrl === 'string' && d.instagramUrl
                ? d.instagramUrl
                : DEFAULT_CLUB_CONTACT.instagramUrl,
            contactEmail:
              typeof d.contactEmail === 'string' && d.contactEmail
                ? d.contactEmail
                : DEFAULT_CLUB_CONTACT.contactEmail,
          });
        } else {
          setClubContact({ ...DEFAULT_CLUB_CONTACT });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'clubSettings/contact');
      },
    );
    return () => unsubscribe();
  }, []);

  // Authenticated User's Active Votes Listener
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setVotedIds(new Set());
      return;
    }

    const votesQuery = query(
      collection(db, 'votes'),
      where('userId', '==', user.uid),
    );
    const unsubscribe = onSnapshot(
      votesQuery,
      (snapshot) => {
        const nextSet = new Set<string>();
        snapshot.docs.forEach((docSnap) => {
          const mediaId = docSnap.data().mediaId;
          if (typeof mediaId === 'string') nextSet.add(mediaId);
        });
        setVotedIds(nextSet);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'votes');
      },
    );
    return () => unsubscribe();
  }, [authReady, user]);

  const openAuthPrompt = useCallback((reason?: string, afterLogin?: () => void) => {
    setAuthError(null);
    setAuthModalReason(
      reason ||
        'Sign in with your Google account to upload photos or videos and vote for Photo of the Week.',
    );
    setPendingAction(() => afterLogin || null);
    setAuthModalOpen(true);
  }, []);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await syncUserProfileOnSignIn(result.user);
      setAuthModalOpen(false);
      notify(
        `Signed in as ${result.user.displayName || result.user.email}.`,
        'success',
      );
      if (pendingAction) {
        const fn = pendingAction;
        setPendingAction(null);
        fn();
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Sign-in window was closed before completing.'
          : err instanceof Error
            ? err.message
            : 'Unable to sign in with Google.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    if (currentPath === '/admin') {
      navigate('/');
    }
    notify('Signed out of SPSC Photography Club.', 'info');
  };

  const handleUploadTrigger = useCallback(() => {
    if (!user) {
      openAuthPrompt(
        'Sign in with Google to publish photos and short videos directly to the SPSC Photography Club gallery.',
        () => setUploadOpen(true),
      );
      return;
    }
    setUploadOpen(true);
  }, [user, openAuthPrompt]);

  const handleToggleVote = useCallback(
    async (item: MediaItem) => {
      if (!user) {
        openAuthPrompt(
          'Browsing is open to everyone. Sign in with Google to cast your verified upvote for Photo of the Week.',
        );
        return;
      }
      if (votingBusyId === item.id) return;
      const alreadyVoted = votedIds.has(item.id);
      setVotingBusyId(item.id);
      try {
        await toggleVoteAtomic(item.id, user.uid, alreadyVoted);
        notify(
          alreadyVoted
            ? `Removed vote from "${item.title}".`
            : `Upvoted "${item.title}" for Photo of the Week.`,
          'success',
        );
      } catch (err) {
        notify(
          err instanceof Error ? err.message : 'Unable to update your vote.',
          'error',
        );
      } finally {
        setVotingBusyId(null);
      }
    },
    [user, votingBusyId, votedIds, openAuthPrompt, notify],
  );

  const handleDeleteMedia = useCallback(
    async (item: MediaItem) => {
      if (!user) return;
      try {
        const idToken = await user.getIdToken();
        await deleteMediaSubmission(
          item,
          idToken,
          isAdmin
            ? { currentFeaturedId: spotlight?.featuredMediaId, adminUid: user.uid }
            : undefined,
        );
        notify(`Deleted "${item.title}".`, 'info');
      } catch (err) {
        notify(
          err instanceof Error ? err.message : 'Unable to delete submission.',
          'error',
        );
      }
    },
    [user, isAdmin, spotlight?.featuredMediaId, notify],
  );

  const spotlightResult = useMemo(() => {
    if (spotlight?.featuredMediaId) {
      const explicit = mediaItems.find((m) => m.id === spotlight.featuredMediaId);
      if (explicit) return { item: explicit, official: true };
    }
    const flagged = mediaItems.find((m) => m.isWeeklyWinner);
    if (flagged) return { item: flagged, official: true };
    if (mediaItems.length === 0) return { item: null, official: false };

    const topVoted = [...mediaItems].sort((a, b) => {
      if (b.voteCount !== a.voteCount) return b.voteCount - a.voteCount;
      return (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0);
    })[0];
    return { item: topVoted, official: false };
  }, [mediaItems, spotlight]);

  const selectedMedia = useMemo(
    () => mediaItems.find((m) => m.id === selectedMediaId) || null,
    [mediaItems, selectedMediaId],
  );

  const currentMemberProfile = useMemo(
    () => (user ? memberProfiles.find((p) => p.uid === user.uid) || null : null),
    [memberProfiles, user],
  );

  const totalVotes = useMemo(
    () => mediaItems.reduce((acc, item) => acc + item.voteCount, 0),
    [mediaItems],
  );

  const openMemberProfile = useCallback(
    (uid: string) => {
      if (!uid) return;
      navigate(`/profile/${encodeURIComponent(uid)}`);
    },
    [navigate],
  );

  const isAdminRoute = currentPath === '/admin' || currentPath.startsWith('/admin/');
  const profileMatch = currentPath.match(/^\/profile\/([^/]+)\/?$/);
  const activeProfileUid = profileMatch ? decodeURIComponent(profileMatch[1]) : null;
  const viewedMemberProfile = useMemo(
    () =>
      activeProfileUid
        ? memberProfiles.find((p) => p.uid === activeProfileUid) || null
        : null,
    [memberProfiles, activeProfileUid],
  );

  return (
    <div className="relative min-h-[100dvh] text-[var(--ink)] flex flex-col">
      {/* Soft Warm-Pink to Cool-Blue Atmospheric Glass Canvas */}
      <div
        aria-hidden="true"
        className="glass-canvas-bg pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="glow-orb-pink absolute -top-[18%] -left-[10%] w-[56vw] max-w-[760px] aspect-square rounded-full blur-3xl" />
        <div className="glow-orb-lavender absolute top-[14%] left-[34%] w-[44vw] max-w-[600px] aspect-square rounded-full blur-3xl" />
        <div className="glow-orb-blue absolute -bottom-[18%] -right-[10%] w-[58vw] max-w-[780px] aspect-square rounded-full blur-3xl" />
        <div className="glow-orb-pink absolute bottom-[8%] -left-[12%] w-[40vw] max-w-[540px] aspect-square rounded-full blur-3xl opacity-70" />
      </div>

      <Navbar
        user={user}
        isAdmin={isAdmin}
        currentPath={currentPath}
        theme={theme}
        onToggleTheme={toggleTheme}
        onNavigate={navigate}
        onOpenAuth={(reason) => openAuthPrompt(reason)}
        onOpenUpload={handleUploadTrigger}
        onOpenMyProfile={() => {
          if (user?.uid) openMemberProfile(user.uid);
        }}
        onOpenProfile={() => setProfileOpen(true)}
        onSignOut={handleSignOut}
      />

      {!isAdminRoute && <ViewfinderRibbon />}

      {isAdminRoute ? (
        <AdminDashboard
          user={user}
          authReady={authReady}
          isAdmin={isAdmin}
          mediaItems={mediaItems}
          spotlight={spotlight}
          clubContact={clubContact}
          onBackToGallery={() => navigate('/')}
          onOpenAuth={(reason) => openAuthPrompt(reason)}
          onPreviewMedia={(item) => setSelectedMediaId(item.id)}
          onDeleteMedia={handleDeleteMedia}
          onNotify={notify}
        />
      ) : activeProfileUid ? (
        <MemberProfileView
          profile={viewedMemberProfile}
          profileUid={activeProfileUid}
          isOwnProfile={Boolean(user && user.uid === activeProfileUid)}
          mediaItems={mediaItems}
          votedIds={votedIds}
          votingBusyId={votingBusyId}
          officialWinnerId={
            spotlightResult.official ? spotlightResult.item?.id ?? null : null
          }
          onBackToGallery={() => navigate('/')}
          onSelectMedia={(item) => setSelectedMediaId(item.id)}
          onToggleVote={handleToggleVote}
          onOpenEditProfile={() => setProfileOpen(true)}
          onOpenUpload={handleUploadTrigger}
        />
      ) : (
        <main className="flex-1">
          <EditorialHero
            spotlightItem={spotlightResult.item}
            spotlightMeta={spotlight}
            isOfficialWinner={spotlightResult.official}
            totalWorks={mediaItems.length}
            totalMembers={memberProfiles.length}
            totalVotes={totalVotes}
            hasVotedSpotlight={
              Boolean(spotlightResult.item && votedIds.has(spotlightResult.item.id))
            }
            votingBusyId={votingBusyId}
            onUploadClick={handleUploadTrigger}
            onBrowseGallery={() => navigate('/', '#gallery')}
            onSelectMedia={(item) => setSelectedMediaId(item.id)}
            onSelectAuthor={openMemberProfile}
            onToggleVote={handleToggleVote}
          />

          <MediaGallery
            items={mediaItems}
            loading={mediaLoading}
            votedIds={votedIds}
            votingBusyId={votingBusyId}
            officialWinnerId={
              spotlightResult.official ? spotlightResult.item?.id ?? null : null
            }
            onSelectMedia={(item) => setSelectedMediaId(item.id)}
            onSelectAuthor={openMemberProfile}
            onToggleVote={handleToggleVote}
            onUploadClick={handleUploadTrigger}
          />

          <MembersSection
            profiles={memberProfiles}
            mediaItems={mediaItems}
            currentUid={user?.uid ?? null}
            onSelectProfile={openMemberProfile}
            onEditProfile={() => setProfileOpen(true)}
            onSignInPrompt={() =>
              openAuthPrompt('Sign in with Google to join the SPSC Photography Club member directory.')
            }
          />
        </main>
      )}

      {/* Smooth Frosted Glass Footer */}
      {!isAdminRoute && (
        <footer className="px-3.5 sm:px-6 lg:px-10 pb-24 md:pb-8 pt-6">
          <div className="liquid-glass max-w-7xl mx-auto rounded-3xl px-6 sm:px-8 py-9 space-y-7">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-3">
                <span className="logo-glass-plate inline-flex items-center justify-center rounded-xl shrink-0">
                  <img
                    src="/assets/spsc_logo.png"
                    alt="SPSC Photography Club"
                    className="h-7 w-auto object-contain"
                  />
                </span>
                <span className="font-sans text-[15px] font-semibold tracking-[-0.02em] text-[var(--ink)]">
                  SPSC Photography Club
                </span>
              </div>

              {/* Club Socials & Email */}
              <div className="flex flex-wrap items-center gap-x-7 gap-y-2 text-[13px] text-[var(--muted)]">
                <a
                  href={clubContact.facebookUrl || 'https://facebook.com'}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="SPSC Photography Club on Facebook"
                  className="min-h-[44px] inline-flex items-center gap-2 hover:text-[var(--accent-blue)] transition-colors"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M13.5 21v-8.2h2.76l.41-3.2H13.5V7.56c0-.93.26-1.56 1.59-1.56h1.7V3.14c-.3-.04-1.3-.14-2.48-.14-2.45 0-4.13 1.5-4.13 4.24v2.36H7.4v3.2h2.78V21h3.32z" />
                  </svg>
                  <span>Facebook</span>
                </a>

                <a
                  href={clubContact.instagramUrl || 'https://instagram.com'}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="SPSC Photography Club on Instagram"
                  className="min-h-[44px] inline-flex items-center gap-2 hover:text-[var(--accent)] transition-colors"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
                    <circle cx="12" cy="12" r="4.2" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                  <span>Instagram</span>
                </a>

                <a
                  href={`mailto:${clubContact.contactEmail}`}
                  aria-label={`Email SPSC Photography Club at ${clubContact.contactEmail}`}
                  className="min-h-[44px] inline-flex items-center gap-2 hover:text-[var(--accent-blue)] transition-colors"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span className="font-mono text-xs">{clubContact.contactEmail}</span>
                </a>
              </div>
            </div>

            <div className="pt-6 border-t border-[var(--hairline-ink)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[var(--muted)]">
              <div className="flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => navigate('/', '#gallery')}
                  className="min-h-[40px] hover:text-[var(--ink)] transition-colors cursor-pointer"
                >
                  Gallery
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/', '#spotlight')}
                  className="min-h-[40px] hover:text-[var(--ink)] transition-colors cursor-pointer"
                >
                  Photo of the Week
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/', '#members')}
                  className="min-h-[40px] hover:text-[var(--ink)] transition-colors cursor-pointer"
                >
                  Members
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => navigate('/admin')}
                    className="min-h-[40px] hover:text-[var(--accent)] transition-colors cursor-pointer"
                  >
                    Admin Studio
                  </button>
                )}
              </div>
              <p className="font-mono text-[11px]">
                © {new Date().getFullYear()} SPSC Photography Club
              </p>
            </div>
          </div>
        </footer>
      )}

      {/* Floating Curved Frosted Glass Mobile Bottom Navigation Dock */}
      {!isAdminRoute && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none">
          <nav
            aria-label="Mobile navigation"
            className="pointer-events-auto gallery-bar max-w-md mx-auto rounded-full px-2 h-14 grid grid-cols-4 items-center"
          >
            <button
              type="button"
              onClick={() => navigate('/', '#spotlight')}
              className="flex flex-col items-center justify-center gap-0.5 text-[var(--muted)] active:text-[var(--ink)] transition-colors cursor-pointer"
            >
              <Award className="w-[18px] h-[18px]" />
              <span className="text-[10px] font-medium">Spotlight</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/', '#gallery')}
              className="flex flex-col items-center justify-center gap-0.5 text-[var(--muted)] active:text-[var(--ink)] transition-colors cursor-pointer"
            >
              <Images className="w-[18px] h-[18px]" />
              <span className="text-[10px] font-medium">Gallery</span>
            </button>
            <button
              type="button"
              onClick={handleUploadTrigger}
              className="flex flex-col items-center justify-center gap-0.5 text-[var(--accent)] active:opacity-80 transition-opacity cursor-pointer"
            >
              <Upload className="w-[18px] h-[18px]" />
              <span className="text-[10px] font-semibold">Upload</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/', '#members')}
              className="flex flex-col items-center justify-center gap-0.5 text-[var(--muted)] active:text-[var(--ink)] transition-colors cursor-pointer"
            >
              <Users className="w-[18px] h-[18px]" />
              <span className="text-[10px] font-medium">Members</span>
            </button>
          </nav>
        </div>
      )}

      {/* Interactive Modals & Drawers */}
      <MediaLightbox
        item={selectedMedia}
        hasVoted={Boolean(selectedMedia && votedIds.has(selectedMedia.id))}
        votingBusy={Boolean(selectedMedia && votingBusyId === selectedMedia.id)}
        canDelete={Boolean(
          selectedMedia && user && (isAdmin || selectedMedia.authorUid === user.uid),
        )}
        isOfficialWinner={Boolean(
          selectedMedia &&
            spotlightResult.official &&
            spotlightResult.item?.id === selectedMedia.id,
        )}
        onClose={() => setSelectedMediaId(null)}
        onSelectAuthor={openMemberProfile}
        onToggleVote={handleToggleVote}
        onDelete={handleDeleteMedia}
      />

      <UploadDrawer
        open={uploadOpen}
        user={user}
        onClose={() => setUploadOpen(false)}
        onUploaded={(title) =>
          notify(`Published "${title}" to the club gallery.`, 'success')
        }
      />

      <AuthPromptModal
        open={authModalOpen}
        reason={authModalReason}
        signingIn={signingIn}
        error={authError}
        onClose={() => setAuthModalOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
      />

      <ProfileModal
        open={profileOpen}
        profile={currentMemberProfile}
        fallbackName={user?.displayName || user?.email?.split('@')[0] || 'Member'}
        fallbackPhoto={user?.photoURL || ''}
        uid={user?.uid ?? null}
        onClose={() => setProfileOpen(false)}
        onSaved={() => notify('Member profile updated.', 'success')}
      />

      {/* Smooth Frosted Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-20 md:bottom-5 right-4 sm:right-5 left-4 sm:left-auto z-50 flex flex-col gap-2 sm:max-w-sm pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-auto px-4 py-3 rounded-2xl text-xs font-medium ${
                toast.tone === 'error'
                  ? 'bg-[var(--error-bg)] backdrop-blur-xl border border-[var(--error-border)] text-[var(--error-text)] shadow-lg'
                  : 'liquid-glass-strong text-[var(--ink)]'
              }`}
            >
              {toast.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ClubApplication />
    </ErrorBoundary>
  );
}
