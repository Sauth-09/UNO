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
import { AuthType, LocalStats, UserProfile } from '../types/uno';

const ANON_EXPIRY_KEY = 'uno_studio_anon_expires_at';
const ANON_NAME_KEY = 'uno_studio_anon_name';
const BOT_STATS_STORAGE_KEY = 'uno_studio_bot_stats';
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateSixCharCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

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

export function getLocalBotStats(): LocalStats {
  try {
    const raw = localStorage.getItem(BOT_STATS_STORAGE_KEY);
    if (!raw) return { played: 0, won: 0 };
    const parsed = JSON.parse(raw) as Partial<LocalStats>;
    const played = typeof parsed.played === 'number' && parsed.played >= 0 ? Math.floor(parsed.played) : 0;
    const won = typeof parsed.won === 'number' && parsed.won >= 0 ? Math.min(played, Math.floor(parsed.won)) : 0;
    return { played, won };
  } catch {
    return { played: 0, won: 0 };
  }
}

export function recordLocalBotResult(didWin: boolean): LocalStats {
  const current = getLocalBotStats();
  const next: LocalStats = {
    played: current.played + 1,
    won: current.won + (didWin ? 1 : 0),
  };
  try {
    localStorage.setItem(BOT_STATS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('uno-bot-stats-updated', { detail: next }));
  } catch {
    // ignore storage errors
  }
  return next;
}

async function allocateFriendCode(uid: string, displayName: string): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = generateSixCharCode();
    const path = `friendCodes/${code}`;
    const ref = doc(db, 'friendCodes', code);
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) continue;
      await setDoc(ref, {
        code,
        uid,
        displayName,
        updatedAt: serverTimestamp(),
      });
      return code;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
  throw new Error('Arkadaş kodu oluşturulamadı.');
}

async function ensureFriendCodeDoc(code: string, uid: string, displayName: string): Promise<void> {
  const path = `friendCodes/${code}`;
  const ref = doc(db, 'friendCodes', code);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        code,
        uid,
        displayName,
        updatedAt: serverTimestamp(),
      });
      return;
    }
    const data = snap.data() as { uid?: string; displayName?: string };
    if (data.uid === uid && data.displayName !== displayName) {
      await updateDoc(ref, {
        displayName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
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
    const data = existingSnap.data() as Partial<UserProfile> & { uid: string; authType: AuthType };

    if (authType === 'anonymous' && data.expiresAt && data.expiresAt < Date.now()) {
      await logoutUser();
      throw new Error('ANON_EXPIRED');
    }

    const desiredName = sanitizeDisplayName(
      data.displayName || user.displayName || storedAnonName,
      'Oyuncu',
    );

    let friendCode = data.friendCode;
    const needsCode = !friendCode || !/^[A-Z0-9]{6}$/.test(friendCode);
    if (needsCode) {
      friendCode = await allocateFriendCode(user.uid, desiredName);
    } else if (friendCode) {
      await ensureFriendCodeDoc(friendCode, user.uid, desiredName);
    }

    if (desiredName !== data.displayName || needsCode) {
      try {
        await updateDoc(ref, {
          displayName: desiredName,
          friendCode,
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
      friendCode: friendCode!,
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

  const friendCode = await allocateFriendCode(user.uid, displayName);

  const payload: Record<string, unknown> = {
    uid: user.uid,
    displayName,
    authType,
    gamesPlayed: 0,
    gamesWon: 0,
    friendCode,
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
    friendCode,
    expiresAt,
  };
}

export async function updateUserDisplayName(
  profile: UserProfile,
  rawName: string,
): Promise<UserProfile> {
  const trimmed = rawName.trim().replace(/\s+/g, ' ').slice(0, 32);
  if (!trimmed) {
    throw new Error('Görünen ad boş olamaz.');
  }

  if (auth.currentUser && auth.currentUser.uid === profile.uid) {
    try {
      await updateProfile(auth.currentUser, { displayName: trimmed });
    } catch {
      // non-fatal if Firebase Auth display name update fails
    }
  }

  const userPath = `users/${profile.uid}`;
  try {
    await updateDoc(doc(db, 'users', profile.uid), {
      displayName: trimmed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }

  if (profile.friendCode) {
    await ensureFriendCodeDoc(profile.friendCode, profile.uid, trimmed);
  }

  return {
    ...profile,
    displayName: trimmed,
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
