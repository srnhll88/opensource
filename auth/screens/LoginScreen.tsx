/**
 * Login Screen
 */
import React, { useEffect, useMemo, useState } from 'react';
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
import { getLastEmail, saveLastEmail } from '../utils/authHelpers';
import { createSignInSchema } from '../validators/authValidators';
import { getLocalizedErrorMessage } from '../utils/errorHandler';

type LoginScreenNavigationProp = NativeStackNavigationProp<AuthStackParamList, 'Login'>;
type LoginFormValues = z.infer<ReturnType<typeof createSignInSchema>>;
const AUTH_PROMPT_PRESET: ScreenProps['preset'] = 'form';

export function LoginScreen() {
  const { t } = useTranslation({ ns: 'common' });
  const { theme } = useTheme();
  const { signIn } = useAuth();
  const navigation = useNavigation<LoginScreenNavigationProp>();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const schema = useMemo(() => createSignInSchema(t), [t]);
  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
      password: '',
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

  const handleLogin = async (values: LoginFormValues) => {
    setError(null);
    setIsLoading(true);
    try {
      const email = values.email.trim();
      await signIn(email, values.password);
      await saveLastEmail(email);
    } catch (err: any) {
      const errorMessage = getLocalizedErrorMessage(err, t);
      setError(errorMessage);
      if (err.code === 'auth/too-many-requests') {
        alert.show({
          title: t('auth.errors.tooManyRequests'),
          message: t('auth.errors.tooManyRequestsDescription'),
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthPromptScreen
      testID="auth.screen"
      title={t('auth.welcomeBack')}
      subtitle={t('auth.signInToContinue')}
      icon="log-in"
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
            {t('auth.dontHaveAccount')}{' '}
          </Text>
          <Button
            title={t('auth.signUp')}
            variant="ghost"
            size="md"
            onPress={() => navigation.navigate('Signup')}
          />
        </View>
      }
    >
      <VStack spacing={spacing[5]}>
        {error ? <AuthNotice tone="error" message={error} /> : null}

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
              testID="auth.email"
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
              textContentType="password"
              autoComplete="password"
              leftIcon="lock"
              disabled={isLoading}
              error={Boolean(errors.password)}
              errorText={errors.password?.message}
              testID="auth.password"
              accessibilityLabel="password"
            />
          )}
        />

        <View style={{ alignItems: 'flex-end' }}>
          <Button
            title={t('auth.forgotPassword')}
            variant="ghost"
            size="sm"
            onPress={() => navigation.navigate('ForgotPassword')}
            disabled={isLoading}
          />
        </View>

        <Button
          title={t('auth.signIn')}
          variant="glassPrimary"
          size="lg"
          onPress={handleSubmit(handleLogin)}
          disabled={isLoading}
          loading={isLoading}
          iconRight={
            !isLoading ? (
              <Icon name="arrow-right" size={20} color={theme.colors.primary.contrast} />
            ) : undefined
          }
          testID="auth.submit"
        />

        <AuthNotice
          tone="info"
          icon="info"
          message={t('auth.social.comingSoon', {
            defaultValue:
              'Additional sign-in options will appear here after provider setup is complete.',
          })}
        />
      </VStack>
    </AuthPromptScreen>
  );
}
