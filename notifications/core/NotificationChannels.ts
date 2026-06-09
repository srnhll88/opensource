// audit-ignore PERF-ASYNC-001: async IO is ordered or bounded by transaction/service semantics.
/**
 * NotificationChannels.ts
 * Android notification channel manager
 * Creates and manages Android notification channels for different notification types
 */

import { logger } from '../../shared/logger';

const log = logger.child('NotificationChannels');

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import {
  NotificationChannel,
  NotificationChannelInput,
  NotificationImportance,
  NotificationChannelGroup,
  AndroidAudioContentType,
  AndroidAudioUsage,
  AndroidVisibility,
} from '../types';

/**
 * Predefined notification channels
 */
const DEFAULT_CHANNELS: NotificationChannelInput[] = [
  // Core channels
  {
    id: 'default',
    name: 'Default Notifications',
    importance: 'default',
    description: 'General app notifications',
    sound: 'default',
    enableLights: true,
    lightColor: '#FF6B00',
    enableVibrate: true,
    showBadge: true,
    groupId: 'system',
  },
  {
    id: 'high_priority',
    name: 'High Priority',
    importance: 'high',
    description: 'Important notifications that require immediate attention',
    sound: 'default',
    enableLights: true,
    lightColor: '#FF0000',
    enableVibrate: true,
    vibrationPattern: [0, 250, 250, 250],
    showBadge: true,
    bypassDnd: true,
    groupId: 'alerts',
  },
  {
    id: 'reminders',
    name: 'Reminders',
    importance: 'high',
    description: 'Scheduled reminders and alerts',
    sound: 'default',
    enableLights: true,
    lightColor: '#3B82F6',
    enableVibrate: true,
    showBadge: true,
    groupId: 'alerts',
  },
  {
    id: 'messages',
    name: 'Messages',
    importance: 'default',
    description: 'Chat and message notifications',
    sound: 'default',
    enableLights: true,
    lightColor: '#10B981',
    enableVibrate: true,
    showBadge: true,
    groupId: 'communication',
  },
  {
    id: 'updates',
    name: 'Updates',
    importance: 'low',
    description: 'App updates and news',
    sound: null,
    enableLights: false,
    enableVibrate: false,
    showBadge: false,
    groupId: 'system',
  },
  {
    id: 'silent',
    name: 'Silent Notifications',
    importance: 'min',
    description: 'Silent notifications without sound or vibration',
    sound: null,
    enableLights: false,
    enableVibrate: false,
    showBadge: false,
    groupId: 'system',
  },

  // Feature-specific channels
  {
    id: 'tasks',
    name: 'Tasks & Deadlines',
    importance: 'high',
    description: 'Task deadlines and task reminders',
    sound: 'default',
    enableLights: true,
    lightColor: '#3B82F6',
    enableVibrate: true,
    showBadge: true,
    groupId: 'features',
  },
];

/**
 * Predefined channel groups
 */
const DEFAULT_GROUPS: NotificationChannelGroup[] = [
  {
    id: 'communication',
    name: 'Communication',
    description: 'Messages, calls, and social notifications',
  },
  {
    id: 'alerts',
    name: 'Alerts',
    description: 'Important alerts and reminders',
  },
  {
    id: 'system',
    name: 'System',
    description: 'System and app updates',
  },
  {
    id: 'features',
    name: 'Features',
    description: 'Feature-specific notifications (tasks, etc.)',
  },
];

/**
 * NotificationChannels - Android notification channel manager
 * Handles creation and management of notification channels on Android
 */
export class NotificationChannels {
  private static instance: NotificationChannels;
  private channels: Map<string, NotificationChannel> = new Map();
  private groups: Map<string, NotificationChannelGroup> = new Map();
  private isInitialized: boolean = false;

  private constructor() {
    if (Platform.OS === 'android') {
      this.initialize();
    }
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): NotificationChannels {
    if (!NotificationChannels.instance) {
      NotificationChannels.instance = new NotificationChannels();
    }
    return NotificationChannels.instance;
  }

  /**
   * Initialize channel manager and create default channels
   * @private
   */
  private async initialize(): Promise<void> {
    try {
      if (Platform.OS !== 'android') {
        log.info('[NotificationChannels] Channels are Android-only feature');
        return;
      }

      // Create default groups
      for (const group of DEFAULT_GROUPS) {
        await this.createChannelGroup(group);
      }

      // Create default channels
      for (const channel of DEFAULT_CHANNELS) {
        await this.createChannel(channel);
      }

      this.isInitialized = true;
      log.info('[NotificationChannels] Initialized successfully');
    } catch (error) {
      log.error('[NotificationChannels] Initialization error:', error);
    }
  }

