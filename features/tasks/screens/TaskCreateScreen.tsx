import { logger } from '../../../shared/logger';

const log = logger.child('TaskCreateScreen');

import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@powersync/react';

import { useSupabaseAuth } from '../../../auth';
import { Screen } from '../../../design-system-v2/components/screen';
import { VStack } from '../../../design-system-v2/components/Stack';
import { useTranslation } from '../../../localization';
import { TaskService } from '../services/TaskService';
import { TaskForm } from '../components/TaskForm';
import type { Task } from '../types/task.types';
import type { MainStackParamList } from '../../../auth/navigation/MainNavigator';

type NavigationProp = NativeStackNavigationProp<MainStackParamList>;
type TaskCreateRouteProp = RouteProp<MainStackParamList, 'TaskCreate'>;

export function TaskCreateScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<TaskCreateRouteProp>();
  const { user } = useSupabaseAuth();

  // If editing, a taskId will be passed in the route params
  const { taskId } = route.params || {};
  const isEditing = Boolean(taskId);

  // Fetch task reactively if editing
  const { data: tasks } = useQuery<Task>(
    isEditing ? 'SELECT * FROM tasks WHERE id = ?' : 'SELECT 1 WHERE 1 = 0',
    isEditing ? [taskId] : []
  );
  const taskToEdit = tasks?.[0] || null;

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (values: {
    name: string;
    description: string;
    due_date: string;
    priority: 'low' | 'medium' | 'high';
    image_url: string;
  }) => {
    if (!user?.id) return;
    setIsSubmitting(true);

    try {
      if (isEditing && taskId) {
        await TaskService.updateTask(taskId, values);
      } else {
        await TaskService.createTask(user.id, values);
      }
      navigation.goBack();
    } catch (err) {
      log.error('Failed to save task:', err);
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  const screenTitle = isEditing
    ? t('tasks.editTask', { defaultValue: 'Edit Task' })
    : t('tasks.addNew', { defaultValue: 'Add New Task' });

  return (
    <Screen
      preset="default"
      navigationChrome="push"
      headerTitle={screenTitle}
      testID="qa.screen.task-create.root"
    >
      <VStack spacing={4} style={styles.container}>
        <TaskForm
          initialValues={taskToEdit || undefined}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
          submitLabel={
            isEditing
              ? t('common.save', { defaultValue: 'Save' })
              : t('tasks.addNew', { defaultValue: 'Add New Task' })
          }
          isSubmitting={isSubmitting}
        />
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
});
