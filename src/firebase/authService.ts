import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, firebaseProjectId } from './config';
import { handleFirestoreError, OperationType } from './errors';
import { AuthType, UserProfile } from '../types/uno';

const ANON_EXPIRY_KEY = 'uno_studio_anon_expires_at';
const ANON_NAME_KEY = 'uno_studio_anon_name';
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export function sanitizeDisplayName(raw: string | null | undefined, fallback = 'Oyuncu'): string {
  const trimmed = (raw ?? '').trim().replace(/\s+/g, ' ');
  if (!trimmed) return fallback;
  return trimmed.slice(0, 32);
}

export function detectAuthType(user: User): AuthType {
  if (user.isAnonymous) return 'anonymous';
  const hasGoogle = user.providerData.some((p) => p.providerId === 'google.com');
  return hasGoogle ? 'google' : 'password';
}

export function getStoredAnonExpiry(): number | null {
  try {
    const raw = localStorage.getItem(ANON_EXPIRY_KEY);
    if (!raw) return null;
    const num = Number.parseInt(raw, 10);
    return Number.isFinite(num) ? num : null;
  } catch {
    return null;
  }
}

export function clearAnonStorage() {
  try {
    localStorage.removeItem(ANON_EXPIRY_KEY);
    localStorage.removeItem(ANON_NAME_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getRemainingAnonDays(expiresAt?: number): number | null {
  const target = expiresAt ?? getStoredAnonExpiry();
  if (!target) return null;
  const diff = target - Date.now();
  if (diff <= 0) return 0;
  return Math.ceil(diff / (24 * 60 * 60 * 1000));
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  clearAnonStorage();
  return result.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  clearAnonStorage();
  return result.user;
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string,
): Promise<User> {
  const cleanName = sanitizeDisplayName(displayName, 'UNO Oyuncusu');
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(result.user, { displayName: cleanName });
  clearAnonStorage();
  return result.user;
}

export async function signInAnonymous30Days(preferredName?: string): Promise<User> {
  const cleanName = sanitizeDisplayName(
    preferredName,
    `Misafir-${Math.floor(1000 + Math.random() * 9000)}`,
  );
  const expiresAt = Date.now() + THIRTY_DAYS_MS;
  try {
    localStorage.setItem(ANON_EXPIRY_KEY, String(expiresAt));
    localStorage.setItem(ANON_NAME_KEY, cleanName);
  } catch {
    // ignore storage errors
  }
  const result = await signInAnonymously(auth);
  return result.user;
}

export async function logoutUser(): Promise<void> {
  clearAnonStorage();
  await signOut(auth);
}

export async function syncUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const authType = detectAuthType(user);

  let storedAnonName: string | null;
  try {
    storedAnonName = localStorage.getItem(ANON_NAME_KEY);
  } catch {
    storedAnonName = null;
  }

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (existingSnap.exists()) {
    const data = existingSnap.data() as UserProfile & { expiresAt?: number };

    // Enforce 30-day expiry for anonymous sessions
    if (authType === 'anonymous' && data.expiresAt && data.expiresAt < Date.now()) {
      await logoutUser();
      throw new Error('ANON_EXPIRED');
    }

    const desiredName = sanitizeDisplayName(
      user.displayName || storedAnonName || data.displayName,
      'Oyuncu',
    );

    if (desiredName !== data.displayName) {
      try {
        await updateDoc(ref, {
          displayName: desiredName,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }

    return {
      uid: data.uid,
      displayName: desiredName,
      authType: data.authType,
      gamesPlayed: data.gamesPlayed ?? 0,
      gamesWon: data.gamesWon ?? 0,
      expiresAt: data.expiresAt,
    };
  }

  const displayName = sanitizeDisplayName(
    user.displayName || storedAnonName,
    authType === 'anonymous' ? `Misafir-${user.uid.slice(0, 4).toUpperCase()}` : 'UNO Oyuncusu',
  );

  const expiresAt =
    authType === 'anonymous' ? getStoredAnonExpiry() ?? Date.now() + THIRTY_DAYS_MS : undefined;

  if (authType === 'anonymous' && expiresAt) {
    try {
      localStorage.setItem(ANON_EXPIRY_KEY, String(expiresAt));
    } catch {
      // ignore
    }
  }

  const payload: Record<string, unknown> = {
    uid: user.uid,
    displayName,
    authType,
    gamesPlayed: 0,
    gamesWon: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (typeof expiresAt === 'number') {
    payload.expiresAt = expiresAt;
  }

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    uid: user.uid,
    displayName,
    authType,
    gamesPlayed: 0,
    gamesWon: 0,
    expiresAt,
  };
}

export async function recordOnlineGameResult(uid: string, didWin: boolean): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const data = snap.data() as UserProfile;
    const nextPlayed = (data.gamesPlayed ?? 0) + 1;
    const nextWon = (data.gamesWon ?? 0) + (didWin ? 1 : 0);
    await updateDoc(ref, {
      gamesPlayed: nextPlayed,
      gamesWon: nextWon,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function formatAuthErrorTr(error: unknown): { message: string; needsProviderConsoleSetup?: boolean } {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/operation-not-allowed':
      return {
        message: `Bu giriş yöntemi Firebase projesinde (${firebaseProjectId}) henüz etkin değil. Firebase Console > Authentication > Sign-in method bölümünden E-posta/Şifre ve Anonim girişi etkinleştirin.`,
        needsProviderConsoleSetup: true,
      };
    case 'auth/popup-closed-by-user':
      return { message: 'Google giriş penceresi kapatıldı.' };
    case 'auth/popup-blocked':
      return { message: 'Tarayıcı açılır pencereyi engelledi. Lütfen açılır pencerelere izin verin.' };
    case 'auth/invalid-email':
      return { message: 'Geçerli bir e-posta adresi girin.' };
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return { message: 'E-posta veya şifre hatalı.' };
    case 'auth/email-already-in-use':
      return { message: 'Bu e-posta adresi zaten kayıtlı. Giriş yapmayı deneyin.' };
    case 'auth/weak-password':
      return { message: 'Şifreniz en az 6 karakter olmalıdır.' };
    case 'auth/too-many-requests':
      return { message: 'Çok fazla deneme yapıldı. Lütfen kısa bir süre sonra tekrar deneyin.' };
    default:
      if (error instanceof Error && error.message === 'ANON_EXPIRED') {
        return { message: '30 günlük anonim oturumunuz sona erdi. Tekrar giriş yapabilirsiniz.' };
      }
      return { message: 'Giriş sırasında bir sorun oluştu. Lütfen tekrar deneyin.' };
  }
}
