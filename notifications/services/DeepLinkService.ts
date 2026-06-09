/**
 * DeepLinkService.ts
 * Centralized deep linking service for notification navigation
 * Maps notification data to app screens and handles navigation
 */

import { logger } from '../../shared/logger';

const log = logger.child('DeepLinkService');

import { Linking } from 'react-native';

/**
 * Deep link route configuration
 */
export interface DeepLinkRoute {
  screen: string;
  params?: Record<string, any>;
  nested?: {
    navigator: string;
    screen: string;
    params?: Record<string, any>;
  };
}

/**
 * Feature route mapping
 */
export interface FeatureRoutes {
  [feature: string]: {
    list: string;
    detail: string;
    create?: string;
    edit?: string;
    stats?: string;
  };
}

/**
 * Deep link result
 */
export interface DeepLinkResult {
  success: boolean;
  route?: DeepLinkRoute;
  error?: string;
}

/**
 * Navigation state for restoration
 */
export interface NavigationState {
  routes: Array<{
    name: string;
    params?: Record<string, any>;
    state?: NavigationState;
  }>;
  index: number;
}

/**
 * DeepLinkService - Handles all deep link navigation
 */
export class DeepLinkService {
  private static instance: DeepLinkService | null = null;
  private navigationRef: any = null;
  private isReady: boolean = false;
  private pendingDeepLinks: DeepLinkRoute[] = [];
  private linkingSubscription: any = null;

  /**
   * Feature to screen mapping
   */
  private readonly featureRoutes: FeatureRoutes = {
    tasks: {
      list: 'TasksList',
      detail: 'TaskDetail',
      create: 'TaskCreate',
      edit: 'TaskEdit',
    },
  };

  /**
   * URL scheme for the app
   */
  private readonly primaryUrlScheme = 'expo-local-first-starter';
  private readonly supportedSchemes = ['expo-local-first-starter', 'myapp'];

  constructor() {
    this.setupLinkingListener();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): DeepLinkService {
    if (!DeepLinkService.instance) {
      DeepLinkService.instance = new DeepLinkService();
    }
    return DeepLinkService.instance;
  }

  /**
   * Set navigation reference
   */
  public setNavigationRef(ref: any): void {
    this.navigationRef = ref;
    this.isReady = true;

    // Process pending deep links
    this.processPendingDeepLinks();

    log.info('[DeepLinkService] Navigation ref set');
  }

  /**
   * Set navigation ready state
   */
  public setReady(ready: boolean): void {
    this.isReady = ready;
    if (ready) {
      this.processPendingDeepLinks();
    }
  }

