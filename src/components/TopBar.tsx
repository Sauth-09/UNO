import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Gamepad2,
  Home,
  Maximize2,
  Minimize2,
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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const { showAndroidInstall, promptInstall } = usePWAInstall();

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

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
        className="border-b px-4 sm:px-10 py-3.5 sticky top-0 z-30"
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

          {/* Zone 3: Android-only PWA install button (when not installed) + Fullscreen toggle */}
          <div className="flex items-center gap-2 shrink-0">
            {showAndroidInstall && (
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
            )}

            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran'}
              style={{
                backgroundColor: palette.surfaceBg,
                borderColor: palette.border,
                color: palette.iconAccent,
              }}
              className="w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-opacity hover:opacity-85 whitespace-nowrap shrink-0"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar matching Satranç */}
      <nav
        aria-label="Mobil menü"
        style={{
          backgroundColor: palette.surfaceBg,
          borderColor: palette.border,
        }}
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t grid grid-cols-4 h-16 px-2"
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
