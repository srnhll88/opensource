/**
 * Design System V2 - Alert Utility
 *
 * Native alert helpers with consistent haptic behavior.
 */

import { Alert as RNAlert, Platform } from 'react-native';
import { haptics } from './haptics';

export interface AlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void | Promise<void>;
}

export type AlertType = 'success' | 'warning' | 'error' | 'info' | 'default';

export interface AlertOptions {
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  showCancel?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
  type?: AlertType;
  buttons?: AlertButton[];
  haptic?: boolean;
  icon?: string;
}

export interface ConfirmOptions {
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
  haptic?: boolean;
}

export interface PromptOptions {
  placeholder?: string;
  defaultValue?: string;
  cancelText?: string;
  confirmText?: string;
  haptic?: boolean;
  secureTextEntry?: boolean;
}

const DEFAULT_TITLES: Record<AlertType, string> = {
  success: 'Success',
  warning: 'Warning',
  error: 'Error',
  info: 'Info',
  default: '',
};

function triggerAlertHaptic(type: AlertType, destructive: boolean): void {
  if (destructive) {
    haptics.warning();
    return;
  }

  switch (type) {
    case 'success':
      haptics.success();
      break;
    case 'warning':
      haptics.warning();
      break;
    case 'error':
      haptics.error();
      break;
    case 'info':
    case 'default':
      haptics.light();
      break;
  }
}

function buildTitle(title: string | undefined, type: AlertType, icon?: string): string {
  const resolvedTitle = title || DEFAULT_TITLES[type];
  return icon ? `${icon} ${resolvedTitle}`.trim() : resolvedTitle;
}

function presentAlert(title: string, message: string, buttons: AlertButton[]): void {
  RNAlert.alert(title, message, buttons);
}

function showAlert(options: AlertOptions): void {
  const {
    title,
    message = '',
    buttons,
    confirmText = 'OK',
    cancelText = 'Cancel',
    showCancel = false,
    onConfirm,
    onCancel,
    destructive = false,
    type = 'default',
    haptic: shouldHaptic = true,
    icon,
  } = options;

  if (shouldHaptic) {
    triggerAlertHaptic(type, destructive);
  }

  if (buttons?.length) {
    presentAlert(buildTitle(title, type, icon), message, buttons);
    return;
  }

  const alertButtons: AlertButton[] = [];

  if (showCancel) {
    alertButtons.push({
      text: cancelText,
      style: 'cancel',
      onPress: onCancel,
    });
  }

  alertButtons.push({
    text: confirmText,
    style: destructive ? 'destructive' : 'default',
    onPress: onConfirm,
  });

  presentAlert(buildTitle(title, type, icon), message, alertButtons);
}

