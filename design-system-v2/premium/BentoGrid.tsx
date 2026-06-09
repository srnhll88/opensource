/**
 * Design System V2 - Bento Grid Component
 *
 * Apple-style bento grid layout with animated cards.
 *
 * Features:
 * - Responsive grid layout
 * - Span configuration (1x1, 2x1, 1x2, 2x2)
 * - Animated entrance effects
 * - Glass and gradient variants
 * - Press animations
 *
 * @version 8.0.0 - Premium Edition
 * @created 2025-12-25
 */

import React, { useCallback, useMemo } from 'react';
import { View, Text, Pressable, StyleSheet, ViewStyle, useWindowDimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeIn,
  FadeInUp,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  Layout,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView as SurfaceBlurView } from '../components/BlurView';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { spacing, borderRadius, typography, iconSize } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import Icon from '../components/Icon';

// ============================================================================
// TYPES
// ============================================================================

export type BentoSpan = '1x1' | '2x1' | '1x2' | '2x2';
export type BentoVariant = 'default' | 'glass' | 'gradient' | 'outline' | 'elevated';
export type BentoEntranceDirection = 'up' | 'down' | 'left' | 'right' | 'fade';

export interface BentoItem {
  id: string;
  span?: BentoSpan;
  variant?: BentoVariant;
  gradient?: [string, string];
  icon?: string;
  iconColor?: string;
  title?: string;
  subtitle?: string;
  value?: string | number;
  valueColor?: string;
  children?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  entranceDirection?: BentoEntranceDirection;
  entranceDelay?: number;
}

export interface BentoGridProps {
  items: BentoItem[];
  columns?: 2 | 3 | 4;
  gap?: number;
  padding?: number;
  baseSize?: number;
  variant?: BentoVariant;
  animated?: boolean;
  staggerDelay?: number;
}

export interface BentoCardProps extends BentoItem {
  size: { width: number; height: number };
  index: number;
  animated?: boolean;
  staggerDelay?: number;
  defaultVariant?: BentoVariant;
}

// ============================================================================
// SPRING CONFIGURATION
// ============================================================================

const SPRING_CONFIG = {
  damping: 15,
  stiffness: 150,
  mass: 1,
};

// ============================================================================
// ENTRANCE ANIMATIONS
// ============================================================================

const getEntranceAnimation = (direction: BentoEntranceDirection, index: number, delay: number) => {
  const baseDelay = index * delay;

  switch (direction) {
    case 'up':
      return FadeInUp.delay(baseDelay).springify().damping(15).stiffness(150);
    case 'down':
      return FadeInDown.delay(baseDelay).springify().damping(15).stiffness(150);
    case 'left':
      return FadeInLeft.delay(baseDelay).springify().damping(15).stiffness(150);
    case 'right':
      return FadeInRight.delay(baseDelay).springify().damping(15).stiffness(150);
    case 'fade':
    default:
      return FadeIn.delay(baseDelay).duration(300);
  }
};

// ============================================================================
// BENTO CARD COMPONENT
// ============================================================================

