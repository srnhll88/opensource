import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, Modal, TextInput, FlatList } from 'react-native';
import { useTheme } from '../theme';
import { Button } from './Button';
import { Text } from './Text';
import { HStack, VStack } from './Stack';
import { Icon } from './Icon';
import { LiquidGlassCard } from './LiquidGlassCard';
import { borderRadius, spacing } from '../tokens';
import { useSyncStatus, useOfflineStatus } from './OfflineStatus';
import { getPowerSync, getConnector } from '../../database/powersync';
import { useSupabaseAuth } from '../../auth';
import { DEFAULT_FLAGS, useFlagOverridesStore, FlagKey } from '../../flags';
import { useQuery } from '@powersync/react';
import { FeatureFlagRow } from '../../database/schema';

interface DevToolsDashboardProps {
  visible: boolean;
  onClose: () => void;
}

export function DevToolsDashboard({ visible, onClose }: DevToolsDashboardProps) {
  const { theme } = useTheme();
  const syncStatus = useSyncStatus();
  const offlineStatus = useOfflineStatus();
  const { user } = useSupabaseAuth();
  const overrides = useFlagOverridesStore((state) => state.overrides);
  const setOverride = useFlagOverridesStore((state) => state.setOverride);
  const { data: dbFlags } = useQuery<FeatureFlagRow>('SELECT * FROM feature_flags');

  const [sqlQuery, setSqlQuery] = useState('SELECT * FROM tasks LIMIT 5');
  const [queryResult, setQueryResult] = useState<any[] | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);
  const [isConnected, setIsConnected] = useState(true);

  const addLog = (msg: string) => {
    setConsoleLogs((prev) => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev.slice(0, 49)]);
  };

  useEffect(() => {
    let removeListener: (() => void) | undefined;
    try {
      const db = getPowerSync();
      setIsConnected(db.connected);
      removeListener = db.registerListener({
        statusChanged: (status) => {
          setIsConnected(status.connected);
        },
      });
    } catch (e) {
      // ignore
    }
    return () => {
      if (removeListener) removeListener();
    };
  }, []);

  const handleToggleOfflineSimulation = async () => {
    try {
      const db = getPowerSync();
      if (isConnected) {
        addLog('Simulating offline mode: disconnecting PowerSync...');
        await db.disconnect();
        addLog('PowerSync disconnected.');
      } else {
        addLog('Resuming online mode: connecting PowerSync...');
        await db.connect(getConnector());
        addLog('PowerSync reconnected.');
      }
    } catch (err: any) {
      addLog(`Failed to toggle offline simulation: ${err.message}`);
    }
  };

  const handleRunQuery = async () => {
    if (!sqlQuery.trim()) return;
    setIsRunning(true);
    setQueryError(null);
    setQueryResult(null);

    try {
      const db = getPowerSync();
      addLog(`Running query: ${sqlQuery}`);
      const result = await db.getAll<any>(sqlQuery);
      setQueryResult(result);
      addLog(`Query succeeded: returned ${result.length} row(s)`);
    } catch (err: any) {
      const errMsg = err?.message || String(err);
      setQueryError(errMsg);
      addLog(`Query failed: ${errMsg}`);
    } finally {
      setIsRunning(false);
    }
  };

  const handleQuickQuery = (query: string) => {
    setSqlQuery(query);
  };

  const handleSeedTasks = async () => {
    if (!user?.id) {
      addLog('Cannot seed tasks: User not authenticated');
      return;
    }

    try {
      const db = getPowerSync();
      const taskNames = [
        'Buy groceries',
        'Review code changes',
        'Prepare slides for demo',
        'Schedule dentist appointment',
        'Go for a 30m run',
        'Clean work desk',
        'Read 10 pages of book',
        'Update project dependencies',
        'Draft weekly summary newsletter',
        'Refactor authentication hook',
      ];

      addLog('Seeding 5 random offline-first tasks...');
      for (let i = 0; i < 5; i++) {
        const id = Math.random().toString(36).substring(2, 15);
        const name = taskNames[Math.floor(Math.random() * taskNames.length)];
        const priority = ['low', 'medium', 'high'][Math.floor(Math.random() * 3)];
        const now = new Date().toISOString();

        await db.execute(
          `INSERT INTO tasks (id, user_id, name, description, priority, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            user.id,
            `${name} (Seed #${i + 1})`,
            'Offline seeded task generated via DevTools.',
            priority,
            'pending',
            now,
            now,
          ]
        );
      }
      addLog('Successfully seeded 5 tasks in local SQLite!');
    } catch (err: any) {
      addLog(`Failed to seed tasks: ${err.message}`);
    }
  };

  const handleWipeDatabase = async () => {
    try {
      const db = getPowerSync();
      addLog('Wiping local SQLite tasks...');
      await db.execute('DELETE FROM tasks');
      addLog('Successfully wiped local tasks database.');
      setQueryResult(null);
    } catch (err: any) {
      addLog(`Failed to wipe database: ${err.message}`);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.modalContainer, { backgroundColor: theme.colors.surface.primary }]}>
        {/* Header */}
        <HStack justify="space-between" align="center" style={styles.header}>
          <HStack align="center" spacing={2}>
            <Icon name="tool" size={20} color={theme.colors.interactive.primary} />
            <Text variant="h3" weight="bold">
              DevTools Dashboard
            </Text>
          </HStack>
          <Button
            variant="glass"
            size="sm"
            onPress={onClose}
            title="Close"
            testID="devtools.close"
          />
        </HStack>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* 1. Sync & Network Monitor */}
          <Text
            variant="bodyMedium"
            weight="bold"
            color={theme.colors.text.secondary}
            style={styles.sectionTitle}
          >
            🔋 Sync & Connection Status
          </Text>
          <LiquidGlassCard padding="md" tone="panel" radius={borderRadius.xl}>
            <VStack spacing={2}>
              <HStack justify="space-between">
                <Text variant="bodySmall" color={theme.colors.text.secondary}>
                  Network Connectivity:
                </Text>
                <HStack align="center" spacing={1}>
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor: offlineStatus.isOnline
                          ? theme.colors.semantic.success
                          : theme.colors.semantic.error,
                      },
                    ]}
                  />
                  <Text variant="bodySmall" weight="bold">
                    {offlineStatus.isOnline
                      ? `Online (${offlineStatus.connectionType})`
                      : 'Offline'}
                  </Text>
                </HStack>
              </HStack>

              <HStack justify="space-between">
                <Text variant="bodySmall" color={theme.colors.text.secondary}>
                  PowerSync Connection:
                </Text>
                <HStack align="center" spacing={1}>
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor: syncStatus.isSyncing
                          ? theme.colors.interactive.primary
                          : isConnected
                            ? theme.colors.semantic.success
                            : theme.colors.text.tertiary,
                      },
                    ]}
                  />
                  <Text
                    variant="bodySmall"
                    weight="bold"
                    testID={
                      syncStatus.isSyncing
                        ? 'devtools.sync.syncing'
                        : isConnected
                          ? 'devtools.sync.idle'
                          : 'devtools.sync.disconnected'
                    }
                  >
                    {syncStatus.isSyncing
                      ? 'Syncing...'
                      : isConnected
                        ? 'Connected & Idle'
                        : 'Disconnected'}
                  </Text>
                </HStack>
              </HStack>

              <HStack justify="space-between">
                <Text variant="bodySmall" color={theme.colors.text.secondary}>
                  Unsynced Upload Queue:
                </Text>
                <Text
                  variant="bodySmall"
                  weight="bold"
                  color={
                    syncStatus.pendingCount > 0
                      ? theme.colors.semantic.warning
                      : theme.colors.text.primary
                  }
                  testID="devtools.sync.queueCount"
                >
                  {syncStatus.pendingCount} record(s) pending
                </Text>
              </HStack>

              <HStack justify="space-between">
                <Text variant="bodySmall" color={theme.colors.text.secondary}>
                  Last Sync Timestamp:
                </Text>
                <Text variant="bodySmall" weight="bold">
                  {syncStatus.lastSyncTime ? syncStatus.lastSyncTime.toLocaleTimeString() : 'Never'}
                </Text>
              </HStack>

              <Button
                variant={isConnected ? 'glass' : 'glassPrimary'}
                size="sm"
                onPress={handleToggleOfflineSimulation}
                title={isConnected ? 'Simulate Offline' : 'Resume Online'}
                testID="devtools.simulateOffline"
                style={{ marginTop: spacing[3] }}
              />
            </VStack>
          </LiquidGlassCard>

          {/* 2. Database Playground */}
          <Text
            variant="bodyMedium"
            weight="bold"
            color={theme.colors.text.secondary}
            style={styles.sectionTitle}
          >
            🗄️ SQLite Console
          </Text>
          <LiquidGlassCard padding="md" tone="panel" radius={borderRadius.xl}>
            <VStack spacing={3}>
              <TextInput
                value={sqlQuery}
                onChangeText={setSqlQuery}
                placeholder="Enter SQLite query..."
                placeholderTextColor={theme.colors.text.tertiary}
                style={[
                  styles.sqlInput,
                  { color: theme.colors.text.primary, borderColor: theme.colors.border.secondary },
                ]}
                multiline
              />

              <HStack spacing={2}>
                <Button
                  variant="glassPrimary"
                  size="md"
                  flex={1}
                  onPress={handleRunQuery}
                  loading={isRunning}
                  title="Run SQL"
                />
                <Button variant="glass" size="md" onPress={() => setSqlQuery('')} title="Clear" />
              </HStack>

              <HStack spacing={2} style={styles.quickQueryRow}>
                <Button
                  variant="glass"
                  size="sm"
                  onPress={() => handleQuickQuery('SELECT * FROM tasks')}
                  title="Get Tasks"
                />
                <Button
                  variant="glass"
                  size="sm"
                  onPress={() => handleQuickQuery('SELECT * FROM user_profiles')}
                  title="Get Profiles"
                />
                <Button
                  variant="glass"
                  size="sm"
                  onPress={() => handleQuickQuery('SELECT count(*) as count FROM tasks')}
                  title="Count Tasks"
                />
              </HStack>

              {queryError && (
                <View
                  style={[styles.errorBox, { backgroundColor: `${theme.colors.semantic.error}15` }]}
                >
                  <Text variant="bodySmall" color={theme.colors.semantic.error}>
                    {queryError}
                  </Text>
                </View>
              )}

              {queryResult && (
                <View style={styles.resultContainer}>
                  <Text
                    variant="caption"
                    weight="bold"
                    color={theme.colors.text.secondary}
                    style={{ marginBottom: 4 }}
                  >
                    Result ({queryResult.length} rows):
                  </Text>
                  <ScrollView style={styles.resultScroll} nestedScrollEnabled={true}>
                    <Text style={styles.resultText}>{JSON.stringify(queryResult, null, 2)}</Text>
                  </ScrollView>
                </View>
              )}
            </VStack>
          </LiquidGlassCard>

          {/* Feature Flags */}
          <Text
            variant="bodyMedium"
            weight="bold"
            color={theme.colors.text.secondary}
            style={styles.sectionTitle}
          >
            🚩 Feature Flags & Remote Config
          </Text>
          <LiquidGlassCard padding="md" tone="panel" radius={borderRadius.xl}>
            <VStack spacing={3}>
              {(Object.keys(DEFAULT_FLAGS) as FlagKey[]).map((key) => {
                const def = DEFAULT_FLAGS[key];
                const dbRow = dbFlags?.find((f) => f.id === key);
                let dbVal = undefined;
                if (dbRow && dbRow.value !== undefined) {
                  try {
                    dbVal = JSON.parse(dbRow.value);
                  } catch {
                    dbVal = dbRow.value;
                  }
                }
                const overrideVal = overrides[key];
                const resolvedVal =
                  overrideVal !== undefined
                    ? overrideVal
                    : dbVal !== undefined
                      ? dbVal
                      : def.defaultValue;

                const handleToggle = () => {
                  if (key === 'enableBetaFeature' || key === 'enableThemeCustomizer') {
                    setOverride(
                      key,
                      overrideVal === undefined
                        ? !resolvedVal
                        : overrideVal === !def.defaultValue
                          ? undefined
                          : !overrideVal
                    );
                  } else if (key === 'syncIntervalMs') {
                    if (overrideVal === undefined) {
                      setOverride(key, 1000);
                    } else if (overrideVal === 1000) {
                      setOverride(key, 10000);
                    } else {
                      setOverride(key, undefined);
                    }
                  } else if (key === 'welcomeMessage') {
                    if (overrideVal === undefined) {
                      setOverride(key, 'Dev Mode activated!');
                    } else {
                      setOverride(key, undefined);
                    }
                  }
                  addLog(`Updated override for ${key}`);
                };

                const handleClear = () => {
                  setOverride(key, undefined);
                  addLog(`Cleared override for ${key}`);
                };

                return (
                  <VStack key={key} style={styles.flagItem} spacing={1}>
                    <HStack justify="space-between" align="center">
                      <VStack style={{ flex: 1, paddingRight: 8 }}>
                        <Text variant="bodySmall" weight="bold">
                          {key}
                        </Text>
                        <Text variant="caption" color={theme.colors.text.secondary}>
                          {def.description}
                        </Text>
                      </VStack>
                      <HStack spacing={2}>
                        <Button
                          variant={overrideVal !== undefined ? 'glassPrimary' : 'glass'}
                          size="sm"
                          onPress={handleToggle}
                          title={String(resolvedVal)}
                        />
                        {overrideVal !== undefined && (
                          <Button variant="glass" size="sm" onPress={handleClear} title="Reset" />
                        )}
                      </HStack>
                    </HStack>
                    <Text variant="caption" color={theme.colors.text.tertiary}>
                      Default: {String(def.defaultValue)} | DB:{' '}
                      {dbVal !== undefined ? String(dbVal) : 'none'} | Override:{' '}
                      {overrideVal !== undefined ? String(overrideVal) : 'none'}
                    </Text>
                  </VStack>
                );
              })}
            </VStack>
          </LiquidGlassCard>

          {/* 3. Actions / Seeders */}
          <Text
            variant="bodyMedium"
            weight="bold"
            color={theme.colors.text.secondary}
            style={styles.sectionTitle}
          >
            ⚡ Actions & Utilities
          </Text>
          <HStack spacing={3} style={{ marginBottom: spacing[4] }}>
            <Button
              variant="glass"
              size="md"
              flex={1}
              onPress={handleSeedTasks}
              title="Seed 5 Tasks"
            />
            <Button
              variant="danger"
              size="md"
              flex={1}
              onPress={handleWipeDatabase}
              title="Wipe Tasks"
            />
          </HStack>

          {/* 4. Logs Console */}
          <Text
            variant="bodyMedium"
            weight="bold"
            color={theme.colors.text.secondary}
            style={styles.sectionTitle}
          >
            🪵 Diagnostic Logs
          </Text>
          <View style={styles.logsConsole}>
            {consoleLogs.length === 0 ? (
              <Text
                variant="caption"
                color={theme.colors.text.tertiary}
                style={{ fontStyle: 'italic' }}
              >
                Console logs will appear here when you run actions...
              </Text>
            ) : (
              consoleLogs.map((log, index) => (
                <Text key={index} style={styles.logText}>
                  {log}
                </Text>
              ))
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    paddingTop: 16,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 64,
  },
  sectionTitle: {
    marginTop: 20,
    marginBottom: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sqlInput: {
    fontFamily: 'Courier',
    fontSize: 14,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    padding: 12,
    height: 80,
    textAlignVertical: 'top',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  quickQueryRow: {
    flexWrap: 'wrap',
    marginTop: 4,
  },
  errorBox: {
    padding: 10,
    borderRadius: borderRadius.md,
    marginTop: 8,
  },
  resultContainer: {
    marginTop: 12,
    width: '100%',
  },
  resultScroll: {
    maxHeight: 160,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: borderRadius.md,
    padding: 10,
  },
  resultText: {
    fontFamily: 'Courier',
    fontSize: 12,
    color: '#3ecf8e',
  },
  logsConsole: {
    width: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderRadius: borderRadius.lg,
    padding: 12,
    minHeight: 100,
  },
  logText: {
    fontFamily: 'Courier',
    fontSize: 11,
    color: '#a0a0b0',
    marginBottom: 4,
  },
  flagItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
});
