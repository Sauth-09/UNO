import { ActiveColor, PaletteId } from './types/uno';

export interface ColorToken {
  bg: string;
  border: string;
  textOnCard: string;
  badgeBg: string;
  badgeText: string;
  label: string;
  symbol: string;
}

export interface UnoPalette {
  id: PaletteId;
  name: string;
  subtitle: string;
  isDark: boolean;
  canvasBg: string;
  surfaceBg: string;
  surfaceSubtleBg: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  accentBg: string;
  accentText: string;
  iconAccent: string;
  cardBackBg: string;
  cardBackAccent: string;
  wildBg: string;
  colors: Record<ActiveColor, ColorToken>;
}

export const PALETTES: Record<PaletteId, UnoPalette> = {
  'chess-dark': {
    id: 'chess-dark',
    name: 'Koyu Arduvaz & Altın',
    subtitle: 'Satranç temasından esinlenen düşük parlaklıklı gece paleti',
    isDark: true,
    canvasBg: '#101520',
    surfaceBg: '#171E2C',
    surfaceSubtleBg: '#202838',
    border: '#273145',
    textPrimary: '#F1F5F9',
    textSecondary: '#94A3B8',
    accentBg: '#FACC15',
    accentText: '#111622',
    iconAccent: '#FACC15',
    cardBackBg: '#1E2738',
    cardBackAccent: '#E2C044',
    wildBg: '#232C3E',
    colors: {
      red: {
        bg: '#B84747',
        border: '#8E3232',
        textOnCard: '#FFFDF9',
        badgeBg: '#381E24',
        badgeText: '#F4A6A6',
        label: 'Kırmızı',
        symbol: '▲',
      },
      blue: {
        bg: '#386A9C',
        border: '#274E76',
        textOnCard: '#F8FBFF',
        badgeBg: '#1B2D42',
        badgeText: '#96C3F0',
        label: 'Mavi',
        symbol: '●',
      },
      green: {
        bg: '#337D5C',
        border: '#235B42',
        textOnCard: '#F7FCF9',
        badgeBg: '#19352A',
        badgeText: '#92DAB6',
        label: 'Yeşil',
        symbol: '■',
      },
      yellow: {
        bg: '#C89226',
        border: '#9C6F17',
        textOnCard: '#171207',
        badgeBg: '#362B14',
        badgeText: '#F2CC79',
        label: 'Sarı',
        symbol: '◆',
      },
    },
  },
  'matte-light': {
    id: 'matte-light',
    name: 'Mat Klasik (Gündüz)',
    subtitle: 'Sıcak kağıt zemini ve göz yormayan mat pigmentler',
    isDark: false,
    canvasBg: '#F4F3EF',
    surfaceBg: '#FCFBF8',
    surfaceSubtleBg: '#EAE8E1',
    border: '#DDD9CE',
    textPrimary: '#1E232A',
    textSecondary: '#5A616C',
    accentBg: '#1E232A',
    accentText: '#FCFBF8',
    iconAccent: '#9A6B13',
    cardBackBg: '#242933',
    cardBackAccent: '#D8CFC0',
    wildBg: '#272C36',
    colors: {
      red: {
        bg: '#C24646',
        border: '#9C3232',
        textOnCard: '#FFFDF9',
        badgeBg: '#F8E7E7',
        badgeText: '#8E2A2A',
        label: 'Kırmızı',
        symbol: '▲',
      },
      blue: {
        bg: '#326295',
        border: '#234972',
        textOnCard: '#FFFDF9',
        badgeBg: '#E6EFF8',
        badgeText: '#20456B',
        label: 'Mavi',
        symbol: '●',
      },
      green: {
        bg: '#2E7D5B',
        border: '#205D42',
        textOnCard: '#FFFDF9',
        badgeBg: '#E4F3EC',
        badgeText: '#1D583E',
        label: 'Yeşil',
        symbol: '■',
      },
      yellow: {
        bg: '#C28A21',
        border: '#9A6B13',
        textOnCard: '#1F1B12',
        badgeBg: '#F8F0DC',
        badgeText: '#75500A',
        label: 'Sarı',
        symbol: '◆',
      },
    },
  },
  'colorblind-okabe': {
    id: 'colorblind-okabe',
    name: 'Renk Körlüğü Dostu',
    subtitle: 'Okabe-Ito renk ayrımı + net geometrik kart sembolleri',
    isDark: false,
    canvasBg: '#F5F6F8',
    surfaceBg: '#FFFFFF',
    surfaceSubtleBg: '#EBEEF2',
    border: '#D5DCE4',
    textPrimary: '#161C24',
    textSecondary: '#515D6E',
    accentBg: '#161C24',
    accentText: '#FFFFFF',
    iconAccent: '#0072B2',
    cardBackBg: '#1F2937',
    cardBackAccent: '#CBD5E1',
    wildBg: '#1F2937',
    colors: {
      red: {
        bg: '#D55E00',
        border: '#A04500',
        textOnCard: '#FFFFFF',
        badgeBg: '#FCEBE0',
        badgeText: '#913E00',
        label: 'Kırmızı (Turuncu)',
        symbol: '▲',
      },
      blue: {
        bg: '#0072B2',
        border: '#005180',
        textOnCard: '#FFFFFF',
        badgeBg: '#E0F1FB',
        badgeText: '#004E7C',
        label: 'Mavi',
        symbol: '●',
      },
      green: {
        bg: '#009E73',
        border: '#007353',
        textOnCard: '#FFFFFF',
        badgeBg: '#DEF5EE',
        badgeText: '#00684B',
        label: 'Yeşil',
        symbol: '■',
      },
      yellow: {
        bg: '#E69F00',
        border: '#AD7700',
        textOnCard: '#161206',
        badgeBg: '#FDF2D6',
        badgeText: '#7A5300',
        label: 'Sarı',
        symbol: '◆',
      },
    },
  },
  'high-contrast': {
    id: 'high-contrast',
    name: 'Yüksek Netlik',
    subtitle: 'Maksimum kontrast, kalın çerçeveler ve koyu zemin',
    isDark: true,
    canvasBg: '#0B0D11',
    surfaceBg: '#141820',
    surfaceSubtleBg: '#1D232E',
    border: '#3B4559',
    textPrimary: '#F8FAFC',
    textSecondary: '#CBD5E1',
    accentBg: '#F8FAFC',
    accentText: '#0B0D11',
    iconAccent: '#F8FAFC',
    cardBackBg: '#1E2430',
    cardBackAccent: '#F1F5F9',
    wildBg: '#181E29',
    colors: {
      red: {
        bg: '#C83737',
        border: '#F8B4B4',
        textOnCard: '#FFFFFF',
        badgeBg: '#421616',
        badgeText: '#FECACA',
        label: 'Kırmızı',
        symbol: '▲',
      },
      blue: {
        bg: '#1D6FA5',
        border: '#93C5FD',
        textOnCard: '#FFFFFF',
        badgeBg: '#132D46',
        badgeText: '#BFDBFE',
        label: 'Mavi',
        symbol: '●',
      },
      green: {
        bg: '#1E8255',
        border: '#86EFAC',
        textOnCard: '#FFFFFF',
        badgeBg: '#113525',
        badgeText: '#BBF7D0',
        label: 'Yeşil',
        symbol: '■',
      },
      yellow: {
        bg: '#DDA014',
        border: '#FEF08A',
        textOnCard: '#0B0D11',
        badgeBg: '#3D2E0A',
        badgeText: '#FEF08A',
        label: 'Sarı',
        symbol: '◆',
      },
    },
  },
};
