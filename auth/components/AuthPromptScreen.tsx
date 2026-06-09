import React from 'react';

import { Box } from '../../design-system-v2/components/Box';
import { Card } from '../../design-system-v2/components/Card';
import { Icon, type IconName } from '../../design-system-v2/components/Icon';
import { Screen, type ScreenProps } from '../../design-system-v2/components/screen';
import { VStack } from '../../design-system-v2/components/Stack';
import { Text } from '../../design-system-v2/components/Text';
import { useTheme } from '../../design-system-v2/theme';
import { borderRadius, semanticSpacing, spacing } from '../../design-system-v2/tokens';
import { withOpacity } from '../../design-system-v2/utils/colorUtils';

type AuthNoticeTone = 'error' | 'info' | 'success' | 'warning';

interface AuthPromptScreenProps {
  testID: string;
  title: string;
  subtitle: string;
  icon: IconName;
  children: React.ReactNode;
  footer?: React.ReactNode;
  headerTitle?: string;
  noHeader?: boolean;
  keyboard?: boolean;
  screenPreset?: ScreenProps['preset'];
}

interface AuthNoticeProps {
  tone: AuthNoticeTone;
  message: string;
  icon?: IconName;
}

function getNoticeStyles(
  tone: AuthNoticeTone,
  colors: ReturnType<typeof useTheme>['theme']['colors']
) {
  switch (tone) {
    case 'error':
      return {
        accent: colors.semantic.error,
        background: withOpacity(colors.semantic.error, 0.08),
        icon: 'alert-circle' as IconName,
      };
    case 'success':
      return {
        accent: colors.semantic.success,
        background: withOpacity(colors.semantic.success, 0.08),
        icon: 'check-circle' as IconName,
      };
    case 'warning':
      return {
        accent: colors.semantic.warning,
        background: withOpacity(colors.semantic.warning, 0.08),
        icon: 'alert-triangle' as IconName,
      };
    case 'info':
    default:
      return {
        accent: colors.semantic.info,
        background: withOpacity(colors.semantic.info, 0.08),
        icon: 'info' as IconName,
      };
  }
}

export function AuthNotice({ tone, message, icon }: AuthNoticeProps) {
  const { theme } = useTheme();
  const notice = getNoticeStyles(tone, theme.colors);

  return (
    <Box
      flexDirection="row"
      alignItems="center"
      gap={spacing[3]}
      p={spacing[3]}
      rounded="lg"
      borderLeftWidth={4}
      borderLeftColor={notice.accent}
      bg={notice.background}
    >
      <Icon
        name={icon ?? notice.icon}
        size={18}
        color={notice.accent}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
      <Text variant="body" color={notice.accent} style={{ flex: 1 }}>
        {message}
      </Text>
    </Box>
  );
}

export function AuthPromptScreen({
  testID,
  title,
  subtitle,
  icon,
  children,
  footer,
  headerTitle,
  noHeader = false,
  keyboard = false,
  screenPreset = 'form',
}: AuthPromptScreenProps) {
  const { theme } = useTheme();

  return (
    <Screen
      preset={screenPreset}
      headerTitle={headerTitle}
      noHeader={noHeader}
      keyboard={keyboard}
      bg={theme.colors.background.primary}
      testID={testID}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: semanticSpacing.screenPaddingX,
        paddingVertical: spacing[8],
      }}
    >
      <VStack spacing={spacing[6]}>
        <VStack spacing={spacing[4]} align="center">
          <Box
            center
            w={spacing[20]}
            h={spacing[20]}
            rounded={borderRadius.full}
            bg={withOpacity(theme.colors.interactive.primary, theme.isDark ? 0.2 : 0.12)}
            borderWidth={1}
            borderColor={withOpacity(theme.colors.interactive.primary, 0.18)}
            shadow="md"
          >
            <Icon
              name={icon}
              size={36}
              color={theme.colors.interactive.primary}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            />
          </Box>

          <VStack spacing={spacing[2]} align="center">
            <Text variant="h1" align="center">
              {title}
            </Text>
            <Text variant="body" color={theme.colors.text.secondary} align="center">
              {subtitle}
            </Text>
          </VStack>
        </VStack>

        <Card variant="glass" padding="lg" layoutPreset="feature">
          {children}
        </Card>

        {footer ? <Box>{footer}</Box> : null}
      </VStack>
    </Screen>
  );
}
