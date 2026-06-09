import {
  validateNotificationContent,
  validateNotificationTrigger,
  validatePermissions,
  checkNotificationLimits,
  validateNotificationChannel,
  validateNotificationRequest,
  getValidationMessage,
  NOTIFICATION_LIMITS,
} from '../../notifications/utils/validators';

describe('Notifications Validators Tests', () => {
  describe('validateNotificationContent', () => {
    it('should fail if content is null/undefined', () => {
      // @ts-expect-error testing invalid input
      const result = validateNotificationContent(null);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Notification content is required');
    });

    it('should fail if both title and body are missing', () => {
      const result = validateNotificationContent({});
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Notification must have either title or body');
    });

    it('should succeed with valid title and body', () => {
      const result = validateNotificationContent({
        title: 'New Task',
        body: 'You have a deadline approaching',
      });
      expect(result.valid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should fail if title exceeds limit', () => {
      const longTitle = 'a'.repeat(NOTIFICATION_LIMITS.TITLE_MAX_LENGTH + 1);
      const result = validateNotificationContent({ title: longTitle });
      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('Title exceeds maximum length');
    });

    it('should validate badge value', () => {
      const resultNeg = validateNotificationContent({ title: 'Test', badge: -1 });
      expect(resultNeg.valid).toBe(false);
      expect(resultNeg.errors[0]).toContain('Badge must be a non-negative number');
    });

    it('should validate payload size limit', () => {
      const largeData = { key: 'a'.repeat(NOTIFICATION_LIMITS.MAX_DATA_SIZE + 1) };
      const result = validateNotificationContent({ title: 'Test', data: largeData });
      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('Data payload exceeds maximum size');
    });
  });

  describe('validateNotificationTrigger', () => {
    it('should allow immediate/empty triggers', () => {
      // @ts-expect-error testing optional trigger
      const result = validateNotificationTrigger(null);
      expect(result.valid).toBe(true);
    });

    it('should fail on unknown trigger type', () => {
      // @ts-expect-error testing unknown type
      const result = validateNotificationTrigger({ type: 'unknown' });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Unknown trigger type');
    });

    it('should validate daily triggers', () => {
      const resultOk = validateNotificationTrigger({ type: 'daily', hour: 12, minute: 30 });
      expect(resultOk.valid).toBe(true);

      const resultErr = validateNotificationTrigger({ type: 'daily', hour: 25, minute: 30 });
      expect(resultErr.valid).toBe(false);
      expect(resultErr.errors[0]).toContain('Hour must be between 0 and 23');
    });

    it('should validate weekly triggers', () => {
      const resultOk = validateNotificationTrigger({
        type: 'weekly',
        weekday: 1,
        hour: 9,
        minute: 0,
      });
      expect(resultOk.valid).toBe(true);

      const resultErr = validateNotificationTrigger({
        type: 'weekly',
        weekday: 10,
        hour: 9,
        minute: 0,
      });
      expect(resultErr.valid).toBe(false);
      expect(resultErr.errors[0]).toContain('Weekday must be between');
    });

    it('should validate interval triggers', () => {
      const resultOk = validateNotificationTrigger({
        type: 'interval',
        seconds: 120,
        repeats: true,
      });
      expect(resultOk.valid).toBe(true);

      const resultErr = validateNotificationTrigger({
        type: 'interval',
        seconds: 30,
        repeats: true,
      });
      expect(resultErr.valid).toBe(false);
      expect(resultErr.errors[0]).toContain('Repeating interval must be at least');
    });
  });

  describe('validatePermissions', () => {
    it('should fail if permissions are not granted', () => {
      const result = validatePermissions({ granted: false, status: 'denied' });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Notification permissions are not granted');
    });
  });

  describe('checkNotificationLimits', () => {
    it('should fail if limit is exceeded', () => {
      const result = checkNotificationLimits(NOTIFICATION_LIMITS.MAX_SCHEDULED_NOTIFICATIONS);
      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain('Maximum number of scheduled notifications');
    });
  });

  describe('validateNotificationChannel', () => {
    it('should validate channel requirements', () => {
      const resultErr = validateNotificationChannel({ id: '', name: '', importance: 'default' });
      expect(resultErr.valid).toBe(false);
      expect(resultErr.errors).toContain('Channel ID is required');
      expect(resultErr.errors).toContain('Channel name is required');
    });
  });

  describe('getValidationMessage', () => {
    it('should format validation messages', () => {
      const msgOk = getValidationMessage({ valid: true, errors: [], warnings: [] });
      expect(msgOk).toBe('Valid');

      const msgErr = getValidationMessage({ valid: false, errors: ['Error A'], warnings: [] });
      expect(msgErr).toContain('Validation failed');
      expect(msgErr).toContain('Error A');
    });
  });
});
