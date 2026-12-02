import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errors';
import { sanitizeDisplayName } from './authService';
import { createOnlineRoom, joinOnlineRoom } from './roomService';
import { FriendEntry, GameInvite, UserProfile } from '../types/uno';

export async function addFriendByCode(
  myProfile: UserProfile,
  rawCode: string,
): Promise<{ ok: boolean; friend?: FriendEntry; error?: string }> {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 6) {
    return { ok: false, error: 'Arkadaş kodu 6 karakter olmalıdır.' };
  }

  if (code === myProfile.friendCode) {
    return { ok: false, error: 'Kendi arkadaş kodunuzu ekleyemezsiniz.' };
  }

  const lookupPath = `friendCodes/${code}`;
  let lookupSnap;
  try {
    lookupSnap = await getDoc(doc(db, 'friendCodes', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, lookupPath);
  }

  if (!lookupSnap.exists()) {
    return { ok: false, error: 'Bu arkadaş koduna sahip bir kullanıcı bulunamadı.' };
  }

  const target = lookupSnap.data() as { code: string; uid: string; displayName: string };
  if (target.uid === myProfile.uid) {
    return { ok: false, error: 'Kendi arkadaş kodunuzu ekleyemezsiniz.' };
  }

  const friendPath = `users/${myProfile.uid}/friends/${target.uid}`;
  const friendRef = doc(db, 'users', myProfile.uid, 'friends', target.uid);

  let existingFriend;
  try {
    existingFriend = await getDoc(friendRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, friendPath);
  }

  if (existingFriend.exists()) {
    return { ok: false, error: `${target.displayName} zaten arkadaş listenizde.` };
  }

  const cleanName = sanitizeDisplayName(target.displayName, 'Oyuncu');
  try {
    await setDoc(friendRef, {
      friendUid: target.uid,
      displayName: cleanName,
      friendCode: target.code,
      addedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, friendPath);
  }

  return {
    ok: true,
    friend: {
      friendUid: target.uid,
      displayName: cleanName,
      friendCode: target.code,
    },
  };
}

export async function removeFriend(myUid: string, friendUid: string): Promise<void> {
  const path = `users/${myUid}/friends/${friendUid}`;
  try {
    await deleteDoc(doc(db, 'users', myUid, 'friends', friendUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToFriends(
  myUid: string,
  onFriends: (friends: FriendEntry[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const path = `users/${myUid}/friends`;
  return onSnapshot(
    collection(db, 'users', myUid, 'friends'),
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => d.data() as FriendEntry)
        .sort((a, b) => a.displayName.localeCompare(b.displayName, 'tr'));
      onFriends(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function sendGameInvite(
  myProfile: UserProfile,
  friend: FriendEntry,
  maxPlayers = 4,
): Promise<string> {
  const roomId = await createOnlineRoom(myProfile.uid, myProfile.displayName, maxPlayers);
  const inviteId = `${roomId}_${myProfile.uid.slice(0, 12)}_${friend.friendUid.slice(0, 12)}`.slice(
    0,
    120,
  );
  const invitePath = `invites/${inviteId}`;

  try {
    await setDoc(doc(db, 'invites', inviteId), {
      inviteId,
      roomId,
      fromUid: myProfile.uid,
      fromName: sanitizeDisplayName(myProfile.displayName, 'Oyuncu'),
      toUid: friend.friendUid,
      toName: sanitizeDisplayName(friend.displayName, 'Arkadaş'),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, invitePath);
  }

  return roomId;
}

export async function respondToInvite(
  invite: GameInvite,
  accept: boolean,
  myProfile: UserProfile,
): Promise<{ ok: boolean; roomId?: string; error?: string }> {
  const path = `invites/${invite.inviteId}`;
  try {
    await updateDoc(doc(db, 'invites', invite.inviteId), {
      status: accept ? 'accepted' : 'declined',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  if (!accept) {
    return { ok: true };
  }

  const joined = await joinOnlineRoom(invite.roomId, myProfile.uid, myProfile.displayName);
  if (!joined.ok) {
    return { ok: false, error: joined.error ?? 'Odaya katılınamadı.' };
  }
  return { ok: true, roomId: joined.roomId };
}

export function subscribeToIncomingInvites(
  myUid: string,
  onInvites: (invites: GameInvite[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const path = 'invites';
  const q = query(
    collection(db, 'invites'),
    where('toUid', '==', myUid),
    where('status', '==', 'pending'),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as GameInvite);
      onInvites(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}
