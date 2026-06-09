/**
 * Design System V2 - Keyboard Shortcuts Component
 *
 * Premium command palette style keyboard shortcuts with animations.
 *
 * Features:
 * - Command palette modal with glass effect
 * - Animated shortcut list
 * - Search/filter functionality
 * - Spring animations
 * - 100% token compliance
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Platform,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
  Layout,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { useTheme } from '../theme/ThemeProvider';
import { spacing, borderRadius, typography, iconSize } from '../tokens';
import Icon from '../components/Icon';

// ============================================================================
// TYPES
// ============================================================================

export interface Shortcut {
  id: string;
  key: string;
  modifiers?: Array<'ctrl' | 'alt' | 'shift' | 'meta' | 'cmd'>;
  description: string;
  action: () => void;
  scope?: string;
  enabled?: boolean;
  preventDefault?: boolean;
  category?: string;
  icon?: string;
}

export interface KeyboardShortcutsProps {
  shortcuts: Shortcut[];
  global?: boolean;
  disabled?: boolean;
  showHelp?: boolean;
  helpKey?: string;
  onShortcutTrigger?: (shortcut: Shortcut) => void;
  /** Command palette variant */
  variant?: 'modal' | 'palette';
  /** Glass effect intensity */
  glassIntensity?: 'light' | 'medium' | 'heavy';
  /** Show search input */
  searchable?: boolean;
  /** Placeholder for search */
  searchPlaceholder?: string;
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
// ANIMATED SHORTCUT ROW
// ============================================================================

interface ShortcutRowProps {
  shortcut: Shortcut;
  index: number;
  onPress: () => void;
  formatKey: (shortcut: Shortcut) => string;
  isHighlighted?: boolean;
}

const AnimatedShortcutRow: React.FC<ShortcutRowProps> = ({
  shortcut,
  index,
  onPress,
  formatKey,
  isHighlighted,
}) => {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(0.98, SPRING_CONFIG);
  }, []);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, SPRING_CONFIG);
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View entering={FadeIn.delay(index * 50).duration(200)} layout={Layout.springify()}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`${shortcut.description}. Shortcut ${formatKey(shortcut)}`}
        style={[
          styles.shortcutRow,
          {
            backgroundColor: isHighlighted ? theme.colors.surface.secondary : 'transparent',
          },
        ]}
      >
        <Animated.View style={[styles.shortcutRowInner, animatedStyle]}>
          {shortcut.icon && (
            <View style={[styles.shortcutIcon, { backgroundColor: theme.colors.surface.tertiary }]}>
              <Icon
                name={shortcut.icon as any}
                size={iconSize.md}
                color={theme.colors.text.secondary}
              />
            </View>
          )}
          <Text
            style={[styles.shortcutDescription, { color: theme.colors.text.primary }]}
            numberOfLines={1}
          >
            {shortcut.description}
          </Text>
          <View style={[styles.shortcutKey, { backgroundColor: theme.colors.surface.tertiary }]}>
            <Text style={[styles.shortcutKeyText, { color: theme.colors.text.secondary }]}>
              {formatKey(shortcut)}
            </Text>
          </View>
        </Animated.View>
      </TouchableOpacity>
    </Animated.View>
  );
};

// ============================================================================
// KEYBOARD SHORTCUTS COMPONENT
// ============================================================================

