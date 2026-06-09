/**
 * Design System V2 - Pagination Component
 *
 * Pagination controls.
 *
 * @version 2.0.0
 * @updated 2025-12-01
 */

import React, { useCallback } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Text } from './Text';
import { Icon } from './Icon';
import { useTheme } from '../theme';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { useHaptic } from '../hooks/useHaptic';
import { touchTargets } from '../tokens';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
}) => {
  const { theme } = useTheme();
  const { screenReader } = useAccessibilitySnapshot();
  const { selection } = useHaptic();
  const canGoPrevious = currentPage > 1;
  const canGoNext = currentPage < totalPages;

  const handlePageChange = useCallback(
    (nextPage: number) => {
      if (nextPage === currentPage) return;
      if (!screenReader) {
        selection();
      }
      onPageChange(nextPage);
    },
    [currentPage, onPageChange, screenReader, selection]
  );

  return (
    <View
      style={styles.container}
      accessibilityRole="summary"
      accessibilityLabel={`Pagination. Page ${currentPage} of ${totalPages}`}
    >
      <Pressable
        onPress={() => handlePageChange(Math.max(1, currentPage - 1))}
        disabled={!canGoPrevious}
        style={({ pressed }) => [
          styles.button,
          !canGoPrevious && styles.disabled,
          pressed && canGoPrevious && { opacity: 0.82 },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Previous page"
        accessibilityHint={
          canGoPrevious ? 'Navigates to the previous page' : 'You are already on the first page'
        }
        accessibilityState={{ disabled: !canGoPrevious }}
      >
        <Icon name="chevron-left" size="sm" color={theme.colors.text.primary} />
      </Pressable>

      <Text variant="bodySmall" style={styles.text} weight="semibold">
        Page {currentPage} of {totalPages}
      </Text>

      <Pressable
        onPress={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
        disabled={!canGoNext}
        style={({ pressed }) => [
          styles.button,
          !canGoNext && styles.disabled,
          pressed && canGoNext && { opacity: 0.82 },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Next page"
        accessibilityHint={
          canGoNext ? 'Navigates to the next page' : 'You are already on the last page'
        }
        accessibilityState={{ disabled: !canGoNext }}
      >
        <Icon name="chevron-right" size="sm" color={theme.colors.text.primary} />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    minWidth: touchTargets.minimum,
    minHeight: touchTargets.minimum,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
  },
  disabled: {
    opacity: 0.3,
  },
  text: {
    marginHorizontal: 12,
  },
});

export default Pagination;
