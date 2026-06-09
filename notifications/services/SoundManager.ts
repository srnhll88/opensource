/**
 * SoundManager.ts
 * Manages notification sounds with custom sound support
 * Handles sound preferences per category
 */

// Uses system notification sounds via Expo Notifications API.
// No dependency on expo-av or expo-audio - sounds are handled at the OS level.
// Vibration patterns provide haptic feedback for different notification types.
import { logger } from '../../shared/logger';

const log = logger.child('SoundManager');

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, Vibration } from 'react-native';

/**
 * Sound configuration
 */
export interface SoundConfig {
  id: string;
  name: string;
  filename: string;
  category: 'default' | 'alert' | 'gentle' | 'urgent' | 'custom';
  duration: number; // seconds
  volume: number; // 0-1
}

/**
 * Category sound mapping
 */
export interface CategorySoundMapping {
  category: string;
  soundId: string;
  enabled: boolean;
  volume: number;
}

/**
 * Sound playback options
 */
export interface PlaybackOptions {
  volume?: number;
  loop?: boolean;
  vibrate?: boolean;
}

/**
 * Storage keys
 */
const STORAGE_KEYS = {
  MAPPINGS: '@sound:mappings',
  GLOBAL_VOLUME: '@sound:volume',
  MUTED: '@sound:muted',
  CUSTOM_SOUNDS: '@sound:custom',
};

/**
 * Built-in sounds
 */
const BUILT_IN_SOUNDS: SoundConfig[] = [
  {
    id: 'default',
    name: 'Default',
    filename: 'notification.wav',
    category: 'default',
    duration: 1,
    volume: 1,
  },
  {
    id: 'gentle',
    name: 'Gentle',
    filename: 'gentle.wav',
    category: 'gentle',
    duration: 1.5,
    volume: 0.7,
  },
  {
    id: 'chime',
    name: 'Chime',
    filename: 'chime.wav',
    category: 'default',
    duration: 1,
    volume: 0.8,
  },
  {
    id: 'alert',
    name: 'Alert',
    filename: 'alert.wav',
    category: 'alert',
    duration: 2,
    volume: 1,
  },
  {
    id: 'urgent',
    name: 'Urgent',
    filename: 'urgent.wav',
    category: 'urgent',
    duration: 3,
    volume: 1,
  },
  {
    id: 'success',
    name: 'Success',
    filename: 'success.wav',
    category: 'gentle',
    duration: 0.8,
    volume: 0.8,
  },
  {
    id: 'notification_soft',
    name: 'Soft Notification',
    filename: 'notification_soft.wav',
    category: 'gentle',
    duration: 1,
    volume: 0.6,
  },
  {
    id: 'pop',
    name: 'Pop',
    filename: 'pop.wav',
    category: 'default',
    duration: 0.3,
    volume: 0.9,
  },
  {
    id: 'ding',
    name: 'Ding',
    filename: 'ding.wav',
    category: 'default',
    duration: 0.5,
    volume: 0.8,
  },
  {
    id: 'silent',
    name: 'Silent',
    filename: '',
    category: 'default',
    duration: 0,
    volume: 0,
  },
];

/**
 * Default category mappings
 */
const DEFAULT_MAPPINGS: CategorySoundMapping[] = [
  { category: 'reminder', soundId: 'default', enabled: true, volume: 1 },
  { category: 'habit', soundId: 'gentle', enabled: true, volume: 0.8 },
  { category: 'task', soundId: 'chime', enabled: true, volume: 0.9 },
  { category: 'alert', soundId: 'alert', enabled: true, volume: 1 },
  { category: 'urgent', soundId: 'urgent', enabled: true, volume: 1 },
  { category: 'goal', soundId: 'success', enabled: true, volume: 0.8 },
  { category: 'system', soundId: 'pop', enabled: true, volume: 0.7 },
  { category: 'message', soundId: 'ding', enabled: true, volume: 0.9 },
];

/**
 * SoundManager - Manages notification sounds
 */
/**
 * Vibration patterns for different sound types
 */
const VIBRATION_PATTERNS: Record<string, number[]> = {
  default: [0, 100],
  gentle: [0, 50],
  chime: [0, 80],
  alert: [0, 200, 100, 200],
  urgent: [0, 300, 100, 300, 100, 300],
  success: [0, 50, 50, 50],
  notification_soft: [0, 40],
  pop: [0, 30],
  ding: [0, 60],
  silent: [],
};

export class SoundManager {
  private static instance: SoundManager | null = null;
  private sounds: Map<string, SoundConfig> = new Map();
  private categoryMappings: Map<string, CategorySoundMapping> = new Map();
  private globalVolume: number = 1;
  private isMuted: boolean = false;
  private isInitialized: boolean = false;

