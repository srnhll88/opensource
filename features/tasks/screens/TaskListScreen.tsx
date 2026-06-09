import { logger } from '../../../shared/logger';

const log = logger.child('TaskListScreen');

import React, { useState } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTheme } from '../../../design-system-v2/theme';
import { Screen } from '../../../design-system-v2/components/screen';
import { Text } from '../../../design-system-v2/components/Text';
import { HStack, VStack } from '../../../design-system-v2/components/Stack';
import { Button } from '../../../design-system-v2/components/Button';
import { Input } from '../../../design-system-v2/components/Input';
import { iconSize } from '../../../design-system-v2/tokens';
import { useTranslation } from '../../../localization';
import { useTasks } from '../hooks/useTasks';
import { TaskService } from '../services/TaskService';
import { TaskCard } from '../components/TaskCard';
import { TaskFilters } from '../components/TaskFilters';
import type { Task, TaskFilterType, TaskSortType } from '../types/task.types';
import type { MainStackParamList } from '../../../auth/navigation/MainNavigator';

type NavigationProp = NativeStackNavigationProp<MainStackParamList>;

export function TaskListScreen() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const navigation = useNavigation<NavigationProp>();

  // State for search and filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<TaskFilterType>('all');
  const [sortBy, setSortBy] = useState<TaskSortType>('created_at');

  const { tasks, isLoading } = useTasks({
    filter,
    sortBy,
    searchQuery,
  });

  const handleToggleStatus = React.useCallback(async (task: Task) => {
    try {
      await TaskService.toggleTaskStatus(task.id);
    } catch (err) {
      log.error('Failed to toggle task status:', err);
    }
  }, []);

  const handleTaskPress = React.useCallback(
    (task: Task) => {
      navigation.navigate('TaskDetail', { taskId: task.id });
    },
    [navigation]
  );

  const handleAddTask = React.useCallback(() => {
    navigation.navigate('TaskCreate', {});
  }, [navigation]);

  const renderItem = React.useCallback(
    ({ item }: { item: Task }) => (
      <VStack style={styles.cardWrapper}>
        <TaskCard
          task={item}
          onPress={() => handleTaskPress(item)}
          onToggleStatus={() => handleToggleStatus(item)}
        />
      </VStack>
    ),
    [handleTaskPress, handleToggleStatus]
  );

  const keyExtractor = React.useCallback((item: Task) => item.id, []);

  return (
    <Screen
      preset="default"
      navigationChrome="push"
      headerTitle={t('tasks.title', { defaultValue: 'Tasks' })}
      testID="tasks.list.screen"
    >
      <VStack spacing={4} style={styles.container}>
        {/* Search Bar & Add Button */}
        <HStack spacing={2} align="center" style={styles.headerActions}>
          <Input
            placeholder={t('common.search', { defaultValue: 'Search...' })}
            value={searchQuery}
            onChangeText={setSearchQuery}
            leftIcon="search"
            style={styles.searchInput}
            testID="qa.tasks.search-input"
          />
          <Button
            variant="glassPrimary"
            size="md"
            icon="plus"
            onPress={handleAddTask}
            accessibilityLabel={t('tasks.addNew', { defaultValue: 'Add New Task' })}
            testID="task.create.fab"
            style={styles.addButton}
          />
        </HStack>

        {/* Filter Pills */}
        <TaskFilters
          activeFilter={filter}
          onChangeFilter={setFilter}
          activeSort={sortBy}
          onChangeSort={setSortBy}
        />

        {/* Task List */}
        <FlatList
          data={tasks}
          keyExtractor={keyExtractor}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={renderItem}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={true}
          ListEmptyComponent={
            !isLoading ? (
              <VStack align="center" justify="center" style={styles.emptyContainer} spacing={3}>
                <Text variant="bodyMedium" color={theme.colors.text.secondary}>
                  {t('tasks.noTasks', {
                    defaultValue: 'No tasks found. Create one to get started!',
                  })}
                </Text>
                {searchQuery || filter !== 'all' ? (
                  <Button
                    variant="glass"
                    size="sm"
                    onPress={() => {
                      setSearchQuery('');
                      setFilter('all');
                    }}
                  >
                    Clear Filters
                  </Button>
                ) : (
                  <Button variant="glassPrimary" size="md" icon="plus" onPress={handleAddTask}>
                    {t('tasks.addNew', { defaultValue: 'Add New Task' })}
                  </Button>
                )}
              </VStack>
            ) : null
          }
        />
      </VStack>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  headerActions: {
    width: '100%',
  },
  searchInput: {
    flex: 1,
  },
  addButton: {
    height: 48,
    width: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingBottom: 24,
  },
  cardWrapper: {
    marginBottom: 12,
  },
  emptyContainer: {
    paddingVertical: 64,
  },
});
