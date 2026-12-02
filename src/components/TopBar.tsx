import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { UnoPalette } from '../palettes';

export type NavTab = 'home' | 'games' | 'friends' | 'profile' | 'settings';

interface TopBarProps {
  palette: UnoPalette;
  activeTab: NavTab;
  activeGamesCount: number;
  onSelectTab: (tab: NavTab) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  palette,
  activeTab,
  activeGamesCount,
  onSelectTab,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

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

  return (
    <header
      style={{
        backgroundColor: palette.canvasBg,
        borderColor: palette.border,
        color: palette.textPrimary,
      }}
      className="border-b px-4 sm:px-10 py-3.5"
    >
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="font-display text-2xl font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 rounded"
        >
          UNO
        </button>

        {/* Zone 2: 5 clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {navItems.map((item) => {
            const active = activeTab === item.id;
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

        {/* Zone 3: 1 primary action (Fullscreen toggle matching Satranç) */}
        <div className="flex items-center shrink-0">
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

      {/* Mobile Nav Strip */}
      <nav className="md:hidden flex items-center justify-between gap-2 mt-3 pt-2.5 border-t overflow-x-auto" style={{ borderColor: palette.border }}>
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              style={{
                color: active ? palette.iconAccent : palette.textSecondary,
              }}
              className="text-xs font-medium whitespace-nowrap shrink-0 py-1 px-1.5 cursor-pointer tabular-nums"
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
