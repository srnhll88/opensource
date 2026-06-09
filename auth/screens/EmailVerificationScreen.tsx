/**
 * Email Verification Screen
 */
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTranslation } from '../../localization';
import { useTheme } from '../../design-system-v2/theme';
import { Screen } from '../../design-system-v2/components/screen';
import { Box } from '../../design-system-v2/components/Box';
import { Text } from '../../design-system-v2/components/Text';
import { Button } from '../../design-system-v2/components/Button';
import { Card } from '../../design-system-v2/components/Card';
import { HStack, Stack, VStack } from '../../design-system-v2/components/Stack';
import { Icon } from '../../design-system-v2/components/Icon';
import { alert } from '../../design-system-v2/utils/alert';
import { spacing, semanticSpacing } from '../../design-system-v2/tokens';
import { withOpacity } from '../../design-system-v2/utils/colorUtils';

import { useSupabaseAuth } from '../SupabaseAuthContext';
import type { AuthStackParamList } from '../navigation/AuthNavigator';
import { EmailVerificationService } from '../services/EmailVerificationService';
import { AuthNotice } from '../components/AuthPromptScreen';
import { getLocalizedErrorMessage } from '../utils/errorHandler';
import { maskEmail } from '../utils/authHelpers';

type EmailVerificationNavigationProp = NativeStackNavigationProp<
  AuthStackParamList,
  'EmailVerification'
>;
type EmailVerificationRouteProp = RouteProp<AuthStackParamList, 'EmailVerification'>;

