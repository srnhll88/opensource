import { logger } from '../../../shared/logger';

const log = logger.child('TaskDetailScreen');

import React from 'react';
import { Alert, StyleSheet, View, Image } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@powersync/react';

import { useTheme } from '../../../design-system-v2/theme';
import { Screen } from '../../../design-system-v2/components/screen';
import { Text } from '../../../design-system-v2/components/Text';
import { HStack, VStack } from '../../../design-system-v2/components/Stack';
import { Button } from '../../../design-system-v2/components/Button';
import { LiquidGlassCard } from '../../../design-system-v2/components/LiquidGlassCard';
import { Icon } from '../../../design-system-v2/components/Icon';
import { borderRadius, iconSize, spacing } from '../../../design-system-v2/tokens';
import { formatDate } from '../../../localization';
import { TaskService } from '../services/TaskService';
import type { Task } from '../types/task.types';
import type { MainStackParamList } from '../../../auth/navigation/MainNavigator';

type NavigationProp = NativeStackNavigationProp<MainStackParamList>;
type TaskDetailRouteProp = RouteProp<MainStackParamList, 'TaskDetail'>;

export function TaskDetailScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<TaskDetailRouteProp>();
  const { taskId } = route.params;

  // Reactively watch this task's data
  const { data: tasks } = useQuery<Task>('SELECT * FROM tasks WHERE id = ?', [taskId]);
  const task = tasks?.[0] || null;

  const handleToggleStatus = async () => {
    if (!task) return;
    try {
      await TaskService.toggleTaskStatus(task.id);
    } catch (err) {
      log.error('Failed to toggle task status:', err);
    }
  };

  const handleEditTask = () => {
    if (!task) return;
    navigation.navigate('TaskCreate', { taskId: task.id });
  };

  const handleDeleteTask = () => {
    if (!task) return;

    Alert.alert(
      'Delete Task',
      'Are you sure you want to delete this task?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await TaskService.deleteTask(task.id);
              navigation.goBack();
            } catch (err) {
              log.error('Failed to delete task:', err);
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  if (!task) {
    return (
      <Screen preset="default" navigationChrome="push" headerTitle="Task Details">
        <VStack align="center" justify="center" style={styles.notFoundContainer} spacing={3}>
          <Text variant="bodyLarge" color={theme.colors.text.secondary}>
            Task not found.
          </Text>
          <Button variant="glass" size="md" onPress={() => navigation.goBack()}>
            Go Back
          </Button>
        </VStack>
      </Screen>
    );
  }

  const isCompleted = task.status === 'completed';

  const priorityColor = (() => {
    switch (task.priority) {
      case 'high':
        return theme.colors.semantic.error;
      case 'medium':
        return theme.colors.semantic.warning;
      case 'low':
      default:
        return theme.colors.semantic.success;
    }
  })();

  return (
    <Screen
      preset="default"
      navigationChrome="push"
      headerTitle="Task Details"
      testID={`qa.screen.task-detail.${task.id}`}
    >
      <VStack spacing={4} style={styles.container}>
        {/* Main Details Card */}
        <LiquidGlassCard
          padding="md"
          tone="panel"
          accentColor={priorityColor}
          radius={borderRadius['3xl']}
        >
          <VStack spacing={4}>
            {/* Header info */}
            <VStack spacing={2}>
              <HStack justify="space-between" align="flex-start">
                <Text
                  variant="h3"
                  weight="bold"
                  style={[
                    isCompleted && {
                      textDecorationLine: 'line-through',
                      color: theme.colors.text.tertiary,
                    },
                  ]}
                >
                  {task.name}
                </Text>
              </HStack>

              {task.description ? (
                <Text
                  variant="bodyMedium"
                  color={theme.colors.text.secondary}
                  style={[isCompleted && { textDecorationLine: 'line-through' }]}
                >
                  {task.description}
                </Text>
              ) : (
                <Text
                  variant="bodyMedium"
                  color={theme.colors.text.tertiary}
                  style={{ fontStyle: 'italic' }}
                >
                  No description provided.
                </Text>
              )}

              {task.image_url ? (
                <View style={styles.imageContainer}>
                  <Image source={{ uri: task.image_url }} style={styles.image} resizeMode="cover" />
                </View>
              ) : null}
            </VStack>

            {/* Badges/Dates Grid */}
            <VStack spacing={2} style={styles.metaGrid}>
              {/* Status Row */}
              <HStack justify="space-between" align="center" style={styles.metaRow}>
                <Text variant="bodySmall" color={theme.colors.text.secondary}>
                  Status
                </Text>
                <HStack spacing={1.5} align="center">
                  <View
                    style={[
                      styles.statusIndicator,
                      {
                        backgroundColor: isCompleted
                          ? theme.colors.semantic.success
                          : theme.colors.semantic.warning,
                      },
                    ]}
                  />
                  <Text
                    variant="bodySmall"
                    weight="semibold"
                    style={{ textTransform: 'capitalize' }}
                    testID={isCompleted ? 'task.status.done' : 'task.status.pending'}
                  >
                    {task.status}
                  </Text>
                </HStack>
              </HStack>

              {/* Priority Row */}
              <HStack justify="space-between" align="center" style={styles.metaRow}>
                <Text variant="bodySmall" color={theme.colors.text.secondary}>
                  Priority
                </Text>
                <View style={[styles.priorityBadge, { backgroundColor: `${priorityColor}15` }]}>
                  <Text
                    variant="bodySmall"
                    weight="semibold"
                    style={{ color: priorityColor, textTransform: 'capitalize' }}
                  >
                    {task.priority}
                  </Text>
                </View>
              </HStack>

              {/* Due Date Row */}
              <HStack justify="space-between" align="center" style={styles.metaRow}>
                <Text variant="bodySmall" color={theme.colors.text.secondary}>
                  Due Date
                </Text>
                {task.due_date ? (
                  <HStack spacing={1.5} align="center">
                    <Icon name="calendar" size={iconSize.xs} color={theme.colors.text.primary} />
                    <Text variant="bodySmall" weight="semibold">
                      {formatDate(task.due_date, 'long')}
                    </Text>
                  </HStack>
                ) : (
                  <Text variant="bodySmall" color={theme.colors.text.tertiary}>
                    No due date
                  </Text>
                )}
              </HStack>
            </VStack>
          </VStack>
        </LiquidGlassCard>

        {/* Action Controls */}
        <VStack spacing={3}>
          <Button
            variant={isCompleted ? 'glass' : 'glassPrimary'}
            size="lg"
            icon={isCompleted ? 'circle' : 'check-circle'}
            onPress={handleToggleStatus}
            testID="task.toggle.complete"
          >
            {isCompleted ? 'Mark Pending' : 'Mark Completed'}
          </Button>

          <HStack spacing={3}>
            <Button
              variant="glass"
              size="lg"
              icon="edit-2"
              flex={1}
              onPress={handleEditTask}
              testID="qa.task-detail.edit-btn"
            >
              Edit
            </Button>
            <Button
              variant="danger"
              size="lg"
              icon="trash-2"
              flex={1}
              onPress={handleDeleteTask}
              title="Delete"
              testID="qa.task-detail.delete-btn"
            />
          </HStack>
        </VStack>
      </VStack>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
  },
  notFoundContainer: {
    flex: 1,
    paddingVertical: 128,
  },
  metaGrid: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 16,
  },
  metaRow: {
    paddingVertical: 8,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  imageContainer: {
    width: '100%',
    height: 200,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginTop: 12,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
