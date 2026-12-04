import {
  collection,
  deleteDoc,
  doc,
  increment,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, isUserAdmin, OperationType } from './firebase';
import { MEDIA_THEMES, type MediaCategory, type MediaFileType, type MediaItem, type MediaTheme } from '../types';

// Validation constants synced verbatim with firebase-blueprint.json & firestore.rules
export const LIMITS = {
  DISPLAY_NAME_MAX: 80,
  BIO_MAX: 240,
  SPECIALTY_MAX: 60,
  DEPARTMENT_MAX: 60,
  INSTAGRAM_MAX: 50,
  TITLE_MAX: 120,
  CAPTION_MAX: 600,
  CAMERA_MAX: 100,
  WEEK_LABEL_MAX: 60,
  PHOTO_URL_MAX: 500,
  PLACEHOLDER_MAX: 3000,
  MAX_IMAGE_BYTES: 10 * 1024 * 1024,
  MAX_VIDEO_BYTES: 25 * 1024 * 1024,
} as const;

export const MEDIA_URL_REGEX = /^\/uploads\/[a-zA-Z0-9_-]+\.(jpg|png|webp|avif|mp4|webm|mov)$/;
export const FILENAME_REGEX = /^[a-zA-Z0-9_-]+\.(jpg|png|webp|avif|mp4|webm|mov)$/;
export const PLACEHOLDER_REGEX = /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

function sanitizePhotoUrl(url: string | null | undefined): string {
  if (!url) return '';
  const trimmed = url.trim().slice(0, LIMITS.PHOTO_URL_MAX);
  return trimmed.startsWith('https://') ? trimmed : '';
}

function sanitizeDisplayName(name: string | null | undefined, email: string | null | undefined): string {
  const base = (name && name.trim()) || (email ? email.split('@')[0] : 'Club Member');
  return base.slice(0, LIMITS.DISPLAY_NAME_MAX) || 'Club Member';
}

// Deduplicates concurrent sign-in syncs (e.g. onAuthStateChanged + signInWithPopup)
const pendingUserSyncs = new Map<string, Promise<void>>();

export function syncUserProfileOnSignIn(user: User): Promise<void> {
  if (!user.uid || !user.email || !user.emailVerified) {
    return Promise.resolve();
  }

  const existingPromise = pendingUserSyncs.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const syncPromise = (async () => {
    const displayName = sanitizeDisplayName(user.displayName, user.email);
    const photoURL = sanitizePhotoUrl(user.photoURL);
    const email = user.email as string;
    const adminFlag = isUserAdmin(user);

    const userRef = doc(db, 'users', user.uid);
    try {
      await runTransaction(db, async (tx) => {
        const existingUser = await tx.get(userRef);
        if (!existingUser.exists()) {
          tx.set(userRef, {
            uid: user.uid,
            displayName,
            email,
            photoURL,
            role: adminFlag ? 'admin' : 'member',
            createdAt: serverTimestamp(),
          });
        } else {
          const data = existingUser.data();
          const needsUpdate =
            data.displayName !== displayName ||
            data.photoURL !== photoURL ||
            data.email !== email;
          if (needsUpdate) {
            tx.update(userRef, {
              displayName,
              photoURL,
              email,
            });
          }
        }
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    }

    const profileRef = doc(db, 'memberProfiles', user.uid);
    try {
      await runTransaction(db, async (tx) => {
        const existingProfile = await tx.get(profileRef);
        if (!existingProfile.exists()) {
          tx.set(profileRef, {
            uid: user.uid,
            displayName,
            photoURL,
            bio: '',
            specialty: 'Photography',
            department: '',
            instagramHandle: '',
            isPublic: true,
            joinedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `memberProfiles/${user.uid}`);
    }
  })().finally(() => {
    pendingUserSyncs.delete(user.uid);
  });

  pendingUserSyncs.set(user.uid, syncPromise);
  return syncPromise;
}

export async function updateMemberProfile(
  uid: string,
  input: {
    displayName: string;
    bio: string;
    specialty: string;
    department: string;
    instagramHandle: string;
    photoURL: string;
  },
): Promise<void> {
  const displayName = input.displayName.trim().slice(0, LIMITS.DISPLAY_NAME_MAX);
  if (!displayName) {
    throw new Error('Display name is required.');
  }
  const bio = input.bio.trim().slice(0, LIMITS.BIO_MAX);
  const specialty = input.specialty.trim().slice(0, LIMITS.SPECIALTY_MAX) || 'Photography';
  const department = input.department.trim().slice(0, LIMITS.DEPARTMENT_MAX);
  const instagramHandle = input.instagramHandle
    .trim()
    .replace(/^@+/, '')
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/\/.*$/, '')
    .slice(0, LIMITS.INSTAGRAM_MAX);
  const photoURL = sanitizePhotoUrl(input.photoURL);

  const profileRef = doc(db, 'memberProfiles', uid);
  try {
    await updateDoc(profileRef, {
      displayName,
      photoURL,
      bio,
      specialty,
      department,
      instagramHandle,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `memberProfiles/${uid}`);
  }
}

export interface UploadResponse {
  mediaUrl: string;
  mediaFilename: string;
  mediaType: MediaFileType;
  sizeBytes: number;
}

export function uploadMediaFile(
  file: File,
  idToken: string,
  onProgress?: (percent: number) => void,
): Promise<UploadResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload');
    xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}') as Partial<UploadResponse> & {
          error?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && parsed.mediaUrl && parsed.mediaFilename && parsed.mediaType) {
          resolve({
            mediaUrl: parsed.mediaUrl,
            mediaFilename: parsed.mediaFilename,
            mediaType: parsed.mediaType,
            sizeBytes: parsed.sizeBytes ?? file.size,
          });
        } else {
          reject(new Error(parsed.error || 'Upload failed. Please try again.'));
        }
      } catch {
        reject(new Error('Unexpected server response during upload.'));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading media.'));
    };

    const formData = new FormData();
    formData.append('file', file);
    xhr.send(formData);
  });
}

