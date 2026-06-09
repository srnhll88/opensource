/**
 * Change Password Screen
 */
import React, { useMemo, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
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
import { HStack, Stack, VStack } from '../../design-system-v2/components/Stack';
import { Input } from '../../design-system-v2/components/Input';
import { Icon } from '../../design-system-v2/components/Icon';
import { alert } from '../../design-system-v2/utils/alert';
import { spacing, semanticSpacing } from '../../design-system-v2/tokens';
import { withOpacity } from '../../design-system-v2/utils/colorUtils';

import type { MainStackParamList } from '../navigation/MainNavigator';
import { ProfileService } from '../services/ProfileService';
import { AuthNotice } from '../components/AuthPromptScreen';
import {
  createChangePasswordSchema,
  checkPasswordStrength,
  getPasswordStrengthLabel,
} from '../validators/authValidators';
import { getLocalizedErrorMessage } from '../utils/errorHandler';

type ChangePasswordFormValues = z.infer<ReturnType<typeof createChangePasswordSchema>>;

const STRENGTH_SEGMENTS = [0, 1, 2, 3] as const;

function getStrengthColor(score: number, colors: ReturnType<typeof useTheme>['theme']['colors']) {
  if (score <= 1) return colors.semantic.error;
  if (score === 2) return colors.semantic.warning;
  return colors.semantic.success;
}

export function ChangePasswordScreen() {
  const { t } = useTranslation({ ns: 'common' });
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const schema = useMemo(() => createChangePasswordSchema(t), [t]);
  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    },
  });

  const newPassword = watch('newPassword');
  const passwordStrength = newPassword ? checkPasswordStrength(newPassword) : null;
  const strengthLabel = passwordStrength ? getPasswordStrengthLabel(passwordStrength.score) : null;
  const strengthColor = passwordStrength
    ? getStrengthColor(passwordStrength.score, theme.colors)
    : theme.colors.border.secondary;

  const handleChangePassword = async (values: ChangePasswordFormValues) => {
    setError(null);
    setIsLoading(true);
    try {
      await ProfileService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      alert({
        title: t('auth.changePassword.successTitle', { defaultValue: 'Password updated' }),
        message: t('auth.changePassword.successMessage', {
          defaultValue: 'Your password has been changed successfully.',
        }),
        buttons: [
          {
            text: t('common.ok', { defaultValue: 'OK' }),
            onPress: () => navigation.goBack(),
          },
        ],
      });
    } catch (err: any) {
      setError(getLocalizedErrorMessage(err, t));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Screen
      preset="form"
      headerTitle={t('auth.changePassword.title', { defaultValue: 'Change Password' })}
      bg={theme.colors.background.primary}
      testID="auth-change-password-screen"
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: semanticSpacing.screenPaddingX,
        paddingVertical: spacing[6],
      }}
    >
      <VStack spacing={spacing[5]}>
        <Box
          p={spacing[5]}
          rounded="2xl"
          bg={withOpacity(theme.colors.interactive.primary, theme.isDark ? 0.18 : 0.08)}
          borderWidth={1}
          borderColor={withOpacity(theme.colors.interactive.primary, 0.16)}
        >
          <HStack spacing={spacing[4]} align="center">
            <Box
              center
              w={spacing[14]}
              h={spacing[14]}
              rounded="full"
              bg={withOpacity(theme.colors.interactive.primary, theme.isDark ? 0.22 : 0.12)}
            >
              <Icon name="shield" size={24} color={theme.colors.interactive.primary} />
            </Box>
            <VStack spacing={spacing[1]} style={{ flex: 1 }}>
              <Text variant="h2">
                {t('auth.changePassword.title', { defaultValue: 'Change Password' })}
              </Text>
              <Text variant="body" color={theme.colors.text.secondary}>
                {t('auth.changePassword.subtitle', {
                  defaultValue: 'Use a strong password that you do not reuse elsewhere.',
                })}
              </Text>
            </VStack>
          </HStack>
        </Box>

        <Card padding="lg">
          <Stack spacing={spacing[4]}>
            {error ? <AuthNotice tone="error" message={error} /> : null}

            <Controller
              control={control}
              name="currentPassword"
              render={({ field: { onChange, onBlur, value } }: any) => (
                <Input
                  label={t('auth.changePassword.currentPassword', {
                    defaultValue: 'Current password',
                  })}
                  placeholder={t('auth.changePassword.currentPasswordPlaceholder', {
                    defaultValue: 'Enter your current password',
                  })}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  secureTextEntry
                  showPasswordToggle
                  textContentType="password"
                  autoComplete="password"
                  leftIcon="lock"
                  disabled={isLoading}
                  error={Boolean(errors.currentPassword)}
                  errorText={errors.currentPassword?.message}
                  testID="qa.screen.auth-screens-changepasswordscreen.input.1"
                  accessibilityLabel="current password"
                />
              )}
            />

            <Controller
              control={control}
              name="newPassword"
              render={({ field: { onChange, onBlur, value } }: any) => (
                <Input
                  label={t('auth.changePassword.newPassword', { defaultValue: 'New password' })}
                  placeholder={t('auth.changePassword.newPasswordPlaceholder', {
                    defaultValue: 'Enter a new password',
                  })}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  secureTextEntry
                  showPasswordToggle
                  textContentType="newPassword"
                  autoComplete="password-new"
                  leftIcon="shield"
                  disabled={isLoading}
                  error={Boolean(errors.newPassword)}
                  errorText={errors.newPassword?.message}
                  testID="qa.screen.auth-screens-changepasswordscreen.input.2"
                  accessibilityLabel="new password"
                />
              )}
            />

            {passwordStrength && strengthLabel ? (
              <VStack spacing={spacing[2]}>
                <HStack spacing={spacing[2]} align="center">
                  <Text variant="caption" color={theme.colors.text.secondary}>
                    {t('auth.passwordStrength', { defaultValue: 'Password strength' })}:
                  </Text>
                  <Text variant="caption" color={strengthColor}>
                    {strengthLabel.label}
                  </Text>
                </HStack>

                <HStack spacing={spacing[1]}>
                  {STRENGTH_SEGMENTS.map((segment) => (
                    <Box
                      key={`password-strength-${segment}`}
                      flex={1}
                      h={spacing[1]}
                      rounded="full"
                      bg={
                        segment <= passwordStrength.score
                          ? strengthColor
                          : theme.colors.border.secondary
                      }
                    />
                  ))}
                </HStack>

                {passwordStrength.feedback.length > 0 ? (
                  <VStack spacing={spacing[1]}>
                    {passwordStrength.feedback.map((feedback, index) => (
                      <Text
                        key={`${feedback}-${index}`}
                        variant="caption"
                        color={theme.colors.semantic.error}
                      >
                        - {feedback}
                      </Text>
                    ))}
                  </VStack>
                ) : null}
              </VStack>
            ) : null}

            <Controller
              control={control}
              name="confirmNewPassword"
              render={({ field: { onChange, onBlur, value } }: any) => (
                <Input
                  label={t('auth.changePassword.confirmNewPassword', {
                    defaultValue: 'Confirm new password',
                  })}
                  placeholder={t('auth.changePassword.confirmNewPasswordPlaceholder', {
                    defaultValue: 'Re-enter your new password',
                  })}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  secureTextEntry
                  showPasswordToggle
                  textContentType="newPassword"
                  autoComplete="password-new"
                  leftIcon="check-circle"
                  disabled={isLoading}
                  error={Boolean(errors.confirmNewPassword)}
                  errorText={errors.confirmNewPassword?.message}
                  testID="qa.screen.auth-screens-changepasswordscreen.input.3"
                  accessibilityLabel="confirm new password"
                />
              )}
            />

            <Button
              title={t('auth.changePassword.updatePassword', { defaultValue: 'Update password' })}
              variant="glassPrimary"
              size="lg"
              onPress={handleSubmit(handleChangePassword)}
              disabled={isLoading}
              loading={isLoading}
              testID="qa.screen.auth-screens-changepasswordscreen.action.4"
            />
          </Stack>
        </Card>

        <Card padding="lg">
          <VStack spacing={spacing[3]}>
            <Text variant="h3">
              {t('auth.changePassword.securityTips', { defaultValue: 'Security tips' })}
            </Text>
            <Stack spacing={spacing[2]}>
              {[
                t('auth.changePassword.tip1', { defaultValue: 'Use at least 8 characters.' }),
                t('auth.changePassword.tip2', {
                  defaultValue: 'Mix letters, numbers, and symbols.',
                }),
                t('auth.changePassword.tip3', {
                  defaultValue: 'Avoid names, birthdays, and reused passwords.',
                }),
              ].map((tip) => (
                <HStack key={tip} spacing={spacing[2]} align="flex-start">
                  <Text variant="body" color={theme.colors.interactive.primary}>
                    -
                  </Text>
                  <Text variant="body" color={theme.colors.text.secondary} style={{ flex: 1 }}>
                    {tip}
                  </Text>
                </HStack>
              ))}
            </Stack>
          </VStack>
        </Card>

        <Button
          title={t('common.cancel', { defaultValue: 'Cancel' })}
          variant="ghost"
          onPress={() => navigation.goBack()}
          disabled={isLoading}
        />
      </VStack>
    </Screen>
  );
}
