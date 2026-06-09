/**
 * Design System V2 - Component Playground
 *
 * Interactive in-app component explorer with prop controls,
 * theme switching, and live preview. An in-app Storybook alternative.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 *
 * @example
 * ```tsx
 * // Define component stories
 * const stories: PlaygroundStory[] = [
 *   {
 *     name: 'Button',
 *     category: 'Actions',
 *     component: Button,
 *     defaultProps: { children: 'Click Me' },
 *     propControls: [
 *       { name: 'variant', type: 'select', options: ['primary', 'secondary', 'outline', 'ghost'] },
 *       { name: 'size', type: 'select', options: ['sm', 'md', 'lg'] },
 *       { name: 'loading', type: 'boolean' },
 *       { name: 'disabled', type: 'boolean' },
 *       { name: 'children', type: 'text', label: 'Label' },
 *     ],
 *   },
 * ];
 *
 * <ComponentPlayground stories={stories} />
 * ```
 */

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  StyleSheet,
  ViewStyle,
  FlatList,
  ListRenderItemInfo,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Text } from './Text';
import { Icon } from './Icon';
import { Input } from './Input';
import { Switch } from './Switch';
import { SearchBar } from './SearchBar';
import { Card } from './Card';
import { VStack, HStack } from './Stack';
import { Chip, ChipGroup } from './Chip';
import { SegmentedControl } from './SegmentedControl';
import { Screen } from './screen';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, borderRadius, fontFamilies } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// TYPES
// ============================================================================

export type PropControlType = 'text' | 'number' | 'boolean' | 'select' | 'color';

export interface PropControl {
  /** Prop name */
  name: string;
  /** Display label (defaults to name) */
  label?: string;
  /** Control type */
  type: PropControlType;
  /** Options for select type */
  options?: string[];
  /** Default value */
  defaultValue?: any;
  /** Min value for number */
  min?: number;
  /** Max value for number */
  max?: number;
}

export interface PlaygroundStory {
  /** Story name */
  name: string;
  /** Category for grouping */
  category?: string;
  /** The component to render */
  component: React.ComponentType<any>;
  /** Default props */
  defaultProps?: Record<string, any>;
  /** Interactive prop controls */
  propControls?: PropControl[];
  /** Static description */
  description?: string;
  /** Wrapper style for the preview */
  previewStyle?: ViewStyle;
}

export interface ComponentPlaygroundProps {
  /** Available stories */
  stories: PlaygroundStory[];
  /** Style override */
  style?: ViewStyle;
}

// ============================================================================
// PROP CONTROL RENDERER
// ============================================================================

interface ControlRendererProps {
  control: PropControl;
  value: any;
  onChange: (value: any) => void;
}

const ControlRenderer: React.FC<ControlRendererProps> = ({ control, value, onChange }) => {
  const { theme } = useTheme();
  const renderSelectOption = useCallback(
    ({ item: option }: ListRenderItemInfo<string>) => (
      <Chip label={option} selected={value === option} onPress={() => onChange(option)} size="sm" />
    ),
    [onChange, value]
  );

  switch (control.type) {
    case 'boolean':
      return (
        <View style={styles.controlRow}>
          <Text variant="body" color={theme.colors.text.secondary}>
            {control.label || control.name}
          </Text>
          <Switch value={!!value} onValueChange={onChange} />
        </View>
      );

    case 'text':
      return (
        <Input
          label={control.label || control.name}
          value={String(value || '')}
          onChangeText={onChange}
          size="sm"
        />
      );

    case 'number':
      return (
        <Input
          label={control.label || control.name}
          value={value !== undefined ? String(value) : ''}
          onChangeText={(t) => onChange(parseFloat(t) || 0)}
          keyboardType="numeric"
          size="sm"
        />
      );

    case 'select':
      return (
        <View>
          <Text
            variant="caption"
            color={theme.colors.text.secondary}
            style={{ marginBottom: spacing[1] }}
          >
            {control.label || control.name}
          </Text>
          <FlatList
            horizontal
            data={control.options ?? []}
            keyExtractor={(option) => option}
            renderItem={renderSelectOption}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.controlOptionsRow}
          />
        </View>
      );

    default:
      return null;
  }
};

// ============================================================================
// STORY VIEWER
// ============================================================================

interface StoryViewerProps {
  story: PlaygroundStory;
  onBack: () => void;
}

