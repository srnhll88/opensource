/**
 * Design System V2 - Command Palette / Spotlight Search
 *
 * Universal search/command overlay (Cmd+K style) with fuzzy search,
 * recent items, categorized results, and keyboard shortcut support.
 *
 * Features:
 * - Fuzzy text matching with highlighted results
 * - Categorized command/search results
 * - Recent items section
 * - Keyboard shortcut display
 * - Animated modal overlay with blur
 * - Haptic feedback on selection
 * - Empty state with search hints
 * - Theme-aware styling
 * - Full accessibility support
 *
 * @version 1.0.0
 * @updated 2026-02-14
 *
 * @example
 * ```tsx
 * const commands: CommandItem[] = [
 *   { id: '1', title: 'Go to Dashboard', icon: 'home', category: 'Navigation', action: () => navigate('Dashboard') },
 *   { id: '2', title: 'Create New Task', icon: 'plus', category: 'Actions', action: () => navigate('TaskCreate') },
 *   { id: '3', title: 'Search Tasks', icon: 'search', category: 'Search', action: () => navigate('TasksList') },
 * ];
 *
 * <CommandPalette
 *   visible={showPalette}
 *   onDismiss={() => setShowPalette(false)}
 *   items={commands}
 *   recentIds={['1', '3']}
 *   placeholder="Type a command or search..."
 * />
 * ```
 */

import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import {
  View,
  TextInput,
  FlatList,
  Pressable,
  StyleSheet,
  Modal,
  ViewStyle,
  Keyboard,
  useWindowDimensions,
} from 'react-native';
import Reanimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeOut,
  SlideInUp,
} from 'react-native-reanimated';
import { Text } from './Text';
import { Icon } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing, borderRadius } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// TYPES
// ============================================================================

export interface CommandItem {
  /** Unique identifier */
  id: string;
  /** Display title */
  title: string;
  /** Optional subtitle/description */
  subtitle?: string;
  /** Feather icon name */
  icon?: string;
  /** Category for grouping */
  category?: string;
  /** Keyboard shortcut display */
  shortcut?: string;
  /** Action to perform on selection */
  action: () => void;
  /** Optional keywords for search matching */
  keywords?: string[];
  /** Disabled state */
  disabled?: boolean;
}

// Stable empty array to avoid creating new references on every render
const EMPTY_RECENT_IDS: string[] = [];
const stopPalettePropagation = () => undefined;

export interface CommandPaletteProps {
  /** Whether the palette is visible */
  visible: boolean;
  /** Called when palette should be dismissed */
  onDismiss: () => void;
  /** Available commands/items */
  items: CommandItem[];
  /** IDs of recently used items (shown at top) */
  recentIds?: string[];
  /** Search placeholder */
  placeholder?: string;
  /** Maximum results to show */
  maxResults?: number;
  /** Custom empty state message */
  emptyMessage?: string;
  /** Style override for the palette container */
  style?: ViewStyle;
}

// ============================================================================
// FUZZY SEARCH
// ============================================================================

interface SearchResult {
  item: CommandItem;
  score: number;
  matchedChars: number[];
}

function fuzzyMatch(
  query: string,
  text: string
): { matches: boolean; score: number; matchedChars: number[] } {
  const lowerQuery = query.toLowerCase();
  const lowerText = text.toLowerCase();
  const matchedChars: number[] = [];

  // Exact substring match gets highest score
  const substringIndex = lowerText.indexOf(lowerQuery);
  if (substringIndex !== -1) {
    const chars = Array.from({ length: lowerQuery.length }, (_, i) => substringIndex + i);
    return { matches: true, score: 100 - substringIndex, matchedChars: chars };
  }

  // Fuzzy character matching
  let queryIndex = 0;
  let score = 0;
  let consecutiveBonus = 0;

  for (let i = 0; i < lowerText.length && queryIndex < lowerQuery.length; i++) {
    if (lowerText[i] === lowerQuery[queryIndex]) {
      matchedChars.push(i);
      score += 10 + consecutiveBonus;
      consecutiveBonus += 5;
      queryIndex++;
    } else {
      consecutiveBonus = 0;
    }
  }

  const matches = queryIndex === lowerQuery.length;
  // Bonus for matches at word boundaries
  if (matches) {
    const firstQueryChar = lowerQuery[0] ?? '';
    const startsWithBonus = firstQueryChar && lowerText.startsWith(firstQueryChar) ? 20 : 0;
    score += startsWithBonus;
  }

  return { matches, score, matchedChars };
}

