/**
 * Design System V2 - Form Autosave Component
 *
 * Premium auto-save functionality with animated status indicators.
 *
 * Features:
 * - Animated save status indicators
 * - Debounced auto-save
 * - Save history with restore
 * - Conflict resolution
 * - Spring physics animations
 * - Local & server persistence
 * - 100% Token Compliance
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

import { logger } from '../../../shared/logger';

const log = logger.child('FormAutosave');

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, StyleSheet, Pressable, Alert } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  withRepeat,
  withDelay,
  FadeIn,
  SlideInDown,
  SlideOutUp,
  Layout,
  Easing,
} from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../theme';
import { Text } from '../../components/Text';
import { Icon } from '../../components/Icon';
import { Button } from '../../components/Button';
import { announceAccessibility, useAccessibilitySnapshot } from '../../hooks/accessibilityShared';
import { useHaptic } from '../../hooks/useHaptic';
import { spacing, borderRadius, touchTargets } from '../../tokens';
import { withOpacity } from '../../utils/colorUtils';
import { SuccessCheckmark, ErrorX } from '../animations/FormAnimations';

import { parseDateInput } from '../../../localization';

// ============================================================================
// SPRING CONFIGS
// ============================================================================

const SPRING_CONFIG = {
  indicator: { damping: 15, stiffness: 180 },
  bounce: { damping: 8, stiffness: 200 },
};

// ============================================================================
// TYPES
// ============================================================================

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'conflict';

export interface SaveHistory {
  timestamp: Date;
  data: any;
  version: number;
  checksum: string;
}

export interface FormAutosaveProps {
  /** Form data to save */
  formData: Record<string, any>;
  /** Unique key for storage */
  saveKey: string;
  /** Auto-save interval in ms */
  saveInterval?: number;
  /** Debounce delay in ms */
  debounceDelay?: number;
  /** Server save callback */
  onSave?: (data: any) => Promise<void> | void;
  /** Restore callback */
  onRestore?: (data: any) => void;
  /** Conflict callback */
  onConflict?: (local: any, remote: any) => any;
  /** Save to server */
  saveToServer?: boolean;
  /** Save to local storage */
  saveToLocal?: boolean;
  /** Max history items */
  maxHistoryItems?: number;
  /** Enable auto-save */
  enabled?: boolean;
  /** Show status indicator */
  showStatus?: boolean;
  /** Show history */
  showHistory?: boolean;
  /** Validation before save */
  validateBeforeSave?: (data: any) => boolean;
  /** Transform before save */
  transformBeforeSave?: (data: any) => any;
  /** Transform after restore */
  transformAfterRestore?: (data: any) => any;
  /** Conflict resolution strategy */
  conflictResolution?: 'local' | 'remote' | 'merge' | 'manual';
}

// ============================================================================
// ANIMATED SAVE INDICATOR
// ============================================================================

interface AnimatedSaveIndicatorProps {
  status: SaveStatus;
  lastSaved?: Date;
  error?: string;
  onRetry?: () => void;
}