const StoryViewer: React.FC<StoryViewerProps> = ({ story, onBack }) => {
  const { theme } = useTheme();
  const { light, success } = useHaptic();
  const { screenReader } = useAccessibilitySnapshot();
  const Component = story.component;

  // Initialize props from controls
  const initialProps = useMemo(() => {
    const props: Record<string, any> = { ...story.defaultProps };
    story.propControls?.forEach((control) => {
      if (control.defaultValue !== undefined && props[control.name] === undefined) {
        props[control.name] = control.defaultValue;
      }
    });
    return props;
  }, [story]);

  const [liveProps, setLiveProps] = useState<Record<string, any>>(initialProps);
  const [showControls, setShowControls] = useState(true);
  const [copiedProps, setCopiedProps] = useState(false);

  const updateProp = useCallback((name: string, value: any) => {
    setLiveProps((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleReset = useCallback(() => {
    if (!screenReader) {
      light();
    }
    setLiveProps(initialProps);
  }, [initialProps, light, screenReader]);

  const handleCopyProps = useCallback(async () => {
    await Clipboard.setStringAsync(JSON.stringify(liveProps, null, 2));
    if (!screenReader) {
      success();
    }
    setCopiedProps(true);
    setTimeout(() => setCopiedProps(false), 1600);
  }, [liveProps, screenReader, success]);

  return (
    <Screen headerTitle={story.name} showBack onBack={onBack} scroll>
      <VStack spacing={4} p={4}>
        {/* Description */}
        {story.description && (
          <Text variant="body" color={theme.colors.text.secondary}>
            {story.description}
          </Text>
        )}

        {/* Preview */}
        <Card variant="outlined" padding="lg">
          <View style={styles.sectionHeader}>
            <Text variant="caption" color={theme.colors.text.tertiary} weight="semibold">
              PREVIEW
            </Text>
            <Pressable
              onPress={handleReset}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.headerAction,
                {
                  backgroundColor: withOpacity(
                    theme.colors.interactive.primary,
                    pressed ? 0.16 : 0.1
                  ),
                },
              ]}
            >
              <Icon name="refresh-cw" size={14} color={theme.colors.interactive.primary} />
              <Text
                variant="caption"
                color={theme.colors.interactive.primary}
                style={{ marginLeft: spacing[1] }}
              >
                Reset
              </Text>
            </Pressable>
          </View>
          <View
            style={[
              styles.preview,
              {
                backgroundColor: withOpacity(
                  theme.colors.surface.secondary,
                  theme.isDark ? 0.72 : 0.92
                ),
                borderColor: withOpacity(theme.colors.border.primary, theme.isDark ? 0.55 : 0.75),
              },
              story.previewStyle,
            ]}
          >
            <Component {...liveProps} />
          </View>
        </Card>

        {/* Controls */}
        {story.propControls && story.propControls.length > 0 && (
          <Card variant="filled" padding="md">
            <Pressable
              onPress={() => setShowControls(!showControls)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.controlsHeader, pressed && { opacity: 0.9 }]}
            >
              <Text variant="body" weight="semibold" color={theme.colors.text.primary}>
                Props
              </Text>
              <Icon
                name={showControls ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={theme.colors.text.secondary}
              />
            </Pressable>

            {showControls && (
              <VStack spacing={3} style={{ marginTop: spacing[3] }}>
                {story.propControls.map((control) => (
                  <ControlRenderer
                    key={control.name}
                    control={control}
                    value={liveProps[control.name]}
                    onChange={(value) => updateProp(control.name, value)}
                  />
                ))}
              </VStack>
            )}
          </Card>
        )}

        {/* Current props display */}
        <Card variant="flat" padding="sm">
          <View style={styles.sectionHeader}>
            <Text variant="caption" color={theme.colors.text.tertiary} weight="semibold">
              CURRENT PROPS
            </Text>
            <Pressable
              onPress={handleCopyProps}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.headerAction,
                {
                  backgroundColor: withOpacity(
                    copiedProps ? theme.colors.semantic.success : theme.colors.interactive.primary,
                    pressed ? 0.18 : 0.1
                  ),
                },
              ]}
            >
              <Icon
                name={copiedProps ? 'check' : 'clipboard'}
                size={14}
                color={
                  copiedProps ? theme.colors.semantic.success : theme.colors.interactive.primary
                }
              />
              <Text
                variant="caption"
                color={
                  copiedProps ? theme.colors.semantic.success : theme.colors.interactive.primary
                }
                style={{ marginLeft: spacing[1] }}
              >
                {copiedProps ? 'Copied' : 'Copy'}
              </Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            style={[
              styles.propsCodeSurface,
              {
                backgroundColor: withOpacity(
                  theme.colors.background.overlay,
                  theme.isDark ? 0.3 : 0.06
                ),
                borderColor: withOpacity(theme.colors.border.primary, theme.isDark ? 0.5 : 0.7),
              },
            ]}
            contentContainerStyle={{ padding: spacing[3] }}
            showsHorizontalScrollIndicator={false}
          >
            <Text
              variant="caption"
              color={theme.colors.text.secondary}
              style={{ fontFamily: fontFamilies.mono, lineHeight: 18 }}
            >
              {JSON.stringify(liveProps, null, 2)}
            </Text>
          </ScrollView>
        </Card>
      </VStack>
    </Screen>
  );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const ComponentPlayground: React.FC<ComponentPlaygroundProps> = ({ stories, style }) => {
  const { theme } = useTheme();
  const { light } = useHaptic();
  const { screenReader } = useAccessibilitySnapshot();
  const [selectedStory, setSelectedStory] = useState<PlaygroundStory | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Get unique categories
  const categories = useMemo(() => {
    const cats = new Set<string>();
    stories.forEach((s) => {
      if (s.category) cats.add(s.category);
    });
    return ['All', ...Array.from(cats)];
  }, [stories]);

  // Filter stories
  const filteredStories = useMemo(() => {
    return stories.filter((s) => {
      const matchesSearch =
        !searchQuery ||
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.category?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory =
        !selectedCategory || selectedCategory === 'All' || s.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [stories, searchQuery, selectedCategory]);

  // Group by category
  const groupedStories = useMemo(() => {
    const groups = new Map<string, PlaygroundStory[]>();
    filteredStories.forEach((s) => {
      const cat = s.category || 'Uncategorized';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat)!.push(s);
    });
    return groups;
  }, [filteredStories]);
  const handleBackToStories = useCallback(() => {
    setSelectedStory(null);
  }, []);
  const handleStorySelect = useCallback(
    (story: PlaygroundStory) => {
      if (!screenReader) {
        light();
      }
      setSelectedStory(story);
    },
    [light, screenReader]
  );
  const renderCategoryChip = useCallback(
    ({ item: cat }: ListRenderItemInfo<string>) => (
      <Chip
        label={cat}
        selected={selectedCategory === cat || (cat === 'All' && !selectedCategory)}
        onPress={() => setSelectedCategory(cat === 'All' ? null : cat)}
      />
    ),
    [selectedCategory]
  );

  if (selectedStory) {
    return <StoryViewer story={selectedStory} onBack={handleBackToStories} />;
  }

  return (
    <Screen headerTitle="Component Playground" scroll>
      <VStack spacing={4} p={4} style={style}>
        {/* Search */}
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search components..."
        />

        {/* Category filter */}
        <FlatList
          horizontal
          data={categories}
          keyExtractor={(cat) => cat}
          renderItem={renderCategoryChip}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryRow}
        />

        {/* Stories list */}
        {Array.from(groupedStories).map(([category, categoryStories]) => (
          <View key={category}>
            <Text
              variant="caption"
              color={theme.colors.text.tertiary}
              weight="semibold"
              style={{ marginBottom: spacing[2] }}
            >
              {category.toUpperCase()} ({categoryStories.length})
            </Text>

            <VStack spacing={2}>
              {categoryStories.map((story) => (
                <Pressable
                  key={story.name}
                  onPress={() => handleStorySelect(story)}
                  accessibilityRole="button"
                  accessibilityLabel={`${story.name} component story`}
                  style={({ pressed }) => [pressed && { opacity: 0.96 }]}
                >
                  <Card variant="filled" padding="md">
                    <HStack align="center">
                      <View
                        style={[
                          styles.storyIcon,
                          { backgroundColor: withOpacity(theme.colors.interactive.primary, 0.1) },
                        ]}
                      >
                        <Icon name="box" size={18} color={theme.colors.interactive.primary} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text variant="body" weight="semibold" color={theme.colors.text.primary}>
                          {story.name}
                        </Text>
                        {story.description && (
                          <Text
                            variant="caption"
                            color={theme.colors.text.tertiary}
                            numberOfLines={1}
                          >
                            {story.description}
                          </Text>
                        )}
                      </View>
                      <Text variant="caption" color={theme.colors.text.disabled}>
                        {story.propControls?.length || 0} props
                      </Text>
                      <Icon name="chevron-right" size={16} color={theme.colors.text.tertiary} />
                    </HStack>
                  </Card>
                </Pressable>
              ))}
            </VStack>
          </View>
        ))}

        {/* Empty state */}
        {filteredStories.length === 0 && (
          <View style={styles.emptyState}>
            <Icon name="search" size={40} color={theme.colors.text.disabled} />
            <Text
              variant="body"
              color={theme.colors.text.tertiary}
              style={{ marginTop: spacing[2] }}
            >
              No components found
            </Text>
          </View>
        )}
      </VStack>
    </Screen>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[3],
  },
  headerAction: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
  },
  preview: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 100,
    padding: spacing[4],
    borderWidth: 1,
    borderRadius: borderRadius.lg,
  },
  controlsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  controlOptionsRow: {
    gap: spacing[1],
  },
  categoryRow: {
    gap: spacing[2],
  },
  storyIcon: {
    width: spacing[9],
    height: spacing[9],
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[8],
  },
  propsCodeSurface: {
    marginTop: spacing[1],
    borderWidth: 1,
    borderRadius: borderRadius.md,
  },
});

export default ComponentPlayground;