export async function publishMediaEntry(params: {
  title: string;
  caption: string;
  category: MediaCategory;
  theme: MediaTheme;
  mediaUrl: string;
  mediaFilename: string;
  mediaType: MediaFileType;
  cameraInfo: string;
  placeholderDataUrl?: string;
  authorUid: string;
  authorName: string;
  authorPhotoURL: string;
}): Promise<string> {
  const title = params.title.trim().slice(0, LIMITS.TITLE_MAX);
  const caption = params.caption.trim().slice(0, LIMITS.CAPTION_MAX);
  const cameraInfo = params.cameraInfo.trim().slice(0, LIMITS.CAMERA_MAX);
  const authorName = params.authorName.trim().slice(0, LIMITS.DISPLAY_NAME_MAX) || 'Club Member';
  const authorPhotoURL = sanitizePhotoUrl(params.authorPhotoURL);
  const theme: MediaTheme = (MEDIA_THEMES as readonly string[]).includes(params.theme)
    ? params.theme
    : params.category === 'video'
      ? 'Film'
      : 'Street';
  const rawPlaceholder = (params.placeholderDataUrl || '').trim();
  const placeholderDataUrl =
    rawPlaceholder &&
    rawPlaceholder.length <= LIMITS.PLACEHOLDER_MAX &&
    PLACEHOLDER_REGEX.test(rawPlaceholder)
      ? rawPlaceholder
      : '';

  if (!title) throw new Error('Title is required.');
  if (!MEDIA_URL_REGEX.test(params.mediaUrl) || !FILENAME_REGEX.test(params.mediaFilename)) {
    throw new Error('Uploaded file reference is invalid.');
  }

  const newDocRef = doc(collection(db, 'media'));
  try {
    await setDoc(newDocRef, {
      title,
      caption,
      category: params.category,
      theme,
      mediaUrl: params.mediaUrl,
      mediaFilename: params.mediaFilename,
      mediaType: params.mediaType,
      cameraInfo,
      authorUid: params.authorUid,
      authorName,
      authorPhotoURL,
      voteCount: 0,
      isWeeklyWinner: false,
      winnerWeekLabel: '',
      placeholderDataUrl,
      isPublic: true,
      createdAt: serverTimestamp(),
    });
    return newDocRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `media/${newDocRef.id}`);
  }
}