  /**
   * Create a notification channel
   * @param {NotificationChannelInput} input - The channel configuration
   * @returns {Promise<void>}
   */
  public async createChannel(input: NotificationChannelInput): Promise<void> {
    try {
      if (Platform.OS !== 'android') {
        log.info('[NotificationChannels] Channels are Android-only feature');
        return;
      }

      const channelConfig: Notifications.NotificationChannelInput = {
        name: input.name,
        importance: this.mapImportance(input.importance),
        sound: input.sound ?? undefined,
        vibrationPattern: input.vibrationPattern,
        enableLights: input.enableLights,
        lightColor: input.lightColor,
        showBadge: input.showBadge,
        bypassDnd: input.bypassDnd,
        description: input.description,
        groupId: input.groupId,
        enableVibrate: input.enableVibrate,
        audioAttributes: input.audioAttributes
          ? {
              contentType: this.mapAudioContentType(input.audioAttributes.contentType),
              usage: this.mapAudioUsage(input.audioAttributes.usage),
              flags: {
                enforceAudibility: input.audioAttributes.flags?.enforceAudibility ?? false,
                requestHardwareAudioVideoSynchronization:
                  input.audioAttributes.flags?.requestHardwareAudioVideoSynchronization ?? false,
              },
            }
          : undefined,
        lockscreenVisibility: this.mapVisibility(input.lockscreenVisibility),
      };

      await Notifications.setNotificationChannelAsync(input.id, channelConfig);

      const channel: NotificationChannel = {
        ...input,
        createdAt: new Date(),
      };

      this.channels.set(input.id, channel);

      log.info('[NotificationChannels] Channel created:', input.id);
    } catch (error) {
      log.error('[NotificationChannels] Create channel error:', error);
      throw new Error(`Failed to create channel: ${error}`);
    }
  }

  /**
   * Create a notification channel group
   * @param {NotificationChannelGroup} group - The channel group configuration
   * @returns {Promise<void>}
   */
  public async createChannelGroup(group: NotificationChannelGroup): Promise<void> {
    try {
      if (Platform.OS !== 'android') {
        log.info('[NotificationChannels] Channel groups are Android-only feature');
        return;
      }

      await Notifications.setNotificationChannelGroupAsync(group.id, {
        name: group.name,
        description: group.description,
      });

      this.groups.set(group.id, group);

      log.info('[NotificationChannels] Channel group created:', group.id);
    } catch (error) {
      log.error('[NotificationChannels] Create channel group error:', error);
      throw new Error(`Failed to create channel group: ${error}`);
    }
  }

  /**
   * Update a notification channel
   * @param {string} channelId - The channel ID
   * @param {Partial<NotificationChannelInput>} updates - The channel updates
   * @returns {Promise<void>}
   */
  public async updateChannel(
    channelId: string,
    updates: Partial<NotificationChannelInput>
  ): Promise<void> {
    try {
      if (Platform.OS !== 'android') {
        log.info('[NotificationChannels] Channels are Android-only feature');
        return;
      }

      const existing = this.channels.get(channelId);
      if (!existing) {
        throw new Error(`Channel ${channelId} not found`);
      }

      const updated = { ...existing, ...updates };

      await this.createChannel(updated);

      log.info('[NotificationChannels] Channel updated:', channelId);
    } catch (error) {
      log.error('[NotificationChannels] Update channel error:', error);
      throw new Error(`Failed to update channel: ${error}`);
    }
  }

  /**
   * Delete a notification channel
   * @param {string} channelId - The channel ID to delete
   * @returns {Promise<void>}
   */
  public async deleteChannel(channelId: string): Promise<void> {
    try {
      if (Platform.OS !== 'android') {
        log.info('[NotificationChannels] Channels are Android-only feature');
        return;
      }

      await Notifications.deleteNotificationChannelAsync(channelId);

      this.channels.delete(channelId);

      log.info('[NotificationChannels] Channel deleted:', channelId);
    } catch (error) {
      log.error('[NotificationChannels] Delete channel error:', error);
      throw new Error(`Failed to delete channel: ${error}`);
    }
  }

  /**
   * Delete a notification channel group
   * @param {string} groupId - The group ID to delete
   * @returns {Promise<void>}
   */
  public async deleteChannelGroup(groupId: string): Promise<void> {
    try {
      if (Platform.OS !== 'android') {
        log.info('[NotificationChannels] Channel groups are Android-only feature');
        return;
      }

      await Notifications.deleteNotificationChannelGroupAsync(groupId);

      this.groups.delete(groupId);

      // Remove group association from channels
      this.channels.forEach((channel) => {
        if (channel.groupId === groupId) {
          channel.groupId = undefined;
        }
      });

      log.info('[NotificationChannels] Channel group deleted:', groupId);
    } catch (error) {
      log.error('[NotificationChannels] Delete channel group error:', error);
      throw new Error(`Failed to delete channel group: ${error}`);
    }
  }

