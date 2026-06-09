import {
  saveLastEmail,
  getLastEmail,
  clearLastEmail,
  sanitizeInput,
  getDefaultAvatarUrl,
  isDisposableEmail,
  delay,
  debounce,
} from '../../auth/utils/authHelpers';
import AsyncStorage from '@react-native-async-storage/async-storage';

describe('Auth Helpers Tests', () => {
  describe('Email Storage Utilities', () => {
    it('should save and get last email from storage', async () => {
      await saveLastEmail('test@example.com');
      expect(AsyncStorage.setItem).toHaveBeenCalledWith('@last_email', 'test@example.com');

      await getLastEmail();
      expect(AsyncStorage.getItem).toHaveBeenCalledWith('@last_email');
    });

    it('should clear email from storage', async () => {
      await clearLastEmail();
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('@last_email');
    });
  });

  describe('sanitizeInput', () => {
    it('should strip XSS characters', () => {
      expect(sanitizeInput('<script>alert("xss")</script>')).toBe('scriptalert("xss")/script');
      expect(sanitizeInput('normal text')).toBe('normal text');
    });
  });

  describe('getDefaultAvatarUrl', () => {
    it('should return ui-avatars URL with initials', () => {
      const url = getDefaultAvatarUrl('John Doe');
      expect(url).toContain('https://ui-avatars.com/api/?name=JD');
    });

    it('should handle single names', () => {
      const url = getDefaultAvatarUrl('John');
      expect(url).toContain('https://ui-avatars.com/api/?name=J');
    });
  });

  describe('isDisposableEmail', () => {
    it('should return true for disposable domains', () => {
      expect(isDisposableEmail('test@tempmail.com')).toBe(true);
      expect(isDisposableEmail('test@throwaway.email')).toBe(true);
    });

    it('should return false for trusted domains', () => {
      expect(isDisposableEmail('test@gmail.com')).toBe(false);
      expect(isDisposableEmail('test@example.com')).toBe(false);
    });
  });

  describe('delay helper', () => {
    it('should resolve after timeout', async () => {
      const start = Date.now();
      await delay(50);
      const duration = Date.now() - start;
      expect(duration).toBeGreaterThanOrEqual(45);
    });
  });

  describe('debounce helper', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should debounce function execution', () => {
      const func = jest.fn();
      const debounced = debounce(func, 100);

      debounced();
      debounced();
      debounced();

      expect(func).not.toHaveBeenCalled();

      jest.advanceTimersByTime(100);
      expect(func).toHaveBeenCalledTimes(1);
    });
  });
});
