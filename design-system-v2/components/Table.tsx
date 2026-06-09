/**
 * Design System V2 - Table Component
 *
 * Simple data table with rows and columns.
 *
 * @version 2.0.0
 * @updated 2025-12-01
 */

import React, { useCallback, useMemo } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../theme';
import { Box } from './Box';
import { EmptyState } from './EmptyState';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { touchTargets } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import { useResponsive } from '../hooks/useResponsive';

export interface Column {
  key: string;
  title: string;
  width?: number;
  align?: 'left' | 'center' | 'right';
}

export interface TableProps {
  columns: Column[];
  data: any[];
  keyExtractor: (item: any) => string;
  onRowPress?: (item: any) => void;
}

export const Table: React.FC<TableProps> = ({ columns, data, keyExtractor, onRowPress }) => {
  const { theme } = useTheme();
  const { fontScale, screenReader } = useAccessibilitySnapshot();
  const { selection } = useHaptic();
  const { isTablet } = useResponsive();
  const hasRows = data.length > 0;

  const defaultColumnWidth = useMemo(
    () => Math.max(isTablet ? 156 : 120, (isTablet ? 156 : 120) * Math.min(fontScale, 1.2)),
    [fontScale, isTablet]
  );

  const getRowAccessibilityLabel = useCallback(
    (item: any, index: number) => {
      const summary = columns
        .map((col) => `${col.title}: ${String(item?.[col.key] ?? 'Empty')}`)
        .join(', ');
      return `Row ${index + 1}. ${summary}`;
    },
    [columns]
  );

  const handleRowPress = useCallback(
    (item: any) => {
      if (!screenReader) {
        selection();
      }
      onRowPress?.(item);
    },
    [onRowPress, screenReader, selection]
  );

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityRole="summary"
      accessibilityLabel="Data table"
      accessibilityHint={
        onRowPress
          ? 'Swipe horizontally to view all columns. Double tap a row to open it.'
          : 'Swipe horizontally to view all columns.'
      }
    >
      <View>
        {/* Header */}
        <Box
          flexDirection="row"
          borderBottomWidth={1}
          borderBottomColor={theme.colors.border.secondary}
          bg={theme.colors.surface.secondary}
          py="sm"
          accessibilityRole="header"
        >
          {columns.map((col) => (
            <Box
              key={col.key}
              width={col.width || defaultColumnWidth}
              px="sm"
              minHeight={touchTargets.minimum}
              justifyContent={
                col.align === 'right'
                  ? 'flex-end'
                  : col.align === 'center'
                    ? 'center'
                    : 'flex-start'
              }
            >
              <Text
                variant="caption"
                color={theme.colors.text.secondary}
                style={{ fontWeight: '700' }}
              >
                {col.title}
              </Text>
            </Box>
          ))}
        </Box>

        {/* Rows */}
        {!hasRows ? (
          <Box py="xl" px="lg">
            <EmptyState
              icon="inbox"
              title="No rows"
              description="There is no table data to display."
            />
          </Box>
        ) : (
          data.map((item, index) => (
            <Pressable
              key={keyExtractor(item)}
              onPress={onRowPress ? () => handleRowPress(item) : undefined}
              disabled={!onRowPress}
              accessibilityRole={onRowPress ? 'button' : 'none'}
              accessibilityLabel={getRowAccessibilityLabel(item, index)}
              accessibilityHint={onRowPress ? 'Opens this row' : undefined}
            >
              {({ pressed }) => (
                <Box
                  flexDirection="row"
                  borderBottomWidth={index < data.length - 1 ? 1 : 0}
                  borderBottomColor={theme.colors.border.secondary}
                  py="md"
                  bg={
                    pressed && onRowPress
                      ? withOpacity(theme.colors.interactive.primary, 0.06)
                      : index % 2 === 1
                        ? withOpacity(theme.colors.surface.secondary, 0.35)
                        : theme.colors.surface.primary
                  }
                >
                  {columns.map((col) => (
                    <Box
                      key={col.key}
                      width={col.width || defaultColumnWidth}
                      px="sm"
                      minHeight={touchTargets.minimum}
                      justifyContent={
                        col.align === 'right'
                          ? 'flex-end'
                          : col.align === 'center'
                            ? 'center'
                            : 'flex-start'
                      }
                    >
                      <Text variant="bodySmall">{String(item[col.key] ?? '')}</Text>
                    </Box>
                  ))}
                </Box>
              )}
            </Pressable>
          ))
        )}
      </View>
    </ScrollView>
  );
};

export default Table;
