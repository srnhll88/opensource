/**
 * Design System V2 - Spotlight Component
 *
 * Premium Raycast/macOS Spotlight-style search modal.
 *
 * Features:
 * - Floating search modal with glass effect
 * - Real-time search with debouncing
 * - Categorized results with icons
 * - Keyboard navigation
 * - Recent searches history
 * - Spring animations
 *
 * @version 8.0.0 - Premium Edition
 * @created 2025-12-25
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  Modal,
  StyleSheet,
  Dimensions,
  Platform,
  Keyboard,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  FadeIn,
  FadeOut,
  SlideInUp,
  SlideOutDown,
  Layout,
  Easing,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView as SurfaceBlurView } from '../components/BlurView';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { spacing, borderRadius, typography, iconSize, touchTargets } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import Icon from '../components/Icon';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// ============================================================================
// TYPES
// ============================================================================

export interface SpotlightItem {
  id: string;
  title: string;
  subtitle?: string;
  icon?: string;
  iconColor?: string;
  category?: string;
  keywords?: string[];
  action: () => void;
  shortcut?: string;
}

export interface SpotlightCategory {
  id: string;
  title: string;
  icon?: string;
}

type SpotlightResultGroup = {
  category: string | null;
  items: SpotlightItem[];
};

export interface SpotlightProps {
  visible: boolean;
  onClose: () => void;
  items: SpotlightItem[];
  categories?: SpotlightCategory[];
  placeholder?: string;
  recentSearches?: string[];
  onSearch?: (query: string) => void;
  onSelect?: (item: SpotlightItem) => void;
  maxResults?: number;
  showRecents?: boolean;
  showCategories?: boolean;
  glassIntensity?: 'light' | 'medium' | 'heavy';
  accentColor?: 'primary' | 'cyan' | 'indigo' | 'rose' | 'gold';
}

// ============================================================================
// SPRING CONFIGURATION
// ============================================================================

const SPRING_CONFIG = {
  damping: 20,
  stiffness: 200,
  mass: 1,
};

// ============================================================================
// SPOTLIGHT RESULT ROW
// ============================================================================

interface ResultRowProps {
  item: SpotlightItem;
  index: number;
  isSelected: boolean;
  onPress: () => void;
  accentColor: string;
}

const SpotlightResultRow: React.FC<ResultRowProps> = ({
  item,
  index,
  isSelected,
  onPress,
  accentColor,
}) => {
  const { theme } = useTheme();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const { selection } = useHaptic();
  const scale = useSharedValue(1);

  const handlePressIn = useCallback(() => {
    if (!screenReader) {
      selection();
    }
    scale.value = reduceMotion || screenReader ? 0.98 : withSpring(0.98, SPRING_CONFIG);
  }, [reduceMotion, screenReader, scale, selection]);

  const handlePressOut = useCallback(() => {
    scale.value = reduceMotion || screenReader ? 1 : withSpring(1, SPRING_CONFIG);
  }, [reduceMotion, scale, screenReader]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      entering={reduceMotion || screenReader ? undefined : FadeIn.delay(index * 30).duration(150)}
      layout={reduceMotion || screenReader ? undefined : Layout.springify()}
    >
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
        accessibilityLabel={item.title}
        accessibilityHint={item.subtitle ?? item.category}
      >
        <Animated.View
          style={[
            styles.resultRow,
            {
              backgroundColor: isSelected ? withOpacity(accentColor, 0.12) : 'transparent',
              borderColor: isSelected ? accentColor : 'transparent',
            },
            animatedStyle,
          ]}
        >
          {/* Icon */}
          <View
            style={[
              styles.resultIcon,
              {
                backgroundColor: item.iconColor
                  ? withOpacity(item.iconColor, 0.12)
                  : theme.colors.surface.tertiary,
              },
            ]}
          >
            <Icon
              name={(item.icon || 'file-text') as any}
              size={iconSize.lg}
              color={item.iconColor || theme.colors.text.secondary}
            />
          </View>

          {/* Content */}
          <View style={styles.resultContent}>
            <Text
              style={[styles.resultTitle, { color: theme.colors.text.primary }]}
              numberOfLines={1}
            >
              {item.title}
            </Text>
            {item.subtitle && (
              <Text
                style={[styles.resultSubtitle, { color: theme.colors.text.tertiary }]}
                numberOfLines={1}
              >
                {item.subtitle}
              </Text>
            )}
          </View>

          {/* Category Badge */}
          {item.category && (
            <View
              style={[styles.categoryBadge, { backgroundColor: theme.colors.surface.tertiary }]}
            >
              <Text style={[styles.categoryText, { color: theme.colors.text.tertiary }]}>
                {item.category}
              </Text>
            </View>
          )}

          {/* Shortcut */}
          {item.shortcut && (
            <View
              style={[styles.shortcutBadge, { backgroundColor: theme.colors.surface.tertiary }]}
            >
              <Text style={[styles.shortcutText, { color: theme.colors.text.secondary }]}>
                {item.shortcut}
              </Text>
            </View>
          )}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
};

