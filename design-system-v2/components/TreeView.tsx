/**
 * Design System V2 - TreeView Component
 *
 * Hierarchical data display for categories, folders, and nested structures.
 *
 * Features:
 * - Expandable/collapsible nodes
 * - Animated expand/collapse
 * - Selection (single/multi)
 * - Custom node renderer
 * - Indentation with guide lines
 * - Lazy loading children
 * - Theme-aware
 * - Accessibility (tree role)
 *
 * @version 1.0.0
 * @updated 2026-02-10
 */

import React, { useState, useCallback, useMemo } from 'react';
import { StyleSheet, View, Pressable, ViewStyle } from 'react-native';
import Reanimated, { FadeIn, Layout } from 'react-native-reanimated';
import { Text } from './Text';
import { Icon, FeatherIconName } from './Icon';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { spacing, touchTargets } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// TYPES
// ============================================================================

export interface TreeNode {
  /** Unique ID */
  id: string;
  /** Display label */
  label: string;
  /** Optional icon */
  icon?: FeatherIconName;
  /** Child nodes */
  children?: TreeNode[];
  /** Whether the node is initially expanded */
  defaultExpanded?: boolean;
  /** Whether the node is disabled */
  disabled?: boolean;
  /** Custom data */
  data?: any;
}

export interface TreeViewProps {
  /** Tree data */
  data: TreeNode[];
  /** Called when a node is pressed */
  onNodePress?: (node: TreeNode) => void;
  /** Called when expansion state changes */
  onNodeExpand?: (node: TreeNode, expanded: boolean) => void;
  /** Selected node IDs */
  selected?: string[];
  /** Called when selection changes */
  onSelectionChange?: (selected: string[]) => void;
  /** Selection mode */
  selectionMode?: 'none' | 'single' | 'multiple';
  /** Custom node renderer */
  renderNode?: (node: TreeNode, depth: number, isExpanded: boolean) => React.ReactNode;
  /** Show connecting lines */
  showLines?: boolean;
  /** Indent per level (px) */
  indent?: number;
  /** Style override */
  style?: ViewStyle;
}

// ============================================================================
// TREE NODE COMPONENT
// ============================================================================

interface TreeNodeItemProps {
  node: TreeNode;
  depth: number;
  indent: number;
  showLines: boolean;
  expandedNodes: Set<string>;
  selectedNodes: Set<string>;
  selectionMode: 'none' | 'single' | 'multiple';
  onToggle: (id: string) => void;
  onSelect: (node: TreeNode) => void;
  renderNode?: TreeViewProps['renderNode'];
  theme: any;
  shouldAnimateVisuals: boolean;
}

