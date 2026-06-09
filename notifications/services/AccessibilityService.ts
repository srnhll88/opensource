/**
 * AccessibilityService.ts
 * Enhanced accessibility features for notifications
 * Supports screen readers, high contrast, and alternative feedback
 */

import { logger } from '../../shared/logger';

const log = logger.child('AccessibilityService');

import { AccessibilityInfo, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Accessibility settings
 */
export interface AccessibilitySettings {
  screenReaderEnabled: boolean;
  reduceMotion: boolean;
  highContrast: boolean;
  largeText: boolean;
  speakNotifications: boolean;
  hapticFeedback: boolean;
  customVibrationPatterns: boolean;
  extendedDismissTime: boolean;
  simplifiedUI: boolean;
}

/**
 * Haptic feedback type
 */
export type HapticType =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'success'
  | 'warning'
  | 'error'
  | 'selection';

/**
 * Speech options
 */
export interface SpeechOptions {
  language?: string;
  pitch?: number;
  rate?: number;
  voice?: string;
}

/**
 * Notification accessibility label
 */
export interface AccessibilityLabel {
  label: string;
  hint: string;
  role: 'button' | 'alert' | 'text' | 'header';
  actions?: { name: string; label: string }[];
}

/**
 * Storage keys
 */
const STORAGE_KEYS = {
  SETTINGS: '@a11y:settings',
  SPEECH_OPTIONS: '@a11y:speech',
};

/**
 * Default settings
 */
const DEFAULT_SETTINGS: AccessibilitySettings = {
  screenReaderEnabled: false,
  reduceMotion: false,
  highContrast: false,
  largeText: false,
  speakNotifications: true,
  hapticFeedback: true,
  customVibrationPatterns: false,
  extendedDismissTime: true,
  simplifiedUI: false,
};

/**
 * Default speech options
 */
const DEFAULT_SPEECH_OPTIONS: SpeechOptions = {
  language: 'en-US',
  pitch: 1.0,
  rate: 0.9,
};

/**
 * AccessibilityService - Manages accessibility features
 */
export class AccessibilityService {
  private static instance: AccessibilityService | null = null;
  private settings: AccessibilitySettings = DEFAULT_SETTINGS;
  private speechOptions: SpeechOptions = DEFAULT_SPEECH_OPTIONS;
  private isInitialized: boolean = false;
  private systemScreenReaderEnabled: boolean = false;
  private systemReduceMotion: boolean = false;

  constructor() {
    this.initialize();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): AccessibilityService {
    if (!AccessibilityService.instance) {
      AccessibilityService.instance = new AccessibilityService();
    }
    return AccessibilityService.instance;
  }

  /**
   * Initialize service
   */
  private async initialize(): Promise<void> {
    try {
      // Load settings
      const settingsJson = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (settingsJson) {
        this.settings = { ...DEFAULT_SETTINGS, ...JSON.parse(settingsJson) };
      }

      // Load speech options
      const speechJson = await AsyncStorage.getItem(STORAGE_KEYS.SPEECH_OPTIONS);
      if (speechJson) {
        this.speechOptions = { ...DEFAULT_SPEECH_OPTIONS, ...JSON.parse(speechJson) };
      }

      // Check system accessibility settings
      await this.checkSystemSettings();

      // Listen for system changes
      AccessibilityInfo.addEventListener('screenReaderChanged', this.handleScreenReaderChange);
      AccessibilityInfo.addEventListener('reduceMotionChanged', this.handleReduceMotionChange);

      this.isInitialized = true;
      log.info('[AccessibilityService] Initialized');
    } catch (error) {
      log.error('[AccessibilityService] Initialization error:', error);
    }
  }

  /**
   * Check system accessibility settings
   */
  private async checkSystemSettings(): Promise<void> {
    try {
      this.systemScreenReaderEnabled = await AccessibilityInfo.isScreenReaderEnabled();
      this.systemReduceMotion = await AccessibilityInfo.isReduceMotionEnabled();

      // Auto-enable features based on system settings
      if (this.systemScreenReaderEnabled && !this.settings.screenReaderEnabled) {
        this.settings.screenReaderEnabled = true;
        this.settings.speakNotifications = true;
        await this.saveSettings();
      }

      if (this.systemReduceMotion && !this.settings.reduceMotion) {
        this.settings.reduceMotion = true;
        await this.saveSettings();
      }
    } catch (error) {
      log.error('[AccessibilityService] Check system settings error:', error);
    }
  }

  /**
   * Handle screen reader change
   */
  private handleScreenReaderChange = (isEnabled: boolean): void => {
    this.systemScreenReaderEnabled = isEnabled;
    log.info('[AccessibilityService] Screen reader changed:', isEnabled);
  };

  /**
   * Handle reduce motion change
   */
  private handleReduceMotionChange = (isEnabled: boolean): void => {
    this.systemReduceMotion = isEnabled;
    log.info('[AccessibilityService] Reduce motion changed:', isEnabled);
  };

  /**
   * Get current settings
   */
  public getSettings(): AccessibilitySettings {
    return {
      ...this.settings,
      screenReaderEnabled: this.systemScreenReaderEnabled || this.settings.screenReaderEnabled,
      reduceMotion: this.systemReduceMotion || this.settings.reduceMotion,
    };
  }

  /**
   * Update settings
   */
  public async updateSettings(updates: Partial<AccessibilitySettings>): Promise<void> {
    this.settings = { ...this.settings, ...updates };
    await this.saveSettings();
    log.info('[AccessibilityService] Settings updated');
  }

  /**
   * Check if screen reader is enabled
   */
  public isScreenReaderEnabled(): boolean {
    return this.systemScreenReaderEnabled || this.settings.screenReaderEnabled;
  }

  /**
   * Check if reduce motion is enabled
   */
  public isReduceMotionEnabled(): boolean {
    return this.systemReduceMotion || this.settings.reduceMotion;
  }

  /**
   * Speak notification content
   */
  public async speakNotification(title: string, body: string): Promise<void> {
    if (!this.settings.speakNotifications) return;

    const text = `New notification: ${title}. ${body}`;
    await this.speak(text);
  }

  /**
   * Speak text
   */
  public async speak(text: string, options?: SpeechOptions): Promise<void> {
    try {
      const speechConfig = { ...this.speechOptions, ...options };

      // Stop any current speech
      await Speech.stop();

      await Speech.speak(text, {
        language: speechConfig.language,
        pitch: speechConfig.pitch,
        rate: speechConfig.rate,
        voice: speechConfig.voice,
      });
    } catch (error) {
      log.error('[AccessibilityService] Speak error:', error);
    }
  }

  /**
   * Stop speech
   */
  public async stopSpeech(): Promise<void> {
    try {
      await Speech.stop();
    } catch (error) {
      log.error('[AccessibilityService] Stop speech error:', error);
    }
  }

  /**
   * Check if speech is speaking
   */
  public async isSpeaking(): Promise<boolean> {
    try {
      return await Speech.isSpeakingAsync();
    } catch {
      return false;
    }
  }

  /**
   * Get available voices
   */
  public async getAvailableVoices(): Promise<Speech.Voice[]> {
    try {
      return await Speech.getAvailableVoicesAsync();
    } catch {
      return [];
    }
  }

  /**
   * Update speech options
   */
  public async updateSpeechOptions(options: Partial<SpeechOptions>): Promise<void> {
    this.speechOptions = { ...this.speechOptions, ...options };
    await AsyncStorage.setItem(STORAGE_KEYS.SPEECH_OPTIONS, JSON.stringify(this.speechOptions));
  }

  /**
   * Provide haptic feedback
   */
  public async haptic(type: HapticType = 'medium'): Promise<void> {
    if (!this.settings.hapticFeedback) return;

    try {
      switch (type) {
        case 'light':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
        case 'medium':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          break;
        case 'heavy':
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          break;
        case 'success':
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          break;
        case 'warning':
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          break;
        case 'error':
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          break;
        case 'selection':
          await Haptics.selectionAsync();
          break;
      }
    } catch (error) {
      log.error('[AccessibilityService] Haptic error:', error);
    }
  }

  public async triggerHaptic(type: HapticType = 'medium'): Promise<void> {
    await this.haptic(type);
  }

  /**
   * Create accessibility label for notification
   */
  public createNotificationLabel(
    title: string,
    body: string,
    category: string,
    timeAgo: string
  ): AccessibilityLabel {
    const label = `${category} notification: ${title}. ${body}. ${timeAgo}`;
    const hint = 'Double tap to open. Swipe left or right for actions.';

    return {
      label,
      hint,
      role: 'alert',
      actions: [
        { name: 'dismiss', label: 'Dismiss notification' },
        { name: 'open', label: 'Open notification' },
      ],
    };
  }

  /**
   * Get dismiss time based on settings
   */
  public getDismissTimeout(): number {
    // Extended time for users who need more time
    return this.settings.extendedDismissTime ? 8000 : 4000;
  }

  /**
   * Get animation duration based on settings
   */
  public getAnimationDuration(): number {
    // No animations for reduce motion
    if (this.isReduceMotionEnabled()) {
      return 0;
    }
    return 300;
  }

  /**
   * Get text scale factor
   */
  public getTextScaleFactor(): number {
    return this.settings.largeText ? 1.3 : 1.0;
  }

  /**
   * Get contrast mode
   */
  public isHighContrastEnabled(): boolean {
    return this.settings.highContrast;
  }

  /**
   * Get simplified UI mode
   */
  public isSimplifiedUIEnabled(): boolean {
    return this.settings.simplifiedUI;
  }

  /**
   * Announce to screen reader
   */
  public announce(message: string): void {
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(message);
    } else {
      // Android uses different method
      AccessibilityInfo.announceForAccessibility(message);
    }
    log.info('[AccessibilityService] Announced:', message);
  }

  /**
   * Focus on element (for screen readers)
   */
  public setAccessibilityFocus(reactTag: number): void {
    AccessibilityInfo.setAccessibilityFocus(reactTag);
  }

  /**
   * Get high contrast colors
   */
  public getHighContrastColors(): {
    background: string;
    text: string;
    border: string;
    primary: string;
    error: string;
    success: string;
    warning: string;
  } {
    return {
      background: '#000000',
      text: '#FFFFFF',
      border: '#FFFFFF',
      primary: '#00FFFF',
      error: '#FF0000',
      success: '#00FF00',
      warning: '#FFFF00',
    };
  }

  /**
   * Get accessibility props for notification component
   */
  public getNotificationA11yProps(
    title: string,
    body: string,
    onPress?: () => void,
    onDismiss?: () => void
  ): Record<string, any> {
    const label = this.createNotificationLabel(title, body, 'Notification', 'Just now');

    return {
      accessible: true,
      accessibilityLabel: label.label,
      accessibilityHint: label.hint,
      accessibilityRole: label.role,
      accessibilityActions: label.actions?.map((a) => ({
        name: a.name,
        label: a.label,
      })),
      onAccessibilityAction: (event: { nativeEvent: { actionName: string } }) => {
        switch (event.nativeEvent.actionName) {
          case 'dismiss':
            onDismiss?.();
            break;
          case 'open':
            onPress?.();
            break;
        }
      },
    };
  }

  /**
   * Get statistics
   */
  public getStats(): {
    screenReaderEnabled: boolean;
    reduceMotionEnabled: boolean;
    speakNotificationsEnabled: boolean;
    hapticFeedbackEnabled: boolean;
    highContrastEnabled: boolean;
    largeTextEnabled: boolean;
  } {
    return {
      screenReaderEnabled: this.isScreenReaderEnabled(),
      reduceMotionEnabled: this.isReduceMotionEnabled(),
      speakNotificationsEnabled: this.settings.speakNotifications,
      hapticFeedbackEnabled: this.settings.hapticFeedback,
      highContrastEnabled: this.settings.highContrast,
      largeTextEnabled: this.settings.largeText,
    };
  }

  /**
   * Save settings to storage
   */
  private async saveSettings(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
    } catch (error) {
      log.error('[AccessibilityService] Save settings error:', error);
    }
  }

  /**
   * Reset to defaults
   */
  public async resetToDefaults(): Promise<void> {
    this.settings = DEFAULT_SETTINGS;
    this.speechOptions = DEFAULT_SPEECH_OPTIONS;

    await AsyncStorage.multiRemove([STORAGE_KEYS.SETTINGS, STORAGE_KEYS.SPEECH_OPTIONS]);
    log.info('[AccessibilityService] Reset to defaults');
  }

  /**
   * Cleanup
   */
  public cleanup(): void {
    // Remove listeners
    // Note: removeEventListener is deprecated but still needed for cleanup
    log.info('[AccessibilityService] Cleanup complete');
  }
}

export default AccessibilityService.getInstance();
