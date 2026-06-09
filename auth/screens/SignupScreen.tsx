/**
 * Signup Screen
 */
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import type { AuthStackParamList } from '../navigation/AuthNavigator';
import { useTranslation } from '../../localization';
import type { ScreenProps } from '../../design-system-v2/components/screen';
import { useTheme } from '../../design-system-v2/theme';
import { Icon } from '../../design-system-v2/components/Icon';
import { Text } from '../../design-system-v2/components/Text';
import { Button } from '../../design-system-v2/components/Button';
import { Input } from '../../design-system-v2/components/Input';
import { VStack } from '../../design-system-v2/components/Stack';
import { alert } from '../../design-system-v2/utils/alert';
import { spacing } from '../../design-system-v2/tokens';
import { useSupabaseAuth as useAuth } from '../SupabaseAuthContext';
import { AuthNotice, AuthPromptScreen } from '../components/AuthPromptScreen';
import { saveLastEmail } from '../utils/authHelpers';
import { createSignUpSchema } from '../validators/authValidators';
import { getLocalizedErrorMessage } from '../utils/errorHandler';

type SignupScreenNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'Signup'>;
type SignupFormValues = z.infer<ReturnType<typeof createSignUpSchema>>;
const AUTH_PROMPT_PRESET: ScreenProps['preset'] = 'form';

export function SignupScreen() {
  const { t } = useTranslation({ ns: 'common' });
  const { theme } = useTheme();
  const { signUp } = useAuth();
  const navigation = useNavigation<SignupScreenNavigationProp>();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const schema = useMemo(() => createSignUpSchema(t), [t]);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      displayName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const handleSignup = async (values: SignupFormValues) => {
    setError(null);
    setIsLoading(true);
    try {
      const email = values.email.trim();
      const result = await signUp(email, values.password, {
        displayName: values.displayName.trim(),
      });
      await saveLastEmail(email);

      if (result.emailConfirmationRequired) {
        navigation.replace('EmailVerification', { email });
        return;
      }

      alert.show({
        title: t('auth.messages.signUpSuccess'),
        message: t('auth.messages.signUpSuccessDescription'),
      });
    } catch (err: any) {
      const errorMessage = getLocalizedErrorMessage(err, t);
      setError(errorMessage);
      if (err.message?.includes('already registered')) {
        alert({
          title: t('auth.errors.emailAlreadyExists'),
          message: t('auth.errors.emailAlreadyExists'),
          buttons: [
            { text: t('auth.signIn'), onPress: () => navigation.navigate('Login') },
            { text: t('common.cancel'), style: 'cancel' },
          ],
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthPromptScreen
      testID="auth-signup-screen"
      title={t('auth.createAccount')}
      subtitle={t('auth.signUpToGetStarted')}
      icon="user-plus"
      screenPreset={AUTH_PROMPT_PRESET}
      noHeader
      keyboard
      footer={
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Text variant="body" color={theme.colors.text.secondary}>
            {t('auth.alreadyHaveAccount')}{' '}
          </Text>
          <Button
            title={t('auth.signIn')}
            variant="ghost"
            size="md"
            onPress={() => navigation.navigate('Login')}
          />
        </View>
      }
    >
      <VStack spacing={spacing[5]}>
        {error ? <AuthNotice tone="error" message={error} /> : null}

        <Controller
          control={control}
          name="displayName"
          render={({ field: { onChange, onBlur, value } }: any) => (
            <Input
              label={t('auth.displayName')}
              placeholder={t('auth.displayNamePlaceholder')}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              autoCapitalize="words"
              autoCorrect={false}
              textContentType="name"
              autoComplete="name"
              leftIcon="user"
              disabled={isLoading}
              error={Boolean(errors.displayName)}
              errorText={errors.displayName?.message}
              testID="qa.screen.auth-screens-signupscreen.input.1"
              accessibilityLabel="display name"
            />
          )}
        />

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
              testID="qa.screen.auth-screens-signupscreen.input.2"
              accessibilityLabel="email"
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }: any) => (
            <Input
              label={t('auth.password')}
              placeholder={t('auth.passwordPlaceholder')}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              secureTextEntry
              showPasswordToggle
              textContentType="newPassword"
              autoComplete="password-new"
              leftIcon="lock"
              disabled={isLoading}
              error={Boolean(errors.password)}
              errorText={errors.password?.message}
              testID="qa.screen.auth-screens-signupscreen.input.3"
              accessibilityLabel="new password"
            />
          )}
        />

        <Controller
          control={control}
          name="confirmPassword"
          render={({ field: { onChange, onBlur, value } }: any) => (
            <Input
              label={t('auth.confirmPassword')}
              placeholder={t('auth.confirmPasswordPlaceholder')}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              secureTextEntry
              showPasswordToggle
              textContentType="newPassword"
              autoComplete="password-new"
              leftIcon="shield"
              disabled={isLoading}
              error={Boolean(errors.confirmPassword)}
              errorText={errors.confirmPassword?.message}
              testID="qa.screen.auth-screens-signupscreen.input.4"
              accessibilityLabel="confirm password"
            />
          )}
        />

        <Button
          title={t('auth.signUp')}
          variant="glassPrimary"
          size="lg"
          onPress={handleSubmit(handleSignup)}
          disabled={isLoading}
          loading={isLoading}
          iconRight={
            !isLoading ? (
              <Icon name="arrow-right" size={20} color={theme.colors.primary.contrast} />
            ) : undefined
          }
          testID="qa.screen.auth-screens-signupscreen.action.5"
        />

        <AuthNotice tone="info" icon="shield" message={t('auth.termsAgreement')} />
      </VStack>
    </AuthPromptScreen>
  );
}
