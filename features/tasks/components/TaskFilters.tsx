import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '../../../design-system-v2/theme';
import { Button } from '../../../design-system-v2/components/Button';
import { HStack } from '../../../design-system-v2/components/Stack';
import { useTranslation } from '../../../localization';
import type { TaskFilterType, TaskSortType } from '../types/task.types';

interface TaskFiltersProps {
  activeFilter: TaskFilterType;
  onChangeFilter: (filter: TaskFilterType) => void;
  activeSort: TaskSortType;
  onChangeSort: (sort: TaskSortType) => void;
}

export function TaskFilters({
  activeFilter,
  onChangeFilter,
  activeSort,
  onChangeSort,
}: TaskFiltersProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();

  const filterOptions: { label: string; value: TaskFilterType }[] = [
    { label: t('tasks.filters.all', { defaultValue: 'All' }), value: 'all' },
    { label: t('tasks.filters.pending', { defaultValue: 'Pending' }), value: 'pending' },
    { label: t('tasks.filters.completed', { defaultValue: 'Completed' }), value: 'completed' },
  ];

  const sortOptions: { label: string; value: TaskSortType; icon: string }[] = [
    {
      label: t('tasks.sort.dateCreated', { defaultValue: 'Created' }),
      value: 'created_at',
      icon: 'clock',
    },
    {
      label: t('tasks.sort.dueDate', { defaultValue: 'Due' }),
      value: 'due_date',
      icon: 'calendar',
    },
    {
      label: t('tasks.sort.priority', { defaultValue: 'Priority' }),
      value: 'priority',
      icon: 'alert-circle',
    },
  ];

  return (
    <HStack spacing={2} align="center" style={styles.container}>
      {/* Status Filters scroll */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <HStack spacing={1.5}>
          {filterOptions.map((opt) => {
            const isSelected = activeFilter === opt.value;
            return (
              <Button
                key={opt.value}
                variant={isSelected ? 'glassPrimary' : 'glass'}
                size="sm"
                pill
                onPress={() => onChangeFilter(opt.value)}
                accessibilityLabel={`Filter by ${opt.label}`}
                testID={`qa.filter.status.${opt.value}`}
              >
                {opt.label}
              </Button>
            );
          })}
        </HStack>

        <HStack spacing={1.5} style={styles.sortSection}>
          {sortOptions.map((opt) => {
            const isSelected = activeSort === opt.value;
            return (
              <Button
                key={opt.value}
                variant={isSelected ? 'glassPrimary' : 'glass'}
                size="sm"
                pill
                icon={opt.icon}
                onPress={() => onChangeSort(opt.value)}
                accessibilityLabel={`Sort by ${opt.label}`}
                testID={`qa.sort.${opt.value}`}
              >
                {opt.label}
              </Button>
            );
          })}
        </HStack>
      </ScrollView>
    </HStack>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 4,
  },
  scrollContent: {
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  sortSection: {
    marginLeft: 16,
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255, 255, 255, 0.1)',
    paddingLeft: 16,
  },
});
