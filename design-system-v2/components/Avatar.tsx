/**
 * Design System V2 - Avatar Component
 *
 * Premium user profile display with advanced visual effects.
 *
 * Features:
 * - Image with graceful error handling
 * - Initials fallback with gradient backgrounds
 * - Multiple sizes (xs, sm, md, lg, xl, 2xl)
 * - Status indicators with pulse animation
 * - Gradient ring borders
 * - Shadow/elevation options
 * - Badge overlay for notifications
 * - Press support with scale animation
 * - Colored backgrounds based on name hash
 * - Theme-aware colors
 * - 100% Token Compliance
 *
 * @version 9.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Image,
  ImageSourcePropType,
  ImageStyle,
  ViewStyle,
  TextStyle,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withSequence,
  withTiming,
  FadeIn,
} from 'react-native-reanimated';
import { Text } from './Text';
import { Icon, IconName } from './Icon';
import { useTheme } from '../theme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { AvatarSizeKey, spacing, avatarSizes } from '../tokens';
import { borderWidth } from '../tokens';
import { fontWeights } from '../tokens';
import { gradients, GradientName } from '../tokens';

// Avatar colors for initials background (based on name hash)
const AVATAR_COLORS = [
  ['#6366F1', '#818CF8'], // Indigo
  ['#EC4899', '#F472B6'], // Pink
  ['#8B5CF6', '#A78BFA'], // Purple
  ['#06B6D4', '#22D3EE'], // Cyan
  ['#10B981', '#34D399'], // Emerald
  ['#F59E0B', '#FBBF24'], // Amber
  ['#EF4444', '#F87171'], // Red
  ['#3B82F6', '#60A5FA'], // Blue
] as const;

export type AvatarSize = AvatarSizeKey;
export type AvatarVariant = 'circle' | 'square' | 'rounded';
export type AvatarStatus = 'online' | 'offline' | 'busy' | 'away' | 'dnd';

export interface AvatarProps {
  /** Image source */
  source?: ImageSourcePropType | string;
  /** Name for initials fallback */
  name?: string;
  /** Avatar size */
  size?: AvatarSize;
  /** Shape variant */
  variant?: AvatarVariant;
  /** Online status */
  status?: AvatarStatus;
  /** Show status with pulse animation */
  statusPulse?: boolean;
  /** Custom background color */
  backgroundColor?: string;
  /** Use gradient background for initials */
  gradientBackground?: boolean;
  /** Ring/border around avatar */
  ring?: boolean;
  /** Ring color or gradient name */
  ringColor?: string | GradientName;
  /** Ring width */
  ringWidth?: number;
  /** Shadow elevation */
  shadow?: boolean;
  /** Badge count overlay */
  badgeCount?: number;
  /** Badge max count */
  badgeMax?: number;
  /** Custom icon instead of initials */
  icon?: IconName;
  /** Press handler */
  onPress?: () => void;
  /** Style override */
  style?: ViewStyle;
  /** Disabled state */
  disabled?: boolean;
  /** Accessibility label override */
  accessibilityLabel?: string;
  /** Accessibility hint */
  accessibilityHint?: string;
  /** Test ID */
  testID?: string;
}

// Get deterministic color based on name
const getColorFromName = (name: string): readonly [string, string] => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index] ?? AVATAR_COLORS[0];
};

