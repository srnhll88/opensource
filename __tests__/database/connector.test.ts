import {
  computeBackoffDelay,
  orderCrudEntries,
  classifyUploadError,
  isMissingSupabaseTableError,
  isPermanentUploadFailureMessage,
  RETRY_CONFIG,
  TABLE_DEPENDENCY_ORDER,
  AuthenticationError,
  PermanentUploadError,
} from '../../database/connector';
import { CrudEntry, UpdateType } from '@powersync/common';

describe('SupabaseConnector Helper Utilities', () => {
  describe('computeBackoffDelay', () => {
    it('should compute exact delay with 0 jitter when randomSource returns 0.5', () => {
      const mockRandom = () => 0.5; // (0.5 * 2 - 1) = 0 jitter
      expect(computeBackoffDelay(0, RETRY_CONFIG, mockRandom)).toBe(1000);
      expect(computeBackoffDelay(1, RETRY_CONFIG, mockRandom)).toBe(2000);
      expect(computeBackoffDelay(2, RETRY_CONFIG, mockRandom)).toBe(4000);
      expect(computeBackoffDelay(3, RETRY_CONFIG, mockRandom)).toBe(8000);
    });

    it('should cap delay at maxDelayMs (10000)', () => {
      const mockRandom = () => 0.5;
      expect(computeBackoffDelay(4, RETRY_CONFIG, mockRandom)).toBe(10000);
      expect(computeBackoffDelay(10, RETRY_CONFIG, mockRandom)).toBe(10000);
    });

    it('should apply maximum negative jitter when randomSource returns 0', () => {
      const mockRandom = () => 0; // (0 * 2 - 1) = -1
      // baseDelay = 1000, jitter = 1000 * 0.1 * -1 = -100
      expect(computeBackoffDelay(0, RETRY_CONFIG, mockRandom)).toBe(900);
    });

    it('should apply maximum positive jitter when randomSource returns 1', () => {
      const mockRandom = () => 1; // (1 * 2 - 1) = 1
      // baseDelay = 1000, jitter = 1000 * 0.1 * 1 = 100
      expect(computeBackoffDelay(0, RETRY_CONFIG, mockRandom)).toBe(1100);
    });
  });

  describe('orderCrudEntries', () => {
    it('should sort entries correctly based on TABLE_DEPENDENCY_ORDER', () => {
      const entries: CrudEntry[] = [
        { id: '1', table: 'tasks', op: UpdateType.PUT, opData: { name: 'Task 1' } },
        { id: '2', table: 'user_profiles', op: UpdateType.PUT, opData: { email: 'a@b.com' } },
        { id: '3', table: 'push_tokens', op: UpdateType.PUT, opData: { token: 'tok' } },
      ];

      const sorted = orderCrudEntries(entries);
      expect(sorted[0].table).toBe('user_profiles');
      // Tasks and push_tokens have the same priority (1), so their relative order is stable
      expect(sorted[1].table).toBe('tasks');
      expect(sorted[2].table).toBe('push_tokens');
    });

    it('should default to order 99 for unknown tables, placing them last', () => {
      const entries: CrudEntry[] = [
        { id: '1', table: 'unknown_table', op: UpdateType.PUT, opData: {} },
        { id: '2', table: 'user_profiles', op: UpdateType.PUT, opData: {} },
      ];

      const sorted = orderCrudEntries(entries);
      expect(sorted[0].table).toBe('user_profiles');
      expect(sorted[1].table).toBe('unknown_table');
    });
  });

  describe('classifyUploadError', () => {
    it('should classify AuthenticationError as auth', () => {
      const err = new AuthenticationError('Invalid session');
      expect(classifyUploadError(err)).toBe('auth');
    });

    it('should classify PermanentUploadError as permanent', () => {
      const err = new PermanentUploadError('Violated check constraint', 'tasks', 'PUT');
      expect(classifyUploadError(err)).toBe('permanent');
    });

    it('should classify permanent database constraints as permanent', () => {
      expect(classifyUploadError(new Error('violates unique constraint "tasks_pkey"'))).toBe(
        'permanent'
      );
      expect(classifyUploadError(new Error('violates check constraint "tasks_name_check"'))).toBe(
        'permanent'
      );
      expect(classifyUploadError(new Error('violates foreign key constraint'))).toBe('permanent');
      expect(classifyUploadError(new Error('violates row-level security policy'))).toBe(
        'permanent'
      );
    });

    it('should classify missing table errors as permanent', () => {
      expect(classifyUploadError(new Error('relation "public.tasks" does not exist'))).toBe(
        'permanent'
      );
      expect(
        classifyUploadError(new Error('Could not find the table public.tasks in the schema cache'))
      ).toBe('permanent');
    });

    it('should classify generic/transient network/server errors as retryable', () => {
      expect(classifyUploadError(new Error('Network request failed'))).toBe('retryable');
      expect(classifyUploadError(new Error('Internal Server Error'))).toBe('retryable');
      expect(classifyUploadError('Some string error')).toBe('retryable');
    });
  });

  describe('isMissingSupabaseTableError', () => {
    it('should recognize missing table error messages', () => {
      expect(isMissingSupabaseTableError('Relation "public.foo" does not exist')).toBe(true);
      expect(
        isMissingSupabaseTableError('could not find the table public.foo in schema cache')
      ).toBe(true);
      expect(isMissingSupabaseTableError('relation does not exist')).toBe(true);
      expect(isMissingSupabaseTableError('Something went wrong')).toBe(false);
      expect(isMissingSupabaseTableError(null)).toBe(false);
    });
  });

  describe('isPermanentUploadFailureMessage', () => {
    it('should match permanent failure patterns', () => {
      expect(isPermanentUploadFailureMessage('violates not-null constraint')).toBe(true);
      expect(
        isPermanentUploadFailureMessage('duplicate key value violates unique constraint')
      ).toBe(true);
      expect(isPermanentUploadFailureMessage('invalid input syntax for type uuid')).toBe(true);
      expect(isPermanentUploadFailureMessage('value too long for type character varying')).toBe(
        true
      );
      expect(isPermanentUploadFailureMessage('Network connection lost')).toBe(false);
    });
  });
});