  /**
   * Get a notification channel by ID
   * @param {string} channelId - The channel ID
   * @returns {Promise<NotificationChannel | null>} The channel or null
   */
  public async getChannel(channelId: string): Promise<NotificationChannel | null> {
    try {
      if (Platform.OS !== 'android') {
        log.info('[NotificationChannels] Channels are Android-only feature');
        return null;
      }

      const channel = await Notifications.getNotificationChannelAsync(channelId);

      if (!channel) {
        return null;
      }

      return {
        id: channelId,
        name: channel.name || channelId,
        importance: this.reverseMapImportance(channel.importance),
        description: channel.description || undefined,
        sound: channel.sound,
        enableLights: channel.enableLights,
        lightColor: channel.lightColor,
        enableVibrate: channel.enableVibrate,
        vibrationPattern: channel.vibrationPattern || undefined,
        showBadge: channel.showBadge,
        bypassDnd: channel.bypassDnd,
        groupId: channel.groupId || undefined,
        lockscreenVisibility: this.reverseMapVisibility(channel.lockscreenVisibility),
        createdAt: new Date(),
      };
    } catch (error) {
      log.error('[NotificationChannels] Get channel error:', error);
      return null;
    }
  }

  /**
   * Get all notification channels
   * @returns {Promise<NotificationChannel[]>} Array of channels
   */
  public async getAllChannels(): Promise<NotificationChannel[]> {
    try {
      if (Platform.OS !== 'android') {
        log.info('[NotificationChannels] Channels are Android-only feature');
        return [];
      }

      const channels = await Notifications.getNotificationChannelsAsync();

      return channels.map((channel) => ({
        id: channel.id,
        name: channel.name || channel.id,
        importance: this.reverseMapImportance(channel.importance),
        description: channel.description || undefined,
        sound: channel.sound,
        enableLights: channel.enableLights,
        lightColor: channel.lightColor,
        enableVibrate: channel.enableVibrate,
        vibrationPattern: channel.vibrationPattern || undefined,
        showBadge: channel.showBadge,
        bypassDnd: channel.bypassDnd,
        groupId: channel.groupId || undefined,
        lockscreenVisibility: this.reverseMapVisibility(channel.lockscreenVisibility),
        createdAt: new Date(),
      }));
    } catch (error) {
      log.error('[NotificationChannels] Get all channels error:', error);
      return [];
    }
  }

  /**
   * Get all notification channel groups
   * @returns {Promise<NotificationChannelGroup[]>} Array of channel groups
   */
  public async getAllChannelGroups(): Promise<NotificationChannelGroup[]> {
    try {
      if (Platform.OS !== 'android') {
        log.info('[NotificationChannels] Channel groups are Android-only feature');
        return [];
      }

      const groups = await Notifications.getNotificationChannelGroupsAsync();

      return groups.map((group) => ({
        id: group.id,
        name: group.name || group.id,
        description: group.description || undefined,
        channels: (group.channels || []).map((channel) => ({
          id: channel.id,
          name: channel.name || undefined,
        })),
      }));
    } catch (error) {
      log.error('[NotificationChannels] Get all channel groups error:', error);
      return [];
    }
  }

  /**
   * Get predefined channel IDs
   * @returns {string[]} Array of predefined channel IDs
   */
  public getPredefinedChannelIds(): string[] {
    return DEFAULT_CHANNELS.map((channel) => channel.id);
  }

  /**
   * Reset to default channels
   * @returns {Promise<void>}
   */
  public async resetToDefaults(): Promise<void> {
    try {
      if (Platform.OS !== 'android') {
        log.info('[NotificationChannels] Channels are Android-only feature');
        return;
      }

      // Delete all existing channels
      const channels = await this.getAllChannels();
      for (const channel of channels) {
        if (!DEFAULT_CHANNELS.find((c) => c.id === channel.id)) {
          await this.deleteChannel(channel.id);
        }
      }

      // Recreate default channels
      for (const channel of DEFAULT_CHANNELS) {
        await this.createChannel(channel);
      }

      log.info('[NotificationChannels] Reset to default channels');
    } catch (error) {
      log.error('[NotificationChannels] Reset to defaults error:', error);
      throw new Error(`Failed to reset to defaults: ${error}`);
    }
  }