  /**
   * Navigate from notification data
   */
  public navigateFromNotification(data: Record<string, any>): DeepLinkResult {
    try {
      // Extract navigation info
      const screen = data.screen as string | undefined;
      const params = data.params as Record<string, any> | undefined;
      const deepLink = data.deepLink as string | undefined;
      const feature = data.feature as string | undefined;
      const action = data.action as string | undefined;
      const entityId = data.entityId as string | undefined;

      let route: DeepLinkRoute | undefined;

      // Priority 1: Direct screen name
      if (screen) {
        route = { screen, params };
      }
      // Priority 2: Deep link URL
      else if (deepLink) {
        route = this.parseDeepLinkUrl(deepLink);
      }
      // Priority 3: Feature + action combination
      else if (feature && action) {
        route = this.resolveFeatureRoute(feature, action, entityId);
      }
      // Priority 4: Feature with default action (view detail)
      else if (feature && entityId) {
        route = this.resolveFeatureRoute(feature, 'detail', entityId);
      }

      if (!route) {
        return { success: false, error: 'Could not determine navigation route' };
      }

      // Navigate
      return this.navigate(route);
    } catch (error: any) {
      log.error('[DeepLinkService] Navigate from notification error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Navigate to a route
   */
  public navigate(route: DeepLinkRoute): DeepLinkResult {
    if (!this.isReady || !this.navigationRef) {
      // Queue for later
      this.pendingDeepLinks.push(route);
      log.info('[DeepLinkService] Navigation queued:', route.screen);
      return { success: true, route };
    }

    try {
      if (route.nested) {
        // Nested navigation
        this.navigationRef.navigate(route.screen, {
          screen: route.nested.navigator,
          params: {
            screen: route.nested.screen,
            params: route.nested.params,
          },
        });
      } else {
        // Direct navigation
        this.navigationRef.navigate(route.screen, route.params);
      }

      log.info('[DeepLinkService] Navigated to:', route.screen);
      return { success: true, route };
    } catch (error: any) {
      log.error('[DeepLinkService] Navigation error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Parse deep link URL
   */
  public parseDeepLinkUrl(url: string): DeepLinkRoute | undefined {
    try {
      const { segments, params } = this.parseUrlSegments(url);
      if (segments.length === 0) {
        return undefined;
      }

      const feature = segments[0];
      const secondSegment = segments[1];
      const thirdSegment = segments[2];

      if (!feature) {
        return undefined;
      }

      if (this.featureRoutes[feature]) {
        const routes = this.featureRoutes[feature];

        // Check if second segment is an action
        if ((secondSegment === 'create' || secondSegment === 'new') && routes.create) {
          return { screen: routes.create, params };
        }
        if ((secondSegment === 'stats' || secondSegment === 'analytics') && routes.stats) {
          return { screen: routes.stats, params };
        }
        if (
          (secondSegment === 'edit' || secondSegment === 'update') &&
          routes.edit &&
          thirdSegment
        ) {
          return { screen: routes.edit, params: { ...params, id: thirdSegment } };
        }
        if ((secondSegment === 'detail' || secondSegment === 'view') && thirdSegment) {
          return { screen: routes.detail, params: { ...params, id: thirdSegment } };
        }
        if (secondSegment === 'list') {
          return { screen: routes.list, params };
        }
        // Otherwise, second segment is an ID
        if (secondSegment) {
          return { screen: routes.detail, params: { ...params, id: secondSegment } };
        }
        // No second segment - go to list
        return { screen: routes.list, params };
      }

      // Fallback: treat as direct screen name
      return {
        screen: feature,
        params: secondSegment ? { ...params, id: secondSegment } : params,
      };
    } catch (error) {
      log.error('[DeepLinkService] Parse URL error:', error);
      return undefined;
    }
  }

  /**
   * Resolve feature route from action
   */
  public resolveFeatureRoute(
    feature: string,
    action: string,
    entityId?: string
  ): DeepLinkRoute | undefined {
    const normalizedFeature = feature.toLowerCase();
    const routes = this.featureRoutes[normalizedFeature];
    if (!routes) {
      log.warn(`[DeepLinkService] Unknown feature: ${feature}`);
      return undefined;
    }

    switch (action.toLowerCase()) {
      case 'list':
      case 'view_list':
        return { screen: routes.list };

      case 'detail':
      case 'view':
      case 'view_detail':
        if (entityId) {
          return { screen: routes.detail, params: { id: entityId } };
        }
        return { screen: routes.list };

      case 'create':
      case 'add':
      case 'new':
        if (routes.create) {
          return { screen: routes.create };
        }
        return { screen: routes.list };

      case 'edit':
      case 'update':
        if (routes.edit && entityId) {
          return { screen: routes.edit, params: { id: entityId } };
        }
        if (entityId) {
          return { screen: routes.detail, params: { id: entityId } };
        }
        return { screen: routes.list };

      case 'stats':
      case 'statistics':
      case 'analytics':
        if (routes.stats) {
          return { screen: routes.stats };
        }
        return { screen: routes.list };

      default:
        return { screen: routes.list };
    }
  }

  /**
   * Setup URL linking listener
   */
  private setupLinkingListener(): void {
    // Handle app opened via URL
    Linking.getInitialURL().then((url) => {
      if (url) {
        this.handleDeepLink(url);
      }
    });

    // Handle URL while app is running
    this.linkingSubscription = Linking.addEventListener('url', (event) => {
      this.handleDeepLink(event.url);
    });
  }

  /**
   * Handle incoming deep link
   */
  private handleDeepLink(url: string): void {
    log.info('[DeepLinkService] Received deep link:', url);

    const route = this.parseDeepLinkUrl(url);
    if (route) {
      this.navigate(route);
    }
  }

  /**
   * Process pending deep links
   */
  private processPendingDeepLinks(): void {
    while (this.pendingDeepLinks.length > 0) {
      const route = this.pendingDeepLinks.shift();
      if (route) {
        this.navigate(route);
      }
    }
  }

  /**
   * Get all registered feature routes
   */
  public getFeatureRoutes(): FeatureRoutes {
    return { ...this.featureRoutes };
  }

  /**
   * Register custom feature route
   */
  public registerFeatureRoute(feature: string, routes: FeatureRoutes[string]): void {
    this.featureRoutes[feature] = routes;
    log.info(`[DeepLinkService] Registered routes for: ${feature}`);
  }

  /**
   * Cleanup
   */
  public cleanup(): void {
    if (this.linkingSubscription) {
      this.linkingSubscription.remove();
      this.linkingSubscription = null;
    }
    this.pendingDeepLinks = [];
    log.info('[DeepLinkService] Cleaned up');
  }

  /**
   * Get service status
   */
  public getStatus(): {
    isReady: boolean;
    hasNavigationRef: boolean;
    pendingCount: number;
  } {
    return {
      isReady: this.isReady,
      hasNavigationRef: !!this.navigationRef,
      pendingCount: this.pendingDeepLinks.length,
    };
  }

  private parseUrlSegments(url: string): {
    segments: string[];
    params: Record<string, string>;
  } {
    const normalizedUrl = url.trim();

    try {
      const parsed = new URL(normalizedUrl);
      const protocol = parsed.protocol.replace(':', '');

      if (this.supportedSchemes.includes(protocol) || protocol === 'http' || protocol === 'https') {
        const params: Record<string, string> = {};
        parsed.searchParams.forEach((value, key) => {
          params[key] = value;
        });

        const pathSegments = parsed.pathname.split('/').filter(Boolean);
        const hostSegments = parsed.hostname ? [parsed.hostname] : [];

        return {
          segments: [...hostSegments, ...pathSegments],
          params,
        };
      }
    } catch {
      // Fall through to manual parsing for non-URL path values.
    }

    const [pathPart = '', queryString] = normalizedUrl.replace(/^\/+/, '').split('?');
    const params: Record<string, string> = {};

    if (queryString) {
      const searchParams = new URLSearchParams(queryString);
      searchParams.forEach((value, key) => {
        params[key] = value;
      });
    }

    return {
      segments: pathPart.split('/').filter(Boolean),
      params,
    };
  }
}

export default DeepLinkService.getInstance();
