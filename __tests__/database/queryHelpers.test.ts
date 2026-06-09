import {
  buildPaginationClause,
  processPaginatedResults,
  buildBulkInsert,
  safeJsonParse,
  buildFullTextSearch,
} from '../../database/utils/queryHelpers';

describe('Query Helpers', () => {
  describe('buildPaginationClause', () => {
    it('should return default offset-based pagination if no options are specified', () => {
      const result = buildPaginationClause();
      expect(result.clause).toBe('ORDER BY created_at DESC LIMIT ? OFFSET ?');
      expect(result.params).toEqual([51, 0]); // limit + 1
    });

    it('should support custom limit and offset', () => {
      const result = buildPaginationClause({ limit: 10, offset: 20 });
      expect(result.clause).toBe('ORDER BY created_at DESC LIMIT ? OFFSET ?');
      expect(result.params).toEqual([11, 20]);
    });

    it('should support cursor-based pagination', () => {
      const result = buildPaginationClause({ cursor: 'some-id', limit: 10 });
      expect(result.clause).toBe('AND id > ? ORDER BY id ASC LIMIT ?');
      expect(result.params).toEqual(['some-id', 11]);
    });
  });

  describe('processPaginatedResults', () => {
    it('should process results with hasMore = true when rows exceed limit', () => {
      const rows = [
        { id: '1', name: 'A' },
        { id: '2', name: 'B' },
        { id: '3', name: 'C' },
      ];
      const result = processPaginatedResults(rows, 2);
      expect(result.data).toEqual([
        { id: '1', name: 'A' },
        { id: '2', name: 'B' },
      ]);
      expect(result.hasMore).toBe(true);
      expect(result.nextCursor).toBe('2');
    });

    it('should process results with hasMore = false when rows do not exceed limit', () => {
      const rows = [
        { id: '1', name: 'A' },
        { id: '2', name: 'B' },
      ];
      const result = processPaginatedResults(rows, 5);
      expect(result.data).toEqual(rows);
      expect(result.hasMore).toBe(false);
      expect(result.nextCursor).toBeUndefined();
    });
  });

  describe('buildBulkInsert', () => {
    it('should build insert statement safely', () => {
      const result = buildBulkInsert(
        'users',
        ['id', 'name', 'email'],
        [
          ['1', 'User A', 'a@example.com'],
          ['2', 'User B', 'b@example.com'],
        ]
      );
      expect(result.query).toBe('INSERT INTO users (id, name, email) VALUES (?, ?, ?), (?, ?, ?)');
      expect(result.params).toEqual([
        '1',
        'User A',
        'a@example.com',
        '2',
        'User B',
        'b@example.com',
      ]);
    });

    it('should throw error for mismatched row lengths', () => {
      expect(() =>
        buildBulkInsert(
          'users',
          ['id', 'name'],
          [
            ['1', 'User A'],
            ['2'], // mismatched length
          ]
        )
      ).toThrow();
    });
  });

  describe('safeJsonParse', () => {
    it('should parse JSON strings safely', () => {
      expect(safeJsonParse('{"a":1}', {})).toEqual({ a: 1 });
      expect(safeJsonParse(null, { fallback: true })).toEqual({ fallback: true });
    });
  });

  describe('buildFullTextSearch', () => {
    it('should build LIKE clauses for search terms', () => {
      const result = buildFullTextSearch('hello world', ['title', 'body']);
      expect(result.clause).toBe(
        'AND ((title LIKE ? OR body LIKE ?) AND (title LIKE ? OR body LIKE ?))'
      );
      expect(result.params).toEqual(['%hello%', '%hello%', '%world%', '%world%']);
    });

    it('should return empty clause if search term is empty', () => {
      const result = buildFullTextSearch('   ', ['title']);
      expect(result.clause).toBe('');
      expect(result.params).toEqual([]);
    });
  });
});
