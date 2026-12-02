import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Play,
  RotateCcw,
  RotateCw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { UnoPalette } from '../palettes';
import {
  ActiveColor,
  BotDifficulty,
  RoomDocument,
  UnoCard,
  UnoGameState,
} from '../types/uno';
import {
  applyCallUno,
  applyCatchUno,
  applyDrawCard,
  applyPassTurn,
  applyPlayCard,
  chooseBotDecision,
  dealInitialGame,
  isCardPlayable,
} from '../engine/unoEngine';
import { UnoCardView } from './UnoCardView';
import { soundFX } from '../utils/sound';
import {
  commitOnlineGameState,
  createRematchForRoom,
  joinOnlineRoom,
  leaveWaitingRoom,
  startOnlineGame,
  subscribeToRematch,
} from '../firebase/roomService';
import { recordLocalBotResult, recordOnlineGameResult } from '../firebase/authService';

interface GameTableProps {
  mode: 'bot' | 'online';
  palette: UnoPalette;
  showSymbols: boolean;
  soundMuted: boolean;
  onToggleSound: () => void;
  // Bot mode props
  botCount?: number;
  botDifficulty?: BotDifficulty;
  localPlayerName?: string;
  // Online mode props
  onlineRoom?: RoomDocument | null;
  myUid?: string;
  myName?: string;
  onSwitchOnlineRoom?: (nextRoomId: string) => void;
  onExitTable: () => void;
}

const COLOR_ORDER: ActiveColor[] = ['red', 'blue', 'green', 'yellow'];

