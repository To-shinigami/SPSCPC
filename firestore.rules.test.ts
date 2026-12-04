/**
 * Security Rule Verification Test Suite Specification for SPSC Photography Club.
 * Covers all 12 adversarial "Dirty Dozen" payloads defined in security_spec.md.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actor: {
    uid: string | null;
    email?: string;
    emailVerified?: boolean;
  };
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Assigned Admin Privilege Escalation',
    operation: 'create',
    path: '/users/attacker123',
    actor: { uid: 'attacker123', email: 'student@college.edu', emailVerified: true },
    payload: {
      uid: 'attacker123',
      displayName: 'Attacker',
      email: 'student@college.edu',
      photoURL: '',
      role: 'admin',
      createdAt: 'SERVER_TIMESTAMP',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Admin Email Spoofing Without email_verified',
    operation: 'list',
    path: '/users',
    actor: { uid: 'spoof123', email: 'tashinah123@gmail.com', emailVerified: false },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User PII Read Attempt',
    operation: 'get',
    path: '/users/victimUid456',
    actor: { uid: 'memberUid123', email: 'member@college.edu', emailVerified: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Media Create',
    operation: 'create',
    path: '/media/media001',
    actor: { uid: 'memberUid123', email: 'member@college.edu', emailVerified: true },
    payload: {
      title: 'Campus Dawn',
      caption: 'Morning mist',
      category: 'photography',
      mediaUrl: '/uploads/memberUid123_abc12345.jpg',
      mediaFilename: 'memberUid123_abc12345.jpg',
      mediaType: 'image',
      cameraInfo: '35mm f/1.8',
      authorUid: 'memberUid123',
      authorName: 'Member',
      authorPhotoURL: '',
      voteCount: 0,
      isWeeklyWinner: false,
      winnerWeekLabel: '',
      createdAt: 'SERVER_TIMESTAMP',
      isVerified: true,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Pre-Inflated Vote Count on Upload',
    operation: 'create',
    path: '/media/media002',
    actor: { uid: 'memberUid123', email: 'member@college.edu', emailVerified: true },
    payload: {
      title: 'Rigged Photo',
      caption: '',
      category: 'photography',
      mediaUrl: '/uploads/memberUid123_abc12345.jpg',
      mediaFilename: 'memberUid123_abc12345.jpg',
      mediaType: 'image',
      cameraInfo: '',
      authorUid: 'memberUid123',
      authorName: 'Member',
      authorPhotoURL: '',
      voteCount: 500,
      isWeeklyWinner: false,
      winnerWeekLabel: '',
      createdAt: 'SERVER_TIMESTAMP',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Non-Atomic Vote Count Inflation',
    operation: 'update',
    path: '/media/media001',
    actor: { uid: 'memberUid123', email: 'member@college.edu', emailVerified: true },
    payload: { voteCount: 42 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphan Vote Without Existing Media',
    operation: 'create',
    path: '/votes/missingMedia__memberUid123',
    actor: { uid: 'memberUid123', email: 'member@college.edu', emailVerified: true },
    payload: {
      mediaId: 'missingMedia',
      userId: 'memberUid123',
      createdAt: 'SERVER_TIMESTAMP',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Vote Key Spoofing for Another User',
    operation: 'create',
    path: '/votes/media001__victimUid456',
    actor: { uid: 'attacker123', email: 'attacker@college.edu', emailVerified: true },
    payload: {
      mediaId: 'media001',
      userId: 'victimUid456',
      createdAt: 'SERVER_TIMESTAMP',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Non-Admin Weekly Winner Tampering',
    operation: 'update',
    path: '/clubSettings/spotlight',
    actor: { uid: 'memberUid123', email: 'member@college.edu', emailVerified: true },
    payload: {
      featuredMediaId: 'media001',
      weekLabel: 'Week 1',
      updatedBy: 'memberUid123',
      updatedAt: 'SERVER_TIMESTAMP',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Forged Client Timestamp',
    operation: 'create',
    path: '/media/media003',
    actor: { uid: 'memberUid123', email: 'member@college.edu', emailVerified: true },
    payload: {
      title: 'Backdated Photo',
      caption: '',
      category: 'photography',
      mediaUrl: '/uploads/memberUid123_abc12345.jpg',
      mediaFilename: 'memberUid123_abc12345.jpg',
      mediaType: 'image',
      cameraInfo: '',
      authorUid: 'memberUid123',
      authorName: 'Member',
      authorPhotoURL: '',
      voteCount: 0,
      isWeeklyWinner: false,
      winnerWeekLabel: '',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'XSS Media URL Injection',
    operation: 'create',
    path: '/media/media004',
    actor: { uid: 'memberUid123', email: 'member@college.edu', emailVerified: true },
    payload: {
      title: 'Malicious URL',
      caption: '',
      category: 'photography',
      mediaUrl: 'javascript:alert(1)',
      mediaFilename: 'bad.jpg',
      mediaType: 'image',
      cameraInfo: '',
      authorUid: 'memberUid123',
      authorName: 'Member',
      authorPhotoURL: '',
      voteCount: 0,
      isWeeklyWinner: false,
      winnerWeekLabel: '',
      createdAt: 'SERVER_TIMESTAMP',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unauthorized Deletion of Another Member Media',
    operation: 'delete',
    path: '/media/victimMedia001',
    actor: { uid: 'attacker123', email: 'attacker@college.edu', emailVerified: true },
    expectedResult: 'PERMISSION_DENIED',
  },
];
