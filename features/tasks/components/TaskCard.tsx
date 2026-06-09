import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../../design-system-v2/theme';
import { Text } from '../../../design-system-v2/components/Text';
import { HStack, VStack } from '../../../design-system-v2/components/Stack';
import { LiquidGlassCard } from '../../../design-system-v2/components/LiquidGlassCard';
import { Icon } from '../../../design-system-v2/components/Icon';
import { borderRadius, iconSize, spacing } from '../../../design-system-v2/tokens';
import { formatDate } from '../../../localization';
import type { Task } from '../types/task.types';

interface TaskCardProps {
  task: Task;
  onPress: () => void;
  onToggleStatus: () => void;
}

export const TaskCard = React.memo(function TaskCard({
  task,
  onPress,
  onToggleStatus,
}: TaskCardProps) {
  const { theme } = useTheme();

  const isCompleted = task.status === 'completed';

  const priorityColor = React.useMemo(() => {
    switch (task.priority) {
      case 'high':
        return theme.colors.semantic.error;
      case 'medium':
        return theme.colors.semantic.warning;
      case 'low':
      default:
        return theme.colors.semantic.success;
    }
  }, [task.priority, theme.colors]);

  return (
    <LiquidGlassCard
      padding="sm"
      tone="tile"
      radius={borderRadius['xl']}
      accentColor={priorityColor}
      onPress={onPress}
      testID={`qa.component.task-card.${task.id}`}
    >
      <HStack spacing={3} align="center">
        {/* Checkbox status toggle */}
        <Pressable
          onPress={onToggleStatus}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isCompleted }}
          accessibilityLabel={isCompleted ? 'Mark task pending' : 'Mark task completed'}
          style={[
            styles.checkbox,
            {
              borderColor: isCompleted
                ? theme.colors.interactive.primary
                : theme.colors.border.primary,
              backgroundColor: isCompleted ? theme.colors.interactive.primary : 'transparent',
            },
          ]}
        >
          {isCompleted && (
            <Icon name="check" size={iconSize.xs} color={theme.colors.text.onPrimary} />
          )}
        </Pressable>

        {/* Task Details */}
        <VStack spacing={1} style={styles.detailsContainer}>
          <Text
            variant="bodyMedium"
            weight="semibold"
            numberOfLines={1}
            style={[
              isCompleted && {
                textDecorationLine: 'line-through',
                color: theme.colors.text.tertiary,
              },
            ]}
          >
            {task.name}
          </Text>

          {task.description ? (
            <Text
              variant="caption"
              color={theme.colors.text.secondary}
              numberOfLines={1}
              style={[isCompleted && { textDecorationLine: 'line-through' }]}
            >
              {task.description}
            </Text>
          ) : null}

          {/* Metadata: Due Date & Priority Tag */}
          <HStack spacing={3} align="center" style={styles.metaRow}>
            {task.due_date ? (
              <HStack spacing={1} align="center">
                <Icon name="calendar" size={iconSize.xs} color={theme.colors.text.tertiary} />
                <Text variant="caption" color={theme.colors.text.tertiary}>
                  {formatDate(task.due_date, 'short')}
                </Text>
              </HStack>
            ) : null}

            <View style={[styles.priorityBadge, { backgroundColor: `${priorityColor}15` }]}>
              <Text
                variant="caption"
                weight="medium"
                style={{ color: priorityColor, textTransform: 'capitalize' }}
              >
                {task.priority}
              </Text>
            </View>
          </HStack>
        </VStack>

        <Icon name="chevron-right" size={iconSize.sm} color={theme.colors.text.tertiary} />
      </HStack>
    </LiquidGlassCard>
  );
});

const styles = StyleSheet.create({
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsContainer: {
    flex: 1,
  },
  metaRow: {
    marginTop: 4,
  },
  priorityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
});