export const KeyboardShortcuts: React.FC<KeyboardShortcutsProps> = ({
  shortcuts,
  global = false,
  disabled = false,
  showHelp = true,
  helpKey = '?',
  onShortcutTrigger,
  variant = 'palette',
  glassIntensity = 'medium',
  searchable = true,
  searchPlaceholder = 'Search shortcuts...',
}) => {
  const { theme, isDark } = useTheme();
  const [showHelpModal, setShowHelpModal] = useState(false);
  const activeScope = global ? 'global' : 'global';
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const shortcutsRef = useRef<Map<string, Shortcut>>(new Map());
  const searchInputRef = useRef<React.ElementRef<typeof TextInput>>(null);

  // Glass intensity mapping
  const blurIntensity = useMemo(() => {
    switch (glassIntensity) {
      case 'light':
        return 30;
      case 'medium':
        return 60;
      case 'heavy':
        return 90;
      default:
        return 60;
    }
  }, [glassIntensity]);

  const formatShortcutKey = useCallback((shortcut: Shortcut): string => {
    const parts: string[] = [];

    if (shortcut.modifiers) {
      if (shortcut.modifiers.includes('cmd') || shortcut.modifiers.includes('meta')) {
        parts.push(Platform.OS === 'ios' ? 'Cmd' : 'Ctrl');
      }
      if (shortcut.modifiers.includes('ctrl')) parts.push('Ctrl');
      if (shortcut.modifiers.includes('alt')) parts.push('Alt');
      if (shortcut.modifiers.includes('shift')) parts.push('Shift');
    }

    parts.push(shortcut.key.toUpperCase());
    return parts.join('+');
  }, []);

  const generateShortcutKey = useCallback((shortcut: Shortcut): string => {
    const modifiers = shortcut.modifiers || [];
    const sortedModifiers = [...modifiers].sort();
    return `${sortedModifiers.join('+')}+${shortcut.key.toLowerCase()}`;
  }, []);

  const handleKeyPress = useCallback(
    (event: KeyboardEvent) => {
      if (disabled) return;

      const key = event.key?.toLowerCase();
      if (!key) return;

      const modifiers: string[] = [];

      if (event.ctrlKey) modifiers.push('ctrl');
      if (event.altKey) modifiers.push('alt');
      if (event.shiftKey) modifiers.push('shift');
      if (event.metaKey) modifiers.push('meta');

      const shortcutKey = `${modifiers.sort().join('+')}${modifiers.length > 0 ? '+' : ''}${key}`;

      // Check for help key
      if (showHelp && key === helpKey.toLowerCase() && modifiers.length === 0) {
        setShowHelpModal(true);
        event.preventDefault?.();
        return;
      }

      // Find matching shortcut
      const shortcut = shortcutsRef.current.get(shortcutKey);
      if (shortcut && shortcut.enabled !== false) {
        if (!shortcut.scope || shortcut.scope === activeScope || shortcut.scope === 'global') {
          if (shortcut.preventDefault !== false) {
            event.preventDefault?.();
          }
          shortcut.action();
          onShortcutTrigger?.(shortcut);
        }
      }
    },
    [disabled, showHelp, helpKey, activeScope, onShortcutTrigger]
  );

  useEffect(() => {
    // Build shortcuts map
    shortcutsRef.current.clear();
    shortcuts.forEach((shortcut) => {
      const key = generateShortcutKey(shortcut);
      shortcutsRef.current.set(key, shortcut);
    });
  }, [shortcuts, generateShortcutKey]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const listener = (event: any) => handleKeyPress(event);
      window.addEventListener('keydown', listener);
      return () => window.removeEventListener('keydown', listener);
    }

    return undefined;
  }, [handleKeyPress]);

  // Focus search input when modal opens
  useEffect(() => {
    if (showHelpModal && searchable) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 300);
    } else {
      setSearchQuery('');
      setHighlightedIndex(0);
    }
  }, [showHelpModal, searchable]);

  // Filter and categorize shortcuts
  const filteredShortcuts = useMemo(() => {
    let filtered = shortcuts;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = shortcuts.filter(
        (s) =>
          s.description.toLowerCase().includes(query) ||
          s.key.toLowerCase().includes(query) ||
          s.category?.toLowerCase().includes(query)
      );
    }

    // Group by category
    const categories = new Map<string, Shortcut[]>();
    filtered.forEach((shortcut) => {
      const category = shortcut.category || 'General';
      if (!categories.has(category)) {
        categories.set(category, []);
      }
      categories.get(category)!.push(shortcut);
    });

    return Array.from(categories.entries());
  }, [shortcuts, searchQuery]);

  const handleShortcutPress = useCallback(
    (shortcut: Shortcut) => {
      shortcut.action();
      onShortcutTrigger?.(shortcut);
      setShowHelpModal(false);
    },
    [onShortcutTrigger]
  );

  const renderCommandPalette = () => (
    <Modal
      visible={showHelpModal}
      animationType="none"
      transparent
      onRequestClose={() => setShowHelpModal(false)}
    >
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={() => setShowHelpModal(false)}
        accessibilityRole="button"
        accessibilityLabel="Close keyboard shortcuts"
      >
        <Animated.View
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(150)}
          style={styles.overlayBackground}
        >
          <BlurView
            intensity={blurIntensity}
            tint={isDark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </TouchableOpacity>

      <Animated.View
        entering={SlideInDown.springify().damping(20).stiffness(200)}
        exiting={SlideOutDown.duration(200)}
        style={styles.paletteContainer}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
          accessibilityRole="button"
          accessibilityLabel="Keyboard shortcuts dialog"
        >
          <View
            style={[
              styles.paletteContent,
              {
                backgroundColor: isDark
                  ? `${theme.colors.surface.elevated}F0`
                  : `${theme.colors.surface.primary}F5`,
                borderColor: theme.colors.border.primary,
              },
            ]}
          >
            {/* Header with search */}
            <View
              style={[styles.paletteHeader, { borderBottomColor: theme.colors.border.primary }]}
            >
              <View style={styles.searchContainer}>
                <Icon name="search" size={iconSize.lg} color={theme.colors.text.tertiary} />
                <TextInput
                  ref={searchInputRef}
                  style={[styles.searchInput, { color: theme.colors.text.primary }]}
                  placeholder={searchPlaceholder}
                  placeholderTextColor={theme.colors.text.tertiary}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoCapitalize="none"
                  autoCorrect={false}
                  accessibilityLabel="Search keyboard shortcuts"
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setSearchQuery('')}
                    accessibilityRole="button"
                    accessibilityLabel="Clear keyboard shortcut search"
                  >
                    <Icon name="x" size={iconSize.md} color={theme.colors.text.tertiary} />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Shortcuts list */}
            <ScrollView
              style={styles.shortcutsList}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {filteredShortcuts.length === 0 ? (
                <View style={styles.emptyState}>
                  <Icon name="search" size={iconSize['2xl']} color={theme.colors.text.tertiary} />
                  <Text style={[styles.emptyStateText, { color: theme.colors.text.tertiary }]}>
                    No shortcuts found
                  </Text>
                </View>
              ) : (
                filteredShortcuts.map(([category, categoryShortcuts], catIndex) => (
                  <View key={category} style={styles.category}>
                    <Text style={[styles.categoryTitle, { color: theme.colors.text.tertiary }]}>
                      {category}
                    </Text>
                    {categoryShortcuts.map((shortcut, index) => (
                      <AnimatedShortcutRow
                        key={shortcut.id}
                        shortcut={shortcut}
                        index={catIndex * 10 + index}
                        onPress={() => handleShortcutPress(shortcut)}
                        formatKey={formatShortcutKey}
                        isHighlighted={highlightedIndex === catIndex * 10 + index}
                      />
                    ))}
                  </View>
                ))
              )}
            </ScrollView>

            {/* Footer */}
            <View style={[styles.paletteFooter, { borderTopColor: theme.colors.border.primary }]}>
              <View style={styles.footerHint}>
                <View
                  style={[styles.footerKey, { backgroundColor: theme.colors.surface.tertiary }]}
                >
                  <Text style={[styles.footerKeyText, { color: theme.colors.text.secondary }]}>
                    Enter
                  </Text>
                </View>
                <Text style={[styles.footerText, { color: theme.colors.text.tertiary }]}>Run</Text>
              </View>
              <View style={styles.footerHint}>
                <View
                  style={[styles.footerKey, { backgroundColor: theme.colors.surface.tertiary }]}
                >
                  <Text style={[styles.footerKeyText, { color: theme.colors.text.secondary }]}>
                    esc
                  </Text>
                </View>
                <Text style={[styles.footerText, { color: theme.colors.text.tertiary }]}>
                  Close
                </Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    </Modal>
  );

  return (
    <>
      <View style={styles.container} />
      {showHelp && renderCommandPalette()}
    </>
  );
};

