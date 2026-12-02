import React from 'react';
import { Ban, Plus, Repeat } from 'lucide-react';
import { UnoPalette } from '../palettes';
import { UnoCard } from '../types/uno';

interface UnoCardViewProps {
  card?: UnoCard;
  faceDown?: boolean;
  palette: UnoPalette;
  showSymbols: boolean;
  playable?: boolean;
  dimmed?: boolean;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  ariaLabel?: string;
}

export const UnoCardView: React.FC<UnoCardViewProps> = ({
  card,
  faceDown = false,
  palette,
  showSymbols,
  playable = false,
  dimmed = false,
  size = 'md',
  onClick,
  ariaLabel,
}) => {
  const sizeClasses = {
    sm: 'w-14 h-20 rounded-lg',
    md: 'w-20 h-28 sm:w-22 sm:h-32 rounded-xl',
    lg: 'w-24 h-36 sm:w-28 sm:h-40 rounded-2xl',
  }[size];

  const centerTextSize = {
    sm: 'text-xl',
    md: 'text-3xl',
    lg: 'text-4xl',
  }[size];

  const cornerTextSize = {
    sm: 'text-[10px]',
    md: 'text-xs',
    lg: 'text-sm',
  }[size];

  if (faceDown || !card) {
    const Wrapper = onClick ? 'button' : 'div';
    return (
      <Wrapper
        type={onClick ? 'button' : undefined}
        onClick={onClick}
        aria-label={ariaLabel ?? 'Kapalı UNO kartı'}
        style={{
          backgroundColor: palette.cardBackBg,
          borderColor: palette.border,
          color: palette.cardBackAccent,
        }}
        className={`${sizeClasses} relative select-none border-2 flex items-center justify-center shadow-sm transition-transform duration-150 ${
          onClick
            ? 'cursor-pointer hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2'
            : ''
        }`}
      >
        <div
          style={{ borderColor: palette.cardBackAccent }}
          className="w-[74%] h-[78%] rounded-lg border border-dashed opacity-70 flex items-center justify-center"
        >
          <span className="font-display font-bold tracking-wider text-xs sm:text-sm">UNO</span>
        </div>
      </Wrapper>
    );
  }

  const isWild = card.color === 'wild';
  const colorToken = card.color === 'wild' ? null : palette.colors[card.color];
  const bg = isWild ? palette.wildBg : colorToken!.bg;
  const border = isWild ? palette.border : colorToken!.border;
  const textColor = isWild ? '#F8FAFC' : colorToken!.textOnCard;
  const symbol = isWild ? '✦' : colorToken!.symbol;

  const cornerLabel = (() => {
    switch (card.value) {
      case 'skip':
        return 'Ø';
      case 'reverse':
        return '⇄';
      case 'draw2':
        return '+2';
      case 'wild':
        return 'R';
      case 'wild4':
        return '+4';
      default:
        return card.value;
    }
  })();

  const renderCenterGlyph = () => {
    if (card.value === 'skip') {
      return <Ban className={size === 'sm' ? 'w-6 h-6' : size === 'md' ? 'w-8 h-8' : 'w-10 h-10'} strokeWidth={2.5} />;
    }
    if (card.value === 'reverse') {
      return <Repeat className={size === 'sm' ? 'w-6 h-6' : size === 'md' ? 'w-8 h-8' : 'w-10 h-10'} strokeWidth={2.5} />;
    }
    if (card.value === 'draw2') {
      return (
        <span className={`font-extrabold tracking-tight ${centerTextSize}`}>
          +2
        </span>
      );
    }
    if (card.value === 'wild' || card.value === 'wild4') {
      return (
        <div className="flex flex-col items-center gap-1">
          <div className="grid grid-cols-2 gap-0.5 w-7 h-7 sm:w-8 sm:h-8 rounded-md overflow-hidden border border-white/25">
            <span style={{ backgroundColor: palette.colors.red.bg }} />
            <span style={{ backgroundColor: palette.colors.blue.bg }} />
            <span style={{ backgroundColor: palette.colors.yellow.bg }} />
            <span style={{ backgroundColor: palette.colors.green.bg }} />
          </div>
          {card.value === 'wild4' && (
            <span className="font-extrabold text-sm sm:text-base leading-none flex items-center">
              <Plus className="w-3.5 h-3.5 -mr-0.5" strokeWidth={3} />4
            </span>
          )}
        </div>
      );
    }
    return (
      <span className={`font-extrabold tabular-nums ${centerTextSize}`}>
        {card.value}
      </span>
    );
  };

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      disabled={onClick ? dimmed : undefined}
      aria-label={ariaLabel ?? `${isWild ? 'Renk Seç' : colorToken!.label} ${cornerLabel}`}
      style={{
        backgroundColor: bg,
        borderColor: playable ? palette.textPrimary : border,
        color: textColor,
      }}
      className={`${sizeClasses} relative select-none border-2 flex flex-col justify-between p-1.5 sm:p-2 shadow-sm transition-transform transition-opacity duration-150 ${
        playable
          ? 'cursor-pointer -translate-y-1.5 hover:-translate-y-3 shadow-md ring-2 ring-offset-1 ring-current focus-visible:outline-2 focus-visible:outline-offset-2'
          : ''
      } ${dimmed ? 'opacity-45 cursor-not-allowed' : ''}`}
    >
      {/* Top-Left Corner */}
      <div className={`flex items-center gap-0.5 leading-none font-bold ${cornerTextSize}`}>
        <span>{cornerLabel}</span>
        {showSymbols && !isWild && <span aria-hidden="true" className="text-[0.85em] opacity-90">{symbol}</span>}
      </div>

      {/* Center Emblem */}
      <div className="flex items-center justify-center flex-1">
        {renderCenterGlyph()}
      </div>

      {/* Bottom-Right Corner */}
      <div
        className={`flex items-center justify-end gap-0.5 leading-none font-bold rotate-180 ${cornerTextSize}`}
      >
        <span>{cornerLabel}</span>
        {showSymbols && !isWild && <span aria-hidden="true" className="text-[0.85em] opacity-90">{symbol}</span>}
      </div>
    </Wrapper>
  );
};
