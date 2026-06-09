import { logger } from '../../../shared/logger';

const log = logger.child('TaskForm');

import React, { useState } from 'react';
import { StyleSheet, View, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../../design-system-v2/theme';
import { Button } from '../../../design-system-v2/components/Button';
import { Input } from '../../../design-system-v2/components/Input';
import { DateTimePicker } from '../../../design-system-v2/components/DateTimePicker';
import { Text } from '../../../design-system-v2/components/Text';
import { HStack, VStack } from '../../../design-system-v2/components/Stack';
import { borderRadius, spacing } from '../../../design-system-v2/tokens';
import { useTranslation } from '../../../localization';
import type { Task } from '../types/task.types';

interface TaskFormProps {
  initialValues?: Partial<Omit<Task, 'id' | 'user_id' | 'created_at' | 'updated_at'>>;
  onSubmit: (values: {
    name: string;
    description: string;
    due_date: string;
    priority: 'low' | 'medium' | 'high';
    image_url: string;
  }) => void;
  onCancel: () => void;
  submitLabel?: string;
  isSubmitting?: boolean;
}

export function TaskForm({
  initialValues,
  onSubmit,
  onCancel,
  submitLabel,
  isSubmitting = false,
}: TaskFormProps) {
  const { theme } = useTheme();
  const { t } = useTranslation();

  const [name, setName] = useState(initialValues?.name || '');
  const [description, setDescription] = useState(initialValues?.description || '');
  const [dueDate, setDueDate] = useState<Date | null>(
    initialValues?.due_date ? new Date(initialValues.due_date) : null
  );
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>(
    initialValues?.priority || 'medium'
  );
  const [imageUrl, setImageUrl] = useState(initialValues?.image_url || '');
  const [nameError, setNameError] = useState<string | undefined>(undefined);

  const handlePickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        alert('Permission to access media library is required!');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        const tempUri = result.assets[0].uri;
        const { offlineStorageService } = require('../../../shared/offlineStorageService');
        const savedUri = await offlineStorageService.saveFileLocally(tempUri);
        setImageUrl(savedUri);
      }
    } catch (err) {
      log.error('Failed to pick image:', err);
    }
  };

  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        alert('Permission to access camera is required!');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        const tempUri = result.assets[0].uri;
        const { offlineStorageService } = require('../../../shared/offlineStorageService');
        const savedUri = await offlineStorageService.saveFileLocally(tempUri);
        setImageUrl(savedUri);
      }
    } catch (err) {
      log.error('Failed to take photo:', err);
    }
  };

  const handleFormSubmit = () => {
    if (!name.trim()) {
      setNameError(t('tasks.validation.nameRequired', { defaultValue: 'Task title is required' }));
      return;
    }
    setNameError(undefined);

    onSubmit({
      name: name.trim(),
      description: description.trim(),
      due_date: dueDate ? dueDate.toISOString() : '',
      priority,
      image_url: imageUrl,
    });
  };

  const handlePrioritySelect = (p: 'low' | 'medium' | 'high') => {
    setPriority(p);
  };

  const priorities: ('low' | 'medium' | 'high')[] = ['low', 'medium', 'high'];

  const getPriorityColor = (p: 'low' | 'medium' | 'high') => {
    switch (p) {
      case 'high':
        return theme.colors.semantic.error;
      case 'medium':
        return theme.colors.semantic.warning;
      case 'low':
      default:
        return theme.colors.semantic.success;
    }
  };

  return (
    <VStack spacing={4} style={styles.container}>
      {/* Title Input */}
      <Input
        label={t('tasks.taskName', { defaultValue: 'Task Title' })}
        placeholder={t('tasks.taskNamePlaceholder', { defaultValue: 'What needs to be done?' })}
        value={name}
        onChangeText={(text) => {
          setName(text);
          if (text.trim()) setNameError(undefined);
        }}
        error={Boolean(nameError)}
        errorText={nameError}
        required
        disabled={isSubmitting}
        testID="task.title.input"
      />

      {/* Description Input */}
      <Input
        label={t('tasks.description', { defaultValue: 'Description' })}
        placeholder={t('tasks.descriptionPlaceholder', {
          defaultValue: 'Add more details here...',
        })}
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={3}
        disabled={isSubmitting}
        testID="qa.form.task-desc-input"
      />

      {/* Due Date Picker */}
      <VStack spacing={1}>
        <Text variant="caption" color={theme.colors.text.secondary}>
          {t('tasks.dueDate', { defaultValue: 'Due Date' })}
        </Text>
        <DateTimePicker
          value={dueDate}
          onChange={setDueDate}
          placeholder={t('tasks.selectDate', { defaultValue: 'Select date and time' })}
          variant="glass"
          disabled={isSubmitting}
          testID="qa.form.task-due-date-picker"
        />
      </VStack>

      {/* Priority Selector */}
      <VStack spacing={2}>
        <Text variant="caption" color={theme.colors.text.secondary}>
          {t('tasks.priority', { defaultValue: 'Priority' })}
        </Text>
        <HStack spacing={2} style={styles.priorityRow}>
          {priorities.map((p) => {
            const isSelected = priority === p;
            const pColor = getPriorityColor(p);
            const rawLabel = t(`tasks.priority${p.charAt(0).toUpperCase() + p.slice(1)}`, {
              defaultValue: p,
            });
            const capitalizedLabel = rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1);
            return (
              <Button
                key={p}
                variant={isSelected ? 'glassPrimary' : 'glass'}
                borderColor={isSelected ? pColor : undefined}
                size="md"
                flex={1}
                onPress={() => handlePrioritySelect(p)}
                disabled={isSubmitting}
                title={capitalizedLabel}
                testID={`qa.form.priority.${p}`}
              />
            );
          })}
        </HStack>
      </VStack>

      {/* Task Image Attachment */}
      <VStack spacing={2}>
        <Text variant="caption" color={theme.colors.text.secondary}>
          {t('tasks.attachment', { defaultValue: 'Attachment (Offline Cached)' })}
        </Text>
        {imageUrl ? (
          <View style={styles.imagePreviewContainer}>
            <Image source={{ uri: imageUrl }} style={styles.imagePreview} />
            <Button
              variant="glass"
              size="sm"
              onPress={() => setImageUrl('')}
              title={t('common.remove', { defaultValue: 'Remove Image' })}
            />
          </View>
        ) : (
          <HStack spacing={2}>
            <Button
              variant="glass"
              size="md"
              flex={1}
              onPress={handlePickImage}
              title={t('tasks.pickImage', { defaultValue: 'Choose Image' })}
              testID="qa.form.pick-image-btn"
            />
            <Button
              variant="glass"
              size="md"
              flex={1}
              onPress={handleTakePhoto}
              title={t('tasks.takePhoto', { defaultValue: 'Take Photo' })}
              testID="qa.form.take-photo-btn"
            />
          </HStack>
        )}
      </VStack>

      {/* Buttons */}
      <HStack spacing={3} style={styles.buttonRow}>
        <Button
          variant="glass"
          size="lg"
          flex={1}
          onPress={onCancel}
          disabled={isSubmitting}
          testID="qa.form.cancel-btn"
        >
          {t('common.cancel', { defaultValue: 'Cancel' })}
        </Button>
        <Button
          variant="glassPrimary"
          size="lg"
          flex={2}
          onPress={handleFormSubmit}
          loading={isSubmitting}
          testID="task.save"
        >
          {submitLabel || t('common.save', { defaultValue: 'Save' })}
        </Button>
      </HStack>
    </VStack>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  priorityRow: {
    width: '100%',
  },
  imagePreviewContainer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
    borderRadius: borderRadius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  imagePreview: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.sm,
  },
  buttonRow: {
    marginTop: 8,
    width: '100%',
  },
});