  /**
   * Map importance to Expo format
   * @private
   */
  private mapImportance(importance?: NotificationImportance): Notifications.AndroidImportance {
    const importanceMap = {
      none: Notifications.AndroidImportance.NONE,
      min: Notifications.AndroidImportance.MIN,
      low: Notifications.AndroidImportance.LOW,
      default: Notifications.AndroidImportance.DEFAULT,
      high: Notifications.AndroidImportance.HIGH,
      max: Notifications.AndroidImportance.MAX,
    };

    return importanceMap[importance || 'default'];
  }

  /**
   * Reverse map importance from Expo format
   * @private
   */
  private reverseMapImportance(
    importance: Notifications.AndroidImportance
  ): NotificationImportance {
    switch (importance) {
      case Notifications.AndroidImportance.NONE:
        return 'none';
      case Notifications.AndroidImportance.MIN:
        return 'min';
      case Notifications.AndroidImportance.LOW:
        return 'low';
      case Notifications.AndroidImportance.HIGH:
        return 'high';
      case Notifications.AndroidImportance.MAX:
        return 'max';
      case Notifications.AndroidImportance.DEFAULT:
      case Notifications.AndroidImportance.UNKNOWN:
      case Notifications.AndroidImportance.UNSPECIFIED:
      default:
        return 'default';
    }
  }

  /**
   * Map audio content type to Expo format
   * @private
   */
  private mapAudioContentType(
    type?: AndroidAudioContentType
  ): Notifications.AndroidAudioContentType {
    const typeMap = {
      unknown: Notifications.AndroidAudioContentType.UNKNOWN,
      speech: Notifications.AndroidAudioContentType.SPEECH,
      music: Notifications.AndroidAudioContentType.MUSIC,
      movie: Notifications.AndroidAudioContentType.MOVIE,
      sonification: Notifications.AndroidAudioContentType.SONIFICATION,
    };

    return typeMap[type || 'unknown'];
  }

  /**
   * Map audio usage to Expo format
   * @private
   */
  private mapAudioUsage(usage?: AndroidAudioUsage): Notifications.AndroidAudioUsage {
    switch (usage) {
      case 'unknown':
        return Notifications.AndroidAudioUsage.UNKNOWN;
      case 'media':
        return Notifications.AndroidAudioUsage.MEDIA;
      case 'voice_communication':
        return Notifications.AndroidAudioUsage.VOICE_COMMUNICATION;
      case 'voice_communication_signalling':
        return Notifications.AndroidAudioUsage.VOICE_COMMUNICATION_SIGNALLING;
      case 'alarm':
        return Notifications.AndroidAudioUsage.ALARM;
      case 'notification_ringtone':
        return Notifications.AndroidAudioUsage.NOTIFICATION_RINGTONE;
      case 'notification_communication_request':
        return Notifications.AndroidAudioUsage.NOTIFICATION_COMMUNICATION_REQUEST;
      case 'notification_communication_instant':
        return Notifications.AndroidAudioUsage.NOTIFICATION_COMMUNICATION_INSTANT;
      case 'notification_communication_delayed':
        return Notifications.AndroidAudioUsage.NOTIFICATION_COMMUNICATION_DELAYED;
      case 'notification_event':
        return Notifications.AndroidAudioUsage.NOTIFICATION_EVENT;
      case 'assistance_accessibility':
        return Notifications.AndroidAudioUsage.ASSISTANCE_ACCESSIBILITY;
      case 'assistance_navigation_guidance':
        return Notifications.AndroidAudioUsage.ASSISTANCE_NAVIGATION_GUIDANCE;
      case 'assistance_sonification':
        return Notifications.AndroidAudioUsage.ASSISTANCE_SONIFICATION;
      case 'game':
        return Notifications.AndroidAudioUsage.GAME;
      case 'assistant':
      case 'notification':
      default:
        return Notifications.AndroidAudioUsage.NOTIFICATION;
    }
  }

  /**
   * Map visibility to Expo format
   * @private
   */
  private mapVisibility(
    visibility?: AndroidVisibility
  ): Notifications.AndroidNotificationVisibility | undefined {
    if (!visibility) return undefined;

    const visibilityMap = {
      public: Notifications.AndroidNotificationVisibility.PUBLIC,
      private: Notifications.AndroidNotificationVisibility.PRIVATE,
      secret: Notifications.AndroidNotificationVisibility.SECRET,
    };

    return visibilityMap[visibility];
  }

  private reverseMapVisibility(
    visibility: Notifications.AndroidNotificationVisibility
  ): AndroidVisibility {
    switch (visibility) {
      case Notifications.AndroidNotificationVisibility.PUBLIC:
        return 'public';
      case Notifications.AndroidNotificationVisibility.PRIVATE:
        return 'private';
      case Notifications.AndroidNotificationVisibility.SECRET:
      default:
        return 'secret';
    }
  }
}

// Export singleton instance
export default NotificationChannels.getInstance();