export function EmailVerificationScreen() {
  const { t } = useTranslation({ ns: 'common' });
  const { theme } = useTheme();
  const navigation = useNavigation<EmailVerificationNavigationProp>();
  const route = useRoute<EmailVerificationRouteProp>();
  const { user, signOut } = useSupabaseAuth();
  const [isSending, setIsSending] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [canResend, setCanResend] = useState(true);
  const [countdown, setCountdown] = useState(0);

  const pendingEmail = useMemo(
    () => user?.email ?? route.params?.email ?? '',
    [route.params?.email, user?.email]
  );

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown((value) => value - 1), 1000);
      return () => clearTimeout(timer);
    }

    if (countdown === 0 && !canResend) {
      setCanResend(true);
    }

    return undefined;
  }, [countdown, canResend]);

  const checkVerificationStatus = async () => {
    if (!user) {
      navigation.replace('Login');
      return;
    }

    setIsChecking(true);
    try {
      const isVerified = await EmailVerificationService.isEmailVerified();
      if (isVerified) {
        alert.show({
          title: t('auth.emailVerification.verifiedTitle'),
          message: t('auth.emailVerification.verifiedMessage'),
        });
        navigation.replace('Login');
      } else {
        alert.show({
          title: t('auth.emailVerification.notVerifiedTitle'),
          message: t('auth.emailVerification.notVerifiedMessage'),
        });
      }
    } catch (err: any) {
      alert.error({ title: t('common.error'), message: getLocalizedErrorMessage(err, t) });
    } finally {
      setIsChecking(false);
    }
  };

  const handleSendVerification = async () => {
    if (!canResend || !pendingEmail) return;

    setIsSending(true);
    try {
      await EmailVerificationService.sendVerificationEmail(pendingEmail, t);
      alert.show({
        title: t('auth.emailVerification.emailSentTitle'),
        message: t('auth.emailVerification.emailSentMessage'),
      });
      setCanResend(false);
      setCountdown(60);
    } catch (err: any) {
      alert.error({ title: t('common.error'), message: getLocalizedErrorMessage(err, t) });
    } finally {
      setIsSending(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (err: any) {
      alert.error({ title: t('common.error'), message: getLocalizedErrorMessage(err, t) });
    }
  };

  return (
    <Screen
      preset="form"
      headerTitle={t('auth.emailVerification.title')}
      bg={theme.colors.background.primary}
      testID="auth-email-verification-screen"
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
          bg={withOpacity(theme.colors.semantic.info, 0.08)}
          borderWidth={1}
          borderColor={withOpacity(theme.colors.semantic.info, 0.16)}
        >
          <HStack spacing={spacing[4]} align="center">
            <Box
              center
              w={spacing[14]}
              h={spacing[14]}
              rounded="full"
              bg={withOpacity(theme.colors.semantic.info, 0.12)}
            >
              <Icon name="mail" size={28} color={theme.colors.semantic.info} />
            </Box>
            <VStack spacing={spacing[1]} style={{ flex: 1 }}>
              <Text variant="h2">{t('auth.emailVerification.title')}</Text>
              <Text variant="body" color={theme.colors.text.secondary}>
                {t('auth.emailVerification.subtitle')}
              </Text>
            </VStack>
          </HStack>
        </Box>

        {!pendingEmail ? (
          <Card padding="lg">
            <Stack spacing={spacing[4]}>
              <AuthNotice
                tone="warning"
                message={t('auth.emailVerification.missingEmail', {
                  defaultValue:
                    'No pending email was found. Start sign-up again to request a new verification email.',
                })}
              />
              <Button
                title={t('auth.signUp')}
                variant="glassPrimary"
                size="lg"
                onPress={() => navigation.replace('Signup')}
              />
            </Stack>
          </Card>
        ) : (
          <>
            <Card padding="lg">
              <Stack spacing={spacing[4]}>
                <Box p={spacing[3]} rounded="lg" bg={theme.colors.surface.secondary}>
                  <Text variant="caption" color={theme.colors.text.secondary} mb={spacing[1]}>
                    {t('auth.emailVerification.sentTo')}
                  </Text>
                  <Text variant="body" weight="semibold">
                    {maskEmail(pendingEmail)}
                  </Text>
                </Box>

                {!user ? (
                  <AuthNotice
                    tone="info"
                    message={t('auth.emailVerification.loginAfterVerify', {
                      defaultValue:
                        'Open the email link first, then come back and sign in to continue.',
                    })}
                  />
                ) : null}

                <VStack spacing={spacing[2]}>
                  <Text variant="body">{t('auth.emailVerification.instructions')}:</Text>
                  {[
                    t('auth.emailVerification.step1'),
                    t('auth.emailVerification.step2'),
                    t('auth.emailVerification.step3'),
                  ].map((step, index) => (
                    <HStack key={`${step}-${index}`} spacing={spacing[2]} align="flex-start">
                      <Text variant="body" color={theme.colors.interactive.primary}>
                        {index + 1}.
                      </Text>
                      <Text variant="body" color={theme.colors.text.secondary} style={{ flex: 1 }}>
                        {step}
                      </Text>
                    </HStack>
                  ))}
                </VStack>

                <Button
                  title={user ? t('auth.emailVerification.checkStatus') : t('auth.backToSignIn')}
                  variant="glassPrimary"
                  size="lg"
                  onPress={checkVerificationStatus}
                  disabled={isChecking}
                  loading={isChecking}
                  testID="qa.screen.auth-screens-emailverificationscreen.action.1"
                />

                <Button
                  title={
                    canResend
                      ? t('auth.emailVerification.resendEmail')
                      : `${t('auth.emailVerification.resendIn')} ${countdown}s`
                  }
                  variant="glassSecondary"
                  size="lg"
                  onPress={handleSendVerification}
                  disabled={!canResend || isSending}
                  loading={isSending}
                  testID="qa.screen.auth-screens-emailverificationscreen.action.2"
                />
              </Stack>
            </Card>

            <Card padding="lg">
              <VStack spacing={spacing[3]}>
                <Text variant="h3">{t('auth.emailVerification.needHelp')}</Text>
                {[
                  t('auth.emailVerification.checkSpam'),
                  t('auth.emailVerification.checkCorrectEmail'),
                  t('auth.emailVerification.linkExpires'),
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
              </VStack>
            </Card>
          </>
        )}

        {user ? (
          <Button
            title={t('auth.signOut')}
            variant="ghost"
            onPress={handleSignOut}
            testID="qa.screen.auth-screens-emailverificationscreen.action.3"
          />
        ) : null}
      </VStack>
    </Screen>
  );
}
