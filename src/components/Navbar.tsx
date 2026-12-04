import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  LogOut,
  Moon,
  Shield,
  Sun,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { User } from 'firebase/auth';
import type { ThemeMode } from '../lib/theme';

interface NavbarProps {
  user: User | null;
  isAdmin: boolean;
  currentPath: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (path: string, hash?: string) => void;
  onOpenAuth: (reason?: string) => void;
  onOpenUpload: () => void;
  onOpenMyProfile: () => void;
  onOpenProfile: () => void;
  onSignOut: () => void;
}

export function Navbar({
  user,
  isAdmin,
  currentPath,
  theme,
  onToggleTheme,
  onNavigate,
  onOpenAuth,
  onOpenUpload,
  onOpenMyProfile,
  onOpenProfile,
  onSignOut,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const firstName =
    user?.displayName?.trim().split(/\s+/)[0] ||
    user?.email?.split('@')[0] ||
    'Member';

  const isDark = theme === 'dark';

  return (
    <div className="sticky top-0 z-40 pt-[max(0.7rem,env(safe-area-inset-top))] px-3.5 sm:px-6 lg:px-10 pointer-events-none">
      <header className="pointer-events-auto gallery-bar max-w-7xl mx-auto rounded-full px-4 sm:px-6 h-14 md:h-[62px] flex items-center justify-between gap-3 md:gap-8">
        {/* Zone 1: Brand Lockup (User's untouched club logo & name) */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-2.5 sm:gap-3 min-w-0 whitespace-nowrap shrink group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--focus-ring)] rounded-full min-h-[42px]"
        >
          <span className="logo-glass-plate inline-flex items-center justify-center rounded-xl shrink-0">
            <img
              src="/assets/spsc_logo.png"
              alt="SPSC Photography Club"
              className="h-6 sm:h-7 w-auto object-contain shrink-0"
            />
          </span>
          <span className="font-sans text-[15px] sm:text-base font-semibold tracking-[-0.02em] text-[var(--ink)] truncate">
            SPSC Photography Club
          </span>
        </a>

        {/* Zone 2: Clean Single-Line Text Navigation */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 lg:gap-8 text-[13.5px] font-medium text-[var(--muted)]"
        >
          <a
            href="#gallery"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/', '#gallery');
            }}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[var(--ink)] ${
              currentPath === '/' ? 'text-[var(--ink)] font-semibold' : ''
            }`}
          >
            Gallery
          </a>
          <a
            href="#spotlight"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/', '#spotlight');
            }}
            className="py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[var(--ink)]"
          >
            Photo of the Week
          </a>
          <a
            href="#members"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/', '#members');
            }}
            className="py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[var(--ink)]"
          >
            Members
          </a>
          {isAdmin && (
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/admin');
              }}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 hover:text-[var(--accent)] ${
                currentPath === '/admin' ? 'text-[var(--accent)] font-semibold' : ''
              }`}
            >
              Admin Studio
            </a>
          )}
        </nav>

        {/* Zone 3: Smooth Rounded Theme Toggle + Account CTA */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="liquid-glass-subtle w-10 h-10 md:w-9 md:h-9 rounded-full inline-flex items-center justify-center text-[var(--ink)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <AnimatePresence mode="wait" initial={false}>
              {isDark ? (
                <motion.span
                  key="sun"
                  initial={{ opacity: 0, rotate: -30, scale: 0.85 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 30, scale: 0.85 }}
                  transition={{ duration: 0.16 }}
                  className="inline-flex items-center justify-center"
                >
                  <Sun className="w-4 h-4 text-[#F9B8D0]" />
                </motion.span>
              ) : (
                <motion.span
                  key="moon"
                  initial={{ opacity: 0, rotate: 30, scale: 0.85 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: -30, scale: 0.85 }}
                  transition={{ duration: 0.16 }}
                  className="inline-flex items-center justify-center"
                >
                  <Moon className="w-4 h-4 text-[#4580EC]" />
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          {!user ? (
            <button
              type="button"
              onClick={() =>
                onOpenAuth(
                  'Sign in with Google to upload media and vote for Photo of the Week.',
                )
              }
              className="liquid-btn-primary min-h-[40px] md:min-h-[38px] px-5 py-2 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
            >
              Sign In
            </button>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="liquid-glass-subtle min-h-[40px] md:min-h-[38px] flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={firstName}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover bg-[var(--surface-tint)]"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-[var(--surface-tint)] text-[var(--accent)] text-xs font-semibold flex items-center justify-center">
                    {firstName.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden sm:inline text-[13px] font-medium text-[var(--ink)] max-w-[110px] truncate">
                  {firstName}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[var(--muted)] transition-transform duration-150 ${
                    menuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    role="menu"
                    className="liquid-glass-strong absolute right-0 mt-2.5 w-56 rounded-3xl py-2 z-50"
                  >
                    <div className="px-4 py-2.5 border-b border-[var(--hairline-ink)]">
                      <p className="text-xs font-semibold text-[var(--ink)] truncate">
                        {user.displayName || firstName}
                      </p>
                      <p className="text-[11px] font-mono text-[var(--muted)] truncate mt-0.5">
                        {user.email}
                      </p>
                    </div>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenMyProfile();
                      }}
                      className="w-full min-h-[42px] px-4 py-2 text-left text-[13px] text-[var(--ink)] hover:bg-[var(--surface-hover)] flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <UserIcon className="w-4 h-4 text-[var(--accent-blue)]" />
                      My Profile
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenUpload();
                      }}
                      className="w-full min-h-[42px] px-4 py-2 text-left text-[13px] text-[var(--ink)] hover:bg-[var(--surface-hover)] flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <Upload className="w-4 h-4 text-[var(--accent)]" />
                      Upload Work
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenProfile();
                      }}
                      className="w-full min-h-[42px] px-4 py-2 text-left text-[13px] text-[var(--ink)] hover:bg-[var(--surface-hover)] flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <UserIcon className="w-4 h-4 text-[var(--muted)]" />
                      Edit Profile Details
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          onNavigate('/admin');
                        }}
                        className="w-full min-h-[42px] px-4 py-2 text-left text-[13px] text-[var(--accent)] font-medium hover:bg-[var(--surface-hover)] flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <Shield className="w-4 h-4" />
                        Creator Studio
                      </button>
                    )}

                    <div className="my-1 border-t border-[var(--hairline-ink)]" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onSignOut();
                      }}
                      className="w-full min-h-[42px] px-4 py-2 text-left text-[13px] text-[var(--muted)] hover:text-[var(--danger-hover-text)] hover:bg-[var(--danger-hover-bg)] flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </header>
    </div>
  );
}
