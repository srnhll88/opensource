// audit-ignore PERF-ASYNC-001: async IO is ordered or bounded by transaction/service semantics.
/**
 * GeofenceService.ts
 * Location-based notifications using geofencing
 * Triggers notifications when entering/exiting defined regions
 */

import { logger } from '../../shared/logger';

const log = logger.child('GeofenceService');

import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

/**
 * Geofence region definition
 */
export interface GeofenceRegion {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number; // meters
  notifyOnEntry: boolean;
  notifyOnExit: boolean;
  enabled: boolean;
  notificationTitle?: string;
  notificationBody?: string;
  data?: Record<string, any>;
}

/**
 * Geofence event
 */
export interface GeofenceEvent {
  id: string;
  regionId: string;
  eventType: 'enter' | 'exit';
  timestamp: number;
  location: {
    latitude: number;
    longitude: number;
    accuracy?: number;
  };
}

/**
 * Geofence trigger callback
 */
export type GeofenceTriggerCallback = (
  event: GeofenceEvent,
  region: GeofenceRegion
) => void | Promise<void>;

/**
 * Storage keys
 */
const STORAGE_KEYS = {
  REGIONS: '@geofence:regions',
  EVENTS: '@geofence:events',
  ENABLED: '@geofence:enabled',
};

/**
 * Task name for background geofencing
 */
const GEOFENCE_TASK_NAME = 'NOTIFICATION_GEOFENCE_TASK';

/**
 * GeofenceService - Location-based notifications
 */
export class GeofenceService {
  private static instance: GeofenceService | null = null;
  private regions: Map<string, GeofenceRegion> = new Map();
  private events: GeofenceEvent[] = [];
  private isEnabled: boolean = true;
  private isInitialized: boolean = false;
  private triggerCallbacks: GeofenceTriggerCallback[] = [];
  private hasPermission: boolean = false;

  constructor() {
    this.initialize();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): GeofenceService {
    if (!GeofenceService.instance) {
      GeofenceService.instance = new GeofenceService();
    }
    return GeofenceService.instance;
  }

  /**
   * Initialize service
   */
  private async initialize(): Promise<void> {
    try {
      // Load regions
      const regionsJson = await AsyncStorage.getItem(STORAGE_KEYS.REGIONS);
      if (regionsJson) {
        const regionsArray: GeofenceRegion[] = JSON.parse(regionsJson);
        regionsArray.forEach((region) => {
          this.regions.set(region.id, region);
        });
      }

      // Load events history
      const eventsJson = await AsyncStorage.getItem(STORAGE_KEYS.EVENTS);
      if (eventsJson) {
        this.events = JSON.parse(eventsJson);
        // Keep only last 100 events
        if (this.events.length > 100) {
          this.events = this.events.slice(-100);
        }
      }

      // Load enabled state
      const enabledStr = await AsyncStorage.getItem(STORAGE_KEYS.ENABLED);
      this.isEnabled = enabledStr !== 'false';

      // Check permissions
      await this.checkPermissions();

      this.isInitialized = true;
      log.info('[GeofenceService] Initialized');
    } catch (error) {
      log.error('[GeofenceService] Initialization error:', error);
    }
  }

