import React, { useState } from 'react';
import {
  Check,
  ChevronRight,
  Crown,
  ExternalLink,
  Gamepad2,
  GraduationCap,
  Plus,
  RefreshCw,
  Share2,
  Ship,
  SlidersHorizontal,
  User,
  Users,
  X,
} from 'lucide-react';
import { UnoPalette } from '../palettes';
import { LocalStats, RoomDocument, UserProfile } from '../types/uno';
import { NavTab } from './TopBar';
import { OTHER_GAMES } from '../data/otherGames';

interface HomeMenuViewProps {
  palette: UnoPalette;
  userProfile: UserProfile | null;
  myRooms: RoomDocument[];
  friendsCount: number;
  pendingInvitesCount: number;
  localStats: LocalStats;
  hasActiveBotMatch: boolean;
  onOpenNewGame: () => void;
  onNavigateTab: (tab: NavTab) => void;
  onOpenLearn: () => void;
}

export const HomeMenuView: React.FC<HomeMenuViewProps> = ({
  palette,
  userProfile,
  myRooms,
  friendsCount,
  pendingInvitesCount,
  localStats,
  hasActiveBotMatch,
  onOpenNewGame,
  onNavigateTab,
  onOpenLearn,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [isOtherGamesOpen, setIsOtherGamesOpen] = useState(false);

  const activeOnlineRooms = myRooms.filter((r) => r.status !== 'finished');
  const myTurnOnlineCount = activeOnlineRooms.filter(
    (r) =>
      r.status === 'playing' &&
      userProfile &&
      r.playerUids[r.currentTurnIndex] === userProfile.uid,
  ).length;

  const totalActiveCount = activeOnlineRooms.length + (hasActiveBotMatch ? 1 : 0);

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: 'UNO Studio', url }).catch(() => {});
      return;
    }
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  const greetingName = userProfile ? userProfile.displayName : 'Misafir';
  const totalPlayed = (userProfile?.gamesPlayed ?? 0) + localStats.played;
  const totalWon = (userProfile?.gamesWon ?? 0) + localStats.won;

  const cards: {
    id: NavTab;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'games',
      title: 'Oyunlarım',
      subtitle: `${totalActiveCount} aktif maç · ${myTurnOnlineCount + (hasActiveBotMatch ? 1 : 0)} sıra sende`,
      icon: <Gamepad2 className="w-5 h-5" />,
    },
    {
      id: 'friends',
      title: 'Arkadaşlar',
      subtitle: pendingInvitesCount > 0
        ? `${pendingInvitesCount} bekleyen davet · ${friendsCount} arkadaş`
        : userProfile
          ? `${friendsCount} arkadaş · Kodla ekle ve davet et`
          : 'Arkadaş koduyla ekle ve davet et',
      icon: <Users className="w-5 h-5" />,
    },
    {
      id: 'profile',
      title: 'Profilim',
      subtitle: userProfile
        ? `${totalPlayed} maç · ${totalWon} galibiyet`
        : totalPlayed > 0
          ? `${totalPlayed} bot maçı · Giriş yap`
          : 'Google, E-posta veya 30g Anonim giriş',
      icon: <User className="w-5 h-5" />,
    },
    {
      id: 'settings',
      title: 'Ayarlar',
      subtitle: 'Palet, kart sembolleri, ses ve kurallar',
      icon: <SlidersHorizontal className="w-5 h-5" />,
    },
  ];

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-24 sm:py-12">
      {/* Top Banner Card matching Satranç */}
      <section
        style={{
          backgroundColor: palette.surfaceBg,
          borderColor: palette.border,
        }}
        className="rounded-2xl border p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-5 mb-5"
      >
        <div>
          <div
            style={{ color: palette.iconAccent }}
            className="text-xs font-medium mb-1.5"
          >
            Hoş geldin, {greetingName}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance">
            Yeni Bir UNO Maçı Başlat
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenNewGame}
          style={{
            backgroundColor: palette.accentBg,
            color: palette.accentText,
          }}
          className="w-full sm:w-auto px-5 py-3 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          <span>Yeni Oyun</span>
        </button>
      </section>

      {/* 2x2 Navigation Menu Grid matching Satranç */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => onNavigateTab(card.id)}
            style={{
              backgroundColor: palette.surfaceBg,
              borderColor: palette.border,
            }}
            className="text-left rounded-2xl border px-5 py-4 flex items-center justify-between gap-4 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div
                style={{
                  backgroundColor: palette.surfaceSubtleBg,
                  color: palette.iconAccent,
                }}
                className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
              >
                {card.icon}
              </div>
              <div className="min-w-0">
                <div className="font-sans font-bold text-base leading-snug">
                  {card.title}
                </div>
                <div
                  style={{ color: palette.textSecondary }}
                  className="text-xs mt-0.5 font-mono-tabular truncate"
                >
                  {card.subtitle}
                </div>
              </div>
            </div>

            <ChevronRight
              style={{ color: palette.textSecondary }}
              className="w-4 h-4 shrink-0"
            />
          </button>
        ))}
      </section>

      {/* UNO Öğren Card */}
      <button
        type="button"
        onClick={onOpenLearn}
        style={{
          backgroundColor: palette.surfaceBg,
          borderColor: palette.border,
        }}
        className="w-full text-left rounded-2xl border px-5 py-4 flex items-center justify-between gap-4 mb-8 cursor-pointer transition-transform duration-150 hover:-translate-y-0.5"
      >
        <div className="flex items-center gap-4 min-w-0">
          <div
            style={{
              backgroundColor: palette.surfaceSubtleBg,
              color: palette.iconAccent,
            }}
            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
          >
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-sans font-bold text-base leading-snug">
              UNO Öğren
            </div>
            <div
              style={{ color: palette.textSecondary }}
              className="text-xs mt-0.5 font-mono-tabular truncate"
            >
              6 adım · Uygulamalı ve sade başlangıç rehberi
            </div>
          </div>
        </div>

        <ChevronRight
          style={{ color: palette.textSecondary }}
          className="w-4 h-4 shrink-0"
        />
      </button>

      {/* Quiet Bottom Utility Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleShare}
          style={{
            backgroundColor: palette.surfaceBg,
            borderColor: palette.border,
            color: palette.textPrimary,
          }}
          className="px-4 py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer hover:opacity-85 whitespace-nowrap"
        >
          {copiedLink ? (
            <Check style={{ color: palette.iconAccent }} className="w-3.5 h-3.5" />
          ) : (
            <Share2 style={{ color: palette.iconAccent }} className="w-3.5 h-3.5" />
          )}
          <span>{copiedLink ? 'Bağlantı Kopyalandı' : 'Paylaş'}</span>
        </button>

        <button
          type="button"
          onClick={handleRefresh}
          style={{
            backgroundColor: palette.surfaceBg,
            borderColor: palette.border,
            color: palette.textPrimary,
          }}
          className="px-4 py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer hover:opacity-85 whitespace-nowrap"
        >
          <RefreshCw style={{ color: palette.iconAccent }} className="w-3.5 h-3.5" />
          <span>Uygulamayı Yenile</span>
        </button>

        <button
          type="button"
          onClick={() => setIsOtherGamesOpen(true)}
          style={{
            backgroundColor: palette.surfaceBg,
            borderColor: palette.border,
            color: palette.textPrimary,
          }}
          className="px-4 py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer hover:opacity-85 whitespace-nowrap"
        >
          <Gamepad2 style={{ color: palette.iconAccent }} className="w-3.5 h-3.5" />
          <span>Diğer Oyunlar</span>
        </button>
      </div>

      {isOtherGamesOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="other-games-modal-title"
        >
          <div
            style={{
              backgroundColor: palette.surfaceBg,
              borderColor: palette.border,
              color: palette.textPrimary,
            }}
            className="w-full max-w-md rounded-2xl border p-6 shadow-xl max-h-[85vh] flex flex-col"
          >
            <div className="flex items-center justify-between gap-4 mb-5 shrink-0">
              <h2 id="other-games-modal-title" className="font-display text-xl font-bold">
                Diğer Oyunlar
              </h2>
              <button
                type="button"
                onClick={() => setIsOtherGamesOpen(false)}
                aria-label="Kapat"
                style={{ color: palette.textSecondary }}
                className="p-2 rounded-lg hover:opacity-75 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto pr-0.5">
              {OTHER_GAMES.map((game) => (
                <div
                  key={game.id}
                  style={{
                    backgroundColor: palette.canvasBg,
                    borderColor: palette.border,
                  }}
                  className="rounded-2xl border p-5 space-y-5"
                >
                  <div className="flex items-start gap-4">
                    <div
                      style={{
                        backgroundColor: palette.surfaceSubtleBg,
                        borderColor: palette.border,
                        color: palette.iconAccent,
                      }}
                      className="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0"
                    >
                      {game.icon === 'ship' ? (
                        <Ship className="w-5 h-5" />
                      ) : (
                        <Crown className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="font-sans font-bold text-base">{game.title}</div>
                      <p
                        style={{ color: palette.textSecondary }}
                        className="text-xs leading-relaxed mt-1"
                      >
                        {game.description}
                      </p>
                    </div>
                  </div>

                  <a
                    href={game.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      backgroundColor: palette.accentBg,
                      color: palette.accentText,
                    }}
                    className="w-full py-3 px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-90 transition-opacity"
                  >
                    <span>{game.ctaLabel}</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
