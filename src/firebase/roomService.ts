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
import { dealInitialGame } from '../engine/unoEngine';
import { RoomDocument, UnoGameState } from '../types/uno';
import { sanitizeDisplayName } from './authService';

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

export async function createOnlineRoom(
  hostUid: string,
  hostName: string,
  maxPlayers: number,
): Promise<string> {
  const clampedMax = Math.min(4, Math.max(2, Math.round(maxPlayers)));
  const cleanName = sanitizeDisplayName(hostName, 'Ev Sahibi');

  for (let attempt = 0; attempt < 5; attempt++) {
    const roomId = generateRoomCode();
    const path = `rooms/${roomId}`;
    const ref = doc(db, 'rooms', roomId);

    try {
      const existing = await getDoc(ref);
      if (existing.exists()) continue;

      await setDoc(ref, {
        roomId,
        hostUid,
        status: 'waiting',
        maxPlayers: clampedMax,
        playerUids: [hostUid],
        playerNames: [cleanName],
        currentTurnIndex: 0,
        direction: 1,
        activeColor: 'red',
        drawPile: [],
        discardPile: [],
        hands: {},
        unoCalledUids: [],
        hasDrawnThisTurn: false,
        lastAction: `${cleanName} odayı oluşturdu.`,
        winnerUid: '',
        winnerName: '',
        winnerScore: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return roomId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  throw new Error('Oda kodu oluşturulamadı. Lütfen tekrar deneyin.');
}

export async function joinOnlineRoom(
  rawCode: string,
  userUid: string,
  userName: string,
): Promise<{ ok: boolean; roomId: string; error?: string }> {
  const roomId = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (roomId.length !== 6) {
    return { ok: false, roomId, error: 'Oda kodu 6 karakter olmalıdır.' };
  }

  const path = `rooms/${roomId}`;
  const ref = doc(db, 'rooms', roomId);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    return { ok: false, roomId, error: 'Bu koda sahip bir oda bulunamadı.' };
  }

  const room = snap.data() as RoomDocument;
  if (room.playerUids.includes(userUid)) {
    return { ok: true, roomId };
  }

  if (room.status !== 'waiting') {
    return { ok: false, roomId, error: 'Bu odadaki oyun zaten başlamış veya bitmiş.' };
  }

  if (room.playerUids.length >= room.maxPlayers) {
    return { ok: false, roomId, error: 'Bu oda dolu.' };
  }

  const cleanName = sanitizeDisplayName(userName, 'Oyuncu');
  try {
    await updateDoc(ref, {
      playerUids: [...room.playerUids, userUid],
      playerNames: [...room.playerNames, cleanName],
      lastAction: `${cleanName} odaya katıldı.`.slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return { ok: true, roomId };
}

export async function leaveWaitingRoom(room: RoomDocument, userUid: string): Promise<void> {
  const path = `rooms/${room.roomId}`;
  const ref = doc(db, 'rooms', room.roomId);

  if (room.hostUid === userUid && room.status === 'waiting') {
    try {
      await deleteDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
    return;
  }

  const idx = room.playerUids.indexOf(userUid);
  if (idx === -1 || room.status !== 'waiting') return;

  const leavingName = room.playerNames[idx] ?? 'Oyuncu';
  const nextUids = room.playerUids.filter((_, i) => i !== idx);
  const nextNames = room.playerNames.filter((_, i) => i !== idx);

  try {
    await updateDoc(ref, {
      playerUids: nextUids,
      playerNames: nextNames,
      lastAction: `${leavingName} odadan ayrıldı.`.slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function startOnlineGame(room: RoomDocument): Promise<void> {
  if (room.status !== 'waiting' || room.playerUids.length < 2) return;
  const path = `rooms/${room.roomId}`;
  const ref = doc(db, 'rooms', room.roomId);
  const initialState = dealInitialGame(room.playerUids, room.playerNames);

  try {
    await updateDoc(ref, {
      status: initialState.status,
      currentTurnIndex: initialState.currentTurnIndex,
      direction: initialState.direction,
      activeColor: initialState.activeColor,
      drawPile: initialState.drawPile,
      discardPile: initialState.discardPile,
      hands: initialState.hands,
      unoCalledUids: initialState.unoCalledUids,
      hasDrawnThisTurn: initialState.hasDrawnThisTurn,
      lastAction: initialState.lastAction.slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function commitOnlineGameState(roomId: string, nextState: UnoGameState): Promise<void> {
  const path = `rooms/${roomId}`;
  const ref = doc(db, 'rooms', roomId);

  try {
    await updateDoc(ref, {
      status: nextState.status,
      currentTurnIndex: nextState.currentTurnIndex,
      direction: nextState.direction,
      activeColor: nextState.activeColor,
      drawPile: nextState.drawPile,
      discardPile: nextState.discardPile,
      hands: nextState.hands,
      unoCalledUids: nextState.unoCalledUids,
      hasDrawnThisTurn: nextState.hasDrawnThisTurn,
      lastAction: nextState.lastAction.slice(0, 120),
      winnerUid: nextState.winnerUid.slice(0, 128),
      winnerName: nextState.winnerName.slice(0, 32),
      winnerScore: nextState.winnerScore,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createRematchForRoom(
  finishedRoom: RoomDocument,
  hostUid: string,
  hostName: string,
): Promise<string> {
  const nextRoomId = await createOnlineRoom(hostUid, hostName, finishedRoom.maxPlayers);
  const rematchPath = `rematches/${finishedRoom.roomId}`;

  try {
    await setDoc(doc(db, 'rematches', finishedRoom.roomId), {
      sourceRoomId: finishedRoom.roomId,
      nextRoomId,
      hostUid,
      playerUids: finishedRoom.playerUids,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, rematchPath);
  }

  return nextRoomId;
}

export function subscribeToRoom(
  roomId: string,
  onRoom: (room: RoomDocument | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const path = `rooms/${roomId}`;
  return onSnapshot(
    doc(db, 'rooms', roomId),
    (snap) => {
      if (!snap.exists()) {
        onRoom(null);
        return;
      }
      onRoom(snap.data() as RoomDocument);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeToRematch(
  roomId: string,
  onNextRoomId: (nextRoomId: string) => void,
): Unsubscribe {
  const path = `rematches/${roomId}`;
  return onSnapshot(
    doc(db, 'rematches', roomId),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as { nextRoomId?: string };
        if (data.nextRoomId) {
          onNextRoomId(data.nextRoomId);
        }
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    },
  );
}

export function subscribeToMyRooms(
  uid: string,
  onRooms: (rooms: RoomDocument[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const path = 'rooms';
  const q = query(collection(db, 'rooms'), where('playerUids', 'array-contains', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as RoomDocument);
      onRooms(list);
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