export const BentoCard: React.FC<BentoCardProps> = ({
  id,
  span = '1x1',
  variant,
  gradient,
  icon,
  iconColor,
  title,
  subtitle,
  value,
  valueColor,
  children,
  onPress,
  disabled,
  entranceDirection = 'up',
  entranceDelay = 0,
  size,
  index,
  animated = true,
  staggerDelay = 50,
  defaultVariant = 'default',
}) => {
  const { theme, isDark } = useTheme();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const { selection } = useHaptic();
  const scale = useSharedValue(1);
  const shouldAnimate = animated && !reduceMotion && !screenReader;

  const cardVariant = variant || defaultVariant;

  const handlePressIn = useCallback(() => {
    if (!disabled) {
      if (!screenReader) {
        selection();
      }
      scale.value = shouldAnimate ? withSpring(0.97, SPRING_CONFIG) : 0.97;
    }
  }, [disabled, scale, screenReader, selection, shouldAnimate]);

  const handlePressOut = useCallback(() => {
    scale.value = shouldAnimate ? withSpring(1, SPRING_CONFIG) : 1;
  }, [scale, shouldAnimate]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  // Get gradient colors
  const gradientColors = useMemo<[string, string] | null>(() => {
    if (gradient) return gradient;

    switch (cardVariant) {
      case 'gradient':
        return [theme.colors.primary.main, theme.colors.accent.cyan];
      default:
        return null;
    }
  }, [gradient, cardVariant, theme]);

  // Render card content
  const renderContent = () => (
    <View style={styles.cardContent}>
      {/* Icon */}
      {icon && (
        <View
          style={[
            styles.iconContainer,
            {
              backgroundColor: iconColor
                ? withOpacity(iconColor, 0.12)
                : theme.colors.surface.tertiary,
            },
          ]}
        >
          <Icon
            name={icon as any}
            size={iconSize.xl}
            color={iconColor || theme.colors.interactive.primary}
          />
        </View>
      )}

      {/* Value (large display) */}
      {value !== undefined && (
        <Text
          style={[
            styles.valueText,
            {
              color: valueColor || theme.colors.text.primary,
            },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {value}
        </Text>
      )}

      {/* Title */}
      {title && (
        <Text
          style={[
            styles.titleText,
            {
              color:
                cardVariant === 'gradient' ? theme.colors.text.inverse : theme.colors.text.primary,
            },
          ]}
          numberOfLines={2}
        >
          {title}
        </Text>
      )}

      {/* Subtitle */}
      {subtitle && (
        <Text
          style={[
            styles.subtitleText,
            {
              color:
                cardVariant === 'gradient'
                  ? withOpacity(theme.colors.text.inverse, 0.8)
                  : theme.colors.text.secondary,
            },
          ]}
          numberOfLines={2}
        >
          {subtitle}
        </Text>
      )}

      {/* Custom children */}
      {children}
    </View>
  );

  // Get card styles based on variant
  const getCardStyle = (): ViewStyle => {
    const base: ViewStyle = {
      width: size.width,
      height: size.height,
      borderRadius: borderRadius.xl,
      overflow: 'hidden',
    };

    switch (cardVariant) {
      case 'glass':
        return {
          ...base,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: theme.colors.border.primary,
        };
      case 'outline':
        return {
          ...base,
          borderWidth: 1.5,
          borderColor: theme.colors.border.primary,
          backgroundColor: 'transparent',
        };
      case 'elevated':
        return {
          ...base,
          backgroundColor: theme.colors.surface.elevated,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: isDark ? 0.3 : 0.1,
          shadowRadius: 16,
          elevation: 8,
        };
      case 'gradient':
        return base;
      case 'default':
      default:
        return {
          ...base,
          backgroundColor: theme.colors.surface.secondary,
        };
    }
  };

  const CardWrapper = onPress ? Pressable : View;

  const cardElement = (
    <CardWrapper
      onPress={onPress}
      onPressIn={onPress ? handlePressIn : undefined}
      onPressOut={onPress ? handlePressOut : undefined}
      disabled={onPress ? disabled : undefined}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={onPress ? { disabled } : undefined}
    >
      <Animated.View style={[getCardStyle(), animatedStyle]}>
        {/* Glass background */}
        {cardVariant === 'glass' && (
          <>
            <SurfaceBlurView
              customIntensity={isDark ? 40 : 30}
              tint={isDark ? 'dark' : 'light'}
              borderRadius={borderRadius.xl}
              overlayOpacity={0.05}
              style={StyleSheet.absoluteFill}
            />
            <View
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: withOpacity(theme.colors.surface.primary, 0.5) },
              ]}
            />
          </>
        )}

        {/* Gradient background */}
        {cardVariant === 'gradient' && gradientColors && (
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        )}

        {renderContent()}

        {/* Disabled overlay */}
        {disabled && (
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: isDark ? withOpacity('#000000', 0.5) : withOpacity('#FFFFFF', 0.5),
              },
            ]}
          />
        )}
      </Animated.View>
    </CardWrapper>
  );

  if (animated) {
    return (
      <Animated.View
        entering={
          shouldAnimate ? getEntranceAnimation(entranceDirection, index, staggerDelay) : undefined
        }
        layout={shouldAnimate ? Layout.springify() : undefined}
      >
        {cardElement}
      </Animated.View>
    );
  }

  return cardElement;
};