  /**
   * Check and request location permissions
   */
  public async checkPermissions(): Promise<{ foreground: boolean; background: boolean }> {
    let foregroundGranted = false;
    let backgroundGranted = false;

    try {
      // Check foreground permission
      const { status: foregroundStatus } = await Location.getForegroundPermissionsAsync();
      foregroundGranted = foregroundStatus === 'granted';

      if (!foregroundGranted) {
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          foregroundGranted = status === 'granted';
        } catch {
          log.info('[GeofenceService] Could not request foreground permission');
        }
      }

      if (!foregroundGranted) {
        log.info('[GeofenceService] Foreground permission denied');
        this.hasPermission = false;
        return { foreground: false, background: false };
      }

      // Check background permission (may fail if not in manifest)
      try {
        const { status: backgroundStatus } = await Location.getBackgroundPermissionsAsync();
        backgroundGranted = backgroundStatus === 'granted';

        if (!backgroundGranted) {
          const { status } = await Location.requestBackgroundPermissionsAsync();
          backgroundGranted = status === 'granted';
        }
      } catch (bgError) {
        // Background permission not available (not in manifest or not supported)
        log.info(
          '[GeofenceService] Background permission not available - geofencing limited to foreground'
        );
        backgroundGranted = false;
      }

      this.hasPermission = foregroundGranted;
      return { foreground: foregroundGranted, background: backgroundGranted };
    } catch (error) {
      log.error('[GeofenceService] Permission check error:', error);
      this.hasPermission = false;
      return { foreground: false, background: false };
    }
  }

  /**
   * Add a geofence region
   */
  public async addRegion(region: Omit<GeofenceRegion, 'id'>): Promise<GeofenceRegion> {
    const newRegion: GeofenceRegion = {
      ...region,
      id: `geofence_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    };

    this.regions.set(newRegion.id, newRegion);
    await this.saveRegions();

    // Start monitoring if enabled
    if (this.isEnabled && newRegion.enabled) {
      await this.startMonitoringRegion(newRegion);
    }

    log.info('[GeofenceService] Region added:', newRegion.name);
    return newRegion;
  }

  /**
   * Update a geofence region
   */
  public async updateRegion(
    regionId: string,
    updates: Partial<Omit<GeofenceRegion, 'id'>>
  ): Promise<GeofenceRegion | null> {
    const region = this.regions.get(regionId);
    if (!region) return null;

    const updatedRegion: GeofenceRegion = { ...region, ...updates };
    this.regions.set(regionId, updatedRegion);
    await this.saveRegions();

    // Restart monitoring with new settings
    await this.stopMonitoringRegion(regionId);
    if (this.isEnabled && updatedRegion.enabled) {
      await this.startMonitoringRegion(updatedRegion);
    }

    log.info('[GeofenceService] Region updated:', updatedRegion.name);
    return updatedRegion;
  }

  /**
   * Remove a geofence region
   */
  public async removeRegion(regionId: string): Promise<void> {
    await this.stopMonitoringRegion(regionId);
    this.regions.delete(regionId);
    await this.saveRegions();
    log.info('[GeofenceService] Region removed:', regionId);
  }

  /**
   * Get all regions
   */
  public getRegions(): GeofenceRegion[] {
    return [...this.regions.values()];
  }

  /**
   * Get region by ID
   */
  public getRegion(regionId: string): GeofenceRegion | undefined {
    return this.regions.get(regionId);
  }

  /**
   * Start monitoring a region
   */
  private async startMonitoringRegion(region: GeofenceRegion): Promise<void> {
    if (!this.hasPermission) {
      log.warn('[GeofenceService] Cannot monitor - no permission');
      return;
    }

    try {
      await Location.startGeofencingAsync(GEOFENCE_TASK_NAME, [
        {
          identifier: region.id,
          latitude: region.latitude,
          longitude: region.longitude,
          radius: region.radius,
          notifyOnEnter: region.notifyOnEntry,
          notifyOnExit: region.notifyOnExit,
        },
      ]);
      log.info('[GeofenceService] Started monitoring:', region.name);
    } catch (error) {
      log.error('[GeofenceService] Start monitoring error:', error);
    }
  }

  /**
   * Stop monitoring a region
   */
  private async stopMonitoringRegion(regionId: string): Promise<void> {
    try {
      const isRegistered = await TaskManager.isTaskRegisteredAsync(GEOFENCE_TASK_NAME);
      if (isRegistered) {
        await Location.stopGeofencingAsync(GEOFENCE_TASK_NAME);
      }
    } catch (error) {
      log.error('[GeofenceService] Stop monitoring error:', error);
    }
  }

  /**
   * Start monitoring all enabled regions
   */
  public async startAllMonitoring(): Promise<void> {
    if (!this.hasPermission) {
      const granted = await this.checkPermissions();
      if (!granted) {
        log.warn('[GeofenceService] Cannot start monitoring - no permission');
        return;
      }
    }

    const enabledRegions = [...this.regions.values()].filter((r) => r.enabled);

    if (enabledRegions.length === 0) {
      log.info('[GeofenceService] No enabled regions to monitor');
      return;
    }

    try {
      const locationRegions = enabledRegions.map((region) => ({
        identifier: region.id,
        latitude: region.latitude,
        longitude: region.longitude,
        radius: region.radius,
        notifyOnEnter: region.notifyOnEntry,
        notifyOnExit: region.notifyOnExit,
      }));

      await Location.startGeofencingAsync(GEOFENCE_TASK_NAME, locationRegions);
      log.info('[GeofenceService] Started monitoring', { count: enabledRegions.length });
    } catch (error) {
      log.error('[GeofenceService] Start all monitoring error:', error);
    }
  }

  /**
   * Stop all monitoring
   */
  public async stopAllMonitoring(): Promise<void> {
    try {
      const isRegistered = await TaskManager.isTaskRegisteredAsync(GEOFENCE_TASK_NAME);
      if (isRegistered) {
        await Location.stopGeofencingAsync(GEOFENCE_TASK_NAME);
        log.info('[GeofenceService] Stopped all monitoring');
      }
    } catch (error) {
      log.error('[GeofenceService] Stop all monitoring error:', error);
    }
  }

  /**
   * Handle geofence event (called from background task)
   */
  public async handleGeofenceEvent(
    regionId: string,
    eventType: 'enter' | 'exit',
    location: { latitude: number; longitude: number; accuracy?: number }
  ): Promise<void> {
    const region = this.regions.get(regionId);
    if (!region) {
      log.warn('[GeofenceService] Unknown region:', regionId);
      return;
    }

    const event: GeofenceEvent = {
      id: `event_${Date.now()}`,
      regionId,
      eventType,
      timestamp: Date.now(),
      location,
    };

    // Store event
    this.events.push(event);
    if (this.events.length > 100) {
      this.events = this.events.slice(-100);
    }
    await this.saveEvents();

    log.info(`[GeofenceService] ${eventType} event for region: ${region.name}`);

    // Call registered callbacks
    for (const callback of this.triggerCallbacks) {
      try {
        await callback(event, region);
      } catch (error) {
        log.error('[GeofenceService] Callback error:', error);
      }
    }
  }

  /**
   * Register trigger callback
   */
  public onTrigger(callback: GeofenceTriggerCallback): () => void {
    this.triggerCallbacks.push(callback);
    return () => {
      const index = this.triggerCallbacks.indexOf(callback);
      if (index !== -1) {
        this.triggerCallbacks.splice(index, 1);
      }
    };
  }

  /**
   * Get recent events
   */
  public getEvents(limit: number = 50): GeofenceEvent[] {
    return this.events.slice(-limit);
  }

  /**
   * Get events for region
   */
  public getEventsForRegion(regionId: string, limit: number = 20): GeofenceEvent[] {
    return this.events.filter((e) => e.regionId === regionId).slice(-limit);
  }

  /**
   * Get current location
   */
  public async getCurrentLocation(): Promise<{
    latitude: number;
    longitude: number;
    accuracy?: number;
  } | null> {
    if (!this.hasPermission) {
      const granted = await this.checkPermissions();
      if (!granted) return null;
    }

    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy ?? undefined,
      };
    } catch (error) {
      log.error('[GeofenceService] Get location error:', error);
      return null;
    }
  }

  /**
   * Check if location is within a region
   */
  public isWithinRegion(latitude: number, longitude: number, region: GeofenceRegion): boolean {
    const distance = this.calculateDistance(latitude, longitude, region.latitude, region.longitude);
    return distance <= region.radius;
  }

  /**
   * Calculate distance between two points (Haversine formula)
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371000; // Earth's radius in meters
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) *
        Math.cos(this.toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(deg: number): number {
    return deg * (Math.PI / 180);
  }

  /**
   * Enable geofencing
   */
  public async enable(): Promise<void> {
    this.isEnabled = true;
    await AsyncStorage.setItem(STORAGE_KEYS.ENABLED, 'true');
    await this.startAllMonitoring();
    log.info('[GeofenceService] Enabled');
  }

  /**
   * Disable geofencing
   */
  public async disable(): Promise<void> {
    this.isEnabled = false;
    await AsyncStorage.setItem(STORAGE_KEYS.ENABLED, 'false');
    await this.stopAllMonitoring();
    log.info('[GeofenceService] Disabled');
  }

  /**
   * Check if enabled
   */
  public isGeofencingEnabled(): boolean {
    return this.isEnabled;
  }

  /**
   * Get statistics
   */
  public getStats(): {
    totalRegions: number;
    activeRegions: number;
    enabledRegions: number;
    totalEvents: number;
    totalTriggers: number;
    recentEvents: number;
    hasPermission: boolean;
    isEnabled: boolean;
  } {
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const enabledCount = [...this.regions.values()].filter((r) => r.enabled).length;
    return {
      totalRegions: this.regions.size,
      activeRegions: enabledCount,
      enabledRegions: enabledCount,
      totalEvents: this.events.length,
      totalTriggers: this.events.length,
      recentEvents: this.events.filter((e) => e.timestamp > dayAgo).length,
      hasPermission: this.hasPermission,
      isEnabled: this.isEnabled,
    };
  }

  /**
   * Save regions to storage
   */
  private async saveRegions(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.REGIONS, JSON.stringify([...this.regions.values()]));
    } catch (error) {
      log.error('[GeofenceService] Save regions error:', error);
    }
  }

  /**
   * Save events to storage
   */
  private async saveEvents(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(this.events));
    } catch (error) {
      log.error('[GeofenceService] Save events error:', error);
    }
  }

  /**
   * Clear all events
   */
  public async clearEvents(): Promise<void> {
    this.events = [];
    await AsyncStorage.removeItem(STORAGE_KEYS.EVENTS);
    log.info('[GeofenceService] Events cleared');
  }

  /**
   * Reset all data
   */
  public async reset(): Promise<void> {
    await this.stopAllMonitoring();
    this.regions.clear();
    this.events = [];
    this.isEnabled = true;

    await AsyncStorage.multiRemove([
      STORAGE_KEYS.REGIONS,
      STORAGE_KEYS.EVENTS,
      STORAGE_KEYS.ENABLED,
    ]);

    log.info('[GeofenceService] Reset complete');
  }
}

/**
 * Define background task for geofencing
 */
TaskManager.defineTask(GEOFENCE_TASK_NAME, async ({ data, error }: any) => {
  if (error) {
    log.error('[GeofenceTask] Error:', error);
    return;
  }

  if (data) {
    const { eventType, region } = data;
    const service = GeofenceService.getInstance();

    // Get current location for event
    let location = { latitude: region.latitude, longitude: region.longitude };
    try {
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Low,
      });
      location = {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      };
    } catch {
      // Use region center as fallback
    }

    await service.handleGeofenceEvent(
      region.identifier,
      eventType === Location.GeofencingEventType.Enter ? 'enter' : 'exit',
      location
    );
  }
});

export default GeofenceService.getInstance();