  constructor() {
    this.initialize();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): SoundManager {
    if (!SoundManager.instance) {
      SoundManager.instance = new SoundManager();
    }
    return SoundManager.instance;
  }

  /**
   * Initialize service
   */
  private async initialize(): Promise<void> {
    try {
      // Load built-in sounds
      BUILT_IN_SOUNDS.forEach((sound) => {
        this.sounds.set(sound.id, sound);
      });

      // Load custom sounds
      const customJson = await AsyncStorage.getItem(STORAGE_KEYS.CUSTOM_SOUNDS);
      if (customJson) {
        const customSounds: SoundConfig[] = JSON.parse(customJson);
        customSounds.forEach((sound) => {
          this.sounds.set(sound.id, sound);
        });
      }

      // Load category mappings
      const mappingsJson = await AsyncStorage.getItem(STORAGE_KEYS.MAPPINGS);
      if (mappingsJson) {
        const mappings: CategorySoundMapping[] = JSON.parse(mappingsJson);
        mappings.forEach((mapping) => {
          this.categoryMappings.set(mapping.category, mapping);
        });
      } else {
        // Use defaults
        DEFAULT_MAPPINGS.forEach((mapping) => {
          this.categoryMappings.set(mapping.category, mapping);
        });
      }

      // Load global settings
      const volumeStr = await AsyncStorage.getItem(STORAGE_KEYS.GLOBAL_VOLUME);
      if (volumeStr) {
        this.globalVolume = parseFloat(volumeStr);
      }

      const mutedStr = await AsyncStorage.getItem(STORAGE_KEYS.MUTED);
      this.isMuted = mutedStr === 'true';

      this.isInitialized = true;
      log.info('[SoundManager] Initialized (system sounds mode)');
    } catch (error) {
      log.error('[SoundManager] Initialization error:', error);
    }
  }

  /**
   * Play sound by ID
   */
  public async playSound(soundId: string, options?: PlaybackOptions): Promise<void> {
    if (this.isMuted || !soundId || soundId === 'silent') return;

    try {
      const soundConfig = this.sounds.get(soundId);
      if (!soundConfig) return;

      // Silent sound - no action
      if (!soundConfig.filename) {
        return;
      }

      // Use vibration pattern for haptic feedback
      if (options?.vibrate !== false) {
        const pattern = VIBRATION_PATTERNS[soundId] ?? VIBRATION_PATTERNS.default ?? [];
        if (pattern.length > 0) {
          Vibration.vibrate(pattern);
        }
      }

      // Note: Actual notification sounds are handled by the OS via Expo Notifications API.
      // The `sound` property in notification content ('default' or custom sound name)
      // is what triggers the system notification sound.
      // This method provides supplementary haptic feedback for in-app events.

      log.info(`[SoundManager] Sound feedback: ${soundConfig.name}`);
    } catch (error) {
      // Silently handle errors - sound feedback is non-critical
      log.warn(`[SoundManager] Sound feedback error for ${soundId}:`, error);
    }
  }

  /**
   * Play sound for category
   */
  public async playSoundForCategory(category: string, options?: PlaybackOptions): Promise<void> {
    const mapping = this.categoryMappings.get(category);

    if (!mapping || !mapping.enabled) {
      // Try default sound
      await this.playSound('default', options);
      return;
    }

    const effectiveVolume = mapping.volume * this.globalVolume;
    await this.playSound(mapping.soundId, { ...options, volume: effectiveVolume });
  }

  /**
   * Stop all sounds
   */
  public async stopAllSounds(): Promise<void> {
    try {
      Vibration.cancel();
      log.info('[SoundManager] All feedback stopped');
    } catch (error) {
      log.error('[SoundManager] Stop sounds error:', error);
    }
  }

  /**
   * Get sound for notification
   */
  public getSoundForNotification(category: string): string | null {
    if (this.isMuted) return null;

    const mapping = this.categoryMappings.get(category);
    if (!mapping || !mapping.enabled) {
      return 'default';
    }

    const sound = this.sounds.get(mapping.soundId);
    if (!sound || sound.id === 'silent') {
      return null;
    }

    return sound.filename || 'default';
  }

  /**
   * Set sound for category
   */
  public async setSoundForCategory(
    category: string,
    soundId: string,
    volume: number = 1
  ): Promise<void> {
    const mapping: CategorySoundMapping = {
      category,
      soundId,
      enabled: soundId !== 'silent',
      volume,
    };

    this.categoryMappings.set(category, mapping);
    await this.saveMappings();

    log.info(`[SoundManager] Set sound for ${category}: ${soundId}`);
  }

  /**
   * Enable/disable sound for category
   */
  public async setCategoryEnabled(category: string, enabled: boolean): Promise<void> {
    const mapping = this.categoryMappings.get(category);
    if (mapping) {
      mapping.enabled = enabled;
      await this.saveMappings();
    }
  }

