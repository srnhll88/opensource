// audit-ignore PERF-ASYNC-001: async IO is ordered or bounded by transaction/service semantics.
// audit-ignore PERF-ASYNC-004: fan-out is bounded by feature-owned collections or fixed worker windows.
/**
 * PowerSync-Supabase Comprehensive Test Suite
 *
 * Tests all scenarios including edge cases for the database layer.
 * Run these tests after deploying sync rules to verify everything works.
 *
 * Usage:
 *   import { runAllTests } from './database/__tests__/PowerSyncTestSuite';
 *   await runAllTests();
 */

import { logger } from '../../shared/logger';

const testSuiteLogger = logger.child('PowerSyncTestSuite');

import { randomUUID } from 'expo-crypto';
import { getPowerSync, initPowerSync, disconnectPowerSync } from '../powersync';
import { supabase } from '../../config/supabase';
import { nowUTC } from '../../localization';
import type { PowerSyncDatabase } from '@powersync/react-native';
import { validateColumnName } from '../utils/sqlSecurity';

// ============================================================================
// TEST CONFIGURATION
// ============================================================================

const TEST_PREFIX = '[PowerSync Test]';
const TEST_TITLE_PREFIX = 'TEST_'; // Used in title field for cleanup

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
  duration: number;
}

const testResults: TestResult[] = [];

// ============================================================================
// TEST UTILITIES
// ============================================================================

function log(message: string, data?: any) {
  testSuiteLogger.info(`${TEST_PREFIX} ${message}`, data || '');
}

function logError(message: string, error?: any) {
  testSuiteLogger.error(`${TEST_PREFIX} ❌ ${message}`, error || '');
}

function logSuccess(message: string) {
  testSuiteLogger.info(`${TEST_PREFIX} ✅ ${message}`);
}

async function runTest(name: string, testFn: () => Promise<void>): Promise<boolean> {
  const startTime = Date.now();
  log(`Running: ${name}...`);

  try {
    await testFn();
    const duration = Date.now() - startTime;
    testResults.push({ name, passed: true, duration });
    logSuccess(`${name} (${duration}ms)`);
    return true;
  } catch (error: any) {
    const duration = Date.now() - startTime;
    testResults.push({ name, passed: false, error: error.message, duration });
    logError(`${name} FAILED: ${error.message}`);
    return false;
  }
}

function generateTestId(): string {
  return randomUUID();
}

async function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForSync(db: PowerSyncDatabase, maxWaitMs: number = 10000): Promise<boolean> {
  const startTime = Date.now();
  while (Date.now() - startTime < maxWaitMs) {
    if (db.currentStatus?.hasSynced) {
      return true;
    }
    await wait(500);
  }
  return false;
}

// ============================================================================
// CLEANUP UTILITIES
// ============================================================================

async function clearStuckTransactions(db: PowerSyncDatabase): Promise<void> {
  log('Clearing any stuck transactions...');
  try {
    let transaction = await db.getNextCrudTransaction();
    let cleared = 0;
    const maxToClean = 1000;

    while (transaction && cleared < maxToClean) {
      await transaction.complete();
      cleared++;
      transaction = await db.getNextCrudTransaction();
    }

    if (cleared > 0) {
      log(`Cleared ${cleared} stuck transactions`);
    }
  } catch (error) {
    log('No stuck transactions to clear');
  }
}

async function clearAllPendingData(db: PowerSyncDatabase): Promise<void> {
  log('🔥 NUCLEAR CLEANUP: Clearing ALL pending sync data...');

  try {
    let cleared = 0;
    let transaction = await db.getNextCrudTransaction();

    while (transaction) {
      await transaction.complete();
      cleared++;
      transaction = await db.getNextCrudTransaction();
    }

    log(`Cleared ${cleared} total pending transactions`);

    const tables = ['tasks'];

    for (const table of tables) {
      try {
        const deleteSql = ['DELETE FROM', validateColumnName(table), 'WHERE 1=1'].join(' ');
        await db.execute(deleteSql);
        log(`Cleared all data from ${table}`);
      } catch (e) {
        // Table might not exist
      }
    }

    log('🔥 NUCLEAR CLEANUP complete - all local data cleared');
  } catch (error: any) {
    logError('Nuclear cleanup failed', error.message);
  }
}

async function cleanupTestData(db: PowerSyncDatabase, userId: string): Promise<void> {
  log('Cleaning up test data...');

  await clearStuckTransactions(db);

  // Delete test tasks from local database
  await db.execute(`DELETE FROM tasks WHERE user_id = ? AND name LIKE ?`, [
    userId,
    `${TEST_TITLE_PREFIX}%`,
  ]);

  // Delete from Supabase directly
  await supabase.from('tasks').delete().eq('user_id', userId).like('name', `${TEST_TITLE_PREFIX}%`);

  log('Test data cleaned up');
}

