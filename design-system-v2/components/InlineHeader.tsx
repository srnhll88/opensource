/**
 * Design System V2 - InlineHeader (Compatibility Wrapper)
 *
 * @deprecated Prefer `InlineHeader` from `design-system-v2/components/screen`
 * for all new screens to keep header behavior centralized.
 */

import { logger } from '../../shared/logger';

const log = logger.child('InlineHeader');

import React, { useEffect } from 'react';
import { InlineHeader as ScreenInlineHeader } from './screen/InlineHeader';
import type { InlineHeaderProps as ScreenInlineHeaderProps } from './screen/InlineHeader';

let hasWarnedInlineHeaderDeprecation = false;

export interface InlineHeaderProps {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  showBack?: boolean;
  onBack?: () => void;
  backIcon?: string;
  titleAlign?: 'left' | 'center';
  leftContent?: React.ReactNode;
  style?: ScreenInlineHeaderProps['style'];
  testID?: string;
  onPress?: () => void;
}

export const InlineHeader: React.FC<InlineHeaderProps> = ({
  title,
  subtitle,
  actions,
  showBack,
  onBack,
  backIcon = 'arrow-left',
  titleAlign = 'left',
  leftContent,
  style,
  testID,
  onPress,
}) => {
  useEffect(() => {
    if (__DEV__ && !hasWarnedInlineHeaderDeprecation) {
      hasWarnedInlineHeaderDeprecation = true;
      // eslint-disable-next-line no-console
      log.warn(
        '[design-system-v2] InlineHeader from components/InlineHeader is deprecated. Use components/screen/InlineHeader.'
      );
    }
  }, []);

  return (
    <ScreenInlineHeader
      title={title}
      subtitle={subtitle}
      showBack={showBack}
      onBack={onBack}
      backIcon={backIcon}
      leftContent={leftContent}
      rightContent={actions}
      titleAlign={titleAlign}
      style={style}
      testID={testID}
      onPress={onPress}
    />
  );
};

export default InlineHeader;
