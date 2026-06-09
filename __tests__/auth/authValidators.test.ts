import {
  createSignInSchema,
  createSignUpSchema,
  createChangePasswordSchema,
  createUpdateProfileSchema,
} from '../../auth/validators/authValidators';

describe('Auth Validators Schema Tests', () => {
  describe('Login Schema', () => {
    const schema = createSignInSchema();

    it('should validate correct email and password inputs', () => {
      const result = schema.safeParse({
        email: 'test@example.com',
        password: 'password123',
      });
      expect(result.success).toBe(true);
    });

    it('should reject invalid emails', () => {
      const result = schema.safeParse({
        email: 'invalid-email',
        password: 'password123',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].path).toContain('email');
      }
    });

    it('should reject empty passwords', () => {
      const result = schema.safeParse({
        email: 'test@example.com',
        password: '',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].path).toContain('password');
      }
    });
  });

  describe('Sign Up Schema', () => {
    const schema = createSignUpSchema();

    it('should validate strong passwords and matching password confirmations', () => {
      const result = schema.safeParse({
        displayName: 'John Doe',
        email: 'john@example.com',
        password: 'Password1!',
        confirmPassword: 'Password1!',
      });
      expect(result.success).toBe(true);
    });

    it('should reject mismatching password confirmations', () => {
      const result = schema.safeParse({
        displayName: 'John Doe',
        email: 'john@example.com',
        password: 'Password1!',
        confirmPassword: 'Password2!',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].message).toContain('match');
      }
    });
  });

  describe('Change Password Schema', () => {
    const schema = createChangePasswordSchema();

    it('should require current password and strong new password', () => {
      const result = schema.safeParse({
        currentPassword: 'OldPassword1!',
        newPassword: 'NewPassword1!',
        confirmNewPassword: 'NewPassword1!',
      });
      expect(result.success).toBe(true);
    });
  });

  describe('Update Profile Schema', () => {
    const schema = createUpdateProfileSchema();

    it('should validate correct display name and phone number', () => {
      const result = schema.safeParse({
        displayName: 'Jane Doe',
        phoneNumber: '+1234567890',
      });
      expect(result.success).toBe(true);
    });

    it('should reject short display names', () => {
      const result = schema.safeParse({
        displayName: 'J',
      });
      expect(result.success).toBe(false);
    });
  });
});
