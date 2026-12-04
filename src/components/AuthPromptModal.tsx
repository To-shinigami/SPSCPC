import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface AuthPromptModalProps {
  open: boolean;
  reason: string;
  signingIn: boolean;
  error: string | null;
  onClose: () => void;
  onGoogleSignIn: () => void;
}

export function AuthPromptModal({
  open,
  reason,
  signingIn,
  error,
  onClose,
  onGoogleSignIn,
}: AuthPromptModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-[var(--overlay-backdrop)] backdrop-blur-md flex items-center justify-center p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Member Sign In"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass-strong w-full max-w-md rounded-3xl p-7 relative"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in dialog"
              className="liquid-glass-subtle absolute top-4 right-4 w-9 h-9 rounded-full text-[var(--muted)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="mb-6">
              <span className="logo-glass-plate inline-flex items-center justify-center rounded-2xl mb-5">
                <img
                  src="/assets/spsc_logo.png"
                  alt="SPSC Photography Club"
                  className="h-8 w-auto object-contain"
                />
              </span>
              <h2 className="font-display text-3xl font-semibold text-[var(--ink)] mb-2 leading-tight">
                Sign in to participate
              </h2>
              <p className="text-sm text-[var(--body)] leading-relaxed">
                {reason ||
                  'Anyone can browse the exhibition. Sign in with your Google account to create your club profile, submit media, and cast verified votes.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 p-3.5 rounded-2xl bg-[var(--error-bg)] border border-[var(--error-border)] text-xs text-[var(--error-text)]"
              >
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={signingIn}
              onClick={onGoogleSignIn}
              className="liquid-btn-primary w-full min-h-[46px] py-3 px-5 rounded-full text-[13.5px] font-medium disabled:opacity-60 flex items-center justify-center gap-3 cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.71 4.35-5.27 4.35-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.44l2.53-2.44C16.79 4.18 14.69 3.25 12.17 3.25 7.21 3.25 3.2 7.26 3.2 12.22s4.01 8.97 8.97 8.97c5.18 0 8.61-3.64 8.61-8.77 0-.59-.06-1.04-.15-1.32z"
                />
              </svg>
              <span>{signingIn ? 'Connecting to Google...' : 'Continue with Google'}</span>
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