// ============================================================================
// SPOTLIGHT COMPONENT
// ============================================================================

export const Spotlight: React.FC<SpotlightProps> = ({
  visible,
  onClose,
  items,
  categories = [],
  placeholder = 'Search...',
  recentSearches = [],
  onSearch,
  onSelect,
  maxResults = 10,
  showRecents = true,
  showCategories = true,
  glassIntensity = 'medium',
  accentColor = 'primary',
}) => {
  const { theme, isDark } = useTheme();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);

  // Glass intensity
  const blurIntensity = useMemo(() => {
    switch (glassIntensity) {
      case 'light':
        return 40;
      case 'medium':
        return 70;
      case 'heavy':
        return 100;
      default:
        return 70;
    }
  }, [glassIntensity]);

  // Accent color
  const accent = useMemo(() => {
    switch (accentColor) {
      case 'primary':
        return theme.colors.interactive.primary;
      case 'cyan':
        return theme.colors.accent.cyan;
      case 'indigo':
        return theme.colors.accent.indigo;
      case 'rose':
        return theme.colors.accent.rose;
      case 'gold':
        return theme.colors.accent.gold;
      default:
        return theme.colors.interactive.primary;
    }
  }, [accentColor, theme]);

  // Filter results
  const filteredResults = useMemo(() => {
    if (!query.trim()) return [];

    const lowerQuery = query.toLowerCase();
    return items
      .filter((item) => {
        const matchTitle = item.title.toLowerCase().includes(lowerQuery);
        const matchSubtitle = item.subtitle?.toLowerCase().includes(lowerQuery);
        const matchKeywords = item.keywords?.some((k) => k.toLowerCase().includes(lowerQuery));
        return matchTitle || matchSubtitle || matchKeywords;
      })
      .slice(0, maxResults);
  }, [query, items, maxResults]);

  // Group results by category
  const groupedResults = useMemo<SpotlightResultGroup[]>(() => {
    if (!showCategories) {
      return [{ category: null, items: filteredResults }];
    }

    const groups = new Map<string | null, SpotlightItem[]>();
    filteredResults.forEach((item) => {
      const cat = item.category || null;
      if (!groups.has(cat)) {
        groups.set(cat, []);
      }
      groups.get(cat)!.push(item);
    });

    return Array.from(groups.entries()).map(([category, items]) => ({
      category,
      items,
    }));
  }, [filteredResults, showCategories]);

  // Focus input when visible
  useEffect(() => {
    if (visible) {
      setTimeout(() => inputRef.current?.focus(), 100);
      setQuery('');
      setSelectedIndex(0);
    }
  }, [visible]);

  // Handle search change
  const handleSearchChange = useCallback(
    (text: string) => {
      setQuery(text);
      setSelectedIndex(0);
      onSearch?.(text);
    },
    [onSearch]
  );

  // Handle item selection
  const handleSelect = useCallback(
    (item: SpotlightItem) => {
      item.action();
      onSelect?.(item);
      onClose();
    },
    [onSelect, onClose]
  );

  const handleClearSearch = useCallback(() => {
    setQuery('');
    inputRef.current?.focus();
  }, []);

  // Handle keyboard navigation
  const handleKeyPress = useCallback(
    (e: any) => {
      const key = e.nativeEvent.key;

      if (key === 'ArrowDown') {
        setSelectedIndex((prev) => Math.min(prev + 1, filteredResults.length - 1));
      } else if (key === 'ArrowUp') {
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (key === 'Enter' && filteredResults[selectedIndex]) {
        handleSelect(filteredResults[selectedIndex]);
      } else if (key === 'Escape') {
        onClose();
      }
    },
    [filteredResults, selectedIndex, handleSelect, onClose]
  );

  // Render empty state
  const renderEmptyState = () => {
    if (query.trim() && filteredResults.length === 0) {
      return (
        <Animated.View entering={FadeIn.duration(200)} style={styles.emptyState}>
          <Icon name="search" size={iconSize['2xl']} color={theme.colors.text.tertiary} />
          <Text style={[styles.emptyTitle, { color: theme.colors.text.secondary }]}>
            No results found
          </Text>
          <Text style={[styles.emptySubtitle, { color: theme.colors.text.tertiary }]}>
            Try a different search term
          </Text>
        </Animated.View>
      );
    }

    if (!query.trim() && showRecents && recentSearches.length > 0) {
      return (
        <Animated.View entering={FadeIn.duration(200)} style={styles.recentsContainer}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text.tertiary }]}>
            Recent Searches
          </Text>
          {recentSearches.slice(0, 5).map((search) => (
            <Pressable
              key={search}
              style={styles.recentRow}
              onPress={() => handleSearchChange(search)}
              accessibilityRole="button"
              accessibilityLabel={`Search for ${search}`}
            >
              <Icon name="clock" size={iconSize.md} color={theme.colors.text.tertiary} />
              <Text style={[styles.recentText, { color: theme.colors.text.secondary }]}>
                {search}
              </Text>
            </Pressable>
          ))}
        </Animated.View>
      );
    }

    return (
      <Animated.View entering={FadeIn.duration(200)} style={styles.emptyState}>
        <Icon name="search" size={iconSize['2xl']} color={theme.colors.text.tertiary} />
        <Text style={[styles.emptyTitle, { color: theme.colors.text.secondary }]}>
          Start typing to search
        </Text>
        <Text style={[styles.emptySubtitle, { color: theme.colors.text.tertiary }]}>
          Search for actions, files, and more
        </Text>
      </Animated.View>
    );
  };

  return (
    <Modal visible={visible} animationType="none" transparent onRequestClose={onClose}>
      {/* Backdrop */}
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close search"
      >
        <Animated.View
          entering={reduceMotion || screenReader ? undefined : FadeIn.duration(150)}
          exiting={reduceMotion || screenReader ? undefined : FadeOut.duration(100)}
          style={StyleSheet.absoluteFill}
        >
          <SurfaceBlurView
            customIntensity={isDark ? 30 : 20}
            tint={isDark ? 'dark' : 'light'}
            borderRadius={0}
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: isDark ? withOpacity('#000000', 0.4) : withOpacity('#000000', 0.2),
              },
            ]}
          />
        </Animated.View>
      </Pressable>

      {/* Spotlight Modal */}
      <Animated.View
        entering={
          reduceMotion || screenReader
            ? undefined
            : SlideInUp.springify().damping(20).stiffness(200)
        }
        exiting={reduceMotion || screenReader ? undefined : SlideOutDown.duration(150)}
        style={styles.modalContainer}
      >
        <Pressable>
          <View
            style={[
              styles.spotlightContainer,
              {
                backgroundColor: isDark
                  ? withOpacity(theme.colors.surface.elevated, 0.97)
                  : withOpacity(theme.colors.surface.primary, 0.98),
                borderColor: theme.colors.border.primary,
              },
            ]}
          >
            {/* Glass effect */}
            <SurfaceBlurView
              customIntensity={blurIntensity}
              tint={isDark ? 'dark' : 'light'}
              borderRadius={borderRadius.xl}
              overlayOpacity={0.04}
              style={StyleSheet.absoluteFill}
            />

            {/* Search Input */}
            <View style={[styles.searchRow, { borderBottomColor: theme.colors.border.primary }]}>
              <Icon name="search" size={iconSize.xl} color={accent} />
              <TextInput
                ref={inputRef}
                style={[styles.searchInput, { color: theme.colors.text.primary }]}
                placeholder={placeholder}
                placeholderTextColor={theme.colors.text.tertiary}
                value={query}
                onChangeText={handleSearchChange}
                onKeyPress={handleKeyPress}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                accessibilityLabel={placeholder}
              />
              {query.length > 0 && (
                <Pressable
                  onPress={handleClearSearch}
                  style={[styles.clearButton, styles.touchTarget]}
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                >
                  <Icon name="x" size={iconSize.md} color={theme.colors.text.tertiary} />
                </Pressable>
              )}
            </View>

            {/* Results */}
            <FlatList
              data={(filteredResults.length > 0 ? groupedResults : []) as SpotlightResultGroup[]}
              style={styles.resultsContainer}
              keyExtractor={(group: SpotlightResultGroup) => group.category || 'default'}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={renderEmptyState}
              renderItem={({
                item: { category, items: groupItems },
              }: {
                item: SpotlightResultGroup;
              }) => (
                <View key={category || 'default'} style={styles.resultGroup}>
                  {category && (
                    <Text style={[styles.sectionTitle, { color: theme.colors.text.tertiary }]}>
                      {category}
                    </Text>
                  )}
                  {groupItems.map((item: SpotlightItem) => {
                    const flatIndex = filteredResults.indexOf(item);
                    return (
                      <SpotlightResultRow
                        key={item.id}
                        item={item}
                        index={flatIndex}
                        isSelected={selectedIndex === flatIndex}
                        onPress={() => handleSelect(item)}
                        accentColor={accent}
                      />
                    );
                  })}
                </View>
              )}
            />

            {/* Footer */}
            <View style={[styles.footer, { borderTopColor: theme.colors.border.primary }]}>
              <View style={styles.footerHint}>
                <View style={[styles.keyBadge, { backgroundColor: theme.colors.surface.tertiary }]}>
                  <Text style={[styles.keyText, { color: theme.colors.text.secondary }]}>↵</Text>
                </View>
                <Text style={[styles.hintText, { color: theme.colors.text.tertiary }]}>Select</Text>
              </View>
              <View style={styles.footerHint}>
                <View style={[styles.keyBadge, { backgroundColor: theme.colors.surface.tertiary }]}>
                  <Text style={[styles.keyText, { color: theme.colors.text.secondary }]}>↑↓</Text>
                </View>
                <Text style={[styles.hintText, { color: theme.colors.text.tertiary }]}>
                  Navigate
                </Text>
              </View>
              <View style={styles.footerHint}>
                <View style={[styles.keyBadge, { backgroundColor: theme.colors.surface.tertiary }]}>
                  <Text style={[styles.keyText, { color: theme.colors.text.secondary }]}>esc</Text>
                </View>
                <Text style={[styles.hintText, { color: theme.colors.text.tertiary }]}>Close</Text>
              </View>
            </View>
          </View>
        </Pressable>
      </Animated.View>
    </Modal>
  );
};

