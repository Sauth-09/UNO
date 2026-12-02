import {
  ActiveColor,
  BotDifficulty,
  CardValue,
  UnoCard,
  UnoGameState,
} from '../types/uno';

const COLORS: ActiveColor[] = ['red', 'blue', 'green', 'yellow'];

const COLOR_LABELS_TR: Record<ActiveColor, string> = {
  red: 'Kırmızı',
  blue: 'Mavi',
  green: 'Yeşil',
  yellow: 'Sarı',
};

export function getCardLabelTr(card: UnoCard): string {
  const valueMap: Record<CardValue, string> = {
    '0': '0',
    '1': '1',
    '2': '2',
    '3': '3',
    '4': '4',
    '5': '5',
    '6': '6',
    '7': '7',
    '8': '8',
    '9': '9',
    skip: 'Pas (Skip)',
    reverse: 'Yön Değiştir',
    draw2: '+2 Kart',
    wild: 'Renk Seç',
    wild4: '+4 Renk Seç',
  };

  if (card.color === 'wild') {
    return valueMap[card.value];
  }
  return `${COLOR_LABELS_TR[card.color]} ${valueMap[card.value]}`;
}

export function createOfficialDeck(): UnoCard[] {
  const deck: UnoCard[] = [];
  let seq = 1;

  for (const color of COLORS) {
    deck.push({ id: `c_${seq++}`, color, value: '0' });

    const numbered: CardValue[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    for (const val of numbered) {
      deck.push({ id: `c_${seq++}`, color, value: val });
      deck.push({ id: `c_${seq++}`, color, value: val });
    }

    const actions: CardValue[] = ['skip', 'reverse', 'draw2'];
    for (const act of actions) {
      deck.push({ id: `c_${seq++}`, color, value: act });
      deck.push({ id: `c_${seq++}`, color, value: act });
    }
  }

  for (let i = 0; i < 4; i++) {
    deck.push({ id: `c_${seq++}`, color: 'wild', value: 'wild' });
    deck.push({ id: `c_${seq++}`, color: 'wild', value: 'wild4' });
  }

  return deck;
}

export function shuffleDeck<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getCardPoints(card: UnoCard): number {
  if (card.value === 'wild' || card.value === 'wild4') return 50;
  if (card.value === 'skip' || card.value === 'reverse' || card.value === 'draw2') return 20;
  return Number.parseInt(card.value, 10) || 0;
}

export function calculateRoundScore(hands: Record<string, UnoCard[]>, winnerUid: string): number {
  let total = 0;
  for (const [uid, cards] of Object.entries(hands)) {
    if (uid === winnerUid) continue;
    for (const card of cards) {
      total += getCardPoints(card);
    }
  }
  return total;
}

export function isCardPlayable(
  card: UnoCard,
  topCard: UnoCard | undefined,
  activeColor: ActiveColor,
): boolean {
  if (!topCard) return true;
  if (card.color === 'wild') return true;
  if (card.color === activeColor) return true;
  if (card.value === topCard.value) return true;
  return false;
}

function getNextIndex(current: number, direction: 1 | -1, count: number, steps = 1): number {
  return (((current + direction * steps) % count) + count) % count;
}

function replenishDrawPile(
  drawPile: UnoCard[],
  discardPile: UnoCard[],
): { drawPile: UnoCard[]; discardPile: UnoCard[] } {
  if (drawPile.length > 0 || discardPile.length <= 1) {
    return { drawPile, discardPile };
  }
  const topCard = discardPile[discardPile.length - 1];
  const rest = discardPile.slice(0, -1);
  return {
    drawPile: shuffleDeck(rest),
    discardPile: [topCard],
  };
}

function drawN(
  n: number,
  drawPile: UnoCard[],
  discardPile: UnoCard[],
): { drawn: UnoCard[]; drawPile: UnoCard[]; discardPile: UnoCard[] } {
  let currentDraw = [...drawPile];
  let currentDiscard = [...discardPile];
  const drawn: UnoCard[] = [];

  for (let i = 0; i < n; i++) {
    if (currentDraw.length === 0) {
      const replenished = replenishDrawPile(currentDraw, currentDiscard);
      currentDraw = replenished.drawPile;
      currentDiscard = replenished.discardPile;
    }
    const next = currentDraw.pop();
    if (!next) break;
    drawn.push(next);
  }

  return { drawn, drawPile: currentDraw, discardPile: currentDiscard };
}

export function dealInitialGame(playerUids: string[], playerNames: string[]): UnoGameState {
  let deck = shuffleDeck(createOfficialDeck());
  const hands: Record<string, UnoCard[]> = {};

  for (const uid of playerUids) {
    hands[uid] = deck.splice(0, 7);
  }

  // Pick a starting number card (0-9) so the opening turn is clean and classic
  let startCardIndex = deck.findIndex(
    (c) => c.color !== 'wild' && !['skip', 'reverse', 'draw2'].includes(c.value),
  );
  if (startCardIndex === -1) startCardIndex = 0;

  const [startCard] = deck.splice(startCardIndex, 1);
  deck = shuffleDeck(deck);

  const activeColor: ActiveColor =
    startCard.color === 'wild' ? COLORS[Math.floor(Math.random() * 4)] : startCard.color;

  return {
    status: 'playing',
    playerUids,
    playerNames,
    currentTurnIndex: 0,
    direction: 1,
    activeColor,
    drawPile: deck,
    discardPile: [startCard],
    hands,
    unoCalledUids: [],
    hasDrawnThisTurn: false,
    lastAction: `Oyun başladı. Açılış kartı: ${getCardLabelTr(startCard)}.`,
    winnerUid: '',
    winnerName: '',
    winnerScore: 0,
  };
}

export function applyPlayCard(
  state: UnoGameState,
  playerIndex: number,
  cardId: string,
  chosenColor?: ActiveColor,
): UnoGameState {
  if (state.status !== 'playing' || state.currentTurnIndex !== playerIndex) {
    return state;
  }

  const playerUid = state.playerUids[playerIndex];
  const playerName = state.playerNames[playerIndex];
  const hand = state.hands[playerUid] ?? [];
  const cardIndex = hand.findIndex((c) => c.id === cardId);
  if (cardIndex === -1) return state;

  const card = hand[cardIndex];
  const topCard = state.discardPile[state.discardPile.length - 1];
  if (!isCardPlayable(card, topCard, state.activeColor)) {
    return state;
  }

  const nextHand = hand.filter((c) => c.id !== cardId);
  const nextHands: Record<string, UnoCard[]> = {
    ...state.hands,
    [playerUid]: nextHand,
  };

  let nextDrawPile = [...state.drawPile];
  let nextDiscardPile = [...state.discardPile, card];
  let nextDirection: 1 | -1 = state.direction;
  const playerCount = state.playerUids.length;

  const nextActiveColor: ActiveColor =
    card.color === 'wild' ? chosenColor ?? 'red' : card.color;

  // Clear UNO call if hand size went above 1 (shouldn't happen on play, only keep if 1)
  let nextUnoCalled = state.unoCalledUids.filter((u) => u !== playerUid || nextHand.length === 1);

  // Check for winner
  if (nextHand.length === 0) {
    const score = calculateRoundScore(nextHands, playerUid);
    return {
      ...state,
      status: 'finished',
      activeColor: nextActiveColor,
      drawPile: nextDrawPile,
      discardPile: nextDiscardPile,
      hands: nextHands,
      unoCalledUids: nextUnoCalled,
      hasDrawnThisTurn: false,
      lastAction: `${playerName} son kartını oynadı ve eli kazandı! (+${score} puan)`,
      winnerUid: playerUid,
      winnerName: playerName,
      winnerScore: score,
    };
  }

  // If player has >1 cards, ensure they aren't lingering in unoCalledUids
  if (nextHand.length > 1) {
    nextUnoCalled = nextUnoCalled.filter((u) => u !== playerUid);
  }

  let stepCount = 1;
  let actionSummary = `${playerName}: ${getCardLabelTr(card)}`;

  if (card.color === 'wild') {
    actionSummary += ` → ${COLOR_LABELS_TR[nextActiveColor]}`;
  }

  if (card.value === 'reverse') {
    if (playerCount === 2) {
      stepCount = 2; // Official 2-player UNO rule: Reverse acts like Skip
      actionSummary += ' (Sıra tekrar kendisinde)';
    } else {
      nextDirection = state.direction === 1 ? -1 : 1;
      actionSummary += nextDirection === 1 ? ' (Saat yönü)' : ' (Ters yön)';
    }
  } else if (card.value === 'skip') {
    const skippedIndex = getNextIndex(playerIndex, nextDirection, playerCount, 1);
    stepCount = 2;
    actionSummary += ` (${state.playerNames[skippedIndex]} pas geçti)`;
  } else if (card.value === 'draw2') {
    const victimIndex = getNextIndex(playerIndex, nextDirection, playerCount, 1);
    const victimUid = state.playerUids[victimIndex];
    const drawResult = drawN(2, nextDrawPile, nextDiscardPile);
    nextDrawPile = drawResult.drawPile;
    nextDiscardPile = drawResult.discardPile;
    nextHands[victimUid] = [...(nextHands[victimUid] ?? []), ...drawResult.drawn];
    nextUnoCalled = nextUnoCalled.filter((u) => u !== victimUid);
    stepCount = 2;
    actionSummary += ` (${state.playerNames[victimIndex]} +2 çekti)`;
  } else if (card.value === 'wild4') {
    const victimIndex = getNextIndex(playerIndex, nextDirection, playerCount, 1);
    const victimUid = state.playerUids[victimIndex];
    const drawResult = drawN(4, nextDrawPile, nextDiscardPile);
    nextDrawPile = drawResult.drawPile;
    nextDiscardPile = drawResult.discardPile;
    nextHands[victimUid] = [...(nextHands[victimUid] ?? []), ...drawResult.drawn];
    nextUnoCalled = nextUnoCalled.filter((u) => u !== victimUid);
    stepCount = 2;
    actionSummary += ` (${state.playerNames[victimIndex]} +4 çekti)`;
  }

  const nextTurnIndex = getNextIndex(playerIndex, nextDirection, playerCount, stepCount);

  return {
    ...state,
    currentTurnIndex: nextTurnIndex,
    direction: nextDirection,
    activeColor: nextActiveColor,
    drawPile: nextDrawPile,
    discardPile: nextDiscardPile,
    hands: nextHands,
    unoCalledUids: nextUnoCalled,
    hasDrawnThisTurn: false,
    lastAction: actionSummary,
  };
}

export function applyDrawCard(state: UnoGameState, playerIndex: number): UnoGameState {
  if (state.status !== 'playing' || state.currentTurnIndex !== playerIndex || state.hasDrawnThisTurn) {
    return state;
  }

  const playerUid = state.playerUids[playerIndex];
  const playerName = state.playerNames[playerIndex];

  const drawResult = drawN(1, state.drawPile, state.discardPile);
  if (drawResult.drawn.length === 0) {
    // Deck completely empty, pass turn
    const nextTurnIndex = getNextIndex(playerIndex, state.direction, state.playerUids.length, 1);
    return {
      ...state,
      currentTurnIndex: nextTurnIndex,
      hasDrawnThisTurn: false,
      lastAction: `${playerName} kart çekemedi (deste boş), sıra geçti.`,
    };
  }

  const drawnCard = drawResult.drawn[0];
  const nextHand = [...(state.hands[playerUid] ?? []), drawnCard];
  const nextHands = { ...state.hands, [playerUid]: nextHand };
  const nextUnoCalled = state.unoCalledUids.filter((u) => u !== playerUid);

  const topCard = drawResult.discardPile[drawResult.discardPile.length - 1];
  const drawnIsPlayable = isCardPlayable(drawnCard, topCard, state.activeColor);

  if (drawnIsPlayable) {
    return {
      ...state,
      drawPile: drawResult.drawPile,
      discardPile: drawResult.discardPile,
      hands: nextHands,
      unoCalledUids: nextUnoCalled,
      hasDrawnThisTurn: true,
      lastAction: `${playerName} 1 kart çekti (oynanabilir kart geldi).`,
    };
  }

  const nextTurnIndex = getNextIndex(playerIndex, state.direction, state.playerUids.length, 1);
  return {
    ...state,
    currentTurnIndex: nextTurnIndex,
    drawPile: drawResult.drawPile,
    discardPile: drawResult.discardPile,
    hands: nextHands,
    unoCalledUids: nextUnoCalled,
    hasDrawnThisTurn: false,
    lastAction: `${playerName} 1 kart çekti ve pas geçti.`,
  };
}

export function applyPassTurn(state: UnoGameState, playerIndex: number): UnoGameState {
  if (state.status !== 'playing' || state.currentTurnIndex !== playerIndex || !state.hasDrawnThisTurn) {
    return state;
  }
  const playerName = state.playerNames[playerIndex];
  const nextTurnIndex = getNextIndex(playerIndex, state.direction, state.playerUids.length, 1);
  return {
    ...state,
    currentTurnIndex: nextTurnIndex,
    hasDrawnThisTurn: false,
    lastAction: `${playerName} pas geçti.`,
  };
}

export function applyCallUno(state: UnoGameState, playerIndex: number): UnoGameState {
  if (state.status !== 'playing') return state;
  const uid = state.playerUids[playerIndex];
  const name = state.playerNames[playerIndex];
  const handSize = (state.hands[uid] ?? []).length;

  if (handSize > 2 || state.unoCalledUids.includes(uid)) {
    return state;
  }

  return {
    ...state,
    unoCalledUids: [...state.unoCalledUids, uid],
    lastAction: `${name} UNO dedi!`,
  };
}

export function applyCatchUno(
  state: UnoGameState,
  catcherIndex: number,
  targetIndex: number,
): UnoGameState {
  if (state.status !== 'playing' || catcherIndex === targetIndex) return state;

  const targetUid = state.playerUids[targetIndex];
  const targetName = state.playerNames[targetIndex];
  const catcherName = state.playerNames[catcherIndex];
  const targetHand = state.hands[targetUid] ?? [];

  if (targetHand.length !== 1 || state.unoCalledUids.includes(targetUid)) {
    return state;
  }

  const drawResult = drawN(2, state.drawPile, state.discardPile);
  const nextHands = {
    ...state.hands,
    [targetUid]: [...targetHand, ...drawResult.drawn],
  };

  return {
    ...state,
    drawPile: drawResult.drawPile,
    discardPile: drawResult.discardPile,
    hands: nextHands,
    lastAction: `${catcherName}, ${targetName} oyuncusunu UNO demeden yakaladı! (+2 ceza kartı)`,
  };
}

export function pickDominantColor(hand: UnoCard[]): ActiveColor {
  const counts: Record<ActiveColor, number> = { red: 0, blue: 0, green: 0, yellow: 0 };
  for (const card of hand) {
    if (card.color !== 'wild') {
      counts[card.color] += 1;
    }
  }
  let bestColor: ActiveColor = 'red';
  let maxCount = -1;
  for (const color of COLORS) {
    if (counts[color] > maxCount) {
      maxCount = counts[color];
      bestColor = color;
    }
  }
  return bestColor;
}

export interface BotDecision {
  type: 'play' | 'draw' | 'pass';
  cardId?: string;
  chosenColor?: ActiveColor;
  callUno?: boolean;
}

export function chooseBotDecision(
  state: UnoGameState,
  botIndex: number,
  difficulty: BotDifficulty,
): BotDecision {
  const botUid = state.playerUids[botIndex];
  const hand = state.hands[botUid] ?? [];
  const topCard = state.discardPile[state.discardPile.length - 1];
  const playable = hand.filter((c) => isCardPlayable(c, topCard, state.activeColor));

  if (playable.length === 0) {
    return state.hasDrawnThisTurn ? { type: 'pass' } : { type: 'draw' };
  }

  const unoChance = difficulty === 'hard' ? 0.95 : difficulty === 'medium' ? 0.75 : 0.45;
  const shouldCallUno = hand.length === 2 && Math.random() < unoChance;

  if (difficulty === 'easy') {
    const picked = playable[Math.floor(Math.random() * playable.length)];
    return {
      type: 'play',
      cardId: picked.id,
      chosenColor: picked.color === 'wild' ? COLORS[Math.floor(Math.random() * 4)] : undefined,
      callUno: shouldCallUno,
    };
  }

  const nextPlayerIndex = getNextIndex(botIndex, state.direction, state.playerUids.length, 1);
  const nextPlayerUid = state.playerUids[nextPlayerIndex];
  const nextPlayerCardCount = (state.hands[nextPlayerUid] ?? []).length;

  const scored = playable.map((card) => {
    let priority = getCardPoints(card);

    // Save Wild +4 for when needed unless next player is close to winning
    if (card.value === 'wild4') {
      priority = nextPlayerCardCount <= 2 ? 120 : 5;
    } else if (card.value === 'wild') {
      priority = 8;
    } else if (card.value === 'draw2' || card.value === 'skip' || card.value === 'reverse') {
      priority = nextPlayerCardCount <= 2 ? 100 : 35;
    }

    if (difficulty === 'hard' && card.color !== 'wild') {
      const sameColorCount = hand.filter((c) => c.color === card.color).length;
      priority += sameColorCount * 2;
    }

    return { card, priority };
  });

  scored.sort((a, b) => b.priority - a.priority);
  const best = scored[0].card;
  const remaining = hand.filter((c) => c.id !== best.id);

  return {
    type: 'play',
    cardId: best.id,
    chosenColor: best.color === 'wild' ? pickDominantColor(remaining) : undefined,
    callUno: shouldCallUno,
  };
}
