import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { LIMITS, updateMemberProfile } from '../lib/mediaService';
import type { MemberProfile } from '../types';

interface ProfileModalProps {
  open: boolean;
  profile: MemberProfile | null;
  fallbackName: string;
  fallbackPhoto: string;
  uid: string | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ProfileModal({
  open,
  profile,
  fallbackName,
  fallbackPhoto,
  uid,
  onClose,
  onSaved,
}: ProfileModalProps) {
  const [displayName, setDisplayName] = useState('');
  const [specialty, setSpecialty] = useState('Photography');
  const [department, setDepartment] = useState('');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDisplayName(profile?.displayName || fallbackName);
      setSpecialty(profile?.specialty || 'Photography');
      setDepartment(profile?.department || '');
      setInstagramHandle(profile?.instagramHandle || '');
      setBio(profile?.bio || '');
      setError(null);
    }
  }, [open, profile, fallbackName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid) return;
    if (!displayName.trim()) {
      setError('Display name is required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await updateMemberProfile(uid, {
        displayName,
        specialty,
        department,
        instagramHandle,
        bio,
        photoURL: profile?.photoURL || fallbackPhoto,
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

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
          aria-label="Edit Member Profile"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass-strong w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl p-6 sm:p-7"
          >
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-[var(--hairline-ink)]">
              <div>
                <p className="font-mono text-[11px] text-[var(--accent)] font-medium">
                  Photographer Profile
                </p>
                <h2 className="font-display text-3xl font-semibold text-[var(--ink)] leading-tight mt-0.5">
                  Edit Profile
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close profile editor"
                className="liquid-glass-subtle w-10 h-10 rounded-full text-[var(--muted)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="profile-name" className="block text-xs font-medium text-[var(--ink)] mb-1.5">
                  Display Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  maxLength={LIMITS.DISPLAY_NAME_MAX}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="liquid-input w-full px-4 py-2.5 rounded-2xl text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="profile-specialty" className="block text-xs font-medium text-[var(--ink)] mb-1.5">
                    Visual Discipline
                  </label>
                  <input
                    id="profile-specialty"
                    type="text"
                    maxLength={LIMITS.SPECIALTY_MAX}
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="Street, Portrait, Film"
                    className="liquid-input w-full px-4 py-2.5 rounded-2xl text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="profile-dept" className="block text-xs font-medium text-[var(--ink)] mb-1.5">
                    Department / Batch
                  </label>
                  <input
                    id="profile-dept"
                    type="text"
                    maxLength={LIMITS.DEPARTMENT_MAX}
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g., Science · '26"
                    className="liquid-input w-full px-4 py-2.5 rounded-2xl text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="profile-instagram" className="block text-xs font-medium text-[var(--ink)] mb-1.5">
                  Instagram Handle <span className="text-[var(--muted)] font-normal">(optional)</span>
                </label>
                <input
                  id="profile-instagram"
                  type="text"
                  maxLength={LIMITS.INSTAGRAM_MAX}
                  value={instagramHandle}
                  onChange={(e) => setInstagramHandle(e.target.value)}
                  placeholder="@yourhandle"
                  className="liquid-input w-full px-4 py-2.5 rounded-2xl font-mono text-xs"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="profile-bio" className="text-xs font-medium text-[var(--ink)]">
                    Short Bio
                  </label>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--muted)]">
                    {bio.length}/{LIMITS.BIO_MAX}
                  </span>
                </div>
                <textarea
                  id="profile-bio"
                  rows={3}
                  maxLength={LIMITS.BIO_MAX}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell fellow club members what you enjoy capturing..."
                  className="liquid-input w-full px-4 py-2.5 rounded-2xl text-sm resize-none"
                />
              </div>

              {error && (
                <div className="p-3.5 rounded-2xl bg-[var(--error-bg)] border border-[var(--error-border)] text-xs text-[var(--error-text)]">
                  {error}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="liquid-glass-subtle min-h-[42px] px-5 py-2 rounded-full text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="liquid-btn-primary min-h-[42px] px-6 py-2 rounded-full text-xs font-medium disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
