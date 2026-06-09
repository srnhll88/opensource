import React from 'react';

import { Pressable } from './Pressable';
import type { PressableProps } from './Pressable';

export interface AppPressableProps extends PressableProps {
  accessibilityLabel: string;
}

export function AppPressable({
  accessibilityRole = 'button',
  animation = 'scale',
  haptic = true,
  ...props
}: AppPressableProps) {
  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      animation={animation}
      haptic={haptic}
      {...props}
    />
  );
}

export default AppPressable;