export const Avatar: React.FC<AvatarProps> = ({
  source,
  name,
  size = 'md',
  variant = 'circle',
  status,
  statusPulse = true,
  backgroundColor,
  gradientBackground = true,
  ring = false,
  ringColor,
  ringWidth = 2,
  shadow = false,
  badgeCount,
  badgeMax = 99,
  icon,
  onPress,
  style,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  testID,
}) => {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { screenReader } = useAccessibilitySnapshot();
  const [imageError, setImageError] = useState(false);
  const scale = useSharedValue(1);
  const statusScale = useSharedValue(1);
  const shouldAnimateVisuals = !reducedMotion && !screenReader;

  // Size configuration
  const sizeConfig = avatarSizes[size] || avatarSizes.md;
  const sizeValue = sizeConfig.size;
  const fontSize = sizeConfig.fontSize;
  const iconSize = sizeConfig.iconSize;

  // Border radius based on variant
  const borderRadius = useMemo(() => {
    if (variant === 'circle') return sizeValue / 2;
    if (variant === 'rounded') return sizeValue * 0.2;
    return 0;
  }, [variant, sizeValue]);

  // Initials from name
  const initials = useMemo(() => {
    if (!name) return '';
    return name
      .split(' ')
      .map((part) => part[0])
      .filter(Boolean)
      .join('')
      .substring(0, 2)
      .toUpperCase();
  }, [name]);

  // Background colors for initials
  const bgColors = useMemo<readonly [string, string]>(() => {
    if (backgroundColor) return [backgroundColor, backgroundColor];
    if (name && gradientBackground) return getColorFromName(name);
    return [theme.colors.surface.tertiary, theme.colors.surface.tertiary];
  }, [backgroundColor, name, gradientBackground, theme]);

  const ringGradientColors = useMemo<[string, string, ...string[]]>(() => {
    if (typeof ringColor === 'string') {
      const tokenGradient = gradients[ringColor as GradientName];
      if (tokenGradient) {
        return tokenGradient as unknown as [string, string, ...string[]];
      }
      return [ringColor, ringColor];
    }

    return gradients.primary as unknown as [string, string, ...string[]];
  }, [ringColor]);

  // Status pulse animation
  React.useEffect(() => {
    if (status && statusPulse && status !== 'offline' && shouldAnimateVisuals) {
      statusScale.value = withRepeat(
        withSequence(withTiming(1.2, { duration: 1000 }), withTiming(1, { duration: 1000 })),
        -1,
        true
      );
    } else {
      statusScale.value = 1;
    }
  }, [shouldAnimateVisuals, status, statusPulse, statusScale]);

  const statusAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: statusScale.value }],
  }));

  // Press animation
  const handlePressIn = useCallback(() => {
    if (!disabled && onPress && shouldAnimateVisuals) {
      scale.value = withSpring(0.95);
    }
  }, [disabled, onPress, scale, shouldAnimateVisuals]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1);
  }, []);

  const pressAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  // Container shadow
  const shadowStyle = useMemo((): ViewStyle => {
    if (!shadow) return {};
    return (
      Platform.select({
        ios: {
          shadowColor: theme.colors.text.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15,
          shadowRadius: 8,
        },
        android: {
          elevation: 6,
        },
      }) || {}
    );
  }, [shadow, theme]);

  // Status color mapping
  const statusColor = useMemo(() => {
    if (!status) return null;
    const colors: Record<AvatarStatus, string> = {
      online: theme.colors.semantic.success,
      offline: theme.colors.text.disabled,
      busy: theme.colors.semantic.error,
      away: theme.colors.semantic.warning,
      dnd: theme.colors.semantic.error,
    };
    return colors[status];
  }, [status, theme]);

  // Status size
  const statusSize = Math.max(sizeValue * 0.25, 10);
  const innerSize = sizeValue - (ring ? ringWidth * 2 : 0);
  const innerRadius = borderRadius - (ring ? ringWidth : 0);
  const innerContentStyle = useMemo<any>(
    () => ({
      width: innerSize,
      height: innerSize,
      borderRadius: innerRadius,
    }),
    [innerRadius, innerSize]
  );
  const defaultContentStyle = useMemo<ViewStyle>(
    () => ({
      ...innerContentStyle,
      backgroundColor: theme.colors.surface.tertiary,
      alignItems: 'center',
      justifyContent: 'center',
    }),
    [innerContentStyle, theme.colors.surface.tertiary]
  );
  const initialsContentStyle = useMemo<ViewStyle>(
    () => ({
      ...innerContentStyle,
      alignItems: 'center',
      justifyContent: 'center',
    }),
    [innerContentStyle]
  );
  const initialsTextStyle = useMemo<TextStyle>(
    () => ({
      fontSize,
      fontWeight: fontWeights.bold as TextStyle['fontWeight'],
      color: theme.colors.text.inverse,
    }),
    [fontSize, theme.colors.text.inverse]
  );

  // Render avatar content
  const renderContent = () => {
    // Image
    if (source && !imageError) {
      const imageSource = typeof source === 'string' ? { uri: source } : source;
      return (
        <Image
          source={imageSource}
          style={innerContentStyle}
          onError={() => setImageError(true)}
          resizeMode="cover"
          accessible={false}
        />
      );
    }

    // Custom icon
    if (icon) {
      return <Icon name={icon} size={iconSize} color={theme.colors.text.inverse} />;
    }

    // Initials with gradient
    if (initials) {
      return (
        <LinearGradient
          colors={bgColors as unknown as [string, string, ...string[]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={initialsContentStyle}
        >
          <Text style={initialsTextStyle}>{initials}</Text>
        </LinearGradient>
      );
    }

    // Default user icon
    return (
      <View style={defaultContentStyle}>
        <Icon name="user" size={iconSize} color={theme.colors.text.tertiary} />
      </View>
    );
  };

  // Render status badge
  const renderStatus = () => {
    if (!status || !statusColor) return null;

    return (
      <View
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          position: 'absolute',
          bottom: 0,
          right: 0,
          width: statusSize + 4,
          height: statusSize + 4,
          borderRadius: (statusSize + 4) / 2,
          backgroundColor: theme.colors.background.primary,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Animated.View
          style={[
            {
              width: statusSize,
              height: statusSize,
              borderRadius: statusSize / 2,
              backgroundColor: statusColor,
            },
            statusPulse && status !== 'offline' ? statusAnimStyle : undefined,
          ]}
        />
      </View>
    );
  };

  // Render badge count
  const renderBadge = () => {
    if (badgeCount === undefined || badgeCount <= 0) return null;

    const displayCount = badgeCount > badgeMax ? `${badgeMax}+` : badgeCount.toString();
    const badgeSize = Math.max(sizeValue * 0.35, 18);
    const badgeTextStyle: TextStyle = {
      fontSize: Math.max(fontSize * 0.7, 10),
      fontWeight: fontWeights.bold as TextStyle['fontWeight'],
      color: theme.colors.text.inverse,
      lineHeight: badgeSize - 4,
    };

    return (
      <View
        style={{
          position: 'absolute',
          top: -4,
          right: -4,
          minWidth: badgeSize,
          height: badgeSize,
          borderRadius: badgeSize / 2,
          backgroundColor: theme.colors.semantic.error,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: spacing[1],
          borderWidth: 2,
          borderColor: theme.colors.background.primary,
        }}
      >
        <Text style={badgeTextStyle}>{displayCount}</Text>
      </View>
    );
  };

  // Main avatar container
  const avatarContent = (
    <Animated.View
      entering={FadeIn.duration(300)}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || name || 'Avatar'}
      accessibilityHint={accessibilityHint}
      style={[
        {
          width: sizeValue,
          height: sizeValue,
          borderRadius,
          overflow: 'visible',
          alignItems: 'center',
          justifyContent: 'center',
        },
        shadowStyle,
        onPress ? pressAnimStyle : undefined,
        style,
      ]}
    >
      {/* Ring border */}
      {ring ? (
        <LinearGradient
          colors={ringGradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            width: sizeValue,
            height: sizeValue,
            borderRadius,
            padding: ringWidth,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: sizeValue - ringWidth * 2,
              height: sizeValue - ringWidth * 2,
              borderRadius: borderRadius - ringWidth,
              overflow: 'hidden',
              backgroundColor: theme.colors.background.primary,
            }}
          >
            {renderContent()}
          </View>
        </LinearGradient>
      ) : (
        <View
          style={{
            width: sizeValue,
            height: sizeValue,
            borderRadius,
            overflow: 'hidden',
            borderWidth: borderWidth.thin,
            borderColor: theme.colors.border.secondary,
          }}
        >
          {renderContent()}
        </View>
      )}

      {renderStatus()}
      {renderBadge()}
    </Animated.View>
  );

  // Wrap with touchable if onPress provided
  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        activeOpacity={1}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || name || 'Avatar'}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled }}
        testID={testID}
      >
        {avatarContent}
      </TouchableOpacity>
    );
  }

  return avatarContent;
};

export default Avatar;