export const GameTable: React.FC<GameTableProps> = ({
  mode,
  palette,
  showSymbols,
  soundMuted,
  onToggleSound,
  botCount = 3,
  botDifficulty = 'medium',
  localPlayerName = 'Sen',
  onlineRoom,
  myUid = 'human',
  myName = 'Oyuncu',
  onSwitchOnlineRoom,
  onExitTable,
}) => {
  // Local state for Bot matches
  const [botState, setBotState] = useState<UnoGameState>(() => {
    const uids = ['human'];
    const names = [localPlayerName];
    for (let i = 1; i <= botCount; i++) {
      uids.push(`bot_${i}`);
      names.push(`Bot ${i}`);
    }
    return dealInitialGame(uids, names);
  });

  const [pendingWildCard, setPendingWildCard] = useState<UnoCard | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [rematchRoomId, setRematchRoomId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  const recordedFinishRef = useRef<string | null>(null);

  const gameState: UnoGameState | null = mode === 'bot' ? botState : onlineRoom ?? null;
  const activeMyUid = mode === 'bot' ? 'human' : myUid;

  const myIndex = useMemo(() => {
    if (!gameState) return -1;
    return gameState.playerUids.indexOf(activeMyUid);
  }, [gameState, activeMyUid]);

  const isMyTurn = Boolean(
    gameState && gameState.status === 'playing' && gameState.currentTurnIndex === myIndex,
  );

  // Bot turn automation
  useEffect(() => {
    if (mode !== 'bot' || botState.status !== 'playing') return;
    const currentUid = botState.playerUids[botState.currentTurnIndex];
    if (currentUid === 'human') return;

    const timer = window.setTimeout(() => {
      const botIndex = botState.currentTurnIndex;
      const decision = chooseBotDecision(botState, botIndex, botDifficulty);

      setBotState((prev) => {
        if (prev.status !== 'playing' || prev.currentTurnIndex !== botIndex) return prev;
        let next = prev;
        if (decision.callUno) {
          next = applyCallUno(next, botIndex);
          soundFX.unoCall();
        }
        if (decision.type === 'play' && decision.cardId) {
          const playedCard = (next.hands[currentUid] ?? []).find((c) => c.id === decision.cardId);
          next = applyPlayCard(next, botIndex, decision.cardId, decision.chosenColor);
          if (next.status === 'finished') {
            soundFX.victory();
          } else if (
            playedCard &&
            ['skip', 'reverse', 'draw2', 'wild', 'wild4'].includes(playedCard.value)
          ) {
            soundFX.actionCard();
          } else {
            soundFX.playCard();
          }
          return next;
        }
        if (decision.type === 'draw') {
          next = applyDrawCard(next, botIndex);
          soundFX.drawCard();
          return next;
        }
        return applyPassTurn(next, botIndex);
      });
    }, 800);

    return () => window.clearTimeout(timer);
  }, [mode, botState, botDifficulty]);

  // Record local Bot match result once when finished
  const recordedBotFinishRef = useRef<boolean>(false);
  useEffect(() => {
    if (mode !== 'bot') return;
    if (botState.status === 'finished' && !recordedBotFinishRef.current) {
      recordedBotFinishRef.current = true;
      recordLocalBotResult(botState.winnerUid === 'human');
    } else if (botState.status === 'playing') {
      recordedBotFinishRef.current = false;
    }
  }, [mode, botState.status, botState.winnerUid]);

  // Subscribe to online rematch pointer when room finishes
  useEffect(() => {
    if (mode !== 'online' || !onlineRoom || onlineRoom.status !== 'finished') {
      setRematchRoomId(null);
      return;
    }

    if (recordedFinishRef.current !== onlineRoom.roomId && activeMyUid) {
      recordedFinishRef.current = onlineRoom.roomId;
      void recordOnlineGameResult(activeMyUid, onlineRoom.winnerUid === activeMyUid).catch(() => {});
    }

    const unsub = subscribeToRematch(onlineRoom.roomId, (nextId) => {
      setRematchRoomId(nextId);
    });
    return () => unsub();
  }, [mode, onlineRoom, activeMyUid]);

  const commitState = async (nextState: UnoGameState) => {
    if (mode === 'bot') {
      setBotState(nextState);
      return;
    }
    if (!onlineRoom) return;
    setBusyAction(true);
    try {
      await commitOnlineGameState(onlineRoom.roomId, nextState);
    } finally {
      setBusyAction(false);
    }
  };

  if (!gameState) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <p style={{ color: palette.textSecondary }} className="text-sm mb-4">
          Oda bulunamadı veya ev sahibi tarafından kapatıldı.
        </p>
        <button
          type="button"
          onClick={onExitTable}
          style={{ backgroundColor: palette.accentBg, color: palette.accentText }}
          className="px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
        >
          Lobiye Dön
        </button>
      </div>
    );
  }

  // Online Waiting Room View
  if (mode === 'online' && onlineRoom && onlineRoom.status === 'waiting') {
    const isHost = onlineRoom.hostUid === activeMyUid;
    const canStart = isHost && onlineRoom.playerUids.length >= 2;

    const handleCopy = () => {
      navigator.clipboard?.writeText(onlineRoom.roomId).catch(() => {});
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    };

    const handleLeave = async () => {
      setBusyAction(true);
      try {
        await leaveWaitingRoom(onlineRoom, activeMyUid);
        onExitTable();
      } finally {
        setBusyAction(false);
      }
    };

    const handleStart = async () => {
      setBusyAction(true);
      try {
        await startOnlineGame(onlineRoom);
        soundFX.playCard();
      } finally {
        setBusyAction(false);
      }
    };

    return (
      <main className="max-w-xl mx-auto px-4 py-10">
        <div
          style={{
            backgroundColor: palette.surfaceBg,
            borderColor: palette.border,
          }}
          className="rounded-2xl border p-6 shadow-sm space-y-6"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold">Bekleme Odası</h2>
              <p style={{ color: palette.textSecondary }} className="text-sm mt-0.5">
                Arkadaşlarınızla oda kodunu paylaşın.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              style={{
                backgroundColor: palette.surfaceSubtleBg,
                borderColor: palette.border,
                color: palette.textPrimary,
              }}
              className="px-3.5 py-2 rounded-xl border font-mono-tabular font-bold text-base tracking-widest inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{onlineRoom.roomId}</span>
              {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold mb-2">
              <span>Masadaki Oyuncular</span>
              <span className="tabular-nums">
                {onlineRoom.playerUids.length} / {onlineRoom.maxPlayers}
              </span>
            </div>
            <div className="space-y-2">
              {onlineRoom.playerUids.map((uid, idx) => (
                <div
                  key={uid}
                  style={{
                    backgroundColor: palette.canvasBg,
                    borderColor: palette.border,
                  }}
                  className="rounded-xl border px-4 py-2.5 flex items-center justify-between text-sm"
                >
                  <span className="font-semibold">
                    {onlineRoom.playerNames[idx]}
                    {uid === activeMyUid ? ' (Sen)' : ''}
                  </span>
                  <span style={{ color: palette.textSecondary }} className="text-xs">
                    {uid === onlineRoom.hostUid ? 'Ev Sahibi' : 'Hazır'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleLeave}
              disabled={busyAction}
              style={{
                borderColor: palette.border,
                color: palette.textPrimary,
              }}
              className="py-2.5 px-4 rounded-xl border text-sm font-semibold cursor-pointer hover:opacity-80"
            >
              {isHost ? 'Odayı İptal Et' : 'Odadan Ayrıl'}
            </button>

            {isHost ? (
              <button
                type="button"
                onClick={handleStart}
                disabled={!canStart || busyAction}
                style={{
                  backgroundColor: palette.accentBg,
                  color: palette.accentText,
                }}
                className="flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-90 disabled:opacity-40"
              >
                <Play className="w-4 h-4" />
                <span>{canStart ? 'Oyunu Başlat' : 'En az 2 oyuncu gerekli'}</span>
              </button>
            ) : (
              <div
                style={{ color: palette.textSecondary }}
                className="flex-1 text-right text-xs font-medium"
              >
                Ev sahibinin oyunu başlatması bekleniyor...
              </div>
            )}
          </div>
        </div>
      </main>
    );
  }

  // Active Game Arena
  const myHand = gameState.hands[activeMyUid] ?? [];
  const topCard = gameState.discardPile[gameState.discardPile.length - 1];
  const activeColorToken = palette.colors[gameState.activeColor];

  const opponents = gameState.playerUids
    .map((uid, idx) => ({
      uid,
      idx,
      name: gameState.playerNames[idx],
      cardCount: (gameState.hands[uid] ?? []).length,
      isTurn: gameState.currentTurnIndex === idx && gameState.status === 'playing',
      saidUno: gameState.unoCalledUids.includes(uid),
    }))
    .filter((p) => p.uid !== activeMyUid);

  const canCallUno =
    gameState.status === 'playing' &&
    myHand.length <= 2 &&
    myHand.length >= 1 &&
    !gameState.unoCalledUids.includes(activeMyUid);

  const handleCardClick = async (card: UnoCard) => {
    if (!isMyTurn || busyAction) return;
    if (!isCardPlayable(card, topCard, gameState.activeColor)) return;

    if (card.color === 'wild') {
      setPendingWildCard(card);
      return;
    }

    const next = applyPlayCard(gameState, myIndex, card.id);
    if (next.status === 'finished') {
      soundFX.victory();
    } else if (['skip', 'reverse', 'draw2'].includes(card.value)) {
      soundFX.actionCard();
    } else {
      soundFX.playCard();
    }
    await commitState(next);
  };

  const handleChooseWildColor = async (color: ActiveColor) => {
    if (!pendingWildCard || !isMyTurn) return;
    const cardId = pendingWildCard.id;
    setPendingWildCard(null);
    const next = applyPlayCard(gameState, myIndex, cardId, color);
    if (next.status === 'finished') {
      soundFX.victory();
    } else {
      soundFX.actionCard();
    }
    await commitState(next);
  };

  const handleDraw = async () => {
    if (!isMyTurn || gameState.hasDrawnThisTurn || busyAction) return;
    soundFX.drawCard();
    const next = applyDrawCard(gameState, myIndex);
    await commitState(next);
  };

  const handlePass = async () => {
    if (!isMyTurn || !gameState.hasDrawnThisTurn || busyAction) return;
    const next = applyPassTurn(gameState, myIndex);
    await commitState(next);
  };

  const handleCallUno = async () => {
    if (!canCallUno || myIndex === -1 || busyAction) return;
    soundFX.unoCall();
    const next = applyCallUno(gameState, myIndex);
    await commitState(next);
  };

  const handleCatchOpponent = async (targetIdx: number) => {
    if (myIndex === -1 || busyAction) return;
    soundFX.penalty();
    const next = applyCatchUno(gameState, myIndex, targetIdx);
    await commitState(next);
  };

  const handleRestartBotMatch = () => {
    const uids = ['human'];
    const names = [localPlayerName];
    for (let i = 1; i <= botCount; i++) {
      uids.push(`bot_${i}`);
      names.push(`Bot ${i}`);
    }
    setPendingWildCard(null);
    setBotState(dealInitialGame(uids, names));
    soundFX.playCard();
  };

  const handleOnlineRematch = async () => {
    if (!onlineRoom || !onSwitchOnlineRoom) return;
    setBusyAction(true);
    try {
      if (onlineRoom.hostUid === activeMyUid) {
        const nextId = await createRematchForRoom(onlineRoom, activeMyUid, myName);
        onSwitchOnlineRoom(nextId);
      } else if (rematchRoomId) {
        await joinOnlineRoom(rematchRoomId, activeMyUid, myName);
        onSwitchOnlineRoom(rematchRoomId);
      }
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-3 sm:px-6 pt-4 pb-24 md:py-6 flex flex-col gap-5">
      {/* Compact Table Toolbar */}
      <div
        style={{
          backgroundColor: palette.surfaceBg,
          borderColor: palette.border,
        }}
        className="rounded-xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 text-xs sm:text-sm">
          <button
            type="button"
            onClick={onExitTable}
            style={{ color: palette.textSecondary }}
            className="inline-flex items-center gap-1.5 font-semibold hover:opacity-80 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Masadan Ayrıl</span>
          </button>
          <span aria-hidden="true" style={{ color: palette.border }}>|</span>
          <span className="font-semibold whitespace-nowrap">
            {mode === 'bot'
              ? `Bot Maçı · ${botDifficulty === 'easy' ? 'Kolay' : botDifficulty === 'medium' ? 'Orta' : 'Zor'}`
              : `Oda: ${onlineRoom?.roomId}`}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span
            style={{ color: palette.textSecondary }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            {gameState.direction === 1 ? (
              <RotateCw className="w-3.5 h-3.5" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5" />
            )}
            <span>{gameState.direction === 1 ? 'Saat Yönü' : 'Ters Yön'}</span>
          </span>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundMuted ? 'Sesi Aç' : 'Sesi Kapat'}
            style={{
              borderColor: palette.border,
              color: palette.textSecondary,
            }}
            className="p-1.5 rounded-lg border cursor-pointer hover:opacity-80"
          >
            {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Opponents Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {opponents.map((opp) => {
          const canCatch = opp.cardCount === 1 && !opp.saidUno && gameState.status === 'playing';
          return (
            <div
              key={opp.uid}
              style={{
                backgroundColor: palette.surfaceBg,
                borderColor: opp.isTurn ? palette.textPrimary : palette.border,
              }}
              className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                opp.isTurn ? 'ring-2 ring-current' : ''
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-sm truncate">{opp.name}</span>
                  {opp.isTurn && (
                    <span
                      style={{
                        backgroundColor: palette.accentBg,
                        color: palette.accentText,
                      }}
                      className="text-[11px] font-semibold px-2 py-0.5 rounded whitespace-nowrap"
                    >
                      Sıra
                    </span>
                  )}
                </div>
                <div
                  style={{ color: palette.textSecondary }}
                  className="text-xs mt-0.5 tabular-nums flex items-center gap-2"
                >
                  <span>{opp.cardCount} kart</span>
                  {opp.saidUno && opp.cardCount === 1 && (
                    <strong style={{ color: palette.textPrimary }}>· UNO!</strong>
                  )}
                </div>
              </div>

              {canCatch ? (
                <button
                  type="button"
                  onClick={() => handleCatchOpponent(opp.idx)}
                  style={{
                    backgroundColor: palette.colors.red.bg,
                    color: palette.colors.red.textOnCard,
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer hover:opacity-90"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Yakala (+2)</span>
                </button>
              ) : (
                <div className="flex items-center -space-x-3 shrink-0" aria-hidden="true">
                  {Array.from({ length: Math.min(3, opp.cardCount) }).map((_, i) => (
                    <div
                      key={i}
                      style={{
                        backgroundColor: palette.cardBackBg,
                        borderColor: palette.border,
                      }}
                      className="w-5 h-7 rounded border"
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Center Play Arena */}
      <section
        style={{
          backgroundColor: palette.surfaceBg,
          borderColor: palette.border,
        }}
        className="rounded-2xl border px-4 py-7 sm:py-9 flex flex-col items-center justify-center gap-6 shadow-sm"
      >
        <div className="flex items-center justify-center gap-6 sm:gap-10">
          {/* Draw Pile */}
          <div className="flex flex-col items-center gap-2">
            <UnoCardView
              faceDown
              palette={palette}
              showSymbols={showSymbols}
              size="lg"
              onClick={isMyTurn && !gameState.hasDrawnThisTurn ? handleDraw : undefined}
              ariaLabel="Desteden kart çek"
            />
            <span style={{ color: palette.textSecondary }} className="text-xs font-medium tabular-nums">
              Deste ({gameState.drawPile.length})
            </span>
          </div>

          {/* Active Color Indicator */}
          <div className="flex flex-col items-center gap-2">
            <div
              style={{
                backgroundColor: activeColorToken.bg,
                borderColor: activeColorToken.border,
                color: activeColorToken.textOnCard,
              }}
              className="w-12 h-12 rounded-xl border-2 flex items-center justify-center text-xl font-bold shadow-sm"
              aria-label={`Aktif renk: ${activeColorToken.label}`}
            >
              {showSymbols ? activeColorToken.symbol : ''}
            </div>
            <span className="text-xs font-semibold whitespace-nowrap">
              {activeColorToken.label}
            </span>
          </div>

          {/* Discard Pile */}
          <div className="flex flex-col items-center gap-2">
            {topCard && (
              <UnoCardView
                card={topCard}
                palette={palette}
                showSymbols={showSymbols}
                size="lg"
              />
            )}
            <span style={{ color: palette.textSecondary }} className="text-xs font-medium">
              Açık Kart
            </span>
          </div>
        </div>

        {/* Last Action Log */}
        <p
          style={{
            backgroundColor: palette.surfaceSubtleBg,
            color: palette.textPrimary,
          }}
          className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-center max-w-lg"
        >
          {gameState.lastAction}
        </p>
      </section>

      {/* Player Hand & Controls */}
      <section
        style={{
          backgroundColor: palette.surfaceBg,
          borderColor: isMyTurn ? palette.textPrimary : palette.border,
        }}
        className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
          isMyTurn ? 'ring-2 ring-current' : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <h3 className="font-display text-base sm:text-lg font-bold">
              Elin ({myHand.length} kart)
            </h3>
            <span
              style={{
                backgroundColor: isMyTurn ? palette.accentBg : palette.surfaceSubtleBg,
                color: isMyTurn ? palette.accentText : palette.textSecondary,
              }}
              className="text-xs font-semibold px-2.5 py-1 rounded-lg whitespace-nowrap"
            >
              {gameState.status === 'finished'
                ? 'Oyun Bitti'
                : isMyTurn
                  ? 'Senin Sıran'
                  : `Sıra: ${gameState.playerNames[gameState.currentTurnIndex]}`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCallUno}
              disabled={!canCallUno || busyAction}
              style={{
                backgroundColor: canCallUno ? palette.colors.red.bg : palette.surfaceSubtleBg,
                color: canCallUno ? palette.colors.red.textOnCard : palette.textSecondary,
                borderColor: palette.border,
              }}
              className="px-4 py-2 rounded-xl border text-xs sm:text-sm font-display font-extrabold tracking-wide whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              UNO!
            </button>

            {isMyTurn && !gameState.hasDrawnThisTurn && (
              <button
                type="button"
                onClick={handleDraw}
                disabled={busyAction}
                style={{
                  backgroundColor: palette.accentBg,
                  color: palette.accentText,
                }}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer hover:opacity-90"
              >
                Kart Çek
              </button>
            )}

            {isMyTurn && gameState.hasDrawnThisTurn && (
              <button
                type="button"
                onClick={handlePass}
                disabled={busyAction}
                style={{
                  borderColor: palette.border,
                  color: palette.textPrimary,
                }}
                className="px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer hover:opacity-80"
              >
                Pas Geç
              </button>
            )}
          </div>
        </div>

        {/* Cards Grid/Scroll */}
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 sm:gap-3 pt-2 pb-1">
          {myHand.map((card) => {
            const playable = isMyTurn && isCardPlayable(card, topCard, gameState.activeColor);
            const dimmed = isMyTurn && !playable;
            return (
              <UnoCardView
                key={card.id}
                card={card}
                palette={palette}
                showSymbols={showSymbols}
                playable={playable}
                dimmed={dimmed}
                size="md"
                onClick={() => handleCardClick(card)}
              />
            );
          })}
        </div>
      </section>

      {/* Wild Color Picker Modal */}
      {pendingWildCard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Aktif rengi seçin"
        >
          <div
            style={{
              backgroundColor: palette.surfaceBg,
              borderColor: palette.border,
              color: palette.textPrimary,
            }}
            className="w-full max-w-sm rounded-2xl border p-6 shadow-xl"
          >
            <h3 className="font-display text-lg font-bold mb-1">Renk Seçin</h3>
            <p style={{ color: palette.textSecondary }} className="text-xs mb-4">
              Oyunun devam edeceği yeni aktif rengi belirleyin.
            </p>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {COLOR_ORDER.map((c) => {
                const token = palette.colors[c];
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => handleChooseWildColor(c)}
                    style={{
                      backgroundColor: token.bg,
                      borderColor: token.border,
                      color: token.textOnCard,
                    }}
                    className="py-4 px-3 rounded-xl border-2 font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02] transition-transform"
                  >
                    {showSymbols && <span className="text-base">{token.symbol}</span>}
                    <span>{token.label}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setPendingWildCard(null)}
              style={{ color: palette.textSecondary }}
              className="w-full py-2 text-xs font-semibold cursor-pointer hover:underline"
            >
              Vazgeç
            </button>
          </div>
        </div>
      )}

      {/* Round Over Modal */}
      {gameState.status === 'finished' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Oyun Sonucu"
        >
          <div
            style={{
              backgroundColor: palette.surfaceBg,
              borderColor: palette.border,
              color: palette.textPrimary,
            }}
            className="w-full max-w-md rounded-2xl border p-6 shadow-xl text-center"
          >
            <div
              style={{ backgroundColor: palette.surfaceSubtleBg }}
              className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center"
            >
              <Trophy className="w-6 h-6" />
            </div>
            <h3 className="font-display text-2xl font-extrabold mb-1">
              {gameState.winnerUid === activeMyUid ? 'Tebrikler, Kazandınız!' : `${gameState.winnerName} Kazandı`}
            </h3>
            <p style={{ color: palette.textSecondary }} className="text-sm mb-5 tabular-nums">
              Tur Puanı: <strong style={{ color: palette.textPrimary }}>+{gameState.winnerScore}</strong>
            </p>

            <div
              style={{
                backgroundColor: palette.canvasBg,
                borderColor: palette.border,
              }}
              className="rounded-xl border p-3.5 mb-5 space-y-2 text-left text-xs"
            >
              {gameState.playerUids.map((uid, idx) => (
                <div key={uid} className="flex items-center justify-between">
                  <span className="font-semibold">
                    {gameState.playerNames[idx]}
                    {uid === activeMyUid ? ' (Sen)' : ''}
                  </span>
                  <span style={{ color: palette.textSecondary }} className="tabular-nums">
                    {(gameState.hands[uid] ?? []).length} kart kaldı
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onExitTable}
                style={{
                  borderColor: palette.border,
                  color: palette.textPrimary,
                }}
                className="flex-1 py-2.5 px-4 rounded-xl border text-sm font-semibold cursor-pointer hover:opacity-80"
              >
                Lobiye Dön
              </button>

              {mode === 'bot' ? (
                <button
                  type="button"
                  onClick={handleRestartBotMatch}
                  style={{
                    backgroundColor: palette.accentBg,
                    color: palette.accentText,
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold cursor-pointer hover:opacity-90 whitespace-nowrap"
                >
                  Tekrar Oyna
                </button>
              ) : (
                onlineRoom &&
                (onlineRoom.hostUid === activeMyUid || rematchRoomId) && (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={handleOnlineRematch}
                    style={{
                      backgroundColor: palette.accentBg,
                      color: palette.accentText,
                    }}
                    className="flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold cursor-pointer hover:opacity-90 whitespace-nowrap"
                  >
                    {onlineRoom.hostUid === activeMyUid ? 'Yeni Rövanş Kur' : 'Rövanşa Katıl'}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
