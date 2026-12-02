import React, { useState } from 'react';
import {
  Bot,
  Check,
  Clock,
  Gamepad2,
  LogOut,
  Mail,
  Plus,
  ShieldCheck,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PALETTES, UnoPalette } from '../palettes';
import {
  ActiveColor,
  BotDifficulty,
  PaletteId,
  RoomDocument,
  UserProfile,
} from '../types/uno';
import {
  formatAuthErrorTr,
  getRemainingAnonDays,
  logoutUser,
  registerWithEmail,
  signInAnonymous30Days,
  signInWithEmail,
  signInWithGoogle,
} from '../firebase/authService';
import { firebaseProjectId } from '../firebase/config';

/* ---------------- 1. Oyunlarım View ---------------- */
interface MyGamesViewProps {
  palette: UnoPalette;
  userProfile: UserProfile | null;
  myRooms: RoomDocument[];
  hasActiveBotMatch: boolean;
  botDifficulty: BotDifficulty;
  onResumeBotMatch: () => void;
  onEnterRoom: (roomId: string) => void;
  onOpenNewGame: () => void;
}

export const MyGamesView: React.FC<MyGamesViewProps> = ({
  palette,
  userProfile,
  myRooms,
  hasActiveBotMatch,
  botDifficulty,
  onResumeBotMatch,
  onEnterRoom,
  onOpenNewGame,
}) => {
  const activeRooms = myRooms.filter((r) => r.status !== 'finished');
  const finishedRooms = myRooms.filter((r) => r.status === 'finished').slice(0, 5);

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Oyunlarım</h1>
          <p style={{ color: palette.textSecondary }} className="text-sm mt-0.5">
            Devam eden bot maçlarınız ve çevrim içi odalarınız.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewGame}
          style={{
            backgroundColor: palette.accentBg,
            color: palette.accentText,
          }}
          className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90"
        >
          <Plus className="w-4 h-4" />
          <span>Yeni Oyun</span>
        </button>
      </div>

      {hasActiveBotMatch && (
        <div
          style={{
            backgroundColor: palette.surfaceBg,
            borderColor: palette.border,
          }}
          className="rounded-2xl border p-5 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5">
            <div
              style={{ backgroundColor: palette.surfaceSubtleBg, color: palette.iconAccent }}
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            >
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm">Çevrimdışı Bot Maçı</div>
              <div style={{ color: palette.textSecondary }} className="text-xs mt-0.5">
                Zorluk: {botDifficulty === 'easy' ? 'Kolay' : botDifficulty === 'medium' ? 'Orta' : 'Zor'} · Sıra sende
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onResumeBotMatch}
            style={{
              backgroundColor: palette.accentBg,
              color: palette.accentText,
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Maça Dön
          </button>
        </div>
      )}

      <section
        style={{
          backgroundColor: palette.surfaceBg,
          borderColor: palette.border,
        }}
        className="rounded-2xl border p-5 space-y-3"
      >
        <h2 className="font-display text-lg font-bold">Çevrim içi Odalar</h2>

        {!userProfile ? (
          <p style={{ color: palette.textSecondary }} className="text-sm">
            Çevrim içi odalarınızı görmek için Profilim sekmesinden giriş yapın.
          </p>
        ) : activeRooms.length === 0 ? (
          <div className="py-4 text-center space-y-2">
            <Gamepad2 style={{ color: palette.textSecondary }} className="w-7 h-7 mx-auto opacity-60" />
            <p style={{ color: palette.textSecondary }} className="text-sm">
              Şu anda aktif bir çevrim içi odanız yok.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeRooms.map((room) => {
              const isMyTurn =
                room.status === 'playing' &&
                room.playerUids[room.currentTurnIndex] === userProfile.uid;
              return (
                <div
                  key={room.roomId}
                  style={{
                    backgroundColor: palette.canvasBg,
                    borderColor: palette.border,
                  }}
                  className="rounded-xl border px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular font-bold text-sm">{room.roomId}</span>
                      {isMyTurn && (
                        <span
                          style={{ color: palette.iconAccent }}
                          className="text-xs font-semibold"
                        >
                          · Sıra sende
                        </span>
                      )}
                    </div>
                    <div style={{ color: palette.textSecondary }} className="text-xs mt-0.5 tabular-nums">
                      {room.status === 'waiting' ? 'Bekleniyor' : 'Oynanıyor'} · {room.playerUids.length}/{room.maxPlayers} oyuncu
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEnterRoom(room.roomId)}
                    style={{
                      backgroundColor: palette.accentBg,
                      color: palette.accentText,
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Masaya Gir
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {finishedRooms.length > 0 && (
        <section
          style={{
            backgroundColor: palette.surfaceBg,
            borderColor: palette.border,
          }}
          className="rounded-2xl border p-5 space-y-3"
        >
          <h2 className="font-display text-base font-bold">Son Tamamlanan Maçlar</h2>
          <div className="space-y-2">
            {finishedRooms.map((room) => (
              <div
                key={room.roomId}
                style={{
                  backgroundColor: palette.canvasBg,
                  borderColor: palette.border,
                }}
                className="rounded-xl border px-4 py-2.5 flex items-center justify-between text-xs"
              >
                <span className="font-mono-tabular font-semibold">{room.roomId}</span>
                <span style={{ color: palette.textSecondary }} className="tabular-nums">
                  Kazanan: <strong style={{ color: palette.textPrimary }}>{room.winnerName}</strong> (+{room.winnerScore} puan)
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
};

/* ---------------- 2. Arkadaşlar View ---------------- */
interface FriendsViewProps {
  palette: UnoPalette;
  userProfile: UserProfile | null;
  myRooms: RoomDocument[];
  onCreateOnlineRoom: (maxPlayers: number) => Promise<void>;
  onJoinOnlineRoom: (code: string) => Promise<string | null>;
  onGoToProfile: () => void;
}

export const FriendsView: React.FC<FriendsViewProps> = ({
  palette,
  userProfile,
  myRooms,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onGoToProfile,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pastPeers = Array.from(
    new Set(
      myRooms.flatMap((r) =>
        r.playerUids
          .map((uid, idx) => (uid !== userProfile?.uid ? r.playerNames[idx] : null))
          .filter((name): name is string => Boolean(name)),
      ),
    ),
  );

  const handleCreate = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await onCreateOnlineRoom(maxPlayers);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Oda kurulamadı.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const err = await onJoinOnlineRoom(joinCode);
      if (err) setErrorMsg(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Arkadaşlar</h1>
        <p style={{ color: palette.textSecondary }} className="text-sm mt-0.5">
          Arkadaşlarınızla 6 haneli oda koduyla hızlıca çevrim içi masa kurun.
        </p>
      </div>

      {!userProfile ? (
        <div
          style={{
            backgroundColor: palette.surfaceBg,
            borderColor: palette.border,
          }}
          className="rounded-2xl border p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5 font-bold">
            <Users style={{ color: palette.iconAccent }} className="w-5 h-5" />
            <span>Çevrim içi oynamak için giriş yapın</span>
          </div>
          <p style={{ color: palette.textSecondary }} className="text-sm leading-relaxed">
            Google hesabınız, E-posta/Şifre veya 30 günlük Anonim oturum seçeneklerinden biriyle giriş yapabilirsiniz.
          </p>
          <button
            type="button"
            onClick={onGoToProfile}
            style={{
              backgroundColor: palette.accentBg,
              color: palette.accentText,
            }}
            className="px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
          >
            Giriş Seçeneklerini Aç
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <section
            style={{
              backgroundColor: palette.surfaceBg,
              borderColor: palette.border,
            }}
            className="rounded-2xl border p-5 space-y-4"
          >
            <h2 className="font-display text-lg font-bold">Davet Odası Kur</h2>
            <p style={{ color: palette.textSecondary }} className="text-xs leading-relaxed">
              Oda kurduktan sonra çıkan 6 haneli kodu arkadaşınıza gönderin.
            </p>
            <div
              style={{ backgroundColor: palette.surfaceSubtleBg }}
              className="grid grid-cols-3 gap-1 p-1 rounded-xl"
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
                  className="py-2 rounded-lg text-xs font-semibold tabular-nums cursor-pointer"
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
              className="w-full py-2.5 px-4 rounded-xl text-sm font-bold cursor-pointer hover:opacity-90 disabled:opacity-50"
            >
              Yeni Oda Oluştur
            </button>
          </section>

          <section
            style={{
              backgroundColor: palette.surfaceBg,
              borderColor: palette.border,
            }}
            className="rounded-2xl border p-5 space-y-4"
          >
            <h2 className="font-display text-lg font-bold">Oda Koduyla Katıl</h2>
            <p style={{ color: palette.textSecondary }} className="text-xs leading-relaxed">
              Arkadaşınızdan aldığınız 6 haneli kodu girin.
            </p>
            <form onSubmit={handleJoin} className="space-y-3">
              <input
                type="text"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Örn. K7M9P2"
                style={{
                  backgroundColor: palette.canvasBg,
                  borderColor: palette.border,
                  color: palette.textPrimary,
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono-tabular uppercase tracking-widest focus:outline-none focus:ring-2"
              />
              <button
                type="submit"
                disabled={busy || joinCode.trim().length !== 6}
                style={{
                  borderColor: palette.border,
                  color: palette.textPrimary,
                }}
                className="w-full py-2.5 px-4 rounded-xl border text-sm font-semibold cursor-pointer hover:opacity-80 disabled:opacity-40"
              >
                Masaya Katıl
              </button>
            </form>
          </section>
        </div>
      )}

      {errorMsg && (
        <div
          style={{
            backgroundColor: palette.colors.red.badgeBg,
            color: palette.colors.red.badgeText,
          }}
          className="rounded-xl px-4 py-3 text-xs font-semibold"
        >
          {errorMsg}
        </div>
      )}

      {userProfile && (
        <section
          style={{
            backgroundColor: palette.surfaceBg,
            borderColor: palette.border,
          }}
          className="rounded-2xl border p-5 space-y-3"
        >
          <h2 className="font-display text-base font-bold">Son Oynanan Arkadaşlar</h2>
          {pastPeers.length === 0 ? (
            <p style={{ color: palette.textSecondary }} className="text-xs">
              Henüz çevrim içi maç oynadığınız bir arkadaşınız yok.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {pastPeers.map((name) => (
                <span
                  key={name}
                  style={{
                    backgroundColor: palette.canvasBg,
                    borderColor: palette.border,
                  }}
                  className="px-3 py-1.5 rounded-lg border text-xs font-medium"
                >
                  {name}
                </span>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
};

/* ---------------- 3. Profilim View ---------------- */
interface ProfileViewProps {
  palette: UnoPalette;
  userProfile: UserProfile | null;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ palette, userProfile }) => {
  const [tab, setTab] = useState<'google' | 'email' | 'anonymous'>('google');
  const [emailMode, setEmailMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [anonName, setAnonName] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showConsoleHelp, setShowConsoleHelp] = useState(false);

  const remainingDays =
    userProfile?.authType === 'anonymous'
      ? getRemainingAnonDays(userProfile.expiresAt)
      : null;

  const handleGoogle = async () => {
    setBusy(true);
    setErrorMsg(null);
    setShowConsoleHelp(false);
    try {
      await signInWithGoogle();
    } catch (err) {
      const formatted = formatAuthErrorTr(err);
      setErrorMsg(formatted.message);
      setShowConsoleHelp(Boolean(formatted.needsProviderConsoleSetup));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setShowConsoleHelp(false);
    try {
      if (emailMode === 'login') {
        await signInWithEmail(email, password);
      } else {
        await registerWithEmail(email, password, displayName);
      }
    } catch (err) {
      const formatted = formatAuthErrorTr(err);
      setErrorMsg(formatted.message);
      setShowConsoleHelp(Boolean(formatted.needsProviderConsoleSetup));
    } finally {
      setBusy(false);
    }
  };

  const handleAnonymous = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setShowConsoleHelp(false);
    try {
      await signInAnonymous30Days(anonName);
    } catch (err) {
      const formatted = formatAuthErrorTr(err);
      setErrorMsg(formatted.message);
      setShowConsoleHelp(Boolean(formatted.needsProviderConsoleSetup));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="max-w-xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Profilim</h1>
        <p style={{ color: palette.textSecondary }} className="text-sm mt-0.5">
          Hesap yönetimi, giriş seçenekleri ve istatistikler.
        </p>
      </div>

      <section
        style={{
          backgroundColor: palette.surfaceBg,
          borderColor: palette.border,
        }}
        className="rounded-2xl border p-6"
      >
        {userProfile ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-display text-2xl font-bold">{userProfile.displayName}</div>
                <div style={{ color: palette.textSecondary }} className="text-xs mt-1">
                  {userProfile.authType === 'google'
                    ? 'Google Hesabı'
                    : userProfile.authType === 'password'
                      ? 'E-posta & Şifre Hesabı'
                      : '30 Günlük Anonim Oturum'}
                </div>
              </div>
              {remainingDays !== null && (
                <div
                  style={{
                    backgroundColor: palette.surfaceSubtleBg,
                    color: palette.iconAccent,
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{remainingDays} gün kaldı</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div
                style={{ backgroundColor: palette.canvasBg, borderColor: palette.border }}
                className="rounded-xl border p-4"
              >
                <div style={{ color: palette.textSecondary }} className="text-xs">
                  Çevrim içi Maç
                </div>
                <div className="font-display text-2xl font-bold tabular-nums mt-1">
                  {userProfile.gamesPlayed}
                </div>
              </div>
              <div
                style={{ backgroundColor: palette.canvasBg, borderColor: palette.border }}
                className="rounded-xl border p-4"
              >
                <div style={{ color: palette.textSecondary }} className="text-xs">
                  Galibiyet
                </div>
                <div className="font-display text-2xl font-bold tabular-nums mt-1">
                  {userProfile.gamesWon}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void logoutUser()}
              style={{
                borderColor: palette.border,
                color: palette.textPrimary,
              }}
              className="w-full py-2.5 px-4 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-80"
            >
              <LogOut className="w-4 h-4" />
              <span>Çıkış Yap</span>
            </button>
          </div>
        ) : (
          <div>
            <div
              style={{ backgroundColor: palette.surfaceSubtleBg }}
              className="grid grid-cols-3 gap-1 p-1 rounded-xl mb-5"
            >
              <button
                type="button"
                onClick={() => {
                  setTab('google');
                  setErrorMsg(null);
                }}
                style={{
                  backgroundColor: tab === 'google' ? palette.surfaceBg : 'transparent',
                  color: tab === 'google' ? palette.textPrimary : palette.textSecondary,
                }}
                className="py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Google
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('email');
                  setErrorMsg(null);
                }}
                style={{
                  backgroundColor: tab === 'email' ? palette.surfaceBg : 'transparent',
                  color: tab === 'email' ? palette.textPrimary : palette.textSecondary,
                }}
                className="py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                E-posta / Şifre
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('anonymous');
                  setErrorMsg(null);
                }}
                style={{
                  backgroundColor: tab === 'anonymous' ? palette.surfaceBg : 'transparent',
                  color: tab === 'anonymous' ? palette.textPrimary : palette.textSecondary,
                }}
                className="py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Anonim (30G)
              </button>
            </div>

            {tab === 'google' && (
              <div className="space-y-4">
                <p style={{ color: palette.textSecondary }} className="text-sm leading-relaxed">
                  Google hesabınızla hızlıca bağlanıp çevrim içi odalara katılın.
                </p>
                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={busy}
                  style={{
                    backgroundColor: palette.accentBg,
                    color: palette.accentText,
                  }}
                  className="w-full py-3 px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-90 disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{busy ? 'Bağlanıyor...' : 'Google ile Giriş Yap'}</span>
                </button>
              </div>
            )}

            {tab === 'email' && (
              <form onSubmit={handleEmailSubmit} className="space-y-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span style={{ color: palette.textSecondary }}>
                    {emailMode === 'login' ? 'Mevcut hesabınıza giriş yapın' : 'Yeni hesap oluşturun'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailMode(emailMode === 'login' ? 'register' : 'login');
                      setErrorMsg(null);
                    }}
                    style={{ color: palette.iconAccent }}
                    className="font-semibold underline underline-offset-4 cursor-pointer"
                  >
                    {emailMode === 'login' ? 'Kayıt Ol' : 'Giriş Yap'}
                  </button>
                </div>

                {emailMode === 'register' && (
                  <input
                    type="text"
                    required
                    maxLength={32}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Oyuncu Adı"
                    style={{
                      backgroundColor: palette.canvasBg,
                      borderColor: palette.border,
                      color: palette.textPrimary,
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2"
                  />
                )}

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="E-posta adresi"
                  style={{
                    backgroundColor: palette.canvasBg,
                    borderColor: palette.border,
                    color: palette.textPrimary,
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2"
                />

                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Şifre (en az 6 karakter)"
                  style={{
                    backgroundColor: palette.canvasBg,
                    borderColor: palette.border,
                    color: palette.textPrimary,
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2"
                />

                <button
                  type="submit"
                  disabled={busy}
                  style={{
                    backgroundColor: palette.accentBg,
                    color: palette.accentText,
                  }}
                  className="w-full py-3 px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-90 disabled:opacity-50"
                >
                  <Mail className="w-4 h-4" />
                  <span>
                    {busy
                      ? 'İşleniyor...'
                      : emailMode === 'login'
                        ? 'E-posta ile Giriş Yap'
                        : 'Hesap Oluştur'}
                  </span>
                </button>
              </form>
            )}

            {tab === 'anonymous' && (
              <form onSubmit={handleAnonymous} className="space-y-4">
                <p style={{ color: palette.textSecondary }} className="text-sm leading-relaxed">
                  Kayıt olmadan hemen oynayın. Anonim oturumunuz{' '}
                  <strong style={{ color: palette.textPrimary }}>30 gün</strong> boyunca saklanır.
                </p>

                <input
                  type="text"
                  maxLength={24}
                  value={anonName}
                  onChange={(e) => setAnonName(e.target.value)}
                  placeholder="Takma Ad (İsteğe bağlı)"
                  style={{
                    backgroundColor: palette.canvasBg,
                    borderColor: palette.border,
                    color: palette.textPrimary,
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2"
                />

                <button
                  type="submit"
                  disabled={busy}
                  style={{
                    backgroundColor: palette.accentBg,
                    color: palette.accentText,
                  }}
                  className="w-full py-3 px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-90 disabled:opacity-50"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>{busy ? 'Oturum Açılıyor...' : '30 Günlük Anonim Giriş'}</span>
                </button>
              </form>
            )}

            {errorMsg && (
              <div
                style={{
                  backgroundColor: palette.colors.red.badgeBg,
                  color: palette.colors.red.badgeText,
                  borderColor: palette.colors.red.border,
                }}
                className="mt-4 rounded-xl border p-3 text-xs leading-relaxed"
              >
                <p className="font-semibold">{errorMsg}</p>
                {showConsoleHelp && (
                  <p className="mt-1.5 opacity-90">
                    Proje ID: <span className="font-mono-tabular">{firebaseProjectId}</span> — Firebase Console → Authentication → Sign-in method menüsünden sağlayıcıyı açabilirsiniz.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
};

/* ---------------- 4. Ayarlar View ---------------- */
interface SettingsViewProps {
  palette: UnoPalette;
  selectedPaletteId: PaletteId;
  showSymbols: boolean;
  soundMuted: boolean;
  onSelectPalette: (id: PaletteId) => void;
  onToggleSymbols: () => void;
  onToggleSound: () => void;
}

const COLOR_KEYS: ActiveColor[] = ['red', 'blue', 'green', 'yellow'];

export const SettingsView: React.FC<SettingsViewProps> = ({
  palette,
  selectedPaletteId,
  showSymbols,
  soundMuted,
  onSelectPalette,
  onToggleSymbols,
  onToggleSound,
}) => {
  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Ayarlar</h1>
        <p style={{ color: palette.textSecondary }} className="text-sm mt-0.5">
          Göz yormayan renk paletleri, erişilebilirlik sembolleri, ses ve kurallar.
        </p>
      </div>

      {/* Palettes */}
      <section
        style={{
          backgroundColor: palette.surfaceBg,
          borderColor: palette.border,
        }}
        className="rounded-2xl border p-6 space-y-4"
      >
        <h2 className="font-display text-lg font-bold">Renk Paleti</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {(Object.keys(PALETTES) as PaletteId[]).map((id) => {
            const item = PALETTES[id];
            const active = selectedPaletteId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectPalette(id)}
                style={{
                  backgroundColor: item.canvasBg,
                  borderColor: active ? item.iconAccent : item.border,
                  color: item.textPrimary,
                }}
                className={`text-left rounded-xl border-2 p-4 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 ${
                  active ? 'ring-1 ring-current' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold text-sm">{item.name}</span>
                  {active && <Check style={{ color: item.iconAccent }} className="w-4 h-4 shrink-0" />}
                </div>
                <p style={{ color: item.textSecondary }} className="text-xs leading-snug mb-3">
                  {item.subtitle}
                </p>
                <div className="flex items-center gap-1.5">
                  {COLOR_KEYS.map((c) => (
                    <span
                      key={c}
                      style={{
                        backgroundColor: item.colors[c].bg,
                        color: item.colors[c].textOnCard,
                      }}
                      className="w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold"
                    >
                      {showSymbols ? item.colors[c].symbol : ''}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <div style={{ borderColor: palette.border }} className="border-t pt-4 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold">Kart Sembolleri (▲ ● ■ ◆)</div>
              <div style={{ color: palette.textSecondary }} className="text-xs">
                Renk körlüğü dostu erişilebilirlik için her renge özel geometrik işaret gösterir.
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleSymbols}
              style={{
                backgroundColor: showSymbols ? palette.accentBg : palette.surfaceSubtleBg,
                color: showSymbols ? palette.accentText : palette.textPrimary,
                borderColor: palette.border,
              }}
              className="px-4 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showSymbols ? 'Açık' : 'Kapalı'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold">Masa Ses Efektleri</div>
              <div style={{ color: palette.textSecondary }} className="text-xs">
                Kart oynama, çekme ve UNO bildirim sesleri.
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleSound}
              style={{
                backgroundColor: !soundMuted ? palette.accentBg : palette.surfaceSubtleBg,
                color: !soundMuted ? palette.accentText : palette.textPrimary,
                borderColor: palette.border,
              }}
              className="px-4 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {soundMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{soundMuted ? 'Sessiz' : 'Açık'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Rules Summary */}
      <section
        style={{
          backgroundColor: palette.surfaceBg,
          borderColor: palette.border,
        }}
        className="rounded-2xl border p-6 space-y-3 text-sm"
      >
        <h2 className="font-display text-lg font-bold">Klasik UNO Kuralları</h2>
        <ul style={{ color: palette.textSecondary }} className="list-disc pl-5 space-y-1.5 leading-relaxed text-xs sm:text-sm">
          <li>Her oyuncu 7 kartla başlar. Ortadaki açık kartla aynı renk, sayı veya sembole sahip kart oynanır.</li>
          <li>Oynayacak kart yoksa desteden 1 kart çekilir; çekilen kart uygunsa hemen oynanabilir veya Pas Geçilir.</li>
          <li><strong style={{ color: palette.textPrimary }}>Yön Değiştir</strong> 2 kişilik oyunda Pas yerine geçer; 3–4 kişide yönü tersine çevirir.</li>
          <li>Elinizde 1–2 kart kaldığında <strong style={{ color: palette.textPrimary }}>UNO!</strong> demezseniz rakipleriniz sizi yakalayıp +2 ceza kartı verebilir.</li>
        </ul>
      </section>
    </main>
  );
};