// ============================================================================
// HOOK
// ============================================================================

export const useSpotlight = () => {
  const [visible, setVisible] = useState(false);
  const [items, setItems] = useState<SpotlightItem[]>([]);

  const open = useCallback(() => setVisible(true), []);
  const close = useCallback(() => setVisible(false), []);
  const toggle = useCallback(() => setVisible((v) => !v), []);

  const registerItems = useCallback((newItems: SpotlightItem[]) => {
    setItems((prev) => [...prev, ...newItems]);
    return () => {
      setItems((prev) => prev.filter((i) => !newItems.includes(i)));
    };
  }, []);

  return {
    visible,
    items,
    open,
    close,
    toggle,
    registerItems,
  };
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  modalContainer: {
    position: 'absolute',
    top: SCREEN_HEIGHT * 0.12,
    left: spacing[4],
    right: spacing[4],
    maxWidth: 600,
    alignSelf: 'center',
  },
  spotlightContainer: {
    borderRadius: borderRadius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    maxHeight: SCREEN_HEIGHT * 0.6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 32,
    elevation: 24,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing[3],
  },
  searchInput: {
    flex: 1,
    fontSize: typography.fontSize.lg,
    fontFamily: typography.fontFamily.regular,
  },
  clearButton: {
    padding: spacing[1],
  },
  touchTarget: {
    minWidth: touchTargets.minimum,
    minHeight: touchTargets.minimum,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultsContainer: {
    maxHeight: SCREEN_HEIGHT * 0.4,
    paddingVertical: spacing[2],
  },
  resultGroup: {
    paddingHorizontal: spacing[2],
    marginBottom: spacing[2],
  },
  sectionTitle: {
    fontSize: typography.fontSize.xs,
    fontFamily: typography.fontFamily.semiBold,
    textTransform: 'uppercase',
    letterSpacing: typography.letterSpacing.wide,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[2],
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[2.5],
    paddingHorizontal: spacing[3],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    gap: spacing[3],
  },
  resultIcon: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultContent: {
    flex: 1,
  },
  resultTitle: {
    fontSize: typography.fontSize.md,
    fontFamily: typography.fontFamily.medium,
  },
  resultSubtitle: {
    fontSize: typography.fontSize.sm,
    fontFamily: typography.fontFamily.regular,
    marginTop: 2,
  },
  categoryBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[0.5],
    borderRadius: borderRadius.sm,
  },
  categoryText: {
    fontSize: typography.fontSize.xs,
    fontFamily: typography.fontFamily.medium,
  },
  shortcutBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[0.5],
    borderRadius: borderRadius.sm,
  },
  shortcutText: {
    fontSize: typography.fontSize.xs,
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[8],
    gap: spacing[2],
  },
  emptyTitle: {
    fontSize: typography.fontSize.md,
    fontFamily: typography.fontFamily.medium,
    marginTop: spacing[2],
  },
  emptySubtitle: {
    fontSize: typography.fontSize.sm,
    fontFamily: typography.fontFamily.regular,
  },
  recentsContainer: {
    paddingHorizontal: spacing[2],
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    gap: spacing[3],
  },
  recentText: {
    fontSize: typography.fontSize.sm,
    fontFamily: typography.fontFamily.regular,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing[6],
  },
  footerHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  keyBadge: {
    paddingHorizontal: spacing[1.5],
    paddingVertical: spacing[0.5],
    borderRadius: borderRadius.xs,
    minWidth: 24,
    alignItems: 'center',
  },
  keyText: {
    fontSize: typography.fontSize.xs,
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
    fontWeight: '500',
  },
  hintText: {
    fontSize: typography.fontSize.xs,
    fontFamily: typography.fontFamily.regular,
  },
});

export default Spotlight;
