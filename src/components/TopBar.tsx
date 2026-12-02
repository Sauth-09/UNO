import React from 'react';
import {
  ArrowLeft,
  Download,
  Gamepad2,
  Home,
  User,
  Users,
} from 'lucide-react';
import { UnoPalette } from '../palettes';
import { usePWAInstall } from '../hooks/usePWAInstall';

export type NavTab = 'home' | 'games' | 'friends' | 'profile' | 'settings';

interface TopBarProps {
  palette: UnoPalette;
  activeTab: NavTab;
  inActiveSession: boolean;
  activeGamesCount: number;
  onSelectTab: (tab: NavTab) => void;
  onBackFromSession: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  palette,
  activeTab,
  inActiveSession,
  activeGamesCount,
  onSelectTab,
  onBackFromSession,
}) => {
  const { showAndroidInstall, promptInstall } = usePWAInstall();

  const navItems: { id: NavTab; label: string }[] = [
    { id: 'home', label: 'Ana Sayfa' },
    { id: 'games', label: activeGamesCount > 0 ? `Oyunlarım (${activeGamesCount})` : 'Oyunlarım' },
    { id: 'friends', label: 'Arkadaşlar' },
    { id: 'profile', label: 'Profilim' },
    { id: 'settings', label: 'Ayarlar' },
  ];

  const mobileBottomItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Ana Sayfa', icon: <Home className="w-5 h-5" /> },
    { id: 'games', label: 'Oyunlarım', icon: <Gamepad2 className="w-5 h-5" /> },
    { id: 'friends', label: 'Arkadaşlar', icon: <Users className="w-5 h-5" /> },
    { id: 'profile', label: 'Profilim', icon: <User className="w-5 h-5" /> },
  ];

  return (
    <>
      <header
        style={{
          backgroundColor: palette.canvasBg,
          borderColor: palette.border,
          color: palette.textPrimary,
        }}
        className="border-b px-4 sm:px-10 pb-3.5 pt-[max(0.875rem,env(safe-area-inset-top))] sticky top-0 z-30"
      >
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark (with back arrow on active mobile game/lesson) */}
          <div className="flex items-center gap-2.5 shrink-0">
            {inActiveSession && (
              <button
                type="button"
                onClick={onBackFromSession}
                aria-label="Ana sayfaya dön"
                style={{ color: palette.textPrimary }}
                className="p-1 -ml-1 rounded-lg cursor-pointer hover:opacity-75 md:hidden"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              className="font-display text-2xl font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 rounded"
            >
              UNO
            </button>
          </div>

          {/* Zone 2: Desktop single-line text nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => {
              const active = !inActiveSession && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  style={{
                    color: active ? palette.iconAccent : palette.textSecondary,
                  }}
                  className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:opacity-100 tabular-nums ${
                    active ? 'font-semibold' : 'hover:underline underline-offset-4'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Android-only PWA install button (hidden once installed or on other platforms) */}
          {showAndroidInstall ? (
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => void promptInstall()}
                style={{
                  backgroundColor: palette.isDark ? 'rgba(250, 204, 21, 0.12)' : palette.surfaceSubtleBg,
                  borderColor: palette.iconAccent,
                  color: palette.iconAccent,
                }}
                className="h-9 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-85 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Uygulama Yükle</span>
              </button>
            </div>
          ) : (
            <div className="hidden md:block w-8 shrink-0" aria-hidden="true" />
          )}
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobil menü"
        style={{
          backgroundColor: palette.surfaceBg,
          borderColor: palette.border,
        }}
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t grid grid-cols-4 min-h-16 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] px-2"
      >
        {mobileBottomItems.map((item) => {
          const active = !inActiveSession && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              style={{
                color: active ? palette.iconAccent : palette.textSecondary,
              }}
              className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium whitespace-nowrap cursor-pointer"
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
