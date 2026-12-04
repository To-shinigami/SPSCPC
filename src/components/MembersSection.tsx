import { ArrowUpRight, Edit3, Users } from 'lucide-react';
import type { MediaItem, MemberProfile } from '../types';

interface MembersSectionProps {
  profiles: MemberProfile[];
  mediaItems: MediaItem[];
  currentUid: string | null;
  onSelectProfile: (uid: string) => void;
  onEditProfile: () => void;
  onSignInPrompt: () => void;
}

export function MembersSection({
  profiles,
  mediaItems,
  currentUid,
  onSelectProfile,
  onEditProfile,
  onSignInPrompt,
}: MembersSectionProps) {
  const uploadCountByUid = mediaItems.reduce<Record<string, number>>((acc, item) => {
    acc[item.authorUid] = (acc[item.authorUid] || 0) + 1;
    return acc;
  }, {});

  return (
    <section id="members">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8">
          <div>
            <p className="font-mono text-xs text-[var(--accent-blue)] font-medium mb-1.5">
              02. Roster · {profiles.length}{' '}
              {profiles.length === 1 ? 'Photographer' : 'Photographers'}
            </p>
            <h2 className="font-display text-4xl sm:text-[2.75rem] font-semibold tracking-[-0.015em] text-[var(--ink)] leading-none">
              Club Photographers
            </h2>
          </div>

          {currentUid ? (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onSelectProfile(currentUid)}
                className="liquid-btn-primary min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                My Profile
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onEditProfile}
                className="liquid-glass-subtle min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
                Edit Profile
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignInPrompt}
              className="liquid-glass-subtle min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              Join with Google
            </button>
          )}
        </div>

        {profiles.length === 0 ? (
          <div className="liquid-glass rounded-3xl p-12 text-center">
            <Users className="w-6 h-6 text-[var(--accent)] mx-auto mb-3" />
            <p className="font-display text-2xl font-semibold text-[var(--ink)] mb-1">
              Be the first photographer on the roster
            </p>
            <p className="text-sm text-[var(--body)] max-w-md mx-auto">
              Signing in with Google automatically creates your SPSC Photography Club
              photographer profile.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {profiles.map((member) => {
              const worksCount = uploadCountByUid[member.uid] || 0;
              return (
                <button
                  key={member.uid}
                  type="button"
                  onClick={() => onSelectProfile(member.uid)}
                  className="group text-left glass-gallery-card rounded-3xl p-5 flex items-start gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
                >
                  {member.photoURL ? (
                    <img
                      src={member.photoURL}
                      alt={member.displayName}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-2xl object-cover shrink-0 bg-[var(--media-well)] border border-[var(--hairline)]"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-[var(--surface-tint)] border border-[var(--hairline)] text-[var(--accent)] font-display text-2xl font-semibold flex items-center justify-center shrink-0">
                      {member.displayName.charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-2xl font-semibold text-[var(--ink)] group-hover:text-[var(--accent-blue)] transition-colors leading-tight truncate">
                        {member.displayName}
                      </h3>
                      <ArrowUpRight className="w-4 h-4 text-[var(--muted)] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </div>
                    <p className="text-xs text-[var(--muted)] mt-1 flex items-center gap-1.5 truncate">
                      <span className="truncate">{member.specialty || 'Photography'}</span>
                      {member.department && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{member.department}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[11px] tabular-nums shrink-0">
                        {worksCount} {worksCount === 1 ? 'work' : 'works'}
                      </span>
                    </p>
                    <p className="text-xs text-[var(--body)] leading-relaxed mt-2.5 line-clamp-2">
                      {member.bio || 'Member of SPSC Photography Club.'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
