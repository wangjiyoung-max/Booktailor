import {initializeApp} from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  PREFERRED_GENRE_OPTIONS,
  type BookshelfStatus,
  type MoodId,
  type OrderRecord,
  type PersonaId,
  type PreferredGenre,
  type ReadingPacePreference,
  type UserProfile,
} from '../data/books';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({prompt: 'select_account'});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup Firestore connection validation
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

// Blueprint-synchronized payload limits
export const SCHEMA_LIMITS = {
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 40,
  EMAIL_MAX: 120,
  BIO_MAX: 160,
  PHONE_MAX: 24,
  ADDRESS_MAX: 200,
  PREFERRED_GENRES_MAX: 8,
  MONTHLY_GOAL_MIN: 0,
  MONTHLY_GOAL_MAX: 30,
  PROGRESS_NOTE_MAX: 500,
  FINISHED_AT_MAX: 32,
  QUOTE_MAX: 500,
  THOUGHT_MAX: 1000,
  REVIEW_COMMENT_MIN: 2,
  REVIEW_COMMENT_MAX: 400,
} as const;

const VALID_PERSONA_IDS = new Set<PersonaId | 'none'>([
  'none',
  'quiet-contemplator',
  'warm-storyteller',
  'deep-inquirer',
  'lyrical-wanderer',
]);

const VALID_MOOD_IDS = new Set<MoodId>([
  'all',
  'cafe',
  'rainy',
  'evening',
  'intellectual',
  'healing',
]);

const VALID_PACE_IDS = new Set<ReadingPacePreference>([
  'light',
  'steady',
  'deep',
]);

function sanitizeDisplayName(raw: string): string {
  const cleaned = raw.trim().slice(0, SCHEMA_LIMITS.DISPLAY_NAME_MAX);
  return cleaned.length >= SCHEMA_LIMITS.DISPLAY_NAME_MIN ? cleaned : '북테이어 독자';
}

function sanitizeGenres(genres: PreferredGenre[]): PreferredGenre[] {
  const allowed = new Set<string>(PREFERRED_GENRE_OPTIONS);
  return Array.from(new Set(genres))
    .filter((g): g is PreferredGenre => allowed.has(g))
    .slice(0, SCHEMA_LIMITS.PREFERRED_GENRES_MAX);
}

export function sanitizeMood(raw: unknown): MoodId {
  return typeof raw === 'string' && VALID_MOOD_IDS.has(raw as MoodId)
    ? (raw as MoodId)
    : 'all';
}

export function sanitizeReadingPace(raw: unknown): ReadingPacePreference {
  return typeof raw === 'string' &&
    VALID_PACE_IDS.has(raw as ReadingPacePreference)
    ? (raw as ReadingPacePreference)
    : 'steady';
}

export function sanitizeMonthlyGoal(raw: unknown): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return 2;
  return Math.min(
    SCHEMA_LIMITS.MONTHLY_GOAL_MAX,
    Math.max(SCHEMA_LIMITS.MONTHLY_GOAL_MIN, Math.round(num)),
  );
}

const REDIRECT_FALLBACK_AUTH_CODES = new Set([
  'auth/popup-blocked',
  'auth/operation-not-supported-in-this-environment',
]);

export function getAuthErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return String((error as {code?: unknown}).code ?? '');
  }
  return '';
}

export function isStandaloneWindow(): boolean {
  try {
    return window.self === window.top;
  } catch {
    return false;
  }
}

export function formatGoogleAuthError(error: unknown): string {
  const code = getAuthErrorCode(error);
  const currentHost =
    typeof window !== 'undefined' ? window.location.hostname : '';

  switch (code) {
    case 'auth/unauthorized-domain':
      return currentHost
        ? `현재 배포 도메인(${currentHost})이 Firebase 승인된 도메인에 등록되지 않았습니다. Firebase Console → Authentication → Settings → 승인된 도메인에 '${currentHost}'을(를) 추가해 주세요.`
        : '현재 도메인이 Firebase 승인된 도메인에 등록되지 않았습니다. Firebase Console에서 승인된 도메인을 추가해 주세요.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google 로그인 창이 닫혔습니다. 다시 시도해 주세요.';
    case 'auth/popup-blocked':
      return '브라우저에서 로그인 팝업이 차단되었습니다. 팝업 차단을 허용한 뒤 다시 시도해 주세요.';
    case 'auth/operation-not-allowed':
      return 'Firebase Authentication에서 Google 로그인 제공업체가 활성화되어 있지 않습니다.';
    case 'auth/network-request-failed':
      return '네트워크 연결이 불안정합니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.';
    case 'auth/too-many-requests':
      return '로그인 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    default:
      return code
        ? `Google 로그인에 실패했습니다. (${code})`
        : '로그인 창이 닫혔거나 인증에 실패했습니다. 다시 시도해 주세요.';
  }
}