const TreeNodeItem: React.FC<TreeNodeItemProps> = React.memo(
  ({
    node,
    depth,
    indent,
    showLines,
    expandedNodes,
    selectedNodes,
    selectionMode,
    onToggle,
    onSelect,
    renderNode,
    theme,
    shouldAnimateVisuals,
  }) => {
    const isExpanded = expandedNodes.has(node.id);
    const isSelected = selectedNodes.has(node.id);
    const hasChildren = node.children && node.children.length > 0;

    const handlePress = useCallback(() => {
      if (node.disabled) return;
      if (hasChildren) {
        onToggle(node.id);
      }
      onSelect(node);
    }, [node, hasChildren, onToggle, onSelect]);

    return (
      <View>
        {/* Node row */}
        <Pressable
          accessible
          accessibilityRole="button"
          accessibilityLabel={node.label}
          onPress={handlePress}
          disabled={node.disabled}
          style={({ pressed }) => [
            styles.nodeRow,
            { paddingLeft: depth * indent + spacing[2] },
            isSelected && { backgroundColor: withOpacity(theme.colors.interactive.primary, 0.12) },
            pressed && { backgroundColor: theme.colors.surface.secondary },
            node.disabled && styles.nodeDisabled,
          ]}
          accessibilityHint={
            hasChildren
              ? isExpanded
                ? 'Double tap to collapse this node'
                : 'Double tap to expand this node'
              : 'Double tap to select this node'
          }
          accessibilityState={{
            expanded: hasChildren ? isExpanded : undefined,
            selected: selectionMode !== 'none' ? isSelected : undefined,
            disabled: node.disabled,
          }}
        >
          {/* Guide line */}
          {showLines && depth > 0 && (
            <View
              style={[
                styles.guideLine,
                {
                  left: (depth - 1) * indent + spacing[2] + indent / 2,
                  backgroundColor: theme.colors.border.secondary,
                },
              ]}
            />
          )}

          {/* Expand/collapse chevron */}
          {hasChildren ? (
            <View
              style={[styles.chevron, { transform: [{ rotate: isExpanded ? '90deg' : '0deg' }] }]}
            >
              <Icon name="chevron-right" size={16} color={theme.colors.text.tertiary} />
            </View>
          ) : (
            <View style={styles.chevronPlaceholder} />
          )}

          {/* Custom render or default */}
          {renderNode ? (
            renderNode(node, depth, isExpanded)
          ) : (
            <View style={styles.nodeContent}>
              {node.icon && (
                <Icon
                  name={node.icon}
                  size={18}
                  color={
                    isSelected ? theme.colors.interactive.primary : theme.colors.text.secondary
                  }
                />
              )}
              <Text
                size={14}
                weight={hasChildren ? 'medium' : 'regular'}
                color={
                  node.disabled
                    ? theme.colors.text.disabled
                    : isSelected
                      ? theme.colors.interactive.primary
                      : theme.colors.text.primary
                }
              >
                {node.label}
              </Text>
              {hasChildren && (
                <Text size={12} color={theme.colors.text.tertiary}>
                  {node.children!.length}
                </Text>
              )}
            </View>
          )}
        </Pressable>

        {/* Children */}
        {hasChildren && isExpanded && (
          <Reanimated.View
            entering={shouldAnimateVisuals ? FadeIn.duration(160) : undefined}
            layout={shouldAnimateVisuals ? Layout.springify() : undefined}
          >
            {node.children!.map((child) => (
              <TreeNodeItem
                key={child.id}
                node={child}
                depth={depth + 1}
                indent={indent}
                showLines={showLines}
                expandedNodes={expandedNodes}
                selectedNodes={selectedNodes}
                selectionMode={selectionMode}
                onToggle={onToggle}
                onSelect={onSelect}
                renderNode={renderNode}
                theme={theme}
                shouldAnimateVisuals={shouldAnimateVisuals}
              />
            ))}
          </Reanimated.View>
        )}
      </View>
    );
  }
);

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const TreeView: React.FC<TreeViewProps> = ({
  data,
  onNodePress,
  onNodeExpand,
  selected = [],
  onSelectionChange,
  selectionMode = 'none',
  renderNode,
  showLines = true,
  indent = 24,
  style,
}) => {
  const { theme } = useTheme();
  const { screenReader, reduceMotion } = useAccessibilitySnapshot();
  const { selection } = useHaptic();
  const shouldAnimateVisuals = !reduceMotion && !screenReader;

  // Collect default expanded nodes
  const getDefaultExpanded = useCallback((nodes: TreeNode[]): string[] => {
    const result: string[] = [];
    const walk = (items: TreeNode[]) => {
      for (const node of items) {
        if (node.defaultExpanded) result.push(node.id);
        if (node.children) walk(node.children);
      }
    };
    walk(nodes);
    return result;
  }, []);

  const [expandedSet, setExpandedSet] = useState<Set<string>>(
    () => new Set(getDefaultExpanded(data))
  );
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const handleToggle = useCallback(
    (id: string) => {
      setExpandedSet((prev) => {
        const next = new Set(prev);
        const isExpanded = next.has(id);
        if (!screenReader) {
          selection();
        }
        if (isExpanded) {
          next.delete(id);
        } else {
          next.add(id);
        }

        // Find the node for callback
        const findNode = (nodes: TreeNode[]): TreeNode | null => {
          for (const n of nodes) {
            if (n.id === id) return n;
            if (n.children) {
              const found = findNode(n.children);
              if (found) return found;
            }
          }
          return null;
        };
        const node = findNode(data);
        if (node) onNodeExpand?.(node, !isExpanded);

        return next;
      });
    },
    [data, onNodeExpand, screenReader, selection]
  );

  const handleSelect = useCallback(
    (node: TreeNode) => {
      if (!screenReader) {
        selection();
      }
      onNodePress?.(node);

      if (selectionMode === 'none') return;

      if (selectionMode === 'single') {
        onSelectionChange?.([node.id]);
      } else {
        const newSelected = selected.includes(node.id)
          ? selected.filter((id) => id !== node.id)
          : [...selected, node.id];
        onSelectionChange?.(newSelected);
      }
    },
    [selectionMode, selected, onNodePress, onSelectionChange, screenReader, selection]
  );

  return (
    <View style={style} accessible accessibilityRole="list" accessibilityLabel="Tree view">
      {data.map((node) => (
        <TreeNodeItem
          key={node.id}
          node={node}
          depth={0}
          indent={indent}
          showLines={showLines}
          expandedNodes={expandedSet}
          selectedNodes={selectedSet}
          selectionMode={selectionMode}
          onToggle={handleToggle}
          onSelect={handleSelect}
          renderNode={renderNode}
          theme={theme}
          shouldAnimateVisuals={shouldAnimateVisuals}
        />
      ))}
    </View>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  nodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[2.5],
    paddingRight: spacing[3],
    minHeight: touchTargets.minimum,
  },
  nodeDisabled: {
    opacity: 0.5,
  },
  chevron: {
    width: 24,
    height: spacing[6],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[1],
  },
  chevronPlaceholder: {
    width: 24,
    marginRight: spacing[1],
  },
  nodeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    flex: 1,
  },
  guideLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
  },
});

export default TreeView;
