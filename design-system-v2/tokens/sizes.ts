/**
 * Design System V2 - Size Tokens
 *
 * Shared sizing primitives for touch targets, avatars, illustrations, and
 * component size contracts.
 */

import { spacing } from './space';

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

const DEFAULT_VIEWPORT_WIDTH = 375;
const DEFAULT_VIEWPORT_HEIGHT = 812;
const MODAL_MIN_WIDTH = 280;
const MODAL_MAX_WIDTH = 400;
const MODAL_MAX_HEIGHT_RATIO = 0.85;
const DRAWER_MAX_WIDTH = 320;
const DRAWER_MAX_WIDTH_LARGE = 400;

export const getModalMaxWidth = (viewportWidth: number = DEFAULT_VIEWPORT_WIDTH): number =>
  clamp(viewportWidth - spacing[6] * 2, MODAL_MIN_WIDTH, MODAL_MAX_WIDTH);

export const getModalMaxHeight = (viewportHeight: number = DEFAULT_VIEWPORT_HEIGHT): number =>
  Math.round(viewportHeight * MODAL_MAX_HEIGHT_RATIO);

export const getDrawerWidth = (viewportWidth: number = DEFAULT_VIEWPORT_WIDTH): number =>
  Math.min(viewportWidth * 0.82, DRAWER_MAX_WIDTH);

export const getDrawerWidthLarge = (viewportWidth: number = DEFAULT_VIEWPORT_WIDTH): number =>
  Math.min(viewportWidth * 0.82, DRAWER_MAX_WIDTH_LARGE);

const touchTargetScale = {
  minimum: 44,
  compact: 40,
  comfortable: 48,
  spacious: 56,
  immersive: 64,
} as const;

export const touchTargets = {
  minimum: touchTargetScale.minimum,
  compact: touchTargetScale.compact,
  comfortable: touchTargetScale.comfortable,
  spacious: touchTargetScale.spacious,
  immersive: touchTargetScale.immersive,
} as const;

export const illustrationSizes = {
  xs: 48,
  sm: 64,
  md: 80,
  lg: 96,
  xl: 120,
  '2xl': 160,
  hero: 200,
} as const;

export const avatarSizes = {
  '2xs': { size: 20, fontSize: 8, iconSize: 10 },
  xs: { size: 24, fontSize: 10, iconSize: 12 },
  sm: { size: 32, fontSize: 12, iconSize: 14 },
  md: { size: 40, fontSize: 14, iconSize: 18 },
  lg: { size: 48, fontSize: 16, iconSize: 22 },
  xl: { size: 64, fontSize: 22, iconSize: 28 },
  '2xl': { size: 80, fontSize: 28, iconSize: 36 },
  '3xl': { size: 96, fontSize: 34, iconSize: 44 },
  '4xl': { size: 128, fontSize: 48, iconSize: 56 },
} as const;

export const navigationSizes = {
  headerHeight: 56,
  headerHeightLarge: 64,
  headerHeightCompact: 48,
  tabBarHeight: 60,
  tabBarHeightCompact: 52,
  bottomNavHeight: 64,
} as const;

export const controlSizes = {
  inputHeight: {
    sm: 36,
    md: 44,
    lg: 52,
  },
  buttonHeight: {
    xs: 28,
    sm: 36,
    md: 44,
    lg: 52,
    xl: 60,
  },
  controlButton: {
    sm: 48,
    md: 64,
    lg: 80,
    xl: 96,
  },
  fab: {
    size: 56,
    sizeMini: 40,
    sizeLarge: 64,
    iconSize: 24,
  },
  chip: {
    height: 32,
    heightSm: 24,
    heightLg: 40,
  },
  badge: {
    size: 20,
    sizeSm: 16,
    sizeLg: 24,
    dot: 8,
  },
} as const;

export const containerSizes = {
  maxWidth: {
    xs: 320,
    sm: 480,
    md: 640,
    lg: 768,
    xl: 1024,
    '2xl': 1280,
    full: '100%' as const,
  },
  card: {
    minHeight: 80,
    aspectRatio: {
      square: 1,
      landscape: 16 / 9,
      portrait: 3 / 4,
      wide: 21 / 9,
    },
  },
  modal: {
    minWidth: MODAL_MIN_WIDTH,
    get maxWidth(): number {
      return getModalMaxWidth();
    },
    get maxHeight(): number {
      return getModalMaxHeight();
    },
  },
  sheet: {
    handleWidth: 36,
    handleHeight: 4,
    handleGap: 12,
    snapPoints: {
      collapsed: 0.25,
      half: 0.5,
      expanded: 0.9,
    },
  },
  drawer: {
    get width(): number {
      return getDrawerWidth();
    },
    get widthLarge(): number {
      return getDrawerWidthLarge();
    },
  },
} as const;

export const progressSizes = {
  timerRing: {
    sm: 160,
    md: 220,
    lg: 280,
    xl: 340,
  },
  progressRingStroke: {
    thin: 4,
    sm: 6,
    md: 10,
    lg: 14,
    xl: 18,
  },
  circularProgress: {
    xs: 32,
    sm: 40,
    md: 56,
    lg: 72,
    xl: 96,
  },
} as const;

export const featureSizes = {
  timeline: {
    hourHeight: 48,
    hourHeightCompact: 36,
    timeColumnWidth: 48,
    eventMinHeight: 32,
    gutterWidth: 8,
  },
  summaryCard: {
    minWidth: 140,
    iconSize: {
      sm: 32,
      md: 40,
      lg: 48,
    },
  },
  quickAction: {
    sm: 56,
    md: 72,
    lg: 88,
    iconSize: {
      sm: 24,
      md: 32,
      lg: 40,
    },
  },
  stats: {
    heroCard: {
      width: 160,
      height: 100,
    },
    statCard: {
      minWidth: 100,
      minHeight: 80,
    },
    chartBar: {
      width: 32,
      widthSm: 24,
      maxHeight: 100,
    },
    progressRing: {
      size: 64,
      sizeLg: 80,
      strokeWidth: 6,
    },
    categoryDot: 12,
    rankBadge: 28,
    trendIcon: 16,
  },
} as const;

export const feedbackSizes = {
  emptyState: {
    iconContainer: 96,
    iconSize: 48,
    maxDescriptionWidth: 300,
  },
  skeletonLine: {
    height: 16,
  },
  divider: {
    thickness: 1,
    thicknessBold: 2,
  },
  skeleton: {
    shimmerWidth: 100,
    borderRadius: 8,
  },
} as const;

export const componentSizes = {
  ...navigationSizes,
  ...controlSizes,
  ...containerSizes,
  ...progressSizes,
  ...featureSizes,
  ...feedbackSizes,
} as const;

export type AvatarSizeKey = keyof typeof avatarSizes;
export type TouchTargetKey = keyof typeof touchTargets;

export default {
  touchTargets,
  illustrationSizes,
  avatarSizes,
  navigationSizes,
  controlSizes,
  containerSizes,
  progressSizes,
  featureSizes,
  feedbackSizes,
  componentSizes,
  getModalMaxWidth,
  getModalMaxHeight,
  getDrawerWidth,
  getDrawerWidthLarge,
};
