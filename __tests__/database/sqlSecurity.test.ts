import {
  validateColumnName,
  validateSortDirection,
  buildOrderByClause,
  appendOrderBy,
  buildLimitClause,
  buildOffsetClause,
  buildPaginationClause,
  escapeHtml,
  escapeSqlLike,
  isValidUrl,
  sanitizeUrl,
  isValidLength,
  isValidInteger,
  sanitizeInteger,
  isValidEmail,
  isValidUUID,
  shouldAllowAction,
  clearDebounce,
} from '../../database/utils/sqlSecurity';

describe('SQL Security and Input Sanitization Utilities', () => {
  describe('Column Name and Sort Direction Validation', () => {
    it('should validate correct column names', () => {
      expect(validateColumnName('id')).toBe('id');
      expect(validateColumnName('created_at')).toBe('created_at');
      expect(validateColumnName('users.email')).toBe('users.email');
    });

    it('should throw error for invalid column names', () => {
      expect(() => validateColumnName('id; DROP TABLE users')).toThrow();
      expect(() => validateColumnName('123invalid')).toThrow();
      expect(() => validateColumnName('user-name')).toThrow();
    });

    it('should validate against a whitelist of columns if provided', () => {
      const allowed = ['id', 'name', 'created_at'] as const;
      expect(validateColumnName('name', allowed)).toBe('name');
      expect(() => validateColumnName('email', allowed)).toThrow();
    });

    it('should validate correct sort directions', () => {
      expect(validateSortDirection('asc')).toBe('ASC');
      expect(validateSortDirection('DESC')).toBe('DESC');
      expect(validateSortDirection('Asc')).toBe('ASC');
    });

    it('should throw error for invalid sort directions', () => {
      expect(() => validateSortDirection('invalid')).toThrow();
      expect(() => validateSortDirection('ASC; DROP')).toThrow();
    });
  });

  describe('SQL Clause Builders', () => {
    it('should build safe ORDER BY clauses', () => {
      expect(buildOrderByClause('name', 'ASC', ['id', 'name'])).toBe('ORDER BY name ASC');
      // Should fallback on validation failure
      expect(buildOrderByClause('invalid_col', 'ASC', ['id', 'name'])).toBe(
        'ORDER BY created_at ASC'
      );
    });

    it('should append ORDER BY clauses safely', () => {
      const query = 'SELECT * FROM users';
      expect(appendOrderBy(query, 'name', 'ASC', ['name'])).toBe(
        'SELECT * FROM users ORDER BY name ASC'
      );
    });

    it('should build LIMIT clauses safely', () => {
      expect(buildLimitClause(10)).toBe('LIMIT 10');
      expect(buildLimitClause(0)).toBe('LIMIT 0');
      expect(buildLimitClause(-5)).toBe('LIMIT 0');
      expect(buildLimitClause(undefined)).toBe('');
    });

    it('should build OFFSET clauses safely', () => {
      expect(buildOffsetClause(20)).toBe('OFFSET 20');
      expect(buildOffsetClause(0)).toBe('OFFSET 0');
      expect(buildOffsetClause(-10)).toBe('OFFSET 0');
      expect(buildOffsetClause(undefined)).toBe('');
    });

    it('should build complete pagination clauses', () => {
      expect(buildPaginationClause('id', 'ASC', 10, 20, ['id'])).toBe(
        'ORDER BY id ASC LIMIT 10 OFFSET 20'
      );
    });
  });

  describe('XSS and SQL LIKE Escaping', () => {
    it('should escape HTML characters', () => {
      expect(escapeHtml('<script>alert("xss")</script>')).toBe(
        '&lt;script&gt;alert(&quot;xss&quot;)&lt;&#x2F;script&gt;'
      );
      expect(escapeHtml('hello & world')).toBe('hello &amp; world');
      expect(escapeHtml(null)).toBe('');
    });

    it('should escape SQL LIKE special characters', () => {
      expect(escapeSqlLike('100%_value\\')).toBe('100\\%\\_value\\\\');
      expect(escapeSqlLike(null)).toBe('');
    });
  });

  describe('URL Validation and Sanitization', () => {
    it('should validate URLs with allowed schemes', () => {
      expect(isValidUrl('https://example.com/path')).toBe(true);
      expect(isValidUrl('javascript:alert(1)')).toBe(false);
      expect(isValidUrl('http://example.com')).toBe(false); // only https by default
    });

    it('should validate URL domain constraints', () => {
      expect(isValidUrl('https://example.com', undefined, ['example.com'])).toBe(true);
      expect(isValidUrl('https://sub.example.com', undefined, ['example.com'])).toBe(true);
      expect(isValidUrl('https://google.com', undefined, ['example.com'])).toBe(false);
    });

    it('should sanitize valid URLs and return null for invalid ones', () => {
      expect(sanitizeUrl('https://example.com')).toBe('https://example.com/');
      expect(sanitizeUrl('javascript:alert(1)')).toBeNull();
    });
  });

  describe('Input Type Validation', () => {
    it('should check string length limits', () => {
      expect(isValidLength('hello', 10, 2)).toBe(true);
      expect(isValidLength('hello', 4, 2)).toBe(false);
      expect(isValidLength(null, 5, 0)).toBe(true);
      expect(isValidLength(null, 5, 1)).toBe(false);
    });

    it('should check safe integer ranges', () => {
      expect(isValidInteger(123)).toBe(true);
      expect(isValidInteger(123.45)).toBe(false);
      expect(isValidInteger('123')).toBe(true);
      expect(isValidInteger('abc')).toBe(false);
      expect(isValidInteger(10, 0, 5)).toBe(false);
    });

    it('should sanitize integers with defaults', () => {
      expect(sanitizeInteger('123', 0)).toBe(123);
      expect(sanitizeInteger('abc', 10)).toBe(10);
      expect(sanitizeInteger(50, 0, 0, 10)).toBe(10); // bound check
    });

    it('should validate email format', () => {
      expect(isValidEmail('test@example.com')).toBe(true);
      expect(isValidEmail('invalid-email')).toBe(false);
      expect(isValidEmail(null)).toBe(false);
    });

    it('should validate UUID format', () => {
      expect(isValidUUID('f3d90128-0ba8-48d5-9002-e3a39a8a924e')).toBe(true);
      expect(isValidUUID('invalid-uuid')).toBe(false);
      expect(isValidUUID(null)).toBe(false);
    });
  });

  describe('Client Side Debounce / Rate Limiting', () => {
    it('should allow actions within interval and debounce rapid repetitions', () => {
      const key = 'test-action';
      clearDebounce(key);

      // First try should be allowed
      expect(shouldAllowAction(key, 5000)).toBe(true);

      // Immediate second try should be debounced (returned false)
      expect(shouldAllowAction(key, 5000)).toBe(false);

      // Clearing debounce should let it run immediately
      clearDebounce(key);
      expect(shouldAllowAction(key, 5000)).toBe(true);
    });
  });
});
