/**
 * Edit Profile Screen
 */
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { useTranslation } from '../../localization';
import { Screen } from '../../design-system-v2/components/screen';
import { Box } from '../../design-system-v2/components/Box';
import { Text } from '../../design-system-v2/components/Text';
import { Button } from '../../design-system-v2/components/Button';
import { Card } from '../../design-system-v2/components/Card';
import { HStack, Stack, VStack } from '../../design-system-v2/components/Stack';
import { Input } from '../../design-system-v2/components/Input';
import { Avatar } from '../../design-system-v2/components/Avatar';
import { useTheme } from '../../design-system-v2/theme';
import { alert } from '../../design-system-v2/utils/alert';
import { spacing, semanticSpacing } from '../../design-system-v2/tokens';
import { withOpacity } from '../../design-system-v2/utils/colorUtils';
import { useSupabaseAuth } from '../SupabaseAuthContext';

import { forceResyncAllData, debugDatabaseContents, forceReconnect } from '../../database';
import type { MainStackParamList } from '../navigation/MainNavigator';
import { ProfileService } from '../services/ProfileService';
import { AuthNotice } from '../components/AuthPromptScreen';
import { createUpdateProfileSchema } from '../validators/authValidators';
import { getLocalizedErrorMessage } from '../utils/errorHandler';
import { maskEmail } from '../utils/authHelpers';

type EditProfileFormInput = z.input<ReturnType<typeof createUpdateProfileSchema>>;
type EditProfileFormValues = z.output<ReturnType<typeof createUpdateProfileSchema>>;

function getNoticeTone(message: string): 'success' | 'warning' | 'error' | 'info' {
  if (message.startsWith('[ok]')) return 'success';
  if (message.startsWith('[warn]')) return 'warning';
  if (message.startsWith('[error]')) return 'error';
  return 'info';
}

function stripNoticePrefix(message: string): string {
  return message.replace(/^\[(ok|warn|error)\]\s*/, '');
}

