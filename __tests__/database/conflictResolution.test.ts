import {
  serverWins,
  clientWins,
  lastWriteWins,
  fieldLevelMerge,
  resolveConflict,
  TABLE_CONFLICT_STRATEGIES,
} from '../../database/conflict/strategies';

describe('Conflict Resolution Strategies', () => {
  const localRecord = {
    id: 'task-1',
    name: 'Local Task Title',
    priority: 'high',
    updated_at: '2026-06-06T12:00:00.000Z',
  };

  const serverRecord = {
    id: 'task-1',
    name: 'Server Task Title',
    priority: 'low',
    updated_at: '2026-06-06T11:00:00.000Z',
  };

  describe('serverWins', () => {
    it('should always return skip action', () => {
      const result = serverWins(localRecord, serverRecord);
      expect(result.action).toBe('skip');
      expect(result.resolvedData).toBeUndefined();
    });
  });

  describe('clientWins', () => {
    it('should always return upsert action with local record', () => {
      const result = clientWins(localRecord, serverRecord);
      expect(result.action).toBe('upsert');
      expect(result.resolvedData).toEqual(localRecord);
    });
  });

  describe('lastWriteWins', () => {
    it('should select local when local is newer', () => {
      const result = lastWriteWins(localRecord, serverRecord);
      expect(result.action).toBe('upsert');
      expect(result.resolvedData).toEqual(localRecord);
    });

    it('should select server when server is newer', () => {
      const newerServer = {
        ...serverRecord,
        updated_at: '2026-06-06T13:00:00.000Z',
      };
      const result = lastWriteWins(localRecord, newerServer);
      expect(result.action).toBe('skip');
    });

    it('should select local when timestamps are equal', () => {
      const equalServer = {
        ...serverRecord,
        updated_at: '2026-06-06T12:00:00.000Z',
      };
      const result = lastWriteWins(localRecord, equalServer);
      expect(result.action).toBe('upsert');
      expect(result.resolvedData).toEqual(localRecord);
    });

    it('should fall back to created_at if updated_at is missing', () => {
      const localWithCreated = { id: '1', created_at: '2026-06-06T12:00:00.000Z' };
      const serverWithCreated = { id: '1', created_at: '2026-06-06T11:00:00.000Z' };
      const result = lastWriteWins(localWithCreated, serverWithCreated);
      expect(result.action).toBe('upsert');
      expect(result.resolvedData).toEqual(localWithCreated);
    });

    it('should fall back to beginning of time if no timestamps are present', () => {
      const result = lastWriteWins({ id: '1' }, { id: '1' });
      expect(result.action).toBe('upsert'); // equal fallback (0 >= 0)
    });
  });

  describe('fieldLevelMerge', () => {
    it('should merge fields, with local fields overriding server fields', () => {
      const local = { id: 'prefs', push_enabled: true, theme: 'dark' };
      const server = { id: 'prefs', push_enabled: false, email_enabled: true };
      const result = fieldLevelMerge(local, server);

      expect(result.action).toBe('upsert');
      expect(result.resolvedData).toEqual({
        id: 'prefs',
        push_enabled: true, // local overrides
        email_enabled: true, // server preserved
        theme: 'dark', // local preserved
      });
    });

    it('should pick local updated_at if local is newer', () => {
      const local = { id: '1', push_enabled: true, updated_at: '2026-06-06T12:00:00.000Z' };
      const server = { id: '1', push_enabled: false, updated_at: '2026-06-06T11:00:00.000Z' };
      const result = fieldLevelMerge(local, server);

      expect(result.resolvedData.updated_at).toBe('2026-06-06T12:00:00.000Z');
    });

    it('should pick server updated_at if server is newer', () => {
      const local = { id: '1', push_enabled: true, updated_at: '2026-06-06T11:00:00.000Z' };
      const server = { id: '1', push_enabled: false, updated_at: '2026-06-06T12:00:00.000Z' };
      const result = fieldLevelMerge(local, server);

      expect(result.resolvedData.updated_at).toBe('2026-06-06T12:00:00.000Z');
    });
  });

  describe('resolveConflict routing', () => {
    it('should route user_profiles to lastWriteWins', () => {
      expect(TABLE_CONFLICT_STRATEGIES.user_profiles).toBe(lastWriteWins);
    });

    it('should route push_tokens to clientWins', () => {
      expect(TABLE_CONFLICT_STRATEGIES.push_tokens).toBe(clientWins);
    });

    it('should route notification_queue to serverWins', () => {
      expect(TABLE_CONFLICT_STRATEGIES.notification_queue).toBe(serverWins);
    });

    it('should route user_notification_preferences to fieldLevelMerge', () => {
      expect(TABLE_CONFLICT_STRATEGIES.user_notification_preferences).toBe(fieldLevelMerge);
    });

    it('should default to lastWriteWins for unknown tables', () => {
      const local = { id: '1', updated_at: '2026-06-06T11:00:00.000Z' };
      const server = { id: '1', updated_at: '2026-06-06T12:00:00.000Z' };
      const result = resolveConflict('unknown_table', local, server);
      expect(result.action).toBe('skip'); // server wins under lastWriteWins
    });
  });
});