// ============================================================================
// BENTO GRID COMPONENT
// ============================================================================

export const BentoGrid: React.FC<BentoGridProps> = ({
  items,
  columns = 2,
  gap = spacing[3],
  padding = spacing[4],
  baseSize,
  variant = 'default',
  animated = true,
  staggerDelay = 50,
}) => {
  const { theme } = useTheme();
  const { width } = useWindowDimensions();

  // Calculate base size
  const calculatedBaseSize = useMemo(() => {
    if (baseSize) return baseSize;
    const availableWidth = width - padding * 2 - gap * (columns - 1);
    return availableWidth / columns;
  }, [baseSize, columns, gap, padding, width]);

  // Get size for span
  const getSize = useCallback(
    (span: BentoSpan) => {
      const unit = calculatedBaseSize;

      switch (span) {
        case '2x1':
          return { width: unit * 2 + gap, height: unit };
        case '1x2':
          return { width: unit, height: unit * 2 + gap };
        case '2x2':
          return { width: unit * 2 + gap, height: unit * 2 + gap };
        case '1x1':
        default:
          return { width: unit, height: unit };
      }
    },
    [calculatedBaseSize, gap]
  );

  // Simple grid layout (respects span but fills horizontally)
  const renderItems = useMemo(() => {
    const rows: React.ReactNode[][] = [];
    let currentRow: React.ReactNode[] = [];
    let currentRowWidth = 0;
    const maxRowWidth = columns;

    items.forEach((item, index) => {
      const span = item.span || '1x1';
      const size = getSize(span);
      const spanWidth = span.startsWith('2') ? 2 : 1;

      // Check if item fits in current row
      if (currentRowWidth + spanWidth > maxRowWidth) {
        rows.push(currentRow);
        currentRow = [];
        currentRowWidth = 0;
      }

      currentRow.push(
        <BentoCard
          key={item.id}
          {...item}
          size={size}
          index={index}
          animated={animated}
          staggerDelay={staggerDelay}
          defaultVariant={variant}
        />
      );
      currentRowWidth += spanWidth;

      // If row is full, push it
      if (currentRowWidth >= maxRowWidth) {
        rows.push(currentRow);
        currentRow = [];
        currentRowWidth = 0;
      }
    });

    // Push remaining items
    if (currentRow.length > 0) {
      rows.push(currentRow);
    }

    return rows;
  }, [items, columns, getSize, animated, staggerDelay, variant]);

  return (
    <View style={[styles.container, { padding }]}>
      {renderItems.map((row, rowIndex) => (
        <View key={rowIndex} style={[styles.row, { gap }]}>
          {row}
        </View>
      ))}
    </View>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

export const GlassBentoGrid: React.FC<Omit<BentoGridProps, 'variant'>> = (props) => (
  <BentoGrid {...props} variant="glass" />
);

export const GradientBentoGrid: React.FC<Omit<BentoGridProps, 'variant'>> = (props) => (
  <BentoGrid {...props} variant="gradient" />
);

export const ElevatedBentoGrid: React.FC<Omit<BentoGridProps, 'variant'>> = (props) => (
  <BentoGrid {...props} variant="elevated" />
);

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    marginBottom: spacing[3],
  },
  cardContent: {
    flex: 1,
    padding: spacing[4],
    justifyContent: 'space-between',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[2],
  },
  valueText: {
    fontSize: typography.fontSize['4xl'],
    fontFamily: typography.fontFamily.semiBold,
    lineHeight: typography.fontSize['4xl'] * 1.2,
  },
  titleText: {
    fontSize: typography.fontSize.lg,
    fontFamily: typography.fontFamily.semiBold,
    marginTop: 'auto',
  },
  subtitleText: {
    fontSize: typography.fontSize.sm,
    fontFamily: typography.fontFamily.regular,
    marginTop: spacing[1],
  },
});

export default BentoGrid;