export function EditProfileScreen() {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const { user } = useSupabaseAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);
  const [debugResult, setDebugResult] = useState<string | null>(null);
  const [isDebugging, setIsDebugging] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);

  const displayName =
    (user?.user_metadata?.display_name as string | undefined) ??
    (user?.user_metadata?.full_name as string | undefined) ??
    '';
  const fallbackName = user?.email?.split('@')[0] ?? '';
  const resolvedDisplayName =
    displayName || fallbackName || t('auth.profile.editProfile', { defaultValue: 'Account' });
  const phoneNumber = user?.phone ?? '';
  const isEmailVerified = Boolean(user?.email_confirmed_at);

  const schema = useMemo(() => createUpdateProfileSchema(t), [t]);
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<EditProfileFormInput, any, EditProfileFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      displayName,
      phoneNumber,
    },
  });

  useEffect(() => {
    reset({ displayName, phoneNumber });
  }, [displayName, phoneNumber, reset]);

  const handleUpdateProfile = async (values: EditProfileFormValues) => {
    setError(null);
    setIsLoading(true);
    try {
      await ProfileService.updateProfile({
        displayName: values.displayName.trim(),
        phoneNumber: values.phoneNumber || undefined,
      });
      alert.show({
        title: t('auth.profile.updateSuccessTitle'),
        message: t('auth.profile.updateSuccessMessage'),
      });
    } catch (err: any) {
      setError(getLocalizedErrorMessage(err, t));
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAccount = () => {
    alert({
      title: t('auth.profile.deleteAccountTitle'),
      message: t('auth.profile.deleteAccountWarning'),
      buttons: [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('auth.profile.deleteAccount'),
          style: 'destructive',
          onPress: async () => {
            try {
              await ProfileService.deleteAccount('', t);
              alert.show({
                title: t('auth.profile.accountDeletedTitle'),
                message: t('auth.profile.accountDeletedMessage'),
              });
            } catch (err: any) {
              alert.error({ title: t('common.error'), message: getLocalizedErrorMessage(err, t) });
            }
          },
        },
      ],
    });
  };

  const handleForceSync = async () => {
    if (!user?.id) {
      alert.error({
        title: t('common.error', { defaultValue: 'Error' }),
        message: 'No user logged in',
      });
      return;
    }

    alert({
      title: 'Force Sync',
      message:
        'This will push all local data to the cloud. Use this if your data is not appearing on other devices.',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sync Now',
          onPress: async () => {
            setIsSyncing(true);
            setSyncResult(null);
            try {
              const results = await forceResyncAllData(user.id);
              const totalSynced = Object.values(results).reduce(
                (sum, item) => sum + item.synced,
                0
              );
              const totalFailed = Object.values(results).reduce(
                (sum, item) => sum + Math.max(0, item.failed),
                0
              );

              if (totalFailed === 0) {
                setSyncResult(`[ok] Synced ${totalSynced} records successfully`);
                alert.show('Sync Complete', `Successfully synced ${totalSynced} records.`);
              } else {
                setSyncResult(`[warn] Synced ${totalSynced}, failed ${totalFailed}`);
                alert.show(
                  'Sync Partially Complete',
                  `Synced ${totalSynced}, failed ${totalFailed}.`
                );
              }
            } catch (err: any) {
              setSyncResult(`[error] Sync failed: ${err.message}`);
              alert.error({ title: 'Sync Failed', message: err.message });
            } finally {
              setIsSyncing(false);
            }
          },
        },
      ],
    });
  };

  const handleDebugDatabase = async () => {
    setIsDebugging(true);
    setDebugResult(null);
    try {
      const { tables, currentUserId, crudQueueCount, powerSyncStatus } =
        await debugDatabaseContents();
      const lines: string[] = [];
      lines.push('=== POWERSYNC STATUS ===');
      lines.push(`Connected: ${powerSyncStatus.connected ? 'Yes' : 'No'}`);
      lines.push(`Has Synced: ${powerSyncStatus.hasSynced ? 'Yes' : 'No'}`);
      lines.push(`CRUD Queue: ${crudQueueCount}`);
      lines.push('');
      lines.push('=== USER INFO ===');
      lines.push(`User ID: ${currentUserId ? `${currentUserId.slice(0, 8)}...` : 'NOT LOGGED IN'}`);
      lines.push('');
      lines.push('=== TABLE CONTENTS ===');

      for (const [table, data] of Object.entries(tables)) {
        const shortTable = table
          .replace('planner_', 'pl_')
          .replace('wellness_', 'wl_')
          .replace('nutrition_', 'nu_');
        if (data.count === -1) {
          lines.push(`[error] ${shortTable}: error`);
          continue;
        }
        if (data.count === 0) {
          lines.push(`[empty] ${shortTable}: 0`);
          continue;
        }
        const matchesUser = data.userIds.includes(currentUserId || '');
        lines.push(`${matchesUser ? '[ok]' : '[warn]'} ${shortTable}: ${data.count}`);
        if (data.userIds.length > 0) {
          const shortIds = data.userIds.slice(0, 2).map((id) => `${id.slice(0, 8)}...`);
          lines.push(`   UIDs: [${shortIds.join(', ')}]`);
        }
      }

      setDebugResult(lines.join('\n'));
    } catch (err: any) {
      setDebugResult(`[error] Debug failed: ${err.message}`);
    } finally {
      setIsDebugging(false);
    }
  };

  const handleReconnect = async () => {
    setIsReconnecting(true);
    setDebugResult(null);
    setSyncResult(null);
    try {
      const result = await forceReconnect();
      if (result.success) {
        setSyncResult('[ok] Connected to sync service. Data should now sync.');
        setTimeout(() => {
          void handleDebugDatabase();
        }, 1000);
      } else {
        setSyncResult(`[error] Connection failed: ${result.error}`);
      }
    } catch (err: any) {
      setSyncResult(`[error] Reconnect error: ${err.message}`);
    } finally {
      setIsReconnecting(false);
    }
  };

  return (
    <Screen
      preset="form"
      headerTitle={t('auth.profile.editProfile')}
      bg={theme.colors.background.primary}
      testID="auth-edit-profile-screen"
      keyboard
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: semanticSpacing.screenPaddingX,
        paddingVertical: spacing[6],
      }}
    >
      <VStack spacing={spacing[4]}>
        <Card padding="lg">
          <VStack spacing={spacing[4]} align="center">
            <Avatar
              size="xl"
              name={resolvedDisplayName}
              accessibilityLabel={`${resolvedDisplayName} profile avatar`}
            />
            <VStack spacing={spacing[1]} align="center">
              <Text variant="h2" align="center">
                {resolvedDisplayName}
              </Text>
              <Text variant="body" color={theme.colors.text.secondary} align="center">
                {user?.email ? maskEmail(user.email) : ''}
              </Text>
              <Text
                variant="caption"
                color={
                  isEmailVerified ? theme.colors.semantic.success : theme.colors.semantic.warning
                }
              >
                {isEmailVerified
                  ? t('auth.emailVerification.verified')
                  : t('auth.emailVerification.notVerifiedTitle', {
                      defaultValue: 'Email not verified yet',
                    })}
              </Text>
            </VStack>
          </VStack>
        </Card>

        <Card padding="lg">
          <Stack spacing={spacing[4]}>
            <VStack spacing={spacing[1]}>
              <Text variant="h3">{t('auth.profile.editProfile')}</Text>
              <Text variant="body" color={theme.colors.text.secondary}>
                {t('auth.profile.updateYourInformation')}
              </Text>
            </VStack>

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
                  testID="qa.screen.auth-screens-editprofilescreen.input.2"
                  accessibilityLabel="display name"
                />
              )}
            />

            <Controller
              control={control}
              name="phoneNumber"
              render={({ field: { onChange, onBlur, value } }: any) => (
                <Input
                  label={t('auth.phoneNumber')}
                  placeholder={t('auth.phoneNumberPlaceholder')}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  keyboardType="phone-pad"
                  textContentType="telephoneNumber"
                  autoComplete="tel"
                  leftIcon="phone"
                  disabled={isLoading}
                  error={Boolean(errors.phoneNumber)}
                  errorText={errors.phoneNumber?.message}
                  testID="qa.screen.auth-screens-editprofilescreen.input.3"
                  accessibilityLabel="phone number"
                />
              )}
            />

            <Button
              title={t('common.saveChanges')}
              variant="glassPrimary"
              size="lg"
              onPress={handleSubmit(handleUpdateProfile)}
              disabled={isLoading || !isDirty}
              loading={isLoading}
              testID="qa.screen.auth-screens-editprofilescreen.action.4"
            />
          </Stack>
        </Card>

        <Card padding="lg">
          <VStack spacing={spacing[3]}>
            <Text variant="h3">{t('auth.profile.security')}</Text>

            <Box p={spacing[3]} rounded="lg" bg={theme.colors.surface.secondary}>
              <Text variant="caption" color={theme.colors.text.secondary} mb={spacing[1]}>
                {t('auth.email')}
              </Text>
              <Text variant="body" weight="semibold">
                {user?.email ? maskEmail(user.email) : ''}
              </Text>
            </Box>

            {!isEmailVerified ? (
              <AuthNotice
                tone="warning"
                message={t('auth.emailVerification.notVerifiedMessage', {
                  defaultValue:
                    'Verify your email before using account recovery and cross-device sign-in features.',
                })}
              />
            ) : null}

            <Button
              title={t('auth.changePassword.title')}
              variant="glassSecondary"
              onPress={() => navigation.navigate('ChangePassword')}
            />
          </VStack>
        </Card>

        <Card padding="lg">
          <VStack spacing={spacing[3]}>
            <VStack spacing={spacing[1]}>
              <Text variant="h3">Data Sync</Text>
              <Text variant="body" color={theme.colors.text.secondary}>
                If PowerSync is disconnected, reconnect first. Then run a force sync.
              </Text>
            </VStack>

            {syncResult ? (
              <AuthNotice
                tone={getNoticeTone(syncResult)}
                message={stripNoticePrefix(syncResult)}
              />
            ) : null}

            <Button
              title={isReconnecting ? 'Reconnecting...' : 'Reconnect to Sync Service'}
              variant="glassPrimary"
              onPress={handleReconnect}
              disabled={isReconnecting || isSyncing}
              loading={isReconnecting}
              testID="qa.screen.auth-screens-editprofilescreen.action.7"
            />

            <Button
              title={isSyncing ? 'Syncing...' : 'Force Sync All Data'}
              variant="glassSecondary"
              onPress={handleForceSync}
              disabled={isSyncing || isReconnecting}
              loading={isSyncing}
              testID="qa.screen.auth-screens-editprofilescreen.action.8"
            />

            <Button
              title={isDebugging ? 'Checking...' : 'Debug Local Database'}
              variant="ghost"
              onPress={handleDebugDatabase}
              disabled={isDebugging}
              loading={isDebugging}
              testID="qa.screen.auth-screens-editprofilescreen.action.9"
            />

            {debugResult ? (
              <Box p={spacing[3]} rounded="lg" bg={withOpacity(theme.colors.accent.cyan, 0.12)}>
                <Text variant="code" size="xs">
                  {debugResult}
                </Text>
              </Box>
            ) : null}
          </VStack>
        </Card>

        <Card padding="lg">
          <VStack spacing={spacing[3]}>
            <Text variant="h3" color={theme.colors.semantic.error}>
              {t('auth.profile.dangerZone')}
            </Text>
            <Text variant="body" color={theme.colors.text.secondary}>
              {t('auth.profile.deleteAccountDescription')}
            </Text>
            <Button
              title={t('auth.profile.deleteAccount')}
              variant="glassSecondary"
              onPress={handleDeleteAccount}
              borderColor={theme.colors.semantic.error}
              testID="qa.screen.auth-screens-editprofilescreen.action.10"
            />
          </VStack>
        </Card>

        <Button
          title={t('common.cancel')}
          variant="ghost"
          onPress={() => navigation.goBack()}
          disabled={isLoading}
        />
      </VStack>
    </Screen>
  );
}
