import { Platform, type ScrollViewProps } from 'react-native';

import { spacing } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

export const overlayZIndex = {
  backdrop: 9998,
  surface: 9999,
  modal: 10000,
} as const;

export const overlayModalProps = {
  transparent: true,
  statusBarTranslucent: true,
  presentationStyle: 'overFullScreen',
} as const;

export const overlayScrollProps: Pick<
  ScrollViewProps,
  'keyboardShouldPersistTaps' | 'keyboardDismissMode' | 'showsVerticalScrollIndicator'
> = {
  keyboardShouldPersistTaps: 'handled',
  keyboardDismissMode: Platform.OS === 'ios' ? 'interactive' : 'on-drag',
  showsVerticalScrollIndicator: false,
};

export const getOverlayBackdropColor = (overlayColor: string, opacity = 1) =>
  opacity >= 1 ? overlayColor : withOpacity(overlayColor, opacity);

export const resolveOverlayPanelWidth = ({
  width,
  screenWidth,
  insetLeft,
  insetRight,
  minWidth = 280,
  horizontalGutter = spacing[8],
}: {
  width: number | string;
  screenWidth: number;
  insetLeft: number;
  insetRight: number;
  minWidth?: number;
  horizontalGutter?: number;
}) => {
  const parsedWidth =
    typeof width === 'string' && width.includes('%')
      ? (parseFloat(width) / 100) * screenWidth
      : Number(width);
  const requestedWidth = Number.isFinite(parsedWidth) ? parsedWidth : screenWidth * 0.8;
  const maxWidth = Math.max(minWidth, screenWidth - horizontalGutter - insetLeft - insetRight);

  return Math.min(Math.max(minWidth, requestedWidth), maxWidth);
};
