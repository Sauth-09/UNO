import React, { useState } from 'react';
import { ArrowRight, Bot, KeyRound, Plus, Users, X } from 'lucide-react';
import { UnoPalette } from '../palettes';
import { BotDifficulty, UserProfile } from '../types/uno';

interface NewGameModalProps {
  isOpen: boolean;
  palette: UnoPalette;
  userProfile: UserProfile | null;
  onStartBotMatch: (botCount: number, difficulty: BotDifficulty, playerName: string) => void;
  onCreateOnlineRoom: (maxPlayers: number) => Promise<void>;
  onJoinOnlineRoom: (code: string) => Promise<string | null>;
  onGoToProfileAuth: () => void;
  onClose: () => void;
}

export const NewGameModal: React.FC<NewGameModalProps> = ({
  isOpen,
  palette,
  userProfile,
  onStartBotMatch,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onGoToProfileAuth,
  onClose,
}) => {
  const [modeTab, setModeTab] = useState<'bot' | 'online'>('bot');
  const [botCount, setBotCount] = useState<number>(3);
  const [difficulty, setDifficulty] = useState<BotDifficulty>('medium');
  const [offlineName, setOfflineName] = useState<string>(userProfile?.displayName ?? 'Sen');

  const [maxPlayers, setMaxPlayers] = useState<number>(4);
  const [joinCode, setJoinCode] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCreate = async () => {
    setBusy(true);
    setOnlineError(null);
    try {
      await onCreateOnlineRoom(maxPlayers);
      onClose();
    } catch (err) {
      setOnlineError(err instanceof Error ? err.message : 'Oda oluşturulamadı.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setOnlineError(null);
    try {
      const error = await onJoinOnlineRoom(joinCode);
      if (error) {
        setOnlineError(error);
      } else {
        onClose();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-game-modal-title"
    >
      <div
        style={{
          backgroundColor: palette.surfaceBg,
          borderColor: palette.border,
          color: palette.textPrimary,
        }}
        className="w-full max-w-md rounded-2xl border p-6 shadow-xl"
      >
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 id="new-game-modal-title" className="font-display text-xl font-bold">
            Yeni Oyun Kur
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            style={{ color: palette.textSecondary }}
            className="p-2 rounded-lg hover:opacity-75 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switch */}
        <div
          style={{ backgroundColor: palette.surfaceSubtleBg }}
          className="grid grid-cols-2 gap-1 p-1 rounded-xl mb-5"
        >
          <button
            type="button"
            onClick={() => setModeTab('bot')}
            style={{
              backgroundColor: modeTab === 'bot' ? palette.surfaceBg : 'transparent',
              color: modeTab === 'bot' ? palette.textPrimary : palette.textSecondary,
            }}
            className="py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Bot className="w-4 h-4" />
            <span>Bot ile Çevrimdışı</span>
          </button>
          <button
            type="button"
            onClick={() => setModeTab('online')}
            style={{
              backgroundColor: modeTab === 'online' ? palette.surfaceBg : 'transparent',
              color: modeTab === 'online' ? palette.textPrimary : palette.textSecondary,
            }}
            className="py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Users className="w-4 h-4" />
            <span>Arkadaşlarla Online</span>
          </button>
        </div>

        {modeTab === 'bot' ? (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Oyuncu Adınız</label>
              <input
                type="text"
                maxLength={24}
                value={offlineName}
                onChange={(e) => setOfflineName(e.target.value)}
                placeholder="Sen"
                style={{
                  backgroundColor: palette.canvasBg,
                  borderColor: palette.border,
                  color: palette.textPrimary,
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Bot Sayısı</label>
              <div
                style={{ backgroundColor: palette.surfaceSubtleBg }}
                className="grid grid-cols-3 gap-1 p-1 rounded-xl"
              >
                {[1, 2, 3].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setBotCount(count)}
                    style={{
                      backgroundColor: botCount === count ? palette.surfaceBg : 'transparent',
                      color: botCount === count ? palette.textPrimary : palette.textSecondary,
                    }}
                    className="py-2 px-3 rounded-lg text-xs font-semibold tabular-nums cursor-pointer"
                  >
                    {count} Bot
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Zorluk Seviyesi</label>
              <div
                style={{ backgroundColor: palette.surfaceSubtleBg }}
                className="grid grid-cols-3 gap-1 p-1 rounded-xl"
              >
                {(
                  [
                    { id: 'easy', label: 'Kolay' },
                    { id: 'medium', label: 'Orta' },
                    { id: 'hard', label: 'Zor' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDifficulty(item.id)}
                    style={{
                      backgroundColor: difficulty === item.id ? palette.surfaceBg : 'transparent',
                      color: difficulty === item.id ? palette.textPrimary : palette.textSecondary,
                    }}
                    className="py-2 px-3 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onStartBotMatch(botCount, difficulty, offlineName.trim() || 'Sen');
                onClose();
              }}
              style={{
                backgroundColor: palette.accentBg,
                color: palette.accentText,
              }}
              className="w-full py-3 px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
            >
              <span>Maçı Başlat</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : !userProfile ? (
          <div
            style={{
              backgroundColor: palette.surfaceSubtleBg,
              borderColor: palette.border,
            }}
            className="rounded-xl border p-5 space-y-4"
          >
            <div className="flex items-center gap-2 text-sm font-semibold">
              <KeyRound className="w-4 h-4" />
              <span>Önce Giriş Yapmalısınız</span>
            </div>
            <p style={{ color: palette.textSecondary }} className="text-xs leading-relaxed">
              Arkadaşlarınızla çevrim içi oda kurmak için Google, E-posta/Şifre veya 30 günlük Anonim oturumla giriş yapın.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToProfileAuth();
              }}
              style={{
                backgroundColor: palette.accentBg,
                color: palette.accentText,
              }}
              className="w-full py-2.5 px-4 rounded-xl text-sm font-bold cursor-pointer hover:opacity-90"
            >
              Giriş Seçeneklerine Git
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Yeni Oda Kişi Sayısı</label>
              <div className="flex items-center gap-2">
                <div
                  style={{ backgroundColor: palette.surfaceSubtleBg }}
                  className="grid grid-cols-3 gap-1 p-1 rounded-xl flex-1"
                >
                  {[2, 3, 4].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setMaxPlayers(n)}
                      style={{
                        backgroundColor: maxPlayers === n ? palette.surfaceBg : 'transparent',
                        color: maxPlayers === n ? palette.textPrimary : palette.textSecondary,
                      }}
                      className="py-2 px-2 rounded-lg text-xs font-semibold tabular-nums cursor-pointer"
                    >
                      {n} Kişi
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCreate}
                  style={{
                    backgroundColor: palette.accentBg,
                    color: palette.accentText,
                  }}
                  className="py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>Oda Kur</span>
                </button>
              </div>
            </div>

            <form
              onSubmit={handleJoin}
              style={{ borderColor: palette.border }}
              className="border-t pt-4"
            >
              <label className="block text-xs font-semibold mb-1.5">Oda Kodu ile Katıl</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="K7M9P2"
                  style={{
                    backgroundColor: palette.canvasBg,
                    borderColor: palette.border,
                    color: palette.textPrimary,
                  }}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border text-sm font-mono-tabular uppercase tracking-widest focus:outline-none focus:ring-2"
                />
                <button
                  type="submit"
                  disabled={busy || joinCode.trim().length !== 6}
                  style={{
                    borderColor: palette.border,
                    color: palette.textPrimary,
                  }}
                  className="py-2.5 px-4 rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer hover:opacity-80 disabled:opacity-40"
                >
                  Katıl
                </button>
              </div>
            </form>

            {onlineError && (
              <p
                style={{
                  color: palette.colors.red.badgeText,
                  backgroundColor: palette.colors.red.badgeBg,
                }}
                className="rounded-lg px-3 py-2 text-xs font-medium"
              >
                {onlineError}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
