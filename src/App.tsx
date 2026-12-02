import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase/config';
import { getLocalBotStats, syncUserProfile } from './firebase/authService';
import {
  subscribeToFriends,
  subscribeToIncomingInvites,
} from './firebase/friendService';
import {
  createOnlineRoom,
  joinOnlineRoom,
  subscribeToMyRooms,
  subscribeToRoom,
} from './firebase/roomService';
import { PALETTES } from './palettes';
import {
  BotDifficulty,
  FriendEntry,
  GameInvite,
  LocalStats,
  PaletteId,
  RoomDocument,
  UserProfile,
} from './types/uno';
import { soundFX } from './utils/sound';
import { NavTab, TopBar } from './components/TopBar';
import { HomeMenuView } from './components/HomeMenuView';
import { NewGameModal } from './components/NewGameModal';
import {
  FriendsView,
  MyGamesView,
  ProfileView,
  SettingsView,
} from './components/MenuViews';
import { GameTable } from './components/GameTable';
import { LearnUnoView } from './components/LearnUnoView';

const PALETTE_STORAGE_KEY = 'uno_studio_palette';
const SYMBOLS_STORAGE_KEY = 'uno_studio_symbols';

export function App() {
  const [paletteId, setPaletteId] = useState<PaletteId>(() => {
    try {
      const saved = localStorage.getItem(PALETTE_STORAGE_KEY) as PaletteId | null;
      if (saved && saved in PALETTES) return saved;
    } catch {
      // ignore
    }
    return 'chess-dark';
  });

  const [showSymbols, setShowSymbols] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SYMBOLS_STORAGE_KEY);
      if (saved !== null) return saved === 'true';
    } catch {
      // ignore
    }
    return true;
  });

  const [soundMuted, setSoundMuted] = useState<boolean>(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [localStats, setLocalStats] = useState<LocalStats>(getLocalBotStats);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [playMode, setPlayMode] = useState<'menu' | 'bot' | 'online' | 'learn'>('menu');
  const [hasActiveBotMatch, setHasActiveBotMatch] = useState<boolean>(false);
  const [botMatchKey, setBotMatchKey] = useState<number>(0);

  const [botConfig, setBotConfig] = useState<{
    count: number;
    difficulty: BotDifficulty;
    name: string;
  }>({ count: 3, difficulty: 'medium', name: 'Sen' });

  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [activeRoom, setActiveRoom] = useState<RoomDocument | null>(null);
  const [myRooms, setMyRooms] = useState<RoomDocument[]>([]);
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [incomingInvites, setIncomingInvites] = useState<GameInvite[]>([]);

  const [isNewGameOpen, setIsNewGameOpen] = useState<boolean>(false);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  const palette = PALETTES[paletteId];

  useEffect(() => {
    const root = document.documentElement;
    if (palette.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    document.body.style.backgroundColor = palette.canvasBg;
    document.body.style.color = palette.textPrimary;
  }, [palette]);

  useEffect(() => {
    try {
      localStorage.setItem(PALETTE_STORAGE_KEY, paletteId);
    } catch {
      // ignore
    }
  }, [paletteId]);

  useEffect(() => {
    try {
      localStorage.setItem(SYMBOLS_STORAGE_KEY, String(showSymbols));
    } catch {
      // ignore
    }
  }, [showSymbols]);

  useEffect(() => {
    const onBotStatsUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<LocalStats>).detail;
      if (detail) {
        setLocalStats(detail);
      } else {
        setLocalStats(getLocalBotStats());
      }
    };
    window.addEventListener('uno-bot-stats-updated', onBotStatsUpdated);
    return () => window.removeEventListener('uno-bot-stats-updated', onBotStatsUpdated);
  }, []);

  const handleToggleSound = () => {
    setSoundMuted((prev) => {
      const next = !prev;
      soundFX.setMuted(next);
      return next;
    });
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setUserProfile(null);
        setMyRooms([]);
        setFriends([]);
        setIncomingInvites([]);
        setActiveRoomId(null);
        setActiveRoom(null);
        setAuthReady(true);
        return;
      }

      try {
        const profile = await syncUserProfile(user);
        setUserProfile(profile);
      } catch (err) {
        if (err instanceof Error && err.message === 'ANON_EXPIRED') {
          setBannerNotice('30 günlük anonim oturumunuz sona erdi. Tekrar giriş yapabilirsiniz.');
        }
        setUserProfile(null);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  const userUid = userProfile?.uid ?? null;

  useEffect(() => {
    if (!authReady || !userUid) {
      setMyRooms([]);
      setFriends([]);
      setIncomingInvites([]);
      return;
    }

    const unsubRooms = subscribeToMyRooms(
      userUid,
      (rooms) => setMyRooms(rooms),
      (err) => setBannerNotice(err.message),
    );
    const unsubFriends = subscribeToFriends(
      userUid,
      (list) => setFriends(list),
      (err) => setBannerNotice(err.message),
    );
    const unsubInvites = subscribeToIncomingInvites(
      userUid,
      (list) => setIncomingInvites(list),
      (err) => setBannerNotice(err.message),
    );

    return () => {
      unsubRooms();
      unsubFriends();
      unsubInvites();
    };
  }, [authReady, userUid]);

  useEffect(() => {
    if (playMode !== 'online' || !activeRoomId || !userUid) {
      setActiveRoom(null);
      return;
    }

    const unsub = subscribeToRoom(
      activeRoomId,
      (room) => setActiveRoom(room),
      (err) => setBannerNotice(err.message),
    );
    return () => unsub();
  }, [playMode, activeRoomId, userUid]);

  const handleSelectTab = (tab: NavTab) => {
    setPlayMode('menu');
    setActiveTab(tab);
  };

  const handleStartBotMatch = (count: number, difficulty: BotDifficulty, name: string) => {
    setBotConfig({ count, difficulty, name });
    setBotMatchKey((k) => k + 1);
    setHasActiveBotMatch(true);
    setPlayMode('bot');
  };

  const handleCreateOnlineRoom = async (maxPlayers: number) => {
    if (!userProfile) {
      setPlayMode('menu');
      setActiveTab('profile');
      return;
    }
    const roomId = await createOnlineRoom(userProfile.uid, userProfile.displayName, maxPlayers);
    setActiveRoomId(roomId);
    setPlayMode('online');
  };

  const handleJoinOnlineRoom = async (code: string): Promise<string | null> => {
    if (!userProfile) {
      setPlayMode('menu');
      setActiveTab('profile');
      return 'Önce giriş yapmalısınız.';
    }
    const result = await joinOnlineRoom(code, userProfile.uid, userProfile.displayName);
    if (!result.ok) {
      return result.error ?? 'Odaya katılınamadı.';
    }
    setActiveRoomId(result.roomId);
    setPlayMode('online');
    return null;
  };

  const activeGamesCount =
    myRooms.filter((r) => r.status !== 'finished').length + (hasActiveBotMatch ? 1 : 0);

  return (
    <div
      style={{
        backgroundColor: palette.canvasBg,
        color: palette.textPrimary,
      }}
      className="min-h-screen flex flex-col"
    >
      <TopBar
        palette={palette}
        activeTab={activeTab}
        inActiveSession={playMode !== 'menu'}
        activeGamesCount={activeGamesCount}
        onSelectTab={handleSelectTab}
        onBackFromSession={() => {
          if (playMode === 'online') {
            setActiveRoomId(null);
          }
          setPlayMode('menu');
          setActiveTab('home');
        }}
      />

      {bannerNotice && (
        <div
          style={{
            backgroundColor: palette.surfaceSubtleBg,
            borderColor: palette.border,
          }}
          className="border-b px-4 py-2 text-xs text-center flex items-center justify-center gap-3"
        >
          <span>{bannerNotice}</span>
          <button
            type="button"
            onClick={() => setBannerNotice(null)}
            className="font-semibold underline cursor-pointer"
          >
            Kapat
          </button>
        </div>
      )}

      <div className="flex-1">
        {playMode === 'menu' && activeTab === 'home' && (
          <HomeMenuView
            palette={palette}
            userProfile={userProfile}
            myRooms={myRooms}
            friendsCount={friends.length}
            pendingInvitesCount={incomingInvites.length}
            localStats={localStats}
            hasActiveBotMatch={hasActiveBotMatch}
            onOpenNewGame={() => setIsNewGameOpen(true)}
            onNavigateTab={handleSelectTab}
            onOpenLearn={() => setPlayMode('learn')}
          />
        )}

        {playMode === 'learn' && (
          <LearnUnoView
            palette={palette}
            showSymbols={showSymbols}
            onExit={() => {
              setPlayMode('menu');
              setActiveTab('home');
            }}
            onStartPracticeBotMatch={() =>
              handleStartBotMatch(1, 'easy', userProfile?.displayName ?? 'Sen')
            }
          />
        )}

        {playMode === 'menu' && activeTab === 'games' && (
          <MyGamesView
            palette={palette}
            userProfile={userProfile}
            myRooms={myRooms}
            hasActiveBotMatch={hasActiveBotMatch}
            botDifficulty={botConfig.difficulty}
            onResumeBotMatch={() => setPlayMode('bot')}
            onEnterRoom={(roomId) => {
              setActiveRoomId(roomId);
              setPlayMode('online');
            }}
            onGoHome={() => handleSelectTab('home')}
          />
        )}

        {playMode === 'menu' && activeTab === 'friends' && (
          <FriendsView
            palette={palette}
            userProfile={userProfile}
            friends={friends}
            incomingInvites={incomingInvites}
            onCreateOnlineRoom={handleCreateOnlineRoom}
            onJoinOnlineRoom={handleJoinOnlineRoom}
            onEnterRoom={(roomId) => {
              setActiveRoomId(roomId);
              setPlayMode('online');
            }}
            onGoToProfile={() => handleSelectTab('profile')}
          />
        )}

        {playMode === 'menu' && activeTab === 'profile' && (
          <ProfileView
            palette={palette}
            userProfile={userProfile}
            localStats={localStats}
            onProfileUpdated={(next) => setUserProfile(next)}
          />
        )}

        {playMode === 'menu' && activeTab === 'settings' && (
          <SettingsView
            palette={palette}
            selectedPaletteId={paletteId}
            showSymbols={showSymbols}
            soundMuted={soundMuted}
            onSelectPalette={setPaletteId}
            onToggleSymbols={() => setShowSymbols((s) => !s)}
            onToggleSound={handleToggleSound}
            onResetDefaults={() => {
              setPaletteId('chess-dark');
              setShowSymbols(true);
              setSoundMuted(false);
              soundFX.setMuted(false);
            }}
          />
        )}

        {playMode === 'bot' && (
          <GameTable
            key={botMatchKey}
            mode="bot"
            palette={palette}
            showSymbols={showSymbols}
            soundMuted={soundMuted}
            onToggleSound={handleToggleSound}
            botCount={botConfig.count}
            botDifficulty={botConfig.difficulty}
            localPlayerName={botConfig.name}
            onExitTable={() => {
              setHasActiveBotMatch(false);
              setPlayMode('menu');
              setActiveTab('home');
            }}
          />
        )}

        {playMode === 'online' && (
          <GameTable
            mode="online"
            palette={palette}
            showSymbols={showSymbols}
            soundMuted={soundMuted}
            onToggleSound={handleToggleSound}
            onlineRoom={activeRoom}
            myUid={userProfile?.uid}
            myName={userProfile?.displayName}
            onSwitchOnlineRoom={(nextId) => setActiveRoomId(nextId)}
            onExitTable={() => {
              setActiveRoomId(null);
              setPlayMode('menu');
              setActiveTab('home');
            }}
          />
        )}
      </div>

      <NewGameModal
        isOpen={isNewGameOpen}
        palette={palette}
        userProfile={userProfile}
        onStartBotMatch={handleStartBotMatch}
        onCreateOnlineRoom={handleCreateOnlineRoom}
        onJoinOnlineRoom={handleJoinOnlineRoom}
        onGoToProfileAuth={() => handleSelectTab('profile')}
        onClose={() => setIsNewGameOpen(false)}
      />
    </div>
  );
}

export default App;