const AnimatedSaveIndicator: React.FC<AnimatedSaveIndicatorProps> = ({
  status,
  lastSaved,
  error,
  onRetry,
}) => {
  const { theme } = useTheme();
  const { screenReader, reduceMotion } = useAccessibilitySnapshot();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0);
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion || screenReader) {
      opacity.value = 1;
      scale.value = 1;
      rotation.value = 0;
      return;
    }

    switch (status) {
      case 'saving':
        opacity.value = withTiming(1, { duration: 200 });
        rotation.value = withRepeat(
          withTiming(360, { duration: 1000, easing: Easing.linear }),
          -1,
          false
        );
        break;
      case 'saved':
        opacity.value = withSequence(
          withTiming(1, { duration: 200 }),
          withDelay(2000, withTiming(0.7, { duration: 300 }))
        );
        scale.value = withSequence(
          withSpring(1.1, SPRING_CONFIG.bounce),
          withSpring(1, SPRING_CONFIG.indicator)
        );
        rotation.value = withTiming(0, { duration: 100 });
        break;
      case 'error':
        opacity.value = withTiming(1, { duration: 200 });
        scale.value = withSequence(
          withSpring(1.15, SPRING_CONFIG.bounce),
          withSpring(1, SPRING_CONFIG.indicator)
        );
        rotation.value = withTiming(0, { duration: 100 });
        break;
      case 'conflict':
        opacity.value = withTiming(1, { duration: 200 });
        scale.value = withRepeat(
          withSequence(withTiming(1.05, { duration: 500 }), withTiming(1, { duration: 500 })),
          -1,
          true
        );
        break;
      default:
        opacity.value = withTiming(0.5, { duration: 200 });
        break;
    }
  }, [opacity, reduceMotion, rotation, scale, screenReader, status]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const iconRotationStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const getStatusIcon = () => {
    switch (status) {
      case 'saving':
        return (
          <Animated.View style={iconRotationStyle}>
            <Icon name="loader" size={16} color={theme.colors.interactive.primary} />
          </Animated.View>
        );
      case 'saved':
        return <SuccessCheckmark visible size={16} />;
      case 'error':
        return <ErrorX visible size={16} />;
      case 'conflict':
        return <Icon name="alert-triangle" size={16} color={theme.colors.semantic.warning} />;
      default:
        return <Icon name="cloud" size={16} color={theme.colors.text.tertiary} />;
    }
  };

  const formatRelativeTime = (date: Date): string => {
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  const getStatusText = () => {
    switch (status) {
      case 'saving':
        return 'Saving...';
      case 'saved':
        return lastSaved ? `Saved ${formatRelativeTime(lastSaved)}` : 'Saved';
      case 'error':
        return error || 'Save failed';
      case 'conflict':
        return 'Conflict detected';
      default:
        return 'Not saved';
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'saved':
        return theme.colors.semantic.success;
      case 'error':
        return theme.colors.semantic.error;
      case 'conflict':
        return theme.colors.semantic.warning;
      case 'saving':
        return theme.colors.interactive.primary;
      default:
        return theme.colors.text.tertiary;
    }
  };

  const getBackgroundColor = () => {
    switch (status) {
      case 'saved':
        return withOpacity(theme.colors.semantic.success, 0.12);
      case 'error':
        return withOpacity(theme.colors.semantic.error, 0.12);
      case 'conflict':
        return withOpacity(theme.colors.semantic.warning, 0.12);
      case 'saving':
        return withOpacity(theme.colors.interactive.primary, 0.12);
      default:
        return theme.colors.surface.secondary;
    }
  };

  return (
    <Animated.View
      style={[styles.saveIndicator, { backgroundColor: getBackgroundColor() }, containerStyle]}
    >
      {getStatusIcon()}
      <Text
        size="sm"
        weight={status === 'saving' ? 'medium' : 'regular'}
        style={[styles.saveStatusText, { color: getStatusColor() }]}
      >
        {getStatusText()}
      </Text>
      {status === 'error' && onRetry && (
        <Pressable onPress={onRetry} style={styles.retryButton}>
          <Text variant="caption" style={{ color: theme.colors.interactive.primary }}>
            Retry
          </Text>
        </Pressable>
      )}
    </Animated.View>
  );
};

// ============================================================================
// SAVE HISTORY VIEW
// ============================================================================

interface SaveHistoryViewProps {
  history: SaveHistory[];
  onRestore: (item: SaveHistory) => void;
  onDelete: (index: number) => void;
}

