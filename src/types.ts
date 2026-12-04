import type { Timestamp } from 'firebase/firestore';

export type MediaCategory = 'photography' | 'video';
export type MediaFileType = 'image' | 'video';

export const MEDIA_THEMES = ['Street', 'Portrait', 'Landscape', 'Film', 'Campus'] as const;
export type MediaTheme = (typeof MEDIA_THEMES)[number];

export interface ClubUserRecord {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  role: 'member' | 'admin';
  createdAt: Timestamp | null;
}

export interface MemberProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  bio: string;
  specialty: string;
  department: string;
  instagramHandle: string;
  isPublic: true;
  joinedAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface MediaItem {
  id: string;
  title: string;
  caption: string;
  category: MediaCategory;
  theme: MediaTheme;
  mediaUrl: string;
  mediaFilename: string;
  mediaType: MediaFileType;
  cameraInfo: string;
  authorUid: string;
  authorName: string;
  authorPhotoURL: string;
  voteCount: number;
  isWeeklyWinner: boolean;
  winnerWeekLabel: string;
  placeholderDataUrl: string;
  isPublic: true;
  createdAt: Timestamp | null;
}

export interface WeeklySpotlight {
  featuredMediaId: string;
  weekLabel: string;
  updatedBy: string;
  updatedAt: Timestamp | null;
}

export interface ClubContactSettings {
  facebookUrl: string;
  instagramUrl: string;
  contactEmail: string;
  updatedBy?: string;
  updatedAt?: Timestamp | null;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}
