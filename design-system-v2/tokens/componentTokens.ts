/**
 * Design System V2 - Component Tokens
 *
 * Component-level semantic tokens built on top of the canonical primitives.
 * This file should describe reusable UI intent, not introduce a second set of
 * disconnected hardcoded dimensions.
 *
 * @version 3.0.0
 * @updated 2026-03-07
 */

import { durations } from './animations';
import { borderWidth, semanticBorderWidth } from './borders';
import { iconRoleSize, iconSize } from './iconography';
import { layoutMetrics } from './layout';
import { opacity, semanticOpacity } from './opacity';
import { borderRadius } from './radii';
import { containerSizes, controlSizes, touchTargets } from './sizes';
import { semanticSpacing, spacing } from './space';
import { fontSizeScale } from './typography';
import { semanticZIndex, zIndex } from './zIndex';

type IconTokenName = '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const getIconToken = (name: IconTokenName, fallback: number) => iconSize?.[name] ?? fallback;

export const componentTokens = {
  screen: {
    compactHorizontalPadding: spacing[3],
    horizontalPadding: semanticSpacing.screenPaddingX,
    largeHorizontalPadding: spacing[6],
    verticalGap: spacing[3],
    sectionGap: spacing[5],
    stickyHeaderGap: spacing[4],
    bottomContentPaddingHorizontal: spacing[4],
    bottomContentPaddingTop: spacing[3],
    bottomContentPaddingBottom: spacing[3],
    bottomChromeContentClearance: spacing[12],
    bottomChromeCompactResetOffset: spacing[3],
    bottomChromeCompactScrollDelta: spacing[2],
    stickyFooterPadding: spacing[3],
    fabBottomOffset: layoutMetrics.bottom.fabAboveBottomSlotOffset,
    headerLayer: semanticZIndex.header,
    overlayLayer: semanticZIndex.pageLoader,
    edgeFadeLayer: zIndex.elevated,
    home: {
      contentPaddingX: spacing[4],
      widthFloor: spacing[0],
      gridColumns: {
        mobile: 2,
        tablet: 3,
        large: 4,
      },
      quickActionColumns: 2,
      columnGapCountOffset: 1,
      smartFeatureLimit: 4,
      quickActionLimit: 4,
      spaceLimit: 3,
    },
    customRefreshTopOffset: 60,
    loadingContainerRadius: borderRadius.xl,
    stateIconSize: spacing[24],
    stateActionMinWidth: 140,
    stateMessageMaxWidth: 280,
    bottomContentDividerHeight: borderWidth.hairline,
  },

  form: {
    fieldGap: spacing[3],
    sectionGap: spacing[5],
    helperGap: semanticSpacing.helperGap,
    inputMinHeight: controlSizes.inputHeight.md,
    buttonRowGap: semanticSpacing.buttonGap,
  },

  input: {
    height: controlSizes.inputHeight.md,
    paddingHorizontal: semanticSpacing.inputPaddingX,
    paddingVertical: semanticSpacing.inputPaddingY,
    radius: borderRadius.input,
    borderWidth: semanticBorderWidth.input,
    focusBorderWidth: semanticBorderWidth.focus,
    iconSize: iconRoleSize?.button ?? getIconToken('lg', 20),
    iconGap: semanticSpacing.iconGap,
    sizes: {
      xs: {
        height: controlSizes.inputHeight.sm,
        paddingHorizontal: spacing[2.5],
        fontSize: fontSizeScale.xs,
        iconSize: getIconToken('2xs', 10),
        labelFontSize: fontSizeScale['2xs'],
        radius: borderRadius.sm,
        minLines: 1,
      },
      sm: {
        height: touchTargets.compact,
        paddingHorizontal: spacing[3],
        fontSize: fontSizeScale.sm,
        iconSize: getIconToken('xs', 12),
        labelFontSize: fontSizeScale.xs,
        radius: borderRadius.md,
        minLines: 1,
      },
      md: {
        height: touchTargets.comfortable,
        paddingHorizontal: spacing[4],
        fontSize: fontSizeScale.base,
        iconSize: getIconToken('sm', 14),
        labelFontSize: fontSizeScale.sm,
        radius: borderRadius.lg,
        minLines: 1,
      },
      lg: {
        height: touchTargets.spacious,
        paddingHorizontal: spacing[5],
        fontSize: fontSizeScale.md,
        iconSize: getIconToken('md', 16),
        labelFontSize: fontSizeScale.base,
        radius: borderRadius.xl,
        minLines: 2,
      },
      xl: {
        height: touchTargets.immersive,
        paddingHorizontal: spacing[6],
        fontSize: fontSizeScale.lg,
        iconSize: getIconToken('lg', 20),
        labelFontSize: fontSizeScale.md,
        radius: borderRadius['2xl'],
        minLines: 2,
      },
    },
  },

  list: {
    rowMinHeight: touchTargets.minimum,
    rowVerticalPadding: spacing[3],
    rowHorizontalPadding: semanticSpacing.listItemPadding,
    filterGap: spacing[2],
    stickyFilterPadding: spacing[3],
    separatorHeight: borderWidth.hairline,
    animationBaseDelay: durations.instant,
    animationStaggerDelay: durations.instant,
    animationDuration: durations.normal,
    animationEnterOffsetY: spacing[5],
  },

  text: {
    copyMinTouchTarget: touchTargets.minimum,
    actionHitSlop: spacing[2],
    highlightRadius: borderRadius.sm,
    highlightPaddingHorizontal: spacing[1],
    codeRadius: borderRadius.sm,
    codePaddingHorizontal: spacing[1],
    codePaddingVertical: spacing[0.5],
  },

  card: {
    contentPadding: semanticSpacing.cardPadding,
    compactPadding: spacing[3],
    largePadding: semanticSpacing.cardPaddingLg,
    radius: borderRadius.card,
    radiusLarge: borderRadius.cardLg,
    borderWidth: semanticBorderWidth.default,
    layoutMinHeight: {
      default: {
        compact: touchTargets.minimum,
        comfortable: touchTargets.comfortable,
        spacious: touchTargets.spacious,
      },
      feature: {
        compact: spacing[28] + spacing[1],
        comfortable: spacing[32] + spacing[1],
        spacious: spacing[36] + spacing[1],
      },
      stat: {
        compact: spacing[24],
        comfortable: spacing[28],
        spacious: spacing[32],
      },
      hero: {
        compact: spacing[40] - spacing[1],
        comfortable: spacing[44],
        spacious: spacing[48] + spacing[1],
      },
    },
    layoutRadiusOffset: {
      default: spacing[0],
      feature: spacing[1],
      stat: spacing[0.5],
      hero: spacing[1.5],
    },
  },

  modal: {
    padding: semanticSpacing.sheetPadding,
    headerPadding: semanticSpacing.cardPadding,
    footerGap: spacing[2],
    radius: borderRadius.modal,
    contentRadius: borderRadius.xl,
    dividerHeight: borderWidth.hairline,
    handleWidth: containerSizes.sheet.handleWidth,
    handleHeight: containerSizes.sheet.handleHeight,
    handleRadius: borderRadius.full,
    handleMarginTop: spacing[2],
    maxWidth: containerSizes.modal.maxWidth,
    backdropOpacity: semanticOpacity.backdrop,
  },

  tab: {
    height: touchTargets.comfortable,
    indicatorHeight: borderWidth.medium,
    paddingHorizontal: spacing[4],
    labelGap: spacing[2],
    iconSize: getIconToken('lg', 20),
    iconSizeActive: getIconToken('xl', 24),
    sizes: {
      xs: {
        height: 32,
        fontSize: 11,
        iconSize: getIconToken('xs', 12),
        paddingHorizontal: spacing[2],
        paddingVertical: spacing[1],
        indicatorHeight: borderWidth.medium,
        badgeSize: 12,
        radius: borderRadius.sm,
      },
      sm: {
        height: 36,
        fontSize: fontSizeScale.xs,
        iconSize: getIconToken('sm', 14),
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[2],
        indicatorHeight: borderWidth.medium,
        badgeSize: 14,
        radius: borderRadius.sm,
      },
      md: {
        height: 44,
        fontSize: fontSizeScale.sm,
        iconSize: getIconToken('md', 16),
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[2.5],
        indicatorHeight: borderWidth.medium,
        badgeSize: 16,
        radius: borderRadius.md,
      },
      lg: {
        height: 52,
        fontSize: fontSizeScale.base,
        iconSize: getIconToken('lg', 20),
        paddingHorizontal: spacing[5],
        paddingVertical: spacing[3],
        indicatorHeight: 3,
        badgeSize: 18,
        radius: borderRadius.md,
      },
      xl: {
        height: 60,
        fontSize: fontSizeScale.md,
        iconSize: getIconToken('xl', 24),
        paddingHorizontal: spacing[6],
        paddingVertical: spacing[3.5],
        indicatorHeight: 4,
        badgeSize: 20,
        radius: borderRadius.lg,
      },
    },
  },

  chip: {
    height: controlSizes.chip.height,
    heightLarge: controlSizes.chip.heightLg,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    radius: borderRadius.full,
    iconSize: getIconToken('md', 16),
    iconGap: spacing[1],
    borderWidth: semanticBorderWidth.default,
    sizes: {
      xs: {
        height: 24,
        paddingHorizontal: spacing[2],
        paddingVertical: spacing[0.5],
        iconSize: getIconToken('xs', 12),
        fontSize: 11,
        avatarSize: 16,
        gap: spacing[1],
      },
      sm: {
        height: 28,
        paddingHorizontal: spacing[2.5],
        paddingVertical: spacing[1],
        iconSize: getIconToken('sm', 14),
        fontSize: fontSizeScale.xs,
        avatarSize: 18,
        gap: spacing[1],
      },
      md: {
        height: 34,
        paddingHorizontal: spacing[3.5],
        paddingVertical: spacing[1.5],
        iconSize: getIconToken('md', 16),
        fontSize: fontSizeScale.sm,
        avatarSize: 22,
        gap: spacing[1.5],
      },
      lg: {
        height: 42,
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[2],
        iconSize: getIconToken('lg', 20),
        fontSize: fontSizeScale.base,
        avatarSize: 28,
        gap: spacing[2],
      },
      xl: {
        height: 50,
        paddingHorizontal: spacing[5],
        paddingVertical: spacing[2.5],
        iconSize: getIconToken('xl', 24),
        fontSize: fontSizeScale.md,
        avatarSize: 34,
        gap: spacing[2.5],
      },
    },
  },

  badge: {
    height: controlSizes.badge.size,
    heightSmall: controlSizes.badge.sizeSm,
    minWidth: controlSizes.badge.size,
    paddingHorizontal: spacing[1],
    radius: borderRadius.full,
    dotSize: controlSizes.badge.dot,
  },

  button: {
    sizes: {
      xs: {
        height: controlSizes.buttonHeight.xs,
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[1],
        fontSize: fontSizeScale.xs,
        iconSize: getIconToken('xs', 12),
        radius: borderRadius.md,
      },
      sm: {
        height: controlSizes.buttonHeight.sm,
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[2],
        fontSize: fontSizeScale.sm,
        iconSize: getIconToken('sm', 14),
        radius: borderRadius.md,
      },
      md: {
        height: controlSizes.buttonHeight.md,
        paddingHorizontal: spacing[5],
        paddingVertical: spacing[3],
        fontSize: fontSizeScale.base,
        iconSize: getIconToken('md', 16),
        radius: borderRadius.lg,
      },
      lg: {
        height: controlSizes.buttonHeight.lg,
        paddingHorizontal: spacing[6],
        paddingVertical: spacing[3],
        fontSize: fontSizeScale.md,
        iconSize: getIconToken('lg', 20),
        radius: borderRadius.xl,
      },
      xl: {
        height: controlSizes.buttonHeight.xl,
        paddingHorizontal: spacing[8],
        paddingVertical: spacing[4],
        fontSize: fontSizeScale.lg,
        iconSize: getIconToken('xl', 24),
        radius: borderRadius['2xl'],
      },
    },
    radiusMd: borderRadius.button,
    radiusLg: borderRadius.buttonLg,
    radiusFull: borderRadius.full,
    focusRingWidth: semanticBorderWidth.focus,
    glassAction: {
      compactFontStep: borderWidth.hairline,
      compactIconStep: borderWidth.hairline,
      overlayOpacity: {
        primaryReduced: opacity[30],
        primary: opacity[10],
        secondaryReduced: opacity[20],
        secondary: opacity[6],
        defaultReduced: opacity[20],
        default: semanticOpacity.glass,
      },
      highlightOpacity: {
        primary: semanticOpacity.glass,
        secondary: opacity[6],
        standard: opacity[20],
        fade: opacity[5],
      },
      highlightGradientStart: { x: opacity[50], y: opacity[0] },
      highlightGradientEnd: { x: opacity[50], y: opacity[60] },
      highlightStyle: {
        top: spacing[0],
        left: spacing[0],
        right: spacing[0],
        height: `${opacity[60] * 100}%`,
      },
    },
  },

  pressable: {
    minTouchTarget: touchTargets.minimum,
    hitSlop: spacing[2],
    radius: borderRadius.lg,
    loadingOverlayRadius: borderRadius.buttonLg,
  },

  bottomAction: {
    padding: {
      xs: { horizontal: spacing[2], vertical: spacing[2] },
      sm: { horizontal: spacing[3], vertical: spacing[2] },
      md: { horizontal: spacing[4], vertical: spacing[3] },
      lg: { horizontal: spacing[5], vertical: spacing[4] },
      xl: { horizontal: spacing[6], vertical: spacing[5] },
    },
    dividerHeight: borderWidth.hairline,
    gradientBorderHeight: borderWidth.medium,
  },

  feedback: {
    pressedOpacity: semanticOpacity.pressed,
    disabledOpacity: semanticOpacity.disabled,
    hoverOpacity: semanticOpacity.hover,
    transitionDuration: durations.fast,
    focusRingWidth: semanticBorderWidth.focus,
  },

  avatar: {
    borderWidth: borderWidth.medium,
    radius: borderRadius.avatar,
  },

  toast: {
    padding: semanticSpacing.cardPadding,
    radius: borderRadius.xl,
    maxWidth: containerSizes.modal.maxWidth,
    iconSize: iconRoleSize?.button ?? getIconToken('lg', 20),
    iconGap: spacing[3],
  },
} as const;

export type ComponentTokenGroup = keyof typeof componentTokens;

export function getComponentTokens<T extends ComponentTokenGroup>(
  group: T
): (typeof componentTokens)[T] {
  return componentTokens[group];
}

export default componentTokens;