export const alert = Object.assign(showAlert, {
  show(optionsOrTitle: AlertOptions | string, message?: string, haptic = true): void {
    if (typeof optionsOrTitle === 'string') {
      showAlert({
        title: optionsOrTitle,
        message,
        haptic,
      });
      return;
    }

    showAlert(optionsOrTitle);
  },

  success(message: string, title?: string, haptic = true): void {
    showAlert({
      title,
      message,
      type: 'success',
      haptic,
    });
  },

  warning(message: string, title?: string, haptic = true): void {
    showAlert({
      title,
      message,
      type: 'warning',
      haptic,
    });
  },

  error(
    messageOrOptions: string | { title?: string; message?: string; haptic?: boolean },
    title?: string,
    haptic = true
  ): void {
    if (typeof messageOrOptions === 'object') {
      showAlert({
        title: messageOrOptions.title,
        message: messageOrOptions.message,
        type: 'error',
        haptic: messageOrOptions.haptic,
      });
      return;
    }

    showAlert({
      title,
      message: messageOrOptions,
      type: 'error',
      haptic,
    });
  },

  info(message: string, title?: string, haptic = true): void {
    showAlert({
      title,
      message,
      type: 'info',
      haptic,
    });
  },

  confirm(
    titleOrMessageOrOptions: string | ConfirmOptions,
    messageOrOnConfirm?: string | (() => void),
    confirmTextOrTitle?: string,
    cancelText?: string
  ): Promise<boolean> | void {
    if (typeof titleOrMessageOrOptions === 'object') {
      const {
        title = 'Confirm',
        message = '',
        confirmLabel = 'OK',
        cancelLabel = 'Cancel',
        destructive = false,
        onConfirm,
        onCancel,
        haptic: shouldHaptic = true,
      } = titleOrMessageOrOptions;

      if (shouldHaptic) {
        destructive ? haptics.warning() : haptics.medium();
      }

      presentAlert(title, message, [
        { text: cancelLabel, style: 'cancel', onPress: onCancel },
        {
          text: confirmLabel,
          style: destructive ? 'destructive' : 'default',
          onPress: onConfirm,
        },
      ]);
      return;
    }

    if (typeof messageOrOnConfirm === 'function') {
      haptics.medium();
      presentAlert(confirmTextOrTitle || 'Confirm', titleOrMessageOrOptions, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'OK', style: 'default', onPress: messageOrOnConfirm },
      ]);
      return;
    }

    haptics.medium();
    return new Promise((resolve) => {
      presentAlert(titleOrMessageOrOptions, messageOrOnConfirm || '', [
        {
          text: cancelText || 'Cancel',
          style: 'cancel',
          onPress: () => resolve(false),
        },
        {
          text: confirmTextOrTitle || 'OK',
          style: 'default',
          onPress: () => resolve(true),
        },
      ]);
    });
  },

  prompt(
    title: string,
    message: string,
    onSubmit: (value: string) => void,
    options?: PromptOptions
  ): void {
    const {
      defaultValue = '',
      cancelText = 'Cancel',
      confirmText = 'OK',
      haptic: shouldHaptic = true,
      secureTextEntry = false,
    } = options || {};

    if (shouldHaptic) {
      haptics.light();
    }

    if (Platform.OS === 'ios') {
      RNAlert.prompt(
        title,
        message,
        [
          { text: cancelText, style: 'cancel' },
          { text: confirmText, onPress: (value) => onSubmit(value ?? defaultValue) },
        ],
        secureTextEntry ? 'secure-text' : 'plain-text',
        defaultValue,
        'default'
      );
      return;
    }

    presentAlert(title, message, [
      { text: cancelText, style: 'cancel' },
      { text: confirmText, onPress: () => onSubmit(defaultValue) },
    ]);
  },

  confirmDelete(
    message: string,
    onConfirm: () => void,
    options?: { title?: string; confirmLabel?: string; cancelLabel?: string; haptic?: boolean }
  ): void {
    const {
      title = 'Delete',
      confirmLabel = 'Delete',
      cancelLabel = 'Cancel',
      haptic: shouldHaptic = true,
    } = options || {};

    if (shouldHaptic) {
      haptics.warning();
    }

    presentAlert(title, message, [
      { text: cancelLabel, style: 'cancel' },
      { text: confirmLabel, style: 'destructive', onPress: onConfirm },
    ]);
  },

  confirmDiscard(
    onConfirm: () => void,
    options?: { title?: string; message?: string; haptic?: boolean }
  ): void {
    const {
      title = 'Discard Changes?',
      message = 'You have unsaved changes that will be lost.',
      haptic: shouldHaptic = true,
    } = options || {};

    if (shouldHaptic) {
      haptics.warning();
    }

    presentAlert(title, message, [
      { text: 'Keep Editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: onConfirm },
    ]);
  },

  confirmSignOut(
    onConfirm: () => void,
    options?: { title?: string; message?: string; haptic?: boolean }
  ): void {
    const {
      title = 'Sign Out?',
      message = 'Are you sure you want to sign out?',
      haptic: shouldHaptic = true,
    } = options || {};

    if (shouldHaptic) {
      haptics.medium();
    }

    presentAlert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: onConfirm },
    ]);
  },

  confirmContinue(
    message: string,
    onConfirm: () => void,
    options?: { title?: string; confirmLabel?: string; haptic?: boolean }
  ): void {
    const {
      title = 'Continue?',
      confirmLabel = 'Continue',
      haptic: shouldHaptic = true,
    } = options || {};

    if (shouldHaptic) {
      haptics.medium();
    }

    presentAlert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: confirmLabel, style: 'default', onPress: onConfirm },
    ]);
  },

  networkError(options?: { message?: string; title?: string; haptic?: boolean }): void {
    const {
      title = 'Network Error',
      message = 'Please check your internet connection and try again.',
      haptic: shouldHaptic = true,
    } = options || {};

    showAlert({
      title,
      message,
      type: 'error',
      haptic: shouldHaptic,
    });
  },

  permissionDenied(
    permission: string,
    options?: { message?: string; openSettings?: () => void; haptic?: boolean }
  ): void {
    const {
      message = `This app needs ${permission} permission to continue. Please enable it in Settings.`,
      openSettings,
      haptic: shouldHaptic = true,
    } = options || {};

    if (shouldHaptic) {
      haptics.warning();
    }

    const buttons: AlertButton[] = [{ text: 'OK', style: 'default' }];

    if (openSettings) {
      buttons.push({
        text: 'Open Settings',
        style: 'default',
        onPress: openSettings,
      });
    }

    presentAlert('Permission Required', message, buttons);
  },

  comingSoon(feature?: string, haptic = true): void {
    showAlert({
      title: 'Coming Soon',
      message: feature ? `${feature} is coming soon!` : 'This feature is coming soon!',
      type: 'info',
      haptic,
    });
  },

  maintenance(options?: { message?: string; haptic?: boolean }): void {
    const {
      message = 'The app is currently undergoing maintenance. Please try again later.',
      haptic: shouldHaptic = true,
    } = options || {};

    showAlert({
      title: 'Maintenance',
      message,
      type: 'warning',
      haptic: shouldHaptic,
    });
  },
});

export default alert;