export async function toggleVoteAtomic(
  mediaId: string,
  userId: string,
  currentlyVoted: boolean,
): Promise<void> {
  const voteId = `${mediaId}__${userId}`;
  const voteRef = doc(db, 'votes', voteId);
  const mediaRef = doc(db, 'media', mediaId);
  const batch = writeBatch(db);

  if (currentlyVoted) {
    batch.delete(voteRef);
    batch.update(mediaRef, { voteCount: increment(-1) });
  } else {
    batch.set(voteRef, {
      mediaId,
      userId,
      createdAt: serverTimestamp(),
    });
    batch.update(mediaRef, { voteCount: increment(1) });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `media/${mediaId}`);
  }
}

export async function deleteMediaSubmission(
  item: MediaItem,
  idToken: string,
  clearSpotlightIfMatches?: { currentFeaturedId?: string; adminUid?: string },
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'media', item.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `media/${item.id}`);
  }

  if (
    clearSpotlightIfMatches?.currentFeaturedId === item.id &&
    clearSpotlightIfMatches.adminUid
  ) {
    try {
      await setDoc(doc(db, 'clubSettings', 'spotlight'), {
        featuredMediaId: '',
        weekLabel: 'Open Submissions',
        updatedBy: clearSpotlightIfMatches.adminUid,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'clubSettings/spotlight');
    }
  }

  // Best-effort cleanup of the uploaded file on disk
  try {
    await fetch(`/api/upload/${encodeURIComponent(item.mediaFilename)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
  } catch {
    // Firestore record is already deleted; ignore transient file cleanup network errors
  }
}

export async function declareWeeklyWinner(
  item: MediaItem,
  weekLabel: string,
  adminUid: string,
  previousWinnerId?: string,
): Promise<void> {
  const cleanLabel = weekLabel.trim().slice(0, LIMITS.WEEK_LABEL_MAX) || 'Weekly Selection';
  const batch = writeBatch(db);

  if (previousWinnerId && previousWinnerId !== item.id) {
    batch.update(doc(db, 'media', previousWinnerId), {
      isWeeklyWinner: false,
      winnerWeekLabel: '',
    });
  }

  batch.update(doc(db, 'media', item.id), {
    isWeeklyWinner: true,
    winnerWeekLabel: cleanLabel,
  });

  batch.set(doc(db, 'clubSettings', 'spotlight'), {
    featuredMediaId: item.id,
    weekLabel: cleanLabel,
    updatedBy: adminUid,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'clubSettings/spotlight');
  }
}

export async function clearWeeklyWinner(
  currentWinnerId: string,
  adminUid: string,
): Promise<void> {
  const batch = writeBatch(db);
  if (currentWinnerId) {
    batch.update(doc(db, 'media', currentWinnerId), {
      isWeeklyWinner: false,
      winnerWeekLabel: '',
    });
  }
  batch.set(doc(db, 'clubSettings', 'spotlight'), {
    featuredMediaId: '',
    weekLabel: 'Community Selection',
    updatedBy: adminUid,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'clubSettings/spotlight');
  }
}

export const DEFAULT_CLUB_CONTACT = {
  facebookUrl: 'https://facebook.com',
  instagramUrl: 'https://instagram.com',
  contactEmail: 'tashinah123@gmail.com',
} as const;

function sanitizeSocialLink(raw: string): string {
  const trimmed = raw.trim().slice(0, 300);
  if (!trimmed) return '';
  if (trimmed.startsWith('https://')) return trimmed;
  if (trimmed.startsWith('http://')) return `https://${trimmed.slice('http://'.length)}`;
  return `https://${trimmed}`;
}

export async function updateClubContactSettings(
  input: { facebookUrl: string; instagramUrl: string; contactEmail: string },
  adminUid: string,
): Promise<void> {
  const facebookUrl = sanitizeSocialLink(input.facebookUrl);
  const instagramUrl = sanitizeSocialLink(input.instagramUrl);
  const contactEmail = input.contactEmail.trim().slice(0, 160);

  if (!contactEmail || !contactEmail.includes('@')) {
    throw new Error('Please enter a valid club email address.');
  }

  try {
    await setDoc(doc(db, 'clubSettings', 'contact'), {
      facebookUrl,
      instagramUrl,
      contactEmail,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'clubSettings/contact');
  }
}