// ============================================================================
// SHORTCUT MANAGER CLASS
// ============================================================================

export class ShortcutManager {
  private static instance: ShortcutManager;
  private shortcuts: Map<string, Shortcut> = new Map();
  private scopes: Set<string> = new Set(['global']);
  private activeScope: string = 'global';

  static getInstance(): ShortcutManager {
    if (!ShortcutManager.instance) {
      ShortcutManager.instance = new ShortcutManager();
    }
    return ShortcutManager.instance;
  }

  register(shortcut: Shortcut) {
    this.shortcuts.set(shortcut.id, shortcut);
    if (shortcut.scope) {
      this.scopes.add(shortcut.scope);
    }
  }

  unregister(id: string) {
    this.shortcuts.delete(id);
  }

  setScope(scope: string) {
    if (this.scopes.has(scope)) {
      this.activeScope = scope;
    }
  }

  getActiveScope(): string {
    return this.activeScope;
  }

  getShortcuts(scope?: string): Shortcut[] {
    return Array.from(this.shortcuts.values()).filter(
      (s) => !scope || s.scope === scope || s.scope === 'global'
    );
  }

  trigger(id: string) {
    const shortcut = this.shortcuts.get(id);
    if (shortcut && shortcut.enabled !== false) {
      shortcut.action();
    }
  }
}

