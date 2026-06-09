/* eslint-disable no-console */
// audit-ignore PERF-LIST-005: index key is used only for static visual/order-preserving surfaces.
/**
 * PowerSync Test Runner Screen
 *
 * Add this screen to your app temporarily to run database tests.
 *
 * Usage in navigation:
 *   import { TestRunnerScreen } from './database/dev/TestRunnerScreen';
 *   <Stack.Screen name="TestRunner" component={TestRunnerScreen} />
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Screen } from '../../design-system-v2/components/screen';
import { runAllTests, resetPowerSyncQueue } from './PowerSyncTestSuite';
import { formatTime } from '../../localization';

interface LogEntry {
  message: string;
  type: 'info' | 'success' | 'error';
  timestamp: Date;
}

export function TestRunnerScreen() {
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const addLog = useCallback((message: string, type: 'info' | 'success' | 'error' = 'info') => {
    setLogs((prev) => [...prev, { message, type, timestamp: new Date() }]);
  }, []);

  const runTests = useCallback(async () => {
    setIsRunning(true);
    setLogs([]);

    addLog('Starting PowerSync Test Suite...', 'info');

    // Override console.log temporarily to capture test output
    const originalLog = console.log;
    const originalError = console.error;
    const originalWarn = console.warn;

    console.log = (...args) => {
      originalLog(...args);
      const message = args
        .map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a)))
        .join(' ');
      if (message.includes('[PowerSync Test]')) {
        if (message.includes('✅')) {
          addLog(message.replace('[PowerSync Test] ', ''), 'success');
        } else if (message.includes('❌')) {
          addLog(message.replace('[PowerSync Test] ', ''), 'error');
        } else {
          addLog(message.replace('[PowerSync Test] ', ''), 'info');
        }
      }
    };

    console.error = (...args) => {
      originalError(...args);
      const message = args
        .map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a)))
        .join(' ');
      if (message.includes('[PowerSync Test]')) {
        addLog(message.replace('[PowerSync Test] ', ''), 'error');
      }
    };

    console.warn = (...args) => {
      originalWarn(...args);
    };

    try {
      await runAllTests();
      addLog('Test suite completed!', 'success');
    } catch (error: any) {
      addLog(`Test suite failed: ${error.message}`, 'error');
    } finally {
      // Restore console
      console.log = originalLog;
      console.error = originalError;
      console.warn = originalWarn;
      setIsRunning(false);
    }
  }, [addLog]);

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  const resetQueue = useCallback(async () => {
    setIsRunning(true);
    setLogs([]);

    addLog('Resetting PowerSync queue...', 'info');

    // Override console.log temporarily to capture output
    const originalLog = console.log;
    const originalError = console.error;

    console.log = (...args) => {
      originalLog(...args);
      const message = args
        .map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a)))
        .join(' ');
      if (message.includes('[PowerSync Test]')) {
        addLog(message.replace('[PowerSync Test] ', ''), 'info');
      }
    };

    console.error = (...args) => {
      originalError(...args);
      const message = args
        .map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a)))
        .join(' ');
      if (message.includes('[PowerSync Test]')) {
        addLog(message.replace('[PowerSync Test] ', ''), 'error');
      }
    };

    try {
      await resetPowerSyncQueue();
      addLog('Queue reset complete!', 'success');
    } catch (error: any) {
      addLog(`Reset failed: ${error.message}`, 'error');
    } finally {
      console.log = originalLog;
      console.error = originalError;
      setIsRunning(false);
    }
  }, [addLog]);

  return (
    <Screen
      preset="default"
      noHeader
      bg="#1a1a2e"
      testID="db-test-runner-screen"
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>PowerSync Test Runner</Text>
          <Text style={styles.subtitle}>Database Integration Tests</Text>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.runButton, isRunning && styles.buttonDisabled]}
            onPress={runTests}
            disabled={isRunning}
          >
            {isRunning ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Run Tests</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.resetButton, isRunning && styles.buttonDisabled]}
            onPress={resetQueue}
            disabled={isRunning}
          >
            <Text style={styles.buttonText}>Reset Queue</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.clearButton, isRunning && styles.buttonDisabled]}
            onPress={clearLogs}
            disabled={isRunning}
          >
            <Text style={styles.buttonText}>Clear</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.stat}>
            <Text style={styles.statNumber}>{logs.filter((l) => l.type === 'success').length}</Text>
            <Text style={styles.statLabel}>Passed</Text>
          </View>
          <View style={styles.stat}>
            <Text style={[styles.statNumber, { color: '#e74c3c' }]}>
              {logs.filter((l) => l.type === 'error').length}
            </Text>
            <Text style={styles.statLabel}>Failed</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statNumber}>{logs.length}</Text>
            <Text style={styles.statLabel}>Total Logs</Text>
          </View>
        </View>

        <ScrollView style={styles.logContainer}>
          {logs.length === 0 ? (
            <Text style={styles.emptyText}>Press "Run All Tests" to start</Text>
          ) : (
            logs.map((log, index) => (
              <View key={index} style={[styles.logEntry, styles[`log_${log.type}`]]}>
                <Text style={styles.logTime}>{formatTime(log.timestamp)}</Text>
                <Text style={[styles.logMessage, styles[`logText_${log.type}`]]}>
                  {log.message}
                </Text>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  header: {
    padding: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
  buttonContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
  },
  button: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  runButton: {
    backgroundColor: '#3498db',
  },
  resetButton: {
    backgroundColor: '#e74c3c',
  },
  clearButton: {
    backgroundColor: '#7f8c8d',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
  },
  stat: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2ecc71',
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  logContainer: {
    flex: 1,
    backgroundColor: '#0f0f1a',
    margin: 10,
    borderRadius: 10,
    padding: 10,
  },
  emptyText: {
    color: '#666',
    textAlign: 'center',
    marginTop: 50,
  },
  logEntry: {
    flexDirection: 'row',
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginBottom: 4,
    borderRadius: 6,
  },
  log_info: {
    backgroundColor: '#1e1e3f',
  },
  log_success: {
    backgroundColor: '#1e3f2e',
  },
  log_error: {
    backgroundColor: '#3f1e1e',
  },
  logTime: {
    color: '#666',
    fontSize: 10,
    marginRight: 10,
    width: 70,
  },
  logMessage: {
    flex: 1,
    fontSize: 12,
  },
  logText_info: {
    color: '#ddd',
  },
  logText_success: {
    color: '#2ecc71',
  },
  logText_error: {
    color: '#e74c3c',
  },
});

export default TestRunnerScreen;
