/**
 * Forgot Password Screen
 */
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import type { AuthStackParamList } from '../navigation/AuthNavigator';
import { useTranslation } from '../../localization';
import type { ScreenProps } from '../../design-system-v2/components/screen';
import { useTheme } from '../../design-system-v2/theme';
import { Box } from '../../design-system-v2/components/Box';
import { Text } from '../../design-system-v2/components/Text';
import { Button } from '../../design-system-v2/components/Button';
import { Stack } from '../../design-system-v2/components/Stack';
import { Icon } from '../../design-system-v2/components/Icon';
import { Input } from '../../design-system-v2/components/Input';
import { alert } from '../../design-system-v2/utils/alert';
import { spacing } from '../../design-system-v2/tokens';
import { withOpacity } from '../../design-system-v2/utils/colorUtils';

import { PasswordResetService } from '../services/PasswordResetService';
import { AuthNotice, AuthPromptScreen } from '../components/AuthPromptScreen';
import { getLastEmail, saveLastEmail } from '../utils/authHelpers';
import { createForgotPasswordSchema } from '../validators/authValidators';
import { getLocalizedErrorMessage } from '../utils/errorHandler';

type ForgotPasswordScreenNavigationProp = NativeStackNavigationProp<
  AuthStackParamList,
  'ForgotPassword'
>;
type ForgotPasswordFormValues = z.infer<ReturnType<typeof createForgotPasswordSchema>>;
const AUTH_PROMPT_PRESET: ScreenProps['preset'] = 'form';

export function ForgotPasswordScreen() {
  const { t } = useTranslation({ ns: 'common' });
  const { theme } = useTheme();
  const navigation = useNavigation<ForgotPasswordScreenNavigationProp>();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [lastSubmittedEmail, setLastSubmittedEmail] = useState('');

  const schema = useMemo(() => createForgotPasswordSchema(t), [t]);
  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
    },
  });

  useEffect(() => {
    let isMounted = true;

    void getLastEmail().then((lastEmail) => {
      if (isMounted && lastEmail) {
        setValue('email', lastEmail, { shouldDirty: false });
      }
    });

    return () => {
      isMounted = false;
    };
  }, [setValue]);

  const handleRequestReset = async (values: ForgotPasswordFormValues) => {
    setError(null);
    setIsLoading(true);
    try {
      const email = values.email.trim();
      await PasswordResetService.sendResetEmail({ email });
      await saveLastEmail(email);
      setLastSubmittedEmail(email);
      setSuccess(true);
      alert.show({
        title: t('auth.passwordReset.emailSentTitle'),
        message: t('auth.passwordReset.emailSentMessage'),
      });
    } catch (err: any) {
      setError(getLocalizedErrorMessage(err, t));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthPromptScreen
      testID="auth-forgot-password-screen"
      headerTitle={t('auth.passwordReset.title')}
      title={t('auth.passwordReset.title')}
      subtitle={t('auth.passwordReset.instructions')}
      icon="mail"
      screenPreset={AUTH_PROMPT_PRESET}
      footer={
        !success ? (
          <Box style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
            <Text variant="body" color={theme.colors.text.secondary}>
              {t('auth.rememberPassword')}{' '}
            </Text>
            <Button
              title={t('auth.backToSignIn')}
              variant="ghost"
              size="sm"
              onPress={() => navigation.navigate('Login')}
            />
          </Box>
        ) : undefined
      }
    >
      {success ? (
        <SuccessMessage
          onBackToLogin={() => navigation.navigate('Login')}
          onResend={
            lastSubmittedEmail
              ? () => void handleRequestReset({ email: lastSubmittedEmail })
              : undefined
          }
          isResending={isLoading}
        />
      ) : (
        <Stack spacing={spacing[4]}>
          {error ? <AuthNotice tone="error" message={error} /> : null}

          <AuthNotice tone="info" message={t('auth.passwordReset.emailInputHint')} />

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }: any) => (
              <Input
                label={t('auth.email')}
                placeholder={t('auth.emailPlaceholder')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="emailAddress"
                autoComplete="email"
                leftIcon="mail"
                disabled={isLoading}
                error={Boolean(errors.email)}
                errorText={errors.email?.message}
                testID="qa.screen.auth-screens-forgotpasswordscreen.input.1"
                accessibilityLabel="email"
              />
            )}
          />

          <Button
            title={t('auth.passwordReset.sendResetLink')}
            variant="glassPrimary"
            size="lg"
            onPress={handleSubmit(handleRequestReset)}
            disabled={isLoading}
            loading={isLoading}
            testID="qa.screen.auth-screens-forgotpasswordscreen.action.2"
          />
        </Stack>
      )}
    </AuthPromptScreen>
  );
}

interface SuccessMessageProps {
  onBackToLogin: () => void;
  onResend?: () => void;
  isResending: boolean;
}

function SuccessMessage({ onBackToLogin, onResend, isResending }: SuccessMessageProps) {
  const { t } = useTranslation({ ns: 'common' });
  const { theme } = useTheme();

  return (
    <Stack spacing={spacing[4]}>
      <Box style={{ alignItems: 'center' }}>
        <Box
          center
          w={spacing[16]}
          h={spacing[16]}
          rounded="full"
          bg={withOpacity(theme.colors.semantic.success, 0.08)}
          mb={spacing[4]}
        >
          <Icon name="check" size={32} color={theme.colors.semantic.success} />
        </Box>
        <Text variant="h2" mb={spacing[2]} align="center">
          {t('auth.passwordReset.emailSentTitle')}
        </Text>
        <Text variant="body" color={theme.colors.text.secondary} align="center">
          {t('auth.passwordReset.checkInbox')}
        </Text>
      </Box>

      <Box p={spacing[3]} rounded="lg" bg={theme.colors.surface.secondary}>
        <Text variant="body" mb={spacing[2]}>
          {t('auth.passwordReset.nextSteps')}:
        </Text>
        <Text variant="caption" color={theme.colors.text.secondary}>
          1. {t('auth.passwordReset.checkEmail')}
        </Text>
        <Text variant="caption" color={theme.colors.text.secondary}>
          2. {t('auth.passwordReset.clickLink')}
        </Text>
        <Text variant="caption" color={theme.colors.text.secondary}>
          3. {t('auth.passwordReset.createNewPassword')}
        </Text>
      </Box>

      <Button
        title={t('auth.backToSignIn')}
        variant="glassSecondary"
        size="lg"
        onPress={onBackToLogin}
        testID="qa.screen.auth-screens-forgotpasswordscreen.action.4"
      />

      {onResend ? (
        <Button
          title={t('auth.passwordReset.resendEmail')}
          variant="ghost"
          size="md"
          onPress={onResend}
          loading={isResending}
          disabled={isResending}
        />
      ) : null}

      <Box style={{ alignItems: 'center' }}>
        <Text variant="caption" color={theme.colors.text.secondary} align="center">
          {t('auth.passwordReset.didntReceive')}
        </Text>
      </Box>
    </Stack>
  );
}
