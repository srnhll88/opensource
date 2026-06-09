/**
 * Auth Test Screen
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { useTranslation } from '../../localization';
import { useTheme } from '../../design-system-v2/theme';
import { Screen } from '../../design-system-v2/components/screen';
import { Box } from '../../design-system-v2/components/Box';
import { Text } from '../../design-system-v2/components/Text';
import { Button } from '../../design-system-v2/components/Button';
import { Card } from '../../design-system-v2/components/Card';
import { Stack } from '../../design-system-v2/components/Stack';
import { Badge } from '../../design-system-v2/components/Badge';
import { Spacer } from '../../design-system-v2/components/Spacer';
import { Input } from '../../design-system-v2/components/Input';
import { alert } from '../../design-system-v2/utils/alert';
import { spacing } from '../../design-system-v2/tokens';
import {
  validateEmail,
  checkPasswordStrength,
  getPasswordStrengthLabel,
} from '../validators/authValidators';
import {
  parseAuthError,
  getLocalizedErrorMessage,
  isNetworkError,
  shouldRetry,
} from '../utils/errorHandler';
import {
  maskEmail,
  getInitials,
  isValidEmail,
  getDisplayNameFromEmail,
} from '../utils/authHelpers';
import { PASSWORD_REQUIREMENTS, AUTH_EVENTS, STORAGE_KEYS } from '../constants/authConstants';
import { AuthErrorCode } from '../types/auth.types';

const testFormSchema = z
  .object({
    email: z.string().trim().email('Invalid email'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type TestFormValues = z.infer<typeof testFormSchema>;

const styles = StyleSheet.create({
  heroTitle: {
    marginBottom: spacing[2],
  },
  sectionHeading: {
    marginBottom: spacing[3],
  },
  cardHeading: {
    marginBottom: spacing[4],
  },
});

export function AuthTestScreen() {
  const { t } = useTranslation({ ns: 'common' });
  const { theme } = useTheme();
  const [testResults, setTestResults] = useState<string[]>([]);
  const pendingTimeoutsRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<TestFormValues>({
    resolver: zodResolver(testFormSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const watchedPassword = watch('password');
  const passwordStrength = useMemo(
    () => (watchedPassword ? checkPasswordStrength(watchedPassword) : null),
    [watchedPassword]
  );

  const clearPendingTests = useCallback(() => {
    pendingTimeoutsRef.current.forEach(clearTimeout);
    pendingTimeoutsRef.current = [];
  }, []);

  useEffect(() => clearPendingTests, [clearPendingTests]);

  const addResult = useCallback((result: string, isSuccess = true) => {
    setTestResults((prev) => [`${isSuccess ? '[ok]' : '[error]'} ${result}`, ...prev.slice(0, 9)]);
  }, []);

  const clearResults = useCallback(() => {
    clearPendingTests();
    setTestResults([]);
  }, [clearPendingTests]);

  const testEmailValidation = useCallback(() => {
    const emails = [
      'test@example.com',
      'invalid-email',
      'test@',
      '@example.com',
      'valid.email+tag@example.co.uk',
    ];

    emails.forEach((emailValue) => {
      const validator = validateEmail(t);
      const error = validator(emailValue);
      const valid = !error;
      const requiredError = typeof error === 'string' ? error.includes('required') : false;

      addResult(
        `Email "${emailValue}": ${valid ? 'VALID' : `INVALID (${error})`}`,
        valid || !requiredError
      );
    });
  }, [addResult, t]);

  const testPasswordStrength = useCallback(() => {
    const passwords = ['12345', 'password', 'Password1', 'P@ssw0rd', 'MyStr0ng!P@ssw0rd123'];

    passwords.forEach((password) => {
      const result = checkPasswordStrength(password);
      const label = getPasswordStrengthLabel(result.score);
      addResult(`Password "${password}": ${label.label} (${result.score}/4)`, result.score >= 3);
    });
  }, [addResult]);

  const testErrorHandling = useCallback(() => {
    const errorsToTest = [
      { code: AuthErrorCode.INVALID_EMAIL, message: 'Invalid email' },
      { code: AuthErrorCode.WRONG_PASSWORD, message: 'Wrong password' },
      { code: AuthErrorCode.USER_NOT_FOUND, message: 'User not found' },
      { code: AuthErrorCode.NETWORK_REQUEST_FAILED, message: 'Network error' },
    ];

    errorsToTest.forEach((error) => {
      parseAuthError(error);
      const localized = getLocalizedErrorMessage(error, t);
      const isNetwork = isNetworkError(error);
      const retry = shouldRetry(error, 0);
      addResult(
        `Error ${error.code}: ${localized.slice(0, 30)}... (network=${isNetwork}, retry=${retry})`,
        true
      );
    });
  }, [addResult, t]);

  const testHelpers = useCallback(() => {
    const email = 'john.doe@example.com';
    addResult(`Mask Email: ${maskEmail(email)}`);
    addResult(`Display Name: ${getDisplayNameFromEmail(email)}`);
    addResult(`Initials: ${getInitials('John Doe')}`);
    addResult(`Is Valid Email: ${isValidEmail(email)}`);
  }, [addResult]);

  const testConstants = useCallback(() => {
    addResult(`Password Min Length: ${PASSWORD_REQUIREMENTS.MIN_LENGTH}`);
    addResult(`Require Uppercase: ${String(PASSWORD_REQUIREMENTS.REQUIRE_UPPERCASE)}`);
    addResult(`Storage Keys Count: ${Object.keys(STORAGE_KEYS).length}`);
    addResult(`Auth Events Count: ${Object.keys(AUTH_EVENTS).length}`);
  }, [addResult]);

  const testTranslations = useCallback(() => {
    const keys = [
      'auth.welcomeBack',
      'auth.email',
      'auth.password',
      'auth.forgotPassword',
      'auth.validation.emailRequired',
      'auth.errors.invalidEmail',
      'auth.messages.signInSuccess',
    ];

    keys.forEach((key) => {
      addResult(`Translation "${key}": "${t(key)}"`);
    });
  }, [addResult, t]);

  const runAllTests = useCallback(() => {
    clearResults();
    addResult('Running all tests...');

    pendingTimeoutsRef.current = [
      setTimeout(testEmailValidation, 100),
      setTimeout(testPasswordStrength, 500),
      setTimeout(testErrorHandling, 900),
      setTimeout(testHelpers, 1300),
      setTimeout(testConstants, 1700),
      setTimeout(testTranslations, 2100),
      setTimeout(() => {
        addResult('All tests complete');
        pendingTimeoutsRef.current = [];
      }, 2500),
    ];
  }, [
    addResult,
    clearResults,
    testConstants,
    testEmailValidation,
    testErrorHandling,
    testHelpers,
    testPasswordStrength,
    testTranslations,
  ]);

  const handleFormSubmit = (data: TestFormValues) => {
    alert.show('Form Valid', JSON.stringify(data, null, 2));
    addResult('Form validation passed');
  };

  return (
    <Screen
      preset="form"
      headerTitle="Auth System Test"
      bg={theme.colors.background.primary}
      testID="auth-test-screen"
    >
      <Card>
        <Text variant="h1" style={styles.heroTitle}>
          Auth System Test
        </Text>
        <Text variant="body" color={theme.colors.text.secondary}>
          Testing validators, error handling, services, and translations.
        </Text>
      </Card>

      <Spacer size={16} />

      <Card>
        <Text variant="h3" style={styles.cardHeading}>
          Quick Tests
        </Text>
        <Stack spacing={12}>
          <Button
            title="Run All Tests"
            onPress={runAllTests}
            variant="glassPrimary"
            testID="qa.screen.auth-screens-authtestscreen.action.1"
            accessibilityLabel="Run all auth system tests"
          />
          <Button
            title="Test Email Validation"
            onPress={testEmailValidation}
            variant="glassSecondary"
            testID="qa.screen.auth-screens-authtestscreen.action.2"
            accessibilityLabel="Test email validation"
          />
          <Button
            title="Test Password Strength"
            onPress={testPasswordStrength}
            variant="glassSecondary"
            testID="qa.screen.auth-screens-authtestscreen.action.3"
            accessibilityLabel="Test password strength"
          />
          <Button
            title="Test Error Handling"
            onPress={testErrorHandling}
            variant="glassSecondary"
            testID="qa.screen.auth-screens-authtestscreen.action.4"
            accessibilityLabel="Test auth error handling"
          />
          <Button
            title="Test Helper Functions"
            onPress={testHelpers}
            variant="glassSecondary"
            testID="qa.screen.auth-screens-authtestscreen.action.5"
            accessibilityLabel="Test auth helper functions"
          />
          <Button
            title="Test Constants"
            onPress={testConstants}
            variant="glassSecondary"
            testID="qa.screen.auth-screens-authtestscreen.action.6"
            accessibilityLabel="Test auth constants"
          />
          <Button
            title="Test Translations"
            onPress={testTranslations}
            variant="glassSecondary"
            testID="qa.screen.auth-screens-authtestscreen.action.7"
            accessibilityLabel="Test auth translations"
          />
          <Button title="Clear Results" onPress={clearResults} variant="glassSecondary" />
        </Stack>
      </Card>

      <Spacer size={16} />

      {testResults.length > 0 ? (
        <>
          <Card>
            <Text variant="h3" style={styles.sectionHeading}>
              Test Results ({testResults.length})
            </Text>
            <Stack spacing={8}>
              {testResults.map((result, index) => (
                <Card key={`${result}-${index}`} variant="surface" padding="sm">
                  <Text variant="code" color={theme.colors.text.secondary}>
                    {result}
                  </Text>
                </Card>
              ))}
            </Stack>
          </Card>
          <Spacer size={16} />
        </>
      ) : null}

      <Card>
        <Text variant="h3" style={styles.cardHeading}>
          Form Validation Test
        </Text>
        <Stack spacing={16}>
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label={t('auth.email')}
                placeholder={t('auth.emailPlaceholder')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="none"
                leftIcon="mail"
                error={Boolean(errors.email)}
                errorText={errors.email?.message}
                testID="qa.screen.auth-screens-authtestscreen.input.9"
                accessibilityLabel="Auth test email input"
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label={t('auth.password')}
                placeholder={t('auth.passwordPlaceholder')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                secureTextEntry
                showPasswordToggle
                leftIcon="lock"
                error={Boolean(errors.password)}
                errorText={errors.password?.message}
                testID="qa.screen.auth-screens-authtestscreen.input.10"
                accessibilityLabel="Auth test password input"
              />
            )}
          />

          {passwordStrength ? (
            <Box>
              <Text variant="caption" color={theme.colors.text.secondary}>
                Password Strength: {getPasswordStrengthLabel(passwordStrength.score).label}
              </Text>
              {passwordStrength.feedback.length > 0 ? (
                <Text variant="caption" color={theme.colors.semantic.error}>
                  {passwordStrength.feedback.join(', ')}
                </Text>
              ) : null}
            </Box>
          ) : null}

          <Controller
            control={control}
            name="confirmPassword"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label={t('auth.confirmPassword')}
                placeholder={t('auth.confirmPasswordPlaceholder')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                secureTextEntry
                showPasswordToggle
                leftIcon="check-circle"
                error={Boolean(errors.confirmPassword)}
                errorText={errors.confirmPassword?.message}
                testID="qa.screen.auth-screens-authtestscreen.input.11"
                accessibilityLabel="Auth test confirm password input"
              />
            )}
          />

          <Button
            title="Test Form Validation"
            onPress={handleSubmit(handleFormSubmit)}
            testID="qa.screen.auth-screens-authtestscreen.action.12"
            accessibilityLabel="Test auth form validation"
          />
        </Stack>
      </Card>

      <Spacer size={16} />

      <Card>
        <Text variant="h3" style={styles.sectionHeading}>
          What Is Built
        </Text>
        <Stack spacing={8}>
          <Badge variant="success" label="Types and constants" />
          <Badge variant="success" label="Validators" />
          <Badge variant="success" label="Error handler" />
          <Badge variant="success" label="Helper functions" />
          <Badge variant="success" label="Password reset service" />
          <Badge variant="success" label="Email verification service" />
          <Badge variant="success" label="Profile service" />
          <Badge variant="success" label="i18n translations" />
        </Stack>
      </Card>

      <Spacer size={16} />

      <Card>
        <Text variant="h3" style={styles.sectionHeading}>
          Password Requirements
        </Text>
        <Stack spacing={4}>
          <Text variant="body">- Min Length: {PASSWORD_REQUIREMENTS.MIN_LENGTH}</Text>
          <Text variant="body">
            - Require Uppercase: {PASSWORD_REQUIREMENTS.REQUIRE_UPPERCASE ? 'Yes' : 'No'}
          </Text>
          <Text variant="body">
            - Require Lowercase: {PASSWORD_REQUIREMENTS.REQUIRE_LOWERCASE ? 'Yes' : 'No'}
          </Text>
          <Text variant="body">
            - Require Number: {PASSWORD_REQUIREMENTS.REQUIRE_NUMBER ? 'Yes' : 'No'}
          </Text>
          <Text variant="body">
            - Require Special: {PASSWORD_REQUIREMENTS.REQUIRE_SPECIAL_CHAR ? 'Yes' : 'No'}
          </Text>
        </Stack>
      </Card>
    </Screen>
  );
}

export default AuthTestScreen;