const SaveHistoryView: React.FC<SaveHistoryViewProps> = ({ history, onRestore, onDelete }) => {
  const { theme } = useTheme();
  const { screenReader } = useAccessibilitySnapshot();
  const { selection } = useHaptic();

  return (
    <Animated.View entering={FadeIn.duration(200)} style={styles.historyContainer}>
      <Text
        size="md"
        weight="semibold"
        style={[styles.historyTitle, { color: theme.colors.text.primary }]}
      >
        Save History
      </Text>
      {history.length === 0 ? (
        <Text size="sm" style={[styles.historyEmpty, { color: theme.colors.text.tertiary }]}>
          No save history available
        </Text>
      ) : (
        history.map((item, index) => (
          <Animated.View
            key={item.timestamp.getTime()}
            entering={SlideInDown.delay(index * 50).springify()}
            exiting={SlideOutUp.duration(150)}
            layout={Layout.springify()}
            style={[styles.historyItem, { backgroundColor: theme.colors.surface.secondary }]}
          >
            <View style={styles.historyItemInfo}>
              <Text variant="caption" style={{ color: theme.colors.text.primary }}>
                {item.timestamp.toLocaleString()}
              </Text>
              <Text variant="caption" style={{ color: theme.colors.text.tertiary }}>
                Version {item.version}
              </Text>
            </View>
            <View style={styles.historyItemActions}>
              <Pressable
                onPress={() => onRestore(item)}
                style={({ pressed }) => [
                  styles.historyButton,
                  {
                    minWidth: touchTargets.minimum,
                    minHeight: touchTargets.minimum,
                    borderRadius: touchTargets.minimum / 2,
                    backgroundColor: pressed
                      ? withOpacity(theme.colors.interactive.primary, 0.08)
                      : 'transparent',
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Restore autosave from ${item.timestamp.toLocaleString()}`}
                onPressIn={() => {
                  if (!screenReader) {
                    selection();
                  }
                }}
              >
                <Icon name="rotate-ccw" size={16} color={theme.colors.interactive.primary} />
              </Pressable>
              <Pressable
                onPress={() => onDelete(index)}
                style={({ pressed }) => [
                  styles.historyButton,
                  {
                    minWidth: touchTargets.minimum,
                    minHeight: touchTargets.minimum,
                    borderRadius: touchTargets.minimum / 2,
                    backgroundColor: pressed
                      ? withOpacity(theme.colors.semantic.error, 0.08)
                      : 'transparent',
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Delete autosave from ${item.timestamp.toLocaleString()}`}
              >
                <Icon name="trash-2" size={16} color={theme.colors.semantic.error} />
              </Pressable>
            </View>
          </Animated.View>
        ))
      )}
    </Animated.View>
  );
};

// ============================================================================
// MAIN FORM AUTOSAVE COMPONENT
// ============================================================================

export const FormAutosave: React.FC<FormAutosaveProps> = ({
  formData,
  saveKey,
  saveInterval = 30000,
  debounceDelay = 2000,
  onSave,
  onRestore,
  onConflict,
  saveToServer = true,
  saveToLocal = true,
  maxHistoryItems = 10,
  enabled = true,
  showStatus = true,
  showHistory = false,
  validateBeforeSave,
  transformBeforeSave,
  transformAfterRestore,
  conflictResolution = 'manual',
}) => {
  const { theme } = useTheme();
  const { screenReader } = useAccessibilitySnapshot();
  const { success, warning, selection } = useHaptic();
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [lastSaved, setLastSaved] = useState<Date | undefined>();
  const [saveHistory, setSaveHistory] = useState<SaveHistory[]>([]);
  const [error, setError] = useState<string | undefined>();
  const [currentVersion, setCurrentVersion] = useState(0);

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedData = useRef<string>('');
  const isInitialMount = useRef(true);
  const lastAnnouncement = useRef('');

  const generateChecksum = useCallback((data: any): string => {
    const str = JSON.stringify(data);
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return hash.toString(36);
  }, []);

  const parseHistory = useCallback((raw: string | null): SaveHistory[] => {
    if (!raw) return [];

    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      return parsed
        .map((item: any) => ({
          ...item,
          timestamp: parseDateInput(item.timestamp),
        }))
        .filter((item: SaveHistory) => !Number.isNaN(item.timestamp.getTime()));
    } catch {
      return [];
    }
  }, []);

  const saveToLocalStorage = useCallback(
    async (data: any): Promise<void> => {
      if (!saveToLocal) return;

      try {
        const dataToSave = transformBeforeSave ? transformBeforeSave(data) : data;
        const serialized = JSON.stringify(dataToSave);

        await AsyncStorage.setItem(`autosave_${saveKey}`, serialized);

        const historyItem: SaveHistory = {
          timestamp: new Date(),
          data: dataToSave,
          version: currentVersion + 1,
          checksum: generateChecksum(dataToSave),
        };

        const historyKey = `autosave_history_${saveKey}`;
        const existingHistory = await AsyncStorage.getItem(historyKey);
        let history: SaveHistory[] = parseHistory(existingHistory);

        history.unshift(historyItem);
        if (history.length > maxHistoryItems) {
          history = history.slice(0, maxHistoryItems);
        }

        await AsyncStorage.setItem(historyKey, JSON.stringify(history));
        setSaveHistory(history);
        setCurrentVersion(historyItem.version);
      } catch (err) {
        log.error('Failed to save to local storage:', err);
        throw err;
      }
    },
    [saveToLocal, saveKey, transformBeforeSave, currentVersion, generateChecksum, maxHistoryItems]
  );

  const loadFromLocalStorage = useCallback(async (): Promise<any> => {
    if (!saveToLocal) return null;

    try {
      const serialized = await AsyncStorage.getItem(`autosave_${saveKey}`);
      if (!serialized) return null;

      const data = JSON.parse(serialized);
      return transformAfterRestore ? transformAfterRestore(data) : data;
    } catch (err) {
      log.error('Failed to load from local storage:', err);
      return null;
    }
  }, [saveToLocal, saveKey, transformAfterRestore]);

  const performSave = useCallback(async () => {
    if (!enabled) return;

    const dataChecksum = generateChecksum(formData);
    if (dataChecksum === lastSavedData.current) {
      return;
    }

    if (validateBeforeSave && !validateBeforeSave(formData)) {
      setSaveStatus('error');
      setError('Validation failed');
      if (lastAnnouncement.current !== 'Validation failed') {
        if (!screenReader) {
          warning();
        }
        announceAccessibility('Autosave validation failed.', { queue: true });
        lastAnnouncement.current = 'Validation failed';
      }
      return;
    }

    try {
      setSaveStatus('saving');
      setError(undefined);

      const dataToSave = transformBeforeSave ? transformBeforeSave(formData) : formData;

      if (saveToLocal) {
        const existingSerialized = await AsyncStorage.getItem(`autosave_${saveKey}`);
        if (existingSerialized) {
          const existingData = JSON.parse(existingSerialized);
          const existingChecksum = generateChecksum(existingData);
          const isConflict =
            existingChecksum !== lastSavedData.current &&
            existingChecksum !== generateChecksum(dataToSave);

          if (isConflict) {
            if (conflictResolution === 'remote') {
              onRestore?.(
                transformAfterRestore ? transformAfterRestore(existingData) : existingData
              );
              setSaveStatus('conflict');
              setError('Remote changes detected. Restored latest saved data.');
              return;
            }

            if (conflictResolution === 'merge' && onConflict) {
              const merged = onConflict(formData, existingData);
              if (merged) {
                await saveToLocalStorage(merged);
                if (saveToServer && onSave) {
                  await onSave(merged);
                }
                lastSavedData.current = generateChecksum(merged);
                setSaveStatus('saved');
                setLastSaved(new Date());
                return;
              }
            }

            if (conflictResolution === 'manual') {
              setSaveStatus('conflict');
              setError('Conflicting autosave detected. Resolve conflict before saving.');
              return;
            }
          }
        }
      }

      await saveToLocalStorage(formData);

      if (saveToServer && onSave) {
        await onSave(dataToSave);
      }

      lastSavedData.current = dataChecksum;
      setSaveStatus('saved');
      setLastSaved(new Date());
      if (lastAnnouncement.current !== 'saved') {
        if (!screenReader) {
          success();
        }
        announceAccessibility('Draft saved.', { queue: true });
        lastAnnouncement.current = 'saved';
      }
    } catch (err) {
      log.error('Save failed:', err);
      setSaveStatus('error');
      const nextError = err instanceof Error ? err.message : 'Save failed';
      setError(nextError);
      if (lastAnnouncement.current !== nextError) {
        if (!screenReader) {
          warning();
        }
        announceAccessibility(`Autosave failed. ${nextError}`, { queue: true });
        lastAnnouncement.current = nextError;
      }
    }
  }, [
    enabled,
    formData,
    generateChecksum,
    validateBeforeSave,
    saveToLocalStorage,
    saveToLocal,
    saveKey,
    saveToServer,
    onSave,
    onRestore,
    onConflict,
    transformAfterRestore,
    conflictResolution,
    transformBeforeSave,
    screenReader,
    success,
    warning,
  ]);

  const debouncedSave = useCallback(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      performSave();
    }, debounceDelay);
  }, [performSave, debounceDelay]);

  const restoreFromHistory = useCallback(
    (historyItem: SaveHistory) => {
      Alert.alert('Restore Data', `Restore data from ${historyItem.timestamp.toLocaleString()}?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          onPress: () => {
            const restoredData = transformAfterRestore
              ? transformAfterRestore(historyItem.data)
              : historyItem.data;
            onRestore?.(restoredData);
            announceAccessibility('Draft restored.', { queue: true });
          },
        },
      ]);
    },
    [onRestore, transformAfterRestore]
  );

  const deleteHistoryItem = useCallback(
    async (index: number) => {
      const newHistory = [...saveHistory];
      newHistory.splice(index, 1);
      setSaveHistory(newHistory);

      const historyKey = `autosave_history_${saveKey}`;
      await AsyncStorage.setItem(historyKey, JSON.stringify(newHistory));
    },
    [saveHistory, saveKey]
  );

  const clearSavedData = useCallback(async () => {
    Alert.alert(
      'Clear Saved Data',
      'This will remove all auto-saved data and history. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.removeItem(`autosave_${saveKey}`);
            await AsyncStorage.removeItem(`autosave_history_${saveKey}`);
            setSaveHistory([]);
            setLastSaved(undefined);
            setSaveStatus('idle');
            lastSavedData.current = '';
            lastAnnouncement.current = '';
            announceAccessibility('Saved drafts cleared.', { queue: true });
          },
        },
      ]
    );
  }, [saveKey]);

  const manualSave = useCallback(() => {
    if (!screenReader) {
      selection();
    }
    performSave();
  }, [performSave, screenReader, selection]);

  useEffect(() => {
    if (!isInitialMount.current) return;
    isInitialMount.current = false;

    const loadSavedData = async () => {
      const savedData = await loadFromLocalStorage();
      if (savedData && onRestore) {
        onRestore(savedData);
      }

      const historyKey = `autosave_history_${saveKey}`;
      const historyData = await AsyncStorage.getItem(historyKey);
      if (historyData) {
        const history = parseHistory(historyData);
        setSaveHistory(history);
        const latestHistoryItem = history[0];
        if (latestHistoryItem) {
          setCurrentVersion(latestHistoryItem.version);
        }
      }
    };

    loadSavedData();
  }, [loadFromLocalStorage, onRestore, saveKey, parseHistory]);

  useEffect(() => {
    if (!enabled || !saveInterval) return;

    saveTimer.current = setInterval(() => {
      performSave();
    }, saveInterval);

    return () => {
      if (saveTimer.current) {
        clearInterval(saveTimer.current);
      }
    };
  }, [enabled, saveInterval, performSave]);

  useEffect(() => {
    if (!enabled || isInitialMount.current) return;
    debouncedSave();

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [formData, enabled, debouncedSave]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) {
        clearInterval(saveTimer.current);
      }
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, []);

  return (
    <View style={styles.container}>
      {showStatus && (
        <AnimatedSaveIndicator
          status={saveStatus}
          lastSaved={lastSaved}
          error={error}
          onRetry={manualSave}
        />
      )}

      {showHistory && (
        <SaveHistoryView
          history={saveHistory}
          onRestore={restoreFromHistory}
          onDelete={deleteHistoryItem}
        />
      )}

      <View style={styles.actions}>
        <Button variant="outline" size="sm" leftIcon="save" onPress={manualSave}>
          Save Now
        </Button>

        <Button
          variant="ghost"
          size="sm"
          leftIcon="trash-2"
          onPress={clearSavedData}
          style={{ marginLeft: spacing[3] }}
        >
          Clear
        </Button>
      </View>
    </View>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    padding: spacing[3],
  },
  saveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderRadius: borderRadius.md,
    gap: spacing[2],
  },
  saveStatusText: {
    flex: 1,
  },
  retryButton: {
    paddingHorizontal: spacing[2],
  },
  historyContainer: {
    marginTop: spacing[4],
  },
  historyTitle: {
    marginBottom: spacing[3],
  },
  historyEmpty: {
    textAlign: 'center',
    paddingVertical: spacing[5],
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: borderRadius.md,
    marginBottom: spacing[2],
  },
  historyItemInfo: {
    flex: 1,
    gap: spacing[1],
  },
  historyItemActions: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  historyButton: {
    padding: spacing[2],
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    marginTop: spacing[4],
  },
});

export default FormAutosave;