export async function signInWithGooglePopup() {
  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (error) {
    const code = getAuthErrorCode(error);
    if (REDIRECT_FALLBACK_AUTH_CODES.has(code) && isStandaloneWindow()) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw error;
  }
}

export async function resolveGoogleRedirectResult() {
  return getRedirectResult(auth);
}

export async function signOutUser() {
  return signOut(auth);
}

export async function ensureUserProfileDocument(params: {
  uid: string;
  displayName: string;
  email: string;
  fallbackPersona: PersonaId | null;
}): Promise<UserProfile> {
  const path = `users/${params.uid}`;
  const ref = doc(db, 'users', params.uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: params.uid,
        displayName: String(data.displayName || '북테이어 독자'),
        email: String(data.email || params.email),
        bio: String(data.bio ?? ''),
        phone: String(data.phone ?? ''),
        defaultAddress: String(data.defaultAddress ?? ''),
        preferredGenres: Array.isArray(data.preferredGenres)
          ? sanitizeGenres(data.preferredGenres as PreferredGenre[])
          : [],
        preferredMood: sanitizeMood(data.preferredMood),
        readingPace: sanitizeReadingPace(data.readingPace),
        monthlyGoal:
          data.monthlyGoal !== undefined
            ? sanitizeMonthlyGoal(data.monthlyGoal)
            : 2,
        personaId: VALID_PERSONA_IDS.has(data.personaId)
          ? (data.personaId as PersonaId | 'none')
          : 'none',
      };
    }

    const initialPersona: PersonaId | 'none' =
      params.fallbackPersona && VALID_PERSONA_IDS.has(params.fallbackPersona)
        ? params.fallbackPersona
        : 'none';
    const initialName = sanitizeDisplayName(
      params.displayName || params.email.split('@')[0] || '북테이어 독자',
    );
    const safeEmail = params.email.trim().slice(0, SCHEMA_LIMITS.EMAIL_MAX);

    await setDoc(ref, {
      uid: params.uid,
      displayName: initialName,
      email: safeEmail,
      bio: '',
      phone: '',
      defaultAddress: '',
      preferredGenres: [],
      preferredMood: 'all',
      readingPace: 'steady',
      monthlyGoal: 2,
      personaId: initialPersona,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      uid: params.uid,
      displayName: initialName,
      email: safeEmail,
      bio: '',
      phone: '',
      defaultAddress: '',
      preferredGenres: [],
      preferredMood: 'all',
      readingPace: 'steady',
      monthlyGoal: 2,
      personaId: initialPersona,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileDocument(
  uid: string,
  updates: {
    displayName?: string;
    bio?: string;
    phone?: string;
    defaultAddress?: string;
    preferredGenres?: PreferredGenre[];
    preferredMood?: MoodId;
    readingPace?: ReadingPacePreference;
    monthlyGoal?: number;
    personaId?: PersonaId | 'none';
  },
) {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.displayName !== undefined) {
    payload.displayName = sanitizeDisplayName(updates.displayName);
  }
  if (updates.bio !== undefined) {
    payload.bio = updates.bio.trim().slice(0, SCHEMA_LIMITS.BIO_MAX);
  }
  if (updates.phone !== undefined) {
    payload.phone = updates.phone.trim().slice(0, SCHEMA_LIMITS.PHONE_MAX);
  }
  if (updates.defaultAddress !== undefined) {
    payload.defaultAddress = updates.defaultAddress
      .trim()
      .slice(0, SCHEMA_LIMITS.ADDRESS_MAX);
  }
  if (updates.preferredGenres !== undefined) {
    payload.preferredGenres = sanitizeGenres(updates.preferredGenres);
  }
  if (updates.preferredMood !== undefined) {
    payload.preferredMood = sanitizeMood(updates.preferredMood);
  }
  if (updates.readingPace !== undefined) {
    payload.readingPace = sanitizeReadingPace(updates.readingPace);
  }
  if (updates.monthlyGoal !== undefined) {
    payload.monthlyGoal = sanitizeMonthlyGoal(updates.monthlyGoal);
  }
  if (updates.personaId !== undefined && VALID_PERSONA_IDS.has(updates.personaId)) {
    payload.personaId = updates.personaId;
  }

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertBookshelfItem(params: {
  uid: string;
  bookId: string;
  status: BookshelfStatus;
  progressNote?: string;
  finishedAt?: string;
}) {
  const path = `users/${params.uid}/bookshelf/${params.bookId}`;
  const ref = doc(db, 'users', params.uid, 'bookshelf', params.bookId);

  const safeNote = (params.progressNote ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.PROGRESS_NOTE_MAX);
  const safeFinishedAt = (params.finishedAt ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.FINISHED_AT_MAX);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        status: params.status,
        progressNote: safeNote,
        finishedAt: safeFinishedAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: params.uid,
        bookId: params.bookId,
        status: params.status,
        progressNote: safeNote,
        finishedAt: safeFinishedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeBookshelfItem(uid: string, bookId: string) {
  const path = `users/${uid}/bookshelf/${bookId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'bookshelf', bookId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createReadingNoteDoc(params: {
  uid: string;
  bookId: string;
  quote: string;
  thought: string;
}) {
  const noteId = `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${params.uid}/notes/${noteId}`;
  const safeQuote = params.quote.trim().slice(0, SCHEMA_LIMITS.QUOTE_MAX);
  const safeThought = params.thought.trim().slice(0, SCHEMA_LIMITS.THOUGHT_MAX);
  if (!safeQuote && !safeThought) return;

  try {
    await setDoc(doc(db, 'users', params.uid, 'notes', noteId), {
      uid: params.uid,
      bookId: params.bookId,
      quote: safeQuote,
      thought: safeThought,
      createdAtLabel: new Date().toLocaleDateString('ko-KR'),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteReadingNoteDoc(uid: string, noteId: string) {
  const path = `users/${uid}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createOrderRecordDoc(uid: string, order: OrderRecord) {
  const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${uid}/orders/${orderId}`;

  try {
    await setDoc(doc(db, 'users', uid, 'orders', orderId), {
      uid,
      orderNumber: order.orderNumber.slice(0, 32),
      recipientName: order.recipientName.slice(0, 60),
      address: order.address.slice(0, 200),
      totalAmount: Math.max(0, Number(order.totalAmount) || 0),
      bookIds: order.bookIds.slice(0, 50),
      orderedAt: order.orderedAt.slice(0, 32),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createBookReview(params: {
  uid: string;
  bookId: string;
  authorName: string;
  rating: number;
  comment: string;
}) {
  const reviewId = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `reviews/${reviewId}`;
  const ref = doc(collection(db, 'reviews'), reviewId);

  const safeAuthor = sanitizeDisplayName(params.authorName);
  const safeRating = Math.min(5, Math.max(1, Math.round(params.rating)));
  const safeComment = params.comment
    .trim()
    .slice(0, SCHEMA_LIMITS.REVIEW_COMMENT_MAX);

  if (safeComment.length < SCHEMA_LIMITS.REVIEW_COMMENT_MIN) {
    throw new Error('리뷰는 최소 2자 이상 입력해 주세요.');
  }

  try {
    await setDoc(ref, {
      uid: params.uid,
      bookId: params.bookId,
      authorName: safeAuthor,
      rating: safeRating,
      comment: safeComment,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBookReview(params: {
  reviewId: string;
  authorName: string;
  rating: number;
  comment: string;
}) {
  const path = `reviews/${params.reviewId}`;
  const ref = doc(db, 'reviews', params.reviewId);

  const safeAuthor = sanitizeDisplayName(params.authorName);
  const safeRating = Math.min(5, Math.max(1, Math.round(params.rating)));
  const safeComment = params.comment
    .trim()
    .slice(0, SCHEMA_LIMITS.REVIEW_COMMENT_MAX);

  if (safeComment.length < SCHEMA_LIMITS.REVIEW_COMMENT_MIN) {
    throw new Error('리뷰는 최소 2자 이상 입력해 주세요.');
  }

  try {
    await updateDoc(ref, {
      authorName: safeAuthor,
      rating: safeRating,
      comment: safeComment,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBookReview(reviewId: string) {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function setBookLike(uid: string, bookId: string) {
  const likeId = `${bookId}_${uid}`;
  const path = `bookLikes/${likeId}`;
  try {
    await setDoc(doc(db, 'bookLikes', likeId), {
      uid,
      bookId,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeBookLike(uid: string, bookId: string) {
  const likeId = `${bookId}_${uid}`;
  const path = `bookLikes/${likeId}`;
  try {
    await deleteDoc(doc(db, 'bookLikes', likeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function formatTimestampLabel(ts: unknown): {label: string; ms: number} {
  if (ts instanceof Timestamp) {
    const date = ts.toDate();
    return {
      label: date.toLocaleDateString('ko-KR'),
      ms: date.getTime(),
    };
  }
  return {
    label: new Date().toLocaleDateString('ko-KR'),
    ms: Date.now(),
  };
}