function searchItems(query: string, items: CommandItem[]): SearchResult[] {
  if (!query.trim()) return [];

  const results: SearchResult[] = [];

  for (const item of items) {
    // Search title
    const titleMatch = fuzzyMatch(query, item.title);
    if (titleMatch.matches) {
      results.push({ item, score: titleMatch.score + 50, matchedChars: titleMatch.matchedChars });
      continue;
    }

    // Search subtitle
    if (item.subtitle) {
      const subtitleMatch = fuzzyMatch(query, item.subtitle);
      if (subtitleMatch.matches) {
        results.push({ item, score: subtitleMatch.score + 20, matchedChars: [] });
        continue;
      }
    }

    // Search keywords
    if (item.keywords) {
      for (const keyword of item.keywords) {
        const keywordMatch = fuzzyMatch(query, keyword);
        if (keywordMatch.matches) {
          results.push({ item, score: keywordMatch.score + 10, matchedChars: [] });
          break;
        }
      }
    }

    // Search category
    if (item.category) {
      const categoryMatch = fuzzyMatch(query, item.category);
      if (categoryMatch.matches) {
        results.push({ item, score: categoryMatch.score, matchedChars: [] });
      }
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

// ============================================================================
// HIGHLIGHTED TEXT
// ============================================================================

interface HighlightedTextProps {
  text: string;
  matchedChars: number[];
  color: string;
  highlightColor: string;
}

const HighlightedText: React.FC<HighlightedTextProps> = React.memo(
  ({ text, matchedChars, color, highlightColor }) => {
    if (matchedChars.length === 0) {
      return (
        <Text variant="body" color={color} numberOfLines={1}>
          {text}
        </Text>
      );
    }

    const matchSet = new Set(matchedChars);
    const segments: { text: string; highlighted: boolean }[] = [];
    let current = '';
    let isHighlighted = matchSet.has(0);

    for (let i = 0; i < text.length; i++) {
      const charHighlighted = matchSet.has(i);
      if (charHighlighted !== isHighlighted) {
        if (current) segments.push({ text: current, highlighted: isHighlighted });
        current = text[i] ?? '';
        isHighlighted = charHighlighted;
      } else {
        current += text[i] ?? '';
      }
    }
    if (current) segments.push({ text: current, highlighted: isHighlighted });

    return (
      <Text variant="body" numberOfLines={1}>
        {segments.map((seg, i) => (
          <Text
            key={i}
            color={seg.highlighted ? highlightColor : color}
            weight={seg.highlighted ? 'bold' : 'regular'}
          >
            {seg.text}
          </Text>
        ))}
      </Text>
    );
  }
);

HighlightedText.displayName = 'HighlightedText';

// ============================================================================
// COMMAND ITEM ROW
// ============================================================================

interface CommandRowProps {
  item: CommandItem;
  matchedChars: number[];
  onSelect: (item: CommandItem) => void;
  isSelected: boolean;
  shouldAnimateVisuals: boolean;
}

const CommandRow: React.FC<CommandRowProps> = React.memo(
  ({ item, matchedChars, onSelect, isSelected, shouldAnimateVisuals }) => {
    const { theme } = useTheme();
    const scale = useSharedValue(1);

    const handlePressIn = useCallback(() => {
      if (shouldAnimateVisuals) {
        scale.value = withSpring(0.98, { damping: 15 });
      }
    }, [scale, shouldAnimateVisuals]);

    const handlePressOut = useCallback(() => {
      if (shouldAnimateVisuals) {
        scale.value = withSpring(1, { damping: 15 });
      }
    }, [scale, shouldAnimateVisuals]);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
    }));

    return (
      <Pressable
        onPress={() => onSelect(item)}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={item.disabled}
        accessibilityRole="button"
        accessibilityLabel={item.title}
        accessibilityHint={item.subtitle}
        accessibilityState={{ disabled: item.disabled, selected: isSelected }}
      >
        <Reanimated.View
          style={[
            styles.commandRow,
            {
              backgroundColor: isSelected
                ? withOpacity(theme.colors.interactive.primary, 0.08)
                : 'transparent',
              borderRadius: borderRadius.lg,
              opacity: item.disabled ? 0.4 : 1,
              minHeight: 52,
            },
            animatedStyle,
          ]}
        >
          {/* Icon */}
          {item.icon && (
            <View
              style={[
                styles.iconContainer,
                {
                  backgroundColor: withOpacity(theme.colors.interactive.primary, 0.1),
                  borderRadius: borderRadius.md,
                },
              ]}
            >
              <Icon name={item.icon} size={18} color={theme.colors.interactive.primary} />
            </View>
          )}

          {/* Content */}
          <View style={styles.commandContent}>
            <HighlightedText
              text={item.title}
              matchedChars={matchedChars}
              color={theme.colors.text.primary}
              highlightColor={theme.colors.interactive.primary}
            />
            {item.subtitle && (
              <Text variant="caption" color={theme.colors.text.tertiary} numberOfLines={1}>
                {item.subtitle}
              </Text>
            )}
          </View>

          {/* Shortcut badge */}
          {item.shortcut && (
            <View
              style={[
                styles.shortcutBadge,
                {
                  backgroundColor: theme.colors.surface.secondary,
                  borderRadius: borderRadius.sm,
                },
              ]}
            >
              <Text variant="caption" color={theme.colors.text.tertiary} size={11}>
                {item.shortcut}
              </Text>
            </View>
          )}

          {/* Chevron */}
          <Icon name="chevron-right" size={16} color={theme.colors.text.tertiary} />
        </Reanimated.View>
      </Pressable>
    );
  }
);

