/**
 * Me Screen - Profile & Settings
 */
import React, { memo, useCallback, useMemo } from 'react';
import { Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTranslation } from '../../localization';
import { useSupabaseAuth } from '../../auth';
import { alert } from '../../design-system-v2/utils/alert';
import { Screen } from '../../design-system-v2/components/screen';
import { VStack, HStack } from '../../design-system-v2/components/Stack';
import { Card } from '../../design-system-v2/components/Card';
import { Text } from '../../design-system-v2/components/Text';
import { Icon } from '../../design-system-v2/components/Icon';
import { Avatar } from '../../design-system-v2/components/Avatar';
import { Button } from '../../design-system-v2/components/Button';
import { Divider } from '../../design-system-v2/components/Divider';
import { useTheme } from '../../design-system-v2/theme';
import { spacing, borderRadius } from '../../design-system-v2/tokens';
import { withOpacity } from '../../design-system-v2/utils/colorUtils';

import type { MainStackParamList } from '../navigation/MainNavigator';

const ENABLE_TEST_SURFACE_LAB = __DEV__;

type Nav = NativeStackNavigationProp<MainStackParamList>;

interface MenuItem {
  id: string;
  icon: string;
  title: string;
  description?: string;
  value?: string;
  color: string;
  onPress: () => void;
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

const MenuRow = memo(function MenuRow({ item }: { item: MenuItem }) {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={item.onPress}
      accessibilityRole="button"
      accessibilityLabel={item.title}
      testID={`qa.screen.auth-screens-morescreen.action.${item.id}`}
    >
      <HStack spacing={3} align="center" style={{ paddingVertical: spacing[2.5] }}>
        <VStack
          align="center"
          justify="center"
          style={{
            width: spacing[9],
            height: spacing[9],
            borderRadius: borderRadius.lg,
            backgroundColor: withOpacity(item.color, 0.1),
          }}
        >
          <Icon name={item.icon as any} size={18} color={item.color} />
        </VStack>
        <VStack spacing={0} style={{ flex: 1 }}>
          <Text
            variant="bodySmall"
            weight="semibold"
            color={theme.colors.text.primary}
            numberOfLines={1}
          >
            {item.title}
          </Text>
          {item.description ? (
            <Text variant="caption" color={theme.colors.text.secondary} numberOfLines={1}>
              {item.description}
            </Text>
          ) : null}
        </VStack>
        {item.value ? (
          <Text variant="caption" color={theme.colors.text.tertiary} numberOfLines={1}>
            {item.value}
          </Text>
        ) : null}
        <Icon name="chevron-right" size={16} color={theme.colors.text.tertiary} />
      </HStack>
    </Pressable>
  );
});

export function MoreScreen() {
  const navigation = useNavigation<Nav>();
  const { theme } = useTheme();
  const { t } = useTranslation({ ns: 'common' });
  const { user, signOut } = useSupabaseAuth();

  const displayName =
    (user?.user_metadata?.display_name as string | undefined) ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    '';
  const email = user?.email || '';

  const handleSignOut = useCallback(() => {
    alert({
      title: t('auth.logout.title', { defaultValue: 'Sign Out' }),
      message: t('auth.logout.message', { defaultValue: 'Are you sure you want to sign out?' }),
      buttons: [
        { text: t('common.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
        {
          text: t('auth.logout.confirm', { defaultValue: 'Sign Out' }),
          style: 'destructive',
          onPress: async () => {
            await signOut();
          },
        },
      ],
    });
  }, [t, signOut]);

  const sections: MenuSection[] = useMemo(
    () => [
      {
        title: t('me.settings', { defaultValue: 'Settings' }),
        items: [
          {
            id: 'appearance',
            icon: 'sun',
            title: t('me.appearance', { defaultValue: 'Appearance & Theme' }),
            description: t('me.appearanceDescription', {
              defaultValue: 'Adjust palette and visual mode.',
            }),
            color: theme.colors.accent.cyan,
            onPress: () => navigation.navigate('ColorPalettePicker'),
          },
        ],
      },
      {
        title: t('me.account', { defaultValue: 'Account' }),
        items: [
          {
            id: 'changePassword',
            icon: 'lock',
            title: t('me.changePassword', { defaultValue: 'Change Password' }),
            description: t('me.changePasswordDescription', {
              defaultValue: 'Update account credentials.',
            }),
            color: theme.colors.accent.rose,
            onPress: () => navigation.navigate('ChangePassword'),
          },
        ],
      },
      {
        title: t('me.support', { defaultValue: 'Support' }),
        items: [
          {
            id: 'about',
            icon: 'info',
            title: t('me.about', { defaultValue: 'About' }),
            description: t('me.aboutRowDescription', {
              defaultValue: 'Product and version information.',
            }),
            color: theme.colors.text.secondary,
            onPress: () =>
              alert.show({
                title: t('me.about', { defaultValue: 'About' }),
                message: t('me.aboutDescription', {
                  defaultValue:
                    'This template is a clean, local-first React Native starting block.',
                }),
              }),
          },
        ],
      },
    ],
    [navigation, t, theme.colors]
  );

  return (
    <Screen
      preset="default"
      navigationChrome="tabRoot"
      noHeader
      showBack={false}
      hasBottomBar
      testID="auth-more-screen"
    >
      <VStack spacing={4} p={4}>
        <Card variant="surface" padding="lg">
          <VStack spacing={3} align="center">
            <Avatar
              size="lg"
              name={displayName}
              accessibilityLabel={`${displayName} profile avatar`}
            />
            <VStack spacing={0} align="center">
              <Text variant="h3" weight="bold">
                {displayName}
              </Text>
              <Text variant="caption" color={theme.colors.text.secondary}>
                {email}
              </Text>
            </VStack>
            <Button
              variant="glassSecondary"
              size="sm"
              onPress={() => navigation.navigate('EditProfile')}
            >
              {t('me.editProfile', { defaultValue: 'Edit Profile' })}
            </Button>
          </VStack>
        </Card>

        {sections.map((section) => (
          <VStack key={section.title} spacing={2}>
            <Text variant="label" color={theme.colors.text.secondary}>
              {section.title}
            </Text>
            <Card variant="surface" padding="md">
              <VStack spacing={0}>
                {section.items.map((item, index) => (
                  <React.Fragment key={item.id}>
                    <MenuRow item={item} />
                    {index < section.items.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </VStack>
            </Card>
          </VStack>
        ))}

        <Button
          title={t('me.signOut', { defaultValue: 'Sign Out' })}
          variant="ghost"
          onPress={handleSignOut}
          testID="qa.screen.auth-screens-morescreen.action.signOut"
        />
      </VStack>
    </Screen>
  );
}