  /**
   * Set global volume
   */
  public async setGlobalVolume(volume: number): Promise<void> {
    this.globalVolume = Math.max(0, Math.min(1, volume));
    await AsyncStorage.setItem(STORAGE_KEYS.GLOBAL_VOLUME, this.globalVolume.toString());
    log.info(`[SoundManager] Global volume set to: ${this.globalVolume}`);
  }

  /**
   * Get global volume
   */
  public getGlobalVolume(): number {
    return this.globalVolume;
  }

  /**
   * Mute all sounds
   */
  public async mute(): Promise<void> {
    this.isMuted = true;
    await AsyncStorage.setItem(STORAGE_KEYS.MUTED, 'true');
    log.info('[SoundManager] Muted');
  }

  /**
   * Unmute all sounds
   */
  public async unmute(): Promise<void> {
    this.isMuted = false;
    await AsyncStorage.setItem(STORAGE_KEYS.MUTED, 'false');
    log.info('[SoundManager] Unmuted');
  }

  /**
   * Toggle mute
   */
  public async toggleMute(): Promise<boolean> {
    if (this.isMuted) {
      await this.unmute();
    } else {
      await this.mute();
    }
    return this.isMuted;
  }

  /**
   * Check if muted
   */
  public isSoundMuted(): boolean {
    return this.isMuted;
  }

  /**
   * Get all available sounds
   */
  public getAllSounds(): SoundConfig[] {
    return [...this.sounds.values()];
  }

  /**
   * Get sounds by category
   */
  public getSoundsByCategory(category: SoundConfig['category']): SoundConfig[] {
    return [...this.sounds.values()].filter((s) => s.category === category);
  }

  /**
   * Get category mappings
   */
  public getCategoryMappings(): CategorySoundMapping[] {
    return [...this.categoryMappings.values()];
  }

  /**
   * Add custom sound
   */
  public async addCustomSound(sound: Omit<SoundConfig, 'id' | 'category'>): Promise<string> {
    const id = `custom_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const newSound: SoundConfig = {
      ...sound,
      id,
      category: 'custom',
    };

    this.sounds.set(id, newSound);
    await this.saveCustomSounds();

    log.info(`[SoundManager] Added custom sound: ${sound.name}`);
    return id;
  }

  /**
   * Remove custom sound
   */
  public async removeCustomSound(soundId: string): Promise<void> {
    const sound = this.sounds.get(soundId);
    if (sound?.category !== 'custom') {
      log.warn('[SoundManager] Cannot remove built-in sound');
      return;
    }

    this.sounds.delete(soundId);
    await this.saveCustomSounds();

    log.info(`[SoundManager] Removed custom sound: ${soundId}`);
  }

  /**
   * Preview sound
   */
  public async previewSound(soundId: string): Promise<void> {
    await this.playSound(soundId, { volume: this.globalVolume });
  }

  /**
   * Get statistics
   */
  public getStats(): {
    totalSounds: number;
    customSounds: number;
    globalVolume: number;
    isMuted: boolean;
  } {
    return {
      totalSounds: this.sounds.size,
      customSounds: [...this.sounds.values()].filter((s) => s.category === 'custom').length,
      globalVolume: this.globalVolume,
      isMuted: this.isMuted,
    };
  }

  /**
   * Save category mappings
   */
  private async saveMappings(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.MAPPINGS,
        JSON.stringify([...this.categoryMappings.values()])
      );
    } catch (error) {
      log.error('[SoundManager] Save mappings error:', error);
    }
  }

  /**
   * Save custom sounds
   */
  private async saveCustomSounds(): Promise<void> {
    try {
      const customSounds = [...this.sounds.values()].filter((s) => s.category === 'custom');
      await AsyncStorage.setItem(STORAGE_KEYS.CUSTOM_SOUNDS, JSON.stringify(customSounds));
    } catch (error) {
      log.error('[SoundManager] Save custom sounds error:', error);
    }
  }

  /**
   * Cleanup - unload all sounds
   */
  public async cleanup(): Promise<void> {
    Vibration.cancel();
    log.info('[SoundManager] Cleaned up');
  }

  /**
   * Reset to defaults
   */
  public async resetToDefaults(): Promise<void> {
    this.categoryMappings.clear();
    DEFAULT_MAPPINGS.forEach((mapping) => {
      this.categoryMappings.set(mapping.category, mapping);
    });

    this.globalVolume = 1;
    this.isMuted = false;

    await Promise.all([
      this.saveMappings(),
      AsyncStorage.setItem(STORAGE_KEYS.GLOBAL_VOLUME, '1'),
      AsyncStorage.setItem(STORAGE_KEYS.MUTED, 'false'),
    ]);

    log.info('[SoundManager] Reset to defaults');
  }
}

export default SoundManager.getInstance();
