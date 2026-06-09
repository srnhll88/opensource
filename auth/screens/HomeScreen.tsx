import React, { useMemo } from 'react';
import { Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTranslation, formatDate } from '../../localization';
import { useSupabaseAuth } from '../../auth';
import { Screen } from '../../design-system-v2/components/screen';
import { VStack, HStack } from '../../design-system-v2/components/Stack';
import { Text } from '../../design-system-v2/components/Text';
import { LiquidGlassCard } from '../../design-system-v2/components/LiquidGlassCard';
import { Icon } from '../../design-system-v2/components/Icon';
import { Button } from '../../design-system-v2/components/Button';
import { Avatar } from '../../design-system-v2/components/Avatar';
import { useTheme } from '../../design-system-v2/theme';
import { borderRadius, iconSize, spacing } from '../../design-system-v2/tokens';
import type { MainStackParamList } from '../navigation/MainNavigator';

type NavigationProp = NativeStackNavigationProp<MainStackParamList>;

function getGreetingKey(): string {
  const hour = new Date().getHours();
  if (hour < 6) return 'night';
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

export function HomeScreen() {
  const { t } = useTranslation({ ns: 'common' });
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { user } = useSupabaseAuth();

  const firstName =
    (user?.user_metadata?.full_name as string | undefined)?.split(' ')[0] ||
    user?.email?.split('@')[0] ||
    '';
  const displayName =
    (user?.user_metadata?.display_name as string | undefined) ||
    (user?.user_metadata?.full_name as string | undefined) ||
    firstName;
  const greetingKey = getGreetingKey();

  const greeting = useMemo(() => {
    return t(`home.greetings.${greetingKey}`, {
      name: firstName,
      defaultValue: firstName ? `Hello, ${firstName}` : 'Welcome',
    });
  }, [firstName, greetingKey, t]);

  return (
    <Screen
      preset="default"
      navigationChrome="tabRoot"
      noHeader
      hasBottomBar
      testID="qa.screen.auth-screens-homescreen.root"
    >
      <VStack spacing={5} p={4}>
        {/* Header Section */}
        <HStack justify="space-between" align="center">
          <VStack spacing={1} style={{ flex: 1 }}>
            <Text variant="caption" color={theme.colors.text.secondary}>
              {formatDate(new Date(), 'long')}
            </Text>
            <Text variant="h3" weight="bold" numberOfLines={1}>
              {greeting}
            </Text>
          </VStack>
          <Pressable
            onPress={() => navigation.navigate('EditProfile')}
            accessibilityRole="button"
            accessibilityLabel={t('me.editProfile', { defaultValue: 'Edit Profile' })}
            testID="qa.screen.auth-screens-homescreen.action.profile"
            style={{ borderRadius: borderRadius.full, overflow: 'hidden' }}
          >
            <Avatar
              size="md"
              name={displayName}
              accessibilityLabel={`${displayName} profile avatar`}
            />
          </Pressable>
        </HStack>

        {/* Welcome Panel */}
        <LiquidGlassCard
          padding="md"
          tone="panel"
          accentColor={theme.colors.interactive.primary}
          radius={borderRadius['3xl']}
          testID="qa.screen.auth-screens-homescreen.now-card"
        >
          <VStack spacing={3}>
            <VStack spacing={1}>
              <Text variant="caption" color={theme.colors.text.secondary}>
                TEMPLATE READY
              </Text>
              <Text variant="h4" weight="bold">
                Local-first mobile starter configured!
              </Text>
            </VStack>
            <Text variant="bodySmall" color={theme.colors.text.secondary}>
              Authentication, local SQLite, PowerSync sync rules, translation engine, and the
              LiquidGlass design system are all active and ready to build on.
            </Text>
            <HStack spacing={3}>
              <Button
                variant="glassPrimary"
                size="md"
                pill
                icon="settings"
                flex={1}
                onPress={() => navigation.navigate('EditProfile')}
                accessibilityLabel="Go to Settings"
              >
                Profile settings
              </Button>
            </HStack>
          </VStack>
        </LiquidGlassCard>

        {/* Sample Feature Link */}
        <VStack spacing={3}>
          <Text variant="bodySmall" weight="medium" color={theme.colors.text.tertiary}>
            Sample Feature Module
          </Text>
          <LiquidGlassCard
            padding="md"
            tone="tile"
            radius={borderRadius['2xl']}
            accentColor={theme.colors.accent.indigo}
            onPress={() => navigation.navigate('TaskList')}
            testID="qa.screen.auth-screens-homescreen.action.tasks"
          >
            <HStack spacing={3} align="center">
              <Icon name="check-square" size={iconSize.lg} color={theme.colors.accent.indigo} />
              <VStack spacing={1} style={{ flex: 1 }}>
                <Text variant="bodyMedium" weight="bold">
                  Tasks (Todo) Demo
                </Text>
                <Text variant="caption" color={theme.colors.text.secondary}>
                  Full offline-first CRUD example with PowerSync
                </Text>
              </VStack>
              <Icon name="chevron-right" size={iconSize.sm} color={theme.colors.text.tertiary} />
            </HStack>
          </LiquidGlassCard>
        </VStack>

        {/* Getting Started Guide */}
        <VStack spacing={3}>
          <Text variant="bodySmall" weight="medium" color={theme.colors.text.tertiary}>
            Quick Steps to Build
          </Text>

          <LiquidGlassCard
            padding="sm"
            tone="tile"
            radius={borderRadius['2xl']}
            accentColor={theme.colors.accent.blue}
          >
            <HStack spacing={3} align="center">
              <Icon name="code" size={iconSize.md} color={theme.colors.accent.blue} />
              <VStack spacing={0} style={{ flex: 1 }}>
                <Text variant="bodySmall" weight="semibold">
                  1. Scaffold features
                </Text>
                <Text variant="caption" color={theme.colors.text.secondary}>
                  Run node scripts/create-feature.js
                </Text>
              </VStack>
            </HStack>
          </LiquidGlassCard>

          <LiquidGlassCard
            padding="sm"
            tone="tile"
            radius={borderRadius['2xl']}
            accentColor={theme.colors.accent.emerald}
          >
            <HStack spacing={3} align="center">
              <Icon name="database" size={iconSize.md} color={theme.colors.accent.emerald} />
              <VStack spacing={0} style={{ flex: 1 }}>
                <Text variant="bodySmall" weight="semibold">
                  2. Setup veritabanı tables
                </Text>
                <Text variant="caption" color={theme.colors.text.secondary}>
                  Edit migration SQL, reset DB, register schemas
                </Text>
              </VStack>
            </HStack>
          </LiquidGlassCard>

          <LiquidGlassCard
            padding="sm"
            tone="tile"
            radius={borderRadius['2xl']}
            accentColor={theme.colors.accent.violet}
          >
            <HStack spacing={3} align="center">
              <Icon name="palette" size={iconSize.md} color={theme.colors.accent.violet} />
              <VStack spacing={0} style={{ flex: 1 }}>
                <Text variant="bodySmall" weight="semibold">
                  3. Design your interface
                </Text>
                <Text variant="caption" color={theme.colors.text.secondary}>
                  Build screens using 110+ design components
                </Text>
              </VStack>
            </HStack>
          </LiquidGlassCard>
        </VStack>
      </VStack>
    </Screen>
  );
}