CommandRow.displayName = 'CommandRow';

// ============================================================================
// CATEGORY HEADER
// ============================================================================

interface CategoryHeaderProps {
  title: string;
}

const CategoryHeader: React.FC<CategoryHeaderProps> = ({ title }) => {
  const { theme } = useTheme();

  return (
    <View style={styles.categoryHeader}>
      <Text variant="caption" color={theme.colors.text.tertiary} weight="semibold" size={11}>
        {title.toUpperCase()}
      </Text>
    </View>
  );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  visible,
  onDismiss,
  items,
  recentIds = EMPTY_RECENT_IDS,
  placeholder = 'Type a command or search...',
  maxResults = 20,
  emptyMessage = 'No results found',
  style,
}) => {
  const { theme } = useTheme();
  const { trigger } = useHaptic();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { screenReader, reduceMotion } = useAccessibilitySnapshot();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);

  const [query, setQuery] = useState('');
  const [selectedResultIndex, setSelectedResultIndex] = useState(0);

  // Reset state when opening
  useEffect(() => {
    if (visible) {
      setQuery('');
      setSelectedResultIndex(0);
      // Focus input after animation
      const focusDelay = shouldAnimateVisuals ? 180 : 0;
      setTimeout(() => inputRef.current?.focus(), focusDelay);
    }
  }, [visible, shouldAnimateVisuals]);

  // Build display list
  const displayList = useMemo(() => {
    type DisplayItem =
      | { type: 'category'; title: string; key: string }
      | { type: 'item'; item: CommandItem; matchedChars: number[]; key: string };

    const result: DisplayItem[] = [];

    if (query.trim()) {
      // Search results
      const searchResults = searchItems(query, items).slice(0, maxResults);

      // Group by category
      const byCategory = new Map<string, SearchResult[]>();
      for (const sr of searchResults) {
        const cat = sr.item.category || 'Results';
        if (!byCategory.has(cat)) byCategory.set(cat, []);
        byCategory.get(cat)!.push(sr);
      }

      for (const [category, results] of byCategory) {
        result.push({ type: 'category', title: category, key: `cat-${category}` });
        for (const sr of results) {
          result.push({
            type: 'item',
            item: sr.item,
            matchedChars: sr.matchedChars,
            key: sr.item.id,
          });
        }
      }
    } else {
      // No query - show recent + all by category
      const recentIdSet = new Set(recentIds);

      if (recentIds.length > 0) {
        const recentItems = recentIds
          .map((id) => items.find((item) => item.id === id))
          .filter((item): item is CommandItem => !!item);

        if (recentItems.length > 0) {
          result.push({ type: 'category', title: 'Recent', key: 'cat-recent' });
          for (const item of recentItems) {
            result.push({ type: 'item', item, matchedChars: [], key: `recent-${item.id}` });
          }
        }
      }

      // All items by category
      const byCategory = new Map<string, CommandItem[]>();
      for (const item of items) {
        if (recentIdSet.has(item.id)) {
          continue;
        }
        const cat = item.category || 'Commands';
        if (!byCategory.has(cat)) byCategory.set(cat, []);
        byCategory.get(cat)!.push(item);
      }

      for (const [category, catItems] of byCategory) {
        result.push({ type: 'category', title: category, key: `cat-${category}` });
        for (const item of catItems) {
          result.push({ type: 'item', item, matchedChars: [], key: item.id });
        }
      }
    }

    return result;
  }, [query, items, recentIds, maxResults]);

  // Count selectable items
  const selectableItems = useMemo(
    () => displayList.filter((d) => d.type === 'item'),
    [displayList]
  );

  useEffect(() => {
    setSelectedResultIndex((current) =>
      selectableItems.length === 0 ? 0 : Math.min(current, selectableItems.length - 1)
    );
  }, [selectableItems.length]);

  const handleSelect = useCallback(
    (item: CommandItem) => {
      if (item.disabled) return;
      if (!screenReader) {
        trigger('light');
      }
      Keyboard.dismiss();
      onDismiss();
      // Small delay to let dismiss animate
      setTimeout(() => item.action(), 200);
    },
    [onDismiss, trigger, screenReader]
  );

  const handleBackdropPress = useCallback(() => {
    Keyboard.dismiss();
    onDismiss();
  }, [onDismiss]);

  const handleClearSearch = useCallback(() => {
    setQuery('');
  }, []);

  const handleSubmitSearch = useCallback(() => {
    const selected = selectableItems[selectedResultIndex];
    if (selected?.type === 'item') {
      handleSelect(selected.item);
    }
  }, [handleSelect, selectableItems, selectedResultIndex]);

  const renderItem = useCallback(
    ({ item: displayItem }: { item: (typeof displayList)[number] }) => {
      if (displayItem.type === 'category') {
        return <CategoryHeader title={displayItem.title} />;
      }

      const itemIndex = selectableItems.findIndex(
        (s) => s.type === 'item' && s.key === displayItem.key
      );

      return (
        <CommandRow
          item={displayItem.item}
          matchedChars={displayItem.matchedChars}
          onSelect={handleSelect}
          isSelected={itemIndex === selectedResultIndex}
          shouldAnimateVisuals={shouldAnimateVisuals}
        />
      );
    },
    [handleSelect, selectedResultIndex, selectableItems, shouldAnimateVisuals]
  );

  const hasResults = displayList.some((d) => d.type === 'item');

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onDismiss}
      statusBarTranslucent
    >
      {/* Backdrop */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close command palette"
        style={[
          styles.backdrop,
          {
            backgroundColor: theme.colors.background.overlay,
            paddingTop: Math.max(insets.top + spacing[6], screenHeight * 0.08),
          },
        ]}
        onPress={handleBackdropPress}
      >
        {/* Palette container - stop propagation */}
        <Reanimated.View
          entering={shouldAnimateVisuals ? SlideInUp.springify().damping(18) : undefined}
          exiting={shouldAnimateVisuals ? FadeOut.duration(140) : undefined}
          style={{ width: '100%' }}
        >
          <Pressable
            accessibilityRole="summary"
            accessibilityLabel="Command palette"
            accessibilityViewIsModal
            style={[
              styles.paletteContainer,
              {
                backgroundColor: theme.colors.surface.primary,
                borderRadius: borderRadius.xl,
                borderWidth: 1,
                borderColor: theme.colors.border.secondary,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.25,
                shadowRadius: 24,
                elevation: 24,
                maxWidth: Math.min(560, screenWidth - spacing[8]),
                maxHeight: Math.min(screenHeight * 0.72, 560),
              },
              style,
            ]}
            onPress={stopPalettePropagation}
          >
            {/* Search Input */}
            <View
              style={[
                styles.searchContainer,
                {
                  borderBottomWidth: 1,
                  borderBottomColor: theme.colors.border.secondary,
                },
              ]}
            >
              <Icon name="search" size={20} color={theme.colors.text.tertiary} />
              <TextInput
                ref={inputRef}
                value={query}
                onChangeText={setQuery}
                placeholder={placeholder}
                placeholderTextColor={theme.colors.text.disabled}
                accessibilityLabel="Command search"
                accessibilityHint="Type to search commands"
                style={[
                  styles.searchInput,
                  {
                    color: theme.colors.text.primary,
                    fontSize: 16,
                  },
                ]}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="go"
                onSubmitEditing={handleSubmitSearch}
              />
              {query.length > 0 && (
                <Pressable
                  onPress={handleClearSearch}
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                  hitSlop={8}
                >
                  <Icon name="x" size={18} color={theme.colors.text.tertiary} />
                </Pressable>
              )}
            </View>

            {/* Results */}
            {hasResults ? (
              <FlatList
                data={displayList}
                renderItem={renderItem}
                keyExtractor={(item) => item.key}
                style={styles.resultsList}
                contentContainerStyle={{ paddingVertical: spacing[1] }}
                keyboardShouldPersistTaps="handled"
                initialNumToRender={12}
                removeClippedSubviews
                maxToRenderPerBatch={15}
                windowSize={5}
              />
            ) : query.trim() ? (
              // Empty state for search
              <View style={styles.emptyState}>
                <Icon name="search" size={32} color={theme.colors.text.disabled} />
                <Text
                  variant="body"
                  color={theme.colors.text.tertiary}
                  align="center"
                  style={{ marginTop: spacing[2] }}
                >
                  {emptyMessage}
                </Text>
                <Text
                  variant="caption"
                  color={theme.colors.text.disabled}
                  align="center"
                  style={{ marginTop: spacing[1] }}
                >
                  Try a different search term
                </Text>
              </View>
            ) : null}

            {/* Footer hint */}
            <View
              style={[
                styles.footer,
                {
                  borderTopWidth: 1,
                  borderTopColor: theme.colors.border.secondary,
                },
              ]}
            >
              <Text variant="caption" color={theme.colors.text.disabled} size={11}>
                Tap to select
              </Text>
            </View>
          </Pressable>
        </Reanimated.View>
      </Pressable>
    </Modal>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
  },
  paletteContainer: {
    width: '100%',
    overflow: 'hidden',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    gap: spacing[3],
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
  },
  resultsList: {
    maxHeight: 400,
    paddingHorizontal: spacing[2],
  },
  commandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2.5],
    gap: spacing[3],
  },
  iconContainer: {
    width: spacing[9],
    height: spacing[9],
    alignItems: 'center',
    justifyContent: 'center',
  },
  commandContent: {
    flex: 1,
    gap: 2,
  },
  shortcutBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[0.5],
  },
  categoryHeader: {
    paddingHorizontal: spacing[3],
    paddingTop: spacing[3],
    paddingBottom: spacing[1],
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[8],
    paddingHorizontal: spacing[4],
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    gap: spacing[4],
  },
});

export default CommandPalette;
