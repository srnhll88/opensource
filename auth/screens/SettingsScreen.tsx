/**
 * Settings Screen
 */
import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTranslation } from '../../localization';
import { useSupabaseAuth } from '../../auth';
import { alert } from '../../design-system-v2/utils/alert';
import { Screen } from '../../design-system-v2/components/screen';
import { VStack } from '../../design-system-v2/components/Stack';
import { Card } from '../../design-system-v2/components/Card';
import { Text } from '../../design-system-v2/components/Text';
import { Button } from '../../design-system-v2/components/Button';
import { Avatar } from '../../design-system-v2/components/Avatar';
import { useTheme } from '../../design-system-v2/theme';
import { DevToolsDashboard } from '../../design-system-v2/components';

import type { MainStackParamList } from '../navigation/MainNavigator';

type NavigationProp = NativeStackNavigationProp<MainStackParamList>;

export function SettingsScreen() {
  const { t } = useTranslation({ ns: 'common' });
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { user, signOut } = useSupabaseAuth();
  const [isDevToolsVisible, setIsDevToolsVisible] = useState(false);

  const displayName =
    (user?.user_metadata?.display_name as string | undefined) ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    '';

  const handleLogout = () => {
    alert({
      title: t('auth.logout.title', { defaultValue: 'Logout' }),
      message: t('auth.logout.message', { defaultValue: 'Are you sure you want to logout?' }),
      buttons: [
        { text: t('common.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
        {
          text: t('auth.logout.confirm', { defaultValue: 'Logout' }),
          style: 'destructive',
          onPress: async () => {
            await signOut();
          },
        },
      ],
    });
  };

  return (
    <Screen
      preset="default"
      navigationChrome="push"
      headerTitle={t('tabs.settings', { defaultValue: 'Settings' })}
      testID="auth-settings-screen"
    >
      <VStack spacing={4} p={4}>
        <Card variant="surface" padding="lg">
          <VStack spacing={3}>
            <Text variant="h4" weight="semibold">
              {t('settings.account', { defaultValue: 'Account' })}
            </Text>
            <VStack spacing={2} align="center">
              <Avatar
                size="lg"
                name={displayName}
                accessibilityLabel={`${displayName} profile avatar`}
              />
              <Text variant="body" weight="semibold">
                {displayName}
              </Text>
              <Text variant="caption" color={theme.colors.text.secondary}>
                {user?.email}
              </Text>
            </VStack>
            <Button variant="ghost" onPress={() => navigation.navigate('EditProfile')} fullWidth>
              {t('settings.editProfile', { defaultValue: 'Edit Profile' })}
            </Button>
            <Button variant="ghost" onPress={() => navigation.navigate('ChangePassword')} fullWidth>
              {t('settings.changePassword', { defaultValue: 'Change Password' })}
            </Button>
          </VStack>
        </Card>

        <Card variant="surface" padding="lg">
          <VStack spacing={3}>
            <Text variant="h4" weight="semibold">
              {t('settings.appearance', { defaultValue: 'Appearance' })}
            </Text>
            <Button
              variant="ghost"
              onPress={() => navigation.navigate('ColorPalettePicker')}
              fullWidth
            >
              {t('settings.colorPalettes', { defaultValue: 'Color Palettes' })}
            </Button>
          </VStack>
        </Card>

        {__DEV__ && (
          <Card variant="surface" padding="lg">
            <VStack spacing={3}>
              <Text variant="h4" weight="semibold">
                ⚙️ Developer Options
              </Text>
              <Button
                variant="ghost"
                onPress={() => setIsDevToolsVisible(true)}
                fullWidth
                testID="devtools.open"
              >
                Open DevTools Console
              </Button>
            </VStack>
          </Card>
        )}

        <Button
          variant="glassSecondary"
          onPress={handleLogout}
          fullWidth
          testID="qa.screen.auth-screens-settingsscreen.action.5"
        >
          <Text color={theme.colors.semantic.error}>
            {t('auth.logout.title', { defaultValue: 'Logout' })}
          </Text>
        </Button>

        <DevToolsDashboard
          visible={isDevToolsVisible}
          onClose={() => setIsDevToolsVisible(false)}
        />
      </VStack>
    </Screen>
  );
}
