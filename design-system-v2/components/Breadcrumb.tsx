/**
 * Design System V2 - Breadcrumb Component
 *
 * Navigation breadcrumb trail.
 *
 * @version 3.0.0
 * @updated 2025-11-19
 */

import React from 'react';
import { View, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import Animated, { FadeIn as ReanimatedFadeIn } from 'react-native-reanimated';
import { Text } from './Text';
import { Icon } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibility } from '../hooks/useAccessibility';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, touchTargets } from '../tokens';

export interface BreadcrumbItem {
  label: string;
  onPress?: () => void;
  icon?: string;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  separator?: 'chevron' | 'slash' | 'dot';
  maxItems?: number;
  style?: ViewStyle;
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({
  items,
  separator = 'chevron',
  maxItems = 4,
  style,
}) => {
  const { theme } = useTheme();
  const { trigger: triggerHaptic } = useHaptic();
  const { announce } = useAccessibility();
  const reducedMotion = useReducedMotion();
  const { screenReader } = useAccessibilitySnapshot();
  const shouldAnimate = !reducedMotion && !screenReader;

  const handleItemPress = (item: BreadcrumbItem) => {
    if (item.onPress) {
      triggerHaptic('light');
      announce(`Navigating to ${item.label}`);
      item.onPress();
    }
  };

  const getSeparatorIcon = () => {
    switch (separator) {
      case 'chevron':
        return 'chevron-right';
      case 'slash':
        return 'minus';
      case 'dot':
        return 'circle';
      default:
        return 'chevron-right';
    }
  };

  const renderSeparator = () => {
    if (separator === 'slash') {
      return (
        <Text
          variant="body"
          color={theme.colors.text.tertiary}
          style={{ marginHorizontal: spacing[2] }}
        >
          /
        </Text>
      );
    }

    if (separator === 'dot') {
      return (
        <View
          style={{ marginHorizontal: spacing[2] }}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Icon name="circle" size={4} color={theme.colors.text.tertiary} />
        </View>
      );
    }

    return (
      <View
        style={{ marginHorizontal: spacing[1] }}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Icon name={getSeparatorIcon()} size="sm" color={theme.colors.text.tertiary} />
      </View>
    );
  };

  const displayItems = React.useMemo<BreadcrumbItem[]>(() => {
    if (items.length <= maxItems) {
      return items;
    }

    // Show first item, ellipsis, and last (maxItems - 2) items
    const firstItem = items[0];
    const lastItems = items.slice(-(maxItems - 2));
    if (!firstItem) {
      return lastItems;
    }

    return [firstItem, { label: '...', onPress: undefined }, ...lastItems];
  }, [items, maxItems]);

  return (
    <Animated.View
      entering={shouldAnimate ? ReanimatedFadeIn.duration(300) : undefined}
      style={[styles.container, style]}
      accessible
      accessibilityLabel="Breadcrumb"
    >
      {displayItems.map((item, index) => {
        const isLast = index === displayItems.length - 1;
        const isClickable = item.onPress !== undefined;
        const isEllipsis = item.label === '...';

        return (
          <React.Fragment key={`${item.label}-${index}`}>
            {isClickable ? (
              <TouchableOpacity
                style={[styles.item, { minHeight: touchTargets.minimum }]}
                onPress={() => handleItemPress(item)}
                activeOpacity={0.7}
                accessible
                accessibilityRole="button"
                accessibilityLabel={`Navigate to ${item.label}`}
                accessibilityHint="Navigates to this breadcrumb"
              >
                {item.icon && (
                  <Icon
                    name={item.icon}
                    size="sm"
                    color={theme.colors.interactive.primary}
                    style={{ marginRight: spacing[1] }}
                  />
                )}
                <Text
                  variant="body"
                  color={isLast ? theme.colors.text.primary : theme.colors.interactive.primary}
                  style={isLast ? undefined : styles.link}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.item}>
                {item.icon && (
                  <Icon
                    name={item.icon}
                    size="sm"
                    color={theme.colors.text.secondary}
                    style={{ marginRight: spacing[1] }}
                  />
                )}
                <Text
                  variant="body"
                  color={isEllipsis ? theme.colors.text.tertiary : theme.colors.text.primary}
                >
                  {item.label}
                </Text>
              </View>
            )}

            {!isLast && renderSeparator()}
          </React.Fragment>
        );
      })}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  link: {
    textDecorationLine: 'underline',
  },
});

export default Breadcrumb;