// ============================================================================
// HOOK
// ============================================================================

export const useKeyboardShortcut = (
  key: string,
  action: () => void,
  options?: {
    modifiers?: Array<'ctrl' | 'alt' | 'shift' | 'meta' | 'cmd'>;
    scope?: string;
    enabled?: boolean;
    description?: string;
    category?: string;
    icon?: string;
  }
) => {
  const manager = ShortcutManager.getInstance();
  const idRef = useRef(`shortcut-${Date.now()}-${Math.random()}`);

  useEffect(() => {
    const shortcut: Shortcut = {
      id: idRef.current,
      key,
      action,
      ...options,
      description: options?.description || `Shortcut for ${key}`,
    };

    manager.register(shortcut);

    return () => {
      manager.unregister(idRef.current);
    };
  }, [key, action, options, manager]);

  const trigger = useCallback(() => {
    manager.trigger(idRef.current);
  }, [manager]);

  return { trigger };
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

export const CommandPalette: React.FC<Omit<KeyboardShortcutsProps, 'variant'>> = (props) => (
  <KeyboardShortcuts {...props} variant="palette" />
);

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: 0,
    height: 0,
  },
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: 100,
  },
  overlayBackground: {
    ...StyleSheet.absoluteFillObject,
  },
  paletteContainer: {
    position: 'absolute',
    top: 100,
    left: spacing[4],
    right: spacing[4],
    maxWidth: 560,
    alignSelf: 'center',
  },
  paletteContent: {
    borderRadius: borderRadius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    maxHeight: 480,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 16,
  },
  paletteHeader: {
    padding: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  searchInput: {
    flex: 1,
    fontSize: typography.fontSize.md,
    fontFamily: typography.fontFamily.regular,
    paddingVertical: spacing[1],
  },
  shortcutsList: {
    maxHeight: 320,
    paddingVertical: spacing[2],
  },
  category: {
    paddingHorizontal: spacing[3],
    marginBottom: spacing[3],
  },
  categoryTitle: {
    fontSize: typography.fontSize.xs,
    fontFamily: typography.fontFamily.semiBold,
    textTransform: 'uppercase',
    letterSpacing: typography.letterSpacing.wide,
    marginBottom: spacing[2],
  },
  shortcutRow: {
    borderRadius: borderRadius.md,
    marginVertical: spacing[0.5],
  },
  shortcutRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[2],
    gap: spacing[3],
  },
  shortcutIcon: {
    width: 28,
    height: 28,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutDescription: {
    flex: 1,
    fontSize: typography.fontSize.sm,
    fontFamily: typography.fontFamily.regular,
  },
  shortcutKey: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
  },
  shortcutKeyText: {
    fontSize: typography.fontSize.xs,
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
    fontWeight: '500',
  },
  paletteFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    padding: spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing[4],
  },
  footerHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  footerKey: {
    paddingHorizontal: spacing[1.5],
    paddingVertical: spacing[0.5],
    borderRadius: borderRadius.xs,
  },
  footerKeyText: {
    fontSize: typography.fontSize.xs,
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
    fontWeight: '500',
  },
  footerText: {
    fontSize: typography.fontSize.xs,
    fontFamily: typography.fontFamily.regular,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[8],
    gap: spacing[3],
  },
  emptyStateText: {
    fontSize: typography.fontSize.sm,
    fontFamily: typography.fontFamily.regular,
  },
});

export default KeyboardShortcuts;
