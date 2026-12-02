export type ActiveColor = 'red' | 'blue' | 'green' | 'yellow';
export type CardColor = ActiveColor | 'wild';

export type CardValue =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild4';

export interface UnoCard {
  id: string;
  color: CardColor;
  value: CardValue;
}

export type BotDifficulty = 'easy' | 'medium' | 'hard';

export type PaletteId = 'chess-dark' | 'matte-light' | 'colorblind-okabe' | 'high-contrast';

export type AuthType = 'google' | 'password' | 'anonymous';

export interface UserProfile {
  uid: string;
  displayName: string;
  authType: AuthType;
  gamesPlayed: number;
  gamesWon: number;
  friendCode: string;
  expiresAt?: number;
}

export interface FriendEntry {
  friendUid: string;
  displayName: string;
  friendCode: string;
  addedAt?: unknown;
}

export interface GameInvite {
  inviteId: string;
  roomId: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LocalStats {
  played: number;
  won: number;
}

export interface UnoGameState {
  status: 'waiting' | 'playing' | 'finished';
  playerUids: string[];
  playerNames: string[];
  currentTurnIndex: number;
  direction: 1 | -1;
  activeColor: ActiveColor;
  drawPile: UnoCard[];
  discardPile: UnoCard[];
  hands: Record<string, UnoCard[]>;
  unoCalledUids: string[];
  hasDrawnThisTurn: boolean;
  lastAction: string;
  winnerUid: string;
  winnerName: string;
  winnerScore: number;
}

export interface RoomDocument extends UnoGameState {
  roomId: string;
  hostUid: string;
  maxPlayers: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}
