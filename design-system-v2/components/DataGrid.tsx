/**
 * Design System V2 - DataGrid Component
 *
 * Advanced data table with sorting and pagination.
 *
 * @version 2.0.0
 * @updated 2025-12-01
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, ScrollView, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { Text } from './Text';
import { Icon } from './Icon';
import { Pagination } from './Pagination';
import { useTheme } from '../theme';
import { Box } from './Box';
import { EmptyState } from './EmptyState';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { touchTargets } from '../tokens';
import { withOpacity } from '../utils/colorUtils';
import { useResponsive } from '../hooks/useResponsive';

export interface GridColumn {
  field: string;
  headerName: string;
  width?: number;
  sortable?: boolean;
}

export interface DataGridProps {
  rows: any[];
  columns: GridColumn[];
  pageSize?: number;
  loading?: boolean;
  onRowClick?: (row: any) => void;
}

export const DataGrid: React.FC<DataGridProps> = ({
  rows,
  columns,
  pageSize = 10,
  loading = false,
  onRowClick,
}) => {
  const { theme } = useTheme();
  const { fontScale, screenReader } = useAccessibilitySnapshot();
  const { selection } = useHaptic();
  const { isTablet } = useResponsive();
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(
    null
  );
  const resolvedColumnWidth = useMemo(
    () => Math.max(isTablet ? 156 : 120, (isTablet ? 156 : 120) * Math.min(fontScale, 1.2)),
    [fontScale, isTablet]
  );

  // Sorting logic
  const sortedRows = useMemo(() => {
    let sortableRows = [...rows];
    if (sortConfig !== null) {
      sortableRows.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (a[sortConfig.key] > b[sortConfig.key]) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableRows;
  }, [rows, sortConfig]);

  // Pagination logic
  const totalPages = Math.ceil(sortedRows.length / pageSize);
  const currentRows = sortedRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [pageSize, rows, sortConfig]);

  const getRowKey = useCallback((row: any, index: number) => {
    const candidate = row?.id ?? row?.key ?? row?.uuid;
    return typeof candidate === 'string' || typeof candidate === 'number'
      ? String(candidate)
      : `row-${index}`;
  }, []);

  const getRowAccessibilityLabel = useCallback(
    (row: any, index: number) => {
      const summary = columns
        .map((col) => `${col.headerName}: ${String(row?.[col.field] ?? 'Empty')}`)
        .join(', ');
      return `Data grid row ${index + 1}. ${summary}`;
    },
    [columns]
  );

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    if (!screenReader) {
      selection();
    }
    setSortConfig({ key, direction });
  };

  const handleRowPress = useCallback(
    (row: any) => {
      if (!screenReader) {
        selection();
      }
      onRowClick?.(row);
    },
    [onRowClick, screenReader, selection]
  );

  return (
    <Box
      bg={theme.colors.surface.primary}
      rounded="lg"
      style={theme.shadows.sm}
      overflow="hidden"
      accessibilityRole="summary"
      accessibilityLabel="Advanced data grid"
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        accessibilityLabel="Advanced data grid"
        accessibilityHint="Swipe horizontally to view all columns."
      >
        <View>
          {/* Header */}
          <Box
            flexDirection="row"
            bg={theme.colors.surface.secondary}
            borderBottomWidth={1}
            borderBottomColor={theme.colors.border.secondary}
            accessibilityRole="header"
          >
            {columns.map((col) => (
              <Pressable
                key={col.field}
                style={[
                  styles.cell,
                  { width: col.width || resolvedColumnWidth, minHeight: touchTargets.minimum },
                ]}
                onPress={() => col.sortable && handleSort(col.field)}
                disabled={!col.sortable}
                accessibilityRole={col.sortable ? 'button' : 'none'}
                accessibilityLabel={col.headerName}
                accessibilityHint={
                  col.sortable
                    ? sortConfig?.key === col.field
                      ? `Sorted ${sortConfig.direction === 'asc' ? 'ascending' : 'descending'}. Double tap to toggle sort order.`
                      : 'Double tap to sort this column.'
                    : undefined
                }
                accessibilityState={{
                  disabled: !col.sortable,
                  selected: sortConfig?.key === col.field,
                }}
              >
                {({ pressed }) => (
                  <Box
                    flexDirection="row"
                    alignItems="center"
                    opacity={pressed && col.sortable ? 0.7 : 1}
                  >
                    <Text variant="caption" weight="bold" color={theme.colors.text.secondary}>
                      {col.headerName}
                    </Text>
                    {sortConfig?.key === col.field && (
                      <Icon
                        name={sortConfig.direction === 'asc' ? 'chevron-up' : 'chevron-down'}
                        size="xs"
                        color={theme.colors.text.secondary}
                        style={{ marginLeft: 4 }}
                      />
                    )}
                  </Box>
                )}
              </Pressable>
            ))}
          </Box>

          {/* Rows */}
          {loading ? (
            <Box px="md" py="xl" alignItems="center" justifyContent="center">
              <ActivityIndicator
                size="small"
                color={theme.colors.interactive.primary}
                accessibilityRole="progressbar"
                accessibilityLabel="Loading rows"
              />
              <Text variant="body" color={theme.colors.text.secondary} style={{ marginTop: 8 }}>
                Loading rows...
              </Text>
            </Box>
          ) : currentRows.length === 0 ? (
            <Box px="md" py="xl">
              <EmptyState
                icon="inbox"
                title="No rows"
                description="There is no data available for this grid."
              />
            </Box>
          ) : (
            currentRows.map((row, index) => (
              <Pressable
                key={getRowKey(row, index)}
                onPress={onRowClick ? () => handleRowPress(row) : undefined}
                disabled={!onRowClick}
                accessibilityRole={onRowClick ? 'button' : 'none'}
                accessibilityLabel={getRowAccessibilityLabel(row, index)}
                accessibilityHint={onRowClick ? 'Opens this row' : undefined}
              >
                {({ pressed }) => (
                  <View
                    style={[
                      styles.row,
                      {
                        borderBottomWidth: index < currentRows.length - 1 ? 1 : 0,
                        borderBottomColor: theme.colors.border.secondary,
                        backgroundColor:
                          pressed && onRowClick
                            ? withOpacity(theme.colors.interactive.primary, 0.06)
                            : index % 2 === 0
                              ? theme.colors.surface.primary
                              : withOpacity(theme.colors.surface.secondary, 0.5),
                      },
                    ]}
                  >
                    {columns.map((col) => (
                      <View
                        key={col.field}
                        style={[
                          styles.cell,
                          {
                            width: col.width || resolvedColumnWidth,
                            minHeight: touchTargets.minimum,
                          },
                        ]}
                      >
                        <Text variant="bodySmall">{String(row[col.field] ?? '')}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>

      {/* Pagination */}
      {totalPages > 1 && (
        <Box p="md" borderTopWidth={1} borderTopColor={theme.colors.border.secondary}>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </Box>
      )}
    </Box>
  );
};

const styles = StyleSheet.create({
  cell: {
    padding: 12,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
  },
});

export default DataGrid;