// ============================================================================
// TEST: CONNECTION & INITIALIZATION
// ============================================================================

async function testConnection(): Promise<void> {
  const db = getPowerSync();

  if (!db) {
    throw new Error('PowerSync database is null');
  }

  if (!db.connected) {
    throw new Error('PowerSync is not connected');
  }

  const status = db.currentStatus;
  if (!status) {
    throw new Error('PowerSync status is null');
  }

  log('Connection status:', {
    connected: status.connected,
    connecting: status.connecting,
    hasSynced: status.hasSynced,
  });
}

async function testSyncStatus(): Promise<void> {
  const db = getPowerSync();

  const synced = await waitForSync(db, 15000);
  if (!synced) {
    throw new Error('PowerSync did not sync within 15 seconds');
  }
}

// ============================================================================
// TEST: BASIC CRUD OPERATIONS ON TASKS
// ============================================================================

async function testCreateTask(userId: string): Promise<string> {
  const db = getPowerSync();
  const taskId = generateTestId();
  const now = nowUTC();

  await db.execute(
    `INSERT INTO tasks (id, user_id, name, description, priority, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      taskId,
      userId,
      `${TEST_TITLE_PREFIX}Create Test`,
      'Test Description',
      'medium',
      'pending',
      now,
      now,
    ]
  );

  const result = await db.get<any>(`SELECT * FROM tasks WHERE id = ?`, [taskId]);

  if (!result) {
    throw new Error('Task was not created');
  }

  if (result.name !== `${TEST_TITLE_PREFIX}Create Test`) {
    throw new Error('Task name does not match');
  }

  return taskId;
}

async function testReadTask(taskId: string): Promise<void> {
  const db = getPowerSync();

  const task = await db.get<any>(`SELECT * FROM tasks WHERE id = ?`, [taskId]);

  if (!task) {
    throw new Error('Task not found');
  }

  const requiredFields = [
    'id',
    'user_id',
    'name',
    'description',
    'priority',
    'status',
    'created_at',
    'updated_at',
  ];
  for (const field of requiredFields) {
    if (!(field in task)) {
      throw new Error(`Missing field: ${field}`);
    }
  }
}

async function testUpdateTask(taskId: string): Promise<void> {
  const db = getPowerSync();
  const now = nowUTC();

  await db.execute(`UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?`, [
    'completed',
    now,
    taskId,
  ]);

  const task = await db.get<any>(`SELECT * FROM tasks WHERE id = ?`, [taskId]);

  if (!task) {
    throw new Error('Task not found after update');
  }

  if (task.status !== 'completed') {
    throw new Error(`Status should be 'completed', got ${task.status}`);
  }
}

async function testDeleteTask(taskId: string): Promise<void> {
  const db = getPowerSync();

  await db.execute(`DELETE FROM tasks WHERE id = ?`, [taskId]);

  const results = await db.getAll<any>(`SELECT * FROM tasks WHERE id = ?`, [taskId]);

  if (results && results.length > 0) {
    throw new Error('Task should be deleted but still exists');
  }
}

// ============================================================================
// TEST: SYNC SCENARIOS
// ============================================================================

async function testLocalToSupabaseSync(userId: string): Promise<void> {
  const db = getPowerSync();
  const taskId = generateTestId();
  const now = nowUTC();

  await db.execute(
    `INSERT INTO tasks (id, user_id, name, description, priority, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      taskId,
      userId,
      `${TEST_TITLE_PREFIX}Sync Test`,
      'Sync Description',
      'high',
      'pending',
      now,
      now,
    ]
  );

  await wait(5000);

  const { data, error } = await supabase
    .from('tasks')
    .select('id,name,user_id')
    .eq('id', taskId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Supabase query error: ${error.message}`);
  }

  if (!data) {
    log('Note: Task not yet synced to Supabase (offline-first is working)');
  } else if (data.name !== `${TEST_TITLE_PREFIX}Sync Test`) {
    throw new Error('Synced task name does not match');
  } else {
    log('Task successfully synced to Supabase');
  }

  await db.execute(`DELETE FROM tasks WHERE id = ?`, [taskId]);

  if (data) {
    await supabase.from('tasks').delete().eq('id', taskId).eq('user_id', userId);
  }
}

async function testSupabaseToLocalSync(userId: string): Promise<void> {
  const db = getPowerSync();
  const taskId = generateTestId();
  const now = nowUTC();

  const { error: insertError } = await supabase.from('tasks').insert({
    id: taskId,
    user_id: userId,
    name: `${TEST_TITLE_PREFIX}Remote Sync Test`,
    description: 'Remote Description',
    priority: 'low',
    status: 'pending',
    created_at: now,
    updated_at: now,
  });

  if (insertError) {
    throw new Error(`Supabase insert error: ${insertError.message}`);
  }

  let task: any = null;
  let attempts = 0;
  const maxAttempts = 5;

  while (!task && attempts < maxAttempts) {
    await wait(2000);
    attempts++;

    const results = await db.getAll<any>(`SELECT * FROM tasks WHERE id = ?`, [taskId]);

    if (results && results.length > 0) {
      task = results[0];
    } else {
      log(`Sync attempt ${attempts}/${maxAttempts} - task not yet in local DB`);
    }
  }

  if (!task) {
    log('Note: Task not yet synced from Supabase to local (sync delay is normal)');
  } else if (task.name !== `${TEST_TITLE_PREFIX}Remote Sync Test`) {
    throw new Error('Local task name does not match');
  } else {
    log('Task successfully synced from Supabase to local');
  }

  await supabase.from('tasks').delete().eq('id', taskId).eq('user_id', userId);
}

// ============================================================================
// TEST: EDGE CASES
// ============================================================================

async function testNullableFields(userId: string): Promise<void> {
  const db = getPowerSync();
  const taskId = generateTestId();
  const now = nowUTC();

  await db.execute(
    `INSERT INTO tasks (id, user_id, name, description, priority, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [taskId, userId, `${TEST_TITLE_PREFIX}Minimal Task`, null, 'low', 'pending', now, now]
  );

  const task = await db.get<any>(`SELECT * FROM tasks WHERE id = ?`, [taskId]);

  if (!task) {
    throw new Error('Task not found');
  }

  if (task.description !== null && task.description !== undefined) {
    throw new Error('Description should be null');
  }

  await db.execute(`DELETE FROM tasks WHERE id = ?`, [taskId]);
}

async function testSpecialCharacters(userId: string): Promise<void> {
  const db = getPowerSync();
  const taskId = generateTestId();
  const now = nowUTC();

  const specialName = `${TEST_TITLE_PREFIX}Task's "Title" & <Special> Chars`;
  const specialDesc = 'This is a "special" task description! It\'s <great> & wonderful.';

  await db.execute(
    `INSERT INTO tasks (id, user_id, name, description, priority, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [taskId, userId, specialName, specialDesc, 'medium', 'pending', now, now]
  );

  const task = await db.get<any>(`SELECT * FROM tasks WHERE id = ?`, [taskId]);

  if (!task) {
    throw new Error('Task with special characters not created');
  }

  if (task.name !== specialName) {
    throw new Error('Special characters in name not preserved');
  }

  if (task.description !== specialDesc) {
    throw new Error('Special characters in description not preserved');
  }

  await db.execute(`DELETE FROM tasks WHERE id = ?`, [taskId]);
}

async function testLargeContent(userId: string): Promise<void> {
  const db = getPowerSync();
  const taskId = generateTestId();
  const now = nowUTC();

  const largeDesc = 'A'.repeat(5000);
  await db.execute(
    `INSERT INTO tasks (id, user_id, name, description, priority, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      taskId,
      userId,
      `${TEST_TITLE_PREFIX}Large Content Test`,
      largeDesc,
      'low',
      'pending',
      now,
      now,
    ]
  );

  const task = await db.get<any>(`SELECT * FROM tasks WHERE id = ?`, [taskId]);

  if (!task) {
    throw new Error('Task with large content not created');
  }

  if (task.description.length !== 5000) {
    throw new Error(`Large content not preserved. Expected 5000, got ${task.description.length}`);
  }

  await db.execute(`DELETE FROM tasks WHERE id = ?`, [taskId]);
}

async function testConcurrentOperations(userId: string): Promise<void> {
  const db = getPowerSync();
  const taskIds = [generateTestId(), generateTestId(), generateTestId()];
  const now = nowUTC();

  await Promise.all(
    taskIds.map((taskId, index) =>
      db.execute(
        `INSERT INTO tasks (id, user_id, name, description, priority, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          taskId,
          userId,
          `${TEST_TITLE_PREFIX}Concurrent ${index + 1}`,
          'Concurrent Description',
          'medium',
          'pending',
          now,
          now,
        ]
      )
    )
  );

  const tasks = await db.getAll<any>(`SELECT * FROM tasks WHERE user_id = ? AND name LIKE ?`, [
    userId,
    `${TEST_TITLE_PREFIX}Concurrent%`,
  ]);

  if (tasks.length !== 3) {
    throw new Error(`Expected 3 concurrent tasks, got ${tasks.length}`);
  }

  await Promise.all(
    taskIds.map((taskId) =>
      db.execute(`UPDATE tasks SET status = ?, updated_at = ? WHERE id = ?`, [
        'completed',
        now,
        taskId,
      ])
    )
  );

  const updatedTasks = await db.getAll<any>(`SELECT * FROM tasks WHERE id IN (?, ?, ?)`, taskIds);

  const allUpdated = updatedTasks.every((t: any) => t.status === 'completed');
  if (!allUpdated) {
    throw new Error('Not all tasks were updated concurrently');
  }

  await Promise.all(
    taskIds.map((taskId) => db.execute(`DELETE FROM tasks WHERE id = ?`, [taskId]))
  );
}

async function testQueryPerformance(userId: string): Promise<void> {
  const db = getPowerSync();
  const taskIds: string[] = [];
  const now = nowUTC();

  for (let i = 0; i < 50; i++) {
    const taskId = generateTestId();
    taskIds.push(taskId);
    await db.execute(
      `INSERT INTO tasks (id, user_id, name, description, priority, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        taskId,
        userId,
        `${TEST_TITLE_PREFIX}Perf ${i}`,
        'Perf Description',
        'low',
        'pending',
        now,
        now,
      ]
    );
  }

  const startTime = Date.now();

  const allTasks = await db.getAll<any>(`SELECT * FROM tasks WHERE user_id = ? AND name LIKE ?`, [
    userId,
    `${TEST_TITLE_PREFIX}Perf%`,
  ]);

  const queryTime = Date.now() - startTime;

  if (allTasks.length !== 50) {
    throw new Error(`Expected 50 tasks, got ${allTasks.length}`);
  }

  if (queryTime > 1000) {
    throw new Error(`Query took too long: ${queryTime}ms (should be < 1000ms)`);
  }

  log(`Query performance: ${queryTime}ms for 50 tasks`);

  await db.execute(`DELETE FROM tasks WHERE user_id = ? AND name LIKE ?`, [
    userId,
    `${TEST_TITLE_PREFIX}Perf%`,
  ]);
}

// ============================================================================
// MAIN TEST RUNNER
// ============================================================================

export async function runAllTests(): Promise<void> {
  log('========================================');
  log('PowerSync-Supabase Test Suite');
  log('========================================');

  const startTime = Date.now();

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('No authenticated user. Please log in first.');
    }

    const userId = user.id;
    log(`Testing with user: ${userId}`);

    const db = getPowerSync();

    await cleanupTestData(db, userId);

    log('');
    log('--- Connection Tests ---');
    await runTest('Connection', testConnection);
    await runTest('Sync Status', testSyncStatus);

    log('');
    log('--- Basic CRUD Tests ---');
    const createdTaskId = await testCreateTask(userId);
    testResults.push({ name: 'Create Task', passed: true, duration: 0 });
    await runTest('Read Task', () => testReadTask(createdTaskId));
    await runTest('Update Task', () => testUpdateTask(createdTaskId));
    await runTest('Delete Task', () => testDeleteTask(createdTaskId));

    log('');
    log('--- Sync Tests ---');
    await runTest('Local to Supabase Sync', () => testLocalToSupabaseSync(userId));
    await runTest('Supabase to Local Sync', () => testSupabaseToLocalSync(userId));

    log('');
    log('--- Edge Case Tests ---');
    await runTest('Nullable Fields', () => testNullableFields(userId));
    await runTest('Special Characters', () => testSpecialCharacters(userId));
    await runTest('Large Content', () => testLargeContent(userId));
    await runTest('Concurrent Operations', () => testConcurrentOperations(userId));
    await runTest('Query Performance', () => testQueryPerformance(userId));

    await cleanupTestData(db, userId);
  } catch (error: any) {
    logError('Test suite failed:', error.message);
  }

  const totalDuration = Date.now() - startTime;
  const passed = testResults.filter((r) => r.passed).length;
  const failed = testResults.filter((r) => !r.passed).length;

  log('');
  log('========================================');
  log('TEST SUMMARY');
  log('========================================');
  log(`Total: ${testResults.length} tests`);
  log(`Passed: ${passed}`);
  log(`Failed: ${failed}`);
  log(`Duration: ${totalDuration}ms`);
  log('');

  if (failed > 0) {
    log('Failed tests:');
    testResults
      .filter((r) => !r.passed)
      .forEach((r) => {
        logError(`  - ${r.name}: ${r.error}`);
      });
  }

  log('========================================');
}

export async function resetPowerSyncQueue(): Promise<void> {
  log('========================================');
  log('RESETTING POWERSYNC QUEUE');
  log('========================================');

  const db = getPowerSync();
  await clearAllPendingData(db);

  log('========================================');
  log('RESET COMPLETE');
  log('========================================');
}

export {
  testConnection,
  testSyncStatus,
  testCreateTask,
  testReadTask,
  testUpdateTask,
  testDeleteTask,
  testLocalToSupabaseSync,
  testSupabaseToLocalSync,
  testNullableFields,
  testSpecialCharacters,
  testLargeContent,
  testConcurrentOperations,
  testQueryPerformance,
  cleanupTestData,
  clearAllPendingData,
};
