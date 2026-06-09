import {
  safeJsonParse,
  safeJsonParseOrDefault,
  safeJsonStringify,
} from '../../database/utils/safeJson';

describe('Safe JSON Utilities', () => {
  describe('safeJsonParse', () => {
    it('should parse valid JSON strings', () => {
      expect(safeJsonParse('{"a":1}')).toEqual({ a: 1 });
      expect(safeJsonParse('[1,2,3]')).toEqual([1, 2, 3]);
      expect(safeJsonParse('"hello"')).toBe('hello');
      expect(safeJsonParse('123')).toBe(123);
      expect(safeJsonParse('true')).toBe(true);
    });

    it('should return fallback for invalid/malformed JSON strings', () => {
      expect(safeJsonParse('{invalid}', { default: true })).toEqual({ default: true });
      expect(safeJsonParse('[1, 2,', [])).toEqual([]);
      expect(safeJsonParse('undefined', 'fallback')).toBe('fallback');
    });

    it('should return fallback for null/undefined/empty string', () => {
      expect(safeJsonParse(null, 'fallback')).toBe('fallback');
      expect(safeJsonParse(undefined, 'fallback')).toBe('fallback');
      expect(safeJsonParse('', 'fallback')).toBe('fallback');
    });

    it('should default fallback to null if not specified', () => {
      expect(safeJsonParse('{invalid}')).toBeNull();
      expect(safeJsonParse(null)).toBeNull();
    });
  });

  describe('safeJsonParseOrDefault', () => {
    it('should parse valid JSON strings', () => {
      expect(safeJsonParseOrDefault('{"a":1}', {})).toEqual({ a: 1 });
      expect(safeJsonParseOrDefault('123', 0)).toBe(123);
    });

    it('should return required fallback for invalid or empty input', () => {
      expect(safeJsonParseOrDefault('{invalid}', { fallback: true })).toEqual({ fallback: true });
      expect(safeJsonParseOrDefault(null, 'default')).toBe('default');
      expect(safeJsonParseOrDefault('', [])).toEqual([]);
    });
  });

  describe('safeJsonStringify', () => {
    it('should stringify valid objects/values', () => {
      expect(safeJsonStringify({ a: 1 })).toBe('{"a":1}');
      expect(safeJsonStringify([1, 2])).toBe('[1,2]');
      expect(safeJsonStringify('test')).toBe('"test"');
      expect(safeJsonStringify(true)).toBe('true');
    });

    it('should return null for values that cannot be stringified (circular refs)', () => {
      const circular: any = {};
      circular.self = circular;
      expect(safeJsonStringify(circular)).toBeNull();
    });
  });
});
