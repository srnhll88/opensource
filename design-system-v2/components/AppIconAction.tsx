import React from 'react';

import { IconButton } from './IconButton';
import type { IconButtonProps } from './IconButton';

export interface AppIconActionProps extends Omit<IconButtonProps, 'accessibilityLabel'> {
  accessibilityLabel: string;
}

export function AppIconAction({
  accessibilityRole = 'button',
  variant = 'minimal',
  size = 'sm',
  accessibilityLabel,
  ...props
}: AppIconActionProps) {
  return (
    <IconButton
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      variant={variant}
      size={size}
      {...props}
    />
  );
}

export default AppIconAction;
