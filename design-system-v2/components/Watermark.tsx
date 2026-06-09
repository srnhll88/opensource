/**
 * Design System V2 - Watermark Component
 *
 * Content watermark overlay for branding or draft indicators.
 *
 * Features:
 * - Text or icon watermark
 * - Diagonal pattern repeat
 * - Configurable opacity, rotation, spacing
 * - Does not intercept touch events
 * - Theme-aware
 *
 * @version 1.0.0
 * @updated 2026-02-10
 */

import React, { useMemo } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing } from '../tokens';

// ============================================================================
// TYPES
// ============================================================================

export interface WatermarkProps {
  /** Watermark text */
  text: string;
  /** Children to render behind the watermark */
  children?: React.ReactNode;
  /** Text opacity (0-1, default 0.08) */
  opacity?: number;
  /** Rotation angle in degrees (default -30) */
  rotation?: number;
  /** Font size (default 16) */
  fontSize?: number;
  /** Number of rows */
  rows?: number;
  /** Number of columns */
  columns?: number;
  /** Gap between watermark instances */
  gap?: number;
  /** Custom color (default: theme text color) */
  color?: string;
  /** Whether watermark is visible */
  visible?: boolean;
  /** Container style */
  style?: ViewStyle;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const Watermark: React.FC<WatermarkProps> = ({
  text,
  children,
  opacity = 0.08,
  rotation = -30,
  fontSize = 16,
  rows = 8,
  columns = 4,
  gap = 60,
  color,
  visible = true,
  style,
}) => {
  const { theme } = useTheme();
  const { screenReader } = useAccessibilitySnapshot();
  const watermarkColor = color || theme.colors.text.primary;

  const watermarkElements = useMemo(() => {
    if (!visible || screenReader) return null;

    const elements: React.ReactNode[] = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        elements.push(
          <View
            key={`${row}-${col}`}
            style={[
              styles.watermarkItem,
              {
                top: row * gap,
                left: col * (gap * 2.5),
                transform: [{ rotate: `${rotation}deg` }],
              },
            ]}
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Text
              size={fontSize}
              weight="bold"
              color={watermarkColor}
              style={{ opacity }}
              selectable={false}
            >
              {text}
            </Text>
          </View>
        );
      }
    }
    return elements;
  }, [
    visible,
    screenReader,
    text,
    rows,
    columns,
    gap,
    rotation,
    fontSize,
    watermarkColor,
    opacity,
  ]);

  return (
    <View style={[styles.container, style]}>
      {children}
      {visible && !screenReader && (
        <View
          style={styles.overlay}
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {watermarkElements}
        </View>
      )}
    </View>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    overflow: 'hidden',
  },
  watermarkItem: {
    position: 'absolute',
  },
});

export default Watermark;
