import React, { useCallback, useMemo } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useTranslation } from '../../localization';
import {
  ActionSheet,
  type ActionSheetOption,
  type ActionSheetSection,
} from '../../design-system-v2/components/ActionSheet';
import { FEATURE_REGISTRY } from '../constants/featureRegistry';
import type { FeatureId, FeatureRegistryItem } from '../constants/featureRegistry';
import { useRecentFeatures } from '../hooks/useRecentFeatures';
import type { MainStackParamList } from '../navigation/MainNavigator';
import { useHomePreferencesStore } from '../stores/homePreferencesStore';

type NavigationProp = NativeStackNavigationProp<MainStackParamList>;

type NavigationLike = {
  navigate: (routeName: string, params?: object) => void;
  getParent?: () => NavigationLike | undefined;
  getState?: () => { routeNames?: string[] } | undefined;
};

type CommandDestination = {
  route: string;
  getParams?: () => object | undefined;
};

type CommandAction = {
  id: string;
  featureId: FeatureId;
  icon: string;
  labelKey: string;
  defaultLabel: string;
  destination: CommandDestination;
};

const FEATURE_ID_SET = new Set<FeatureId>(FEATURE_REGISTRY.map((feature) => feature.id));

function isFeatureId(value: string): value is FeatureId {
  return FEATURE_ID_SET.has(value as FeatureId);
}

function uniqueFeatureIds(groups: ReadonlyArray<ReadonlyArray<FeatureId>>): FeatureId[] {
  const seen = new Set<FeatureId>();
  const next: FeatureId[] = [];

  groups.forEach((group) => {
    group.forEach((featureId) => {
      if (seen.has(featureId)) {
        return;
      }
      seen.add(featureId);
      next.push(featureId);
    });
  });

  return next;
}

function getLocalDateString(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function navigateToRootRoute(navigation: NavigationLike, routeName: string, params?: object): void {
  let current: NavigationLike | undefined = navigation;

  while (current) {
    const routeNames = current.getState?.()?.routeNames;
    if (routeNames?.includes(routeName)) {
      current.navigate(routeName, params);
      return;
    }
    current = current.getParent?.();
  }

  navigation.navigate(routeName, params);
}

const PRIMARY_ACTIONS: ReadonlyArray<CommandAction> = [
  {
    id: 'add-task',
    featureId: 'tasks',
    icon: 'check-square',
    labelKey: 'command.addTask',
    defaultLabel: 'Add task',
    destination: {
      route: 'Tasks',
      getParams: () => ({
        screen: 'TaskCreate',
      }),
    },
  },
];

function createActionOption(
  action: CommandAction,
  t: ReturnType<typeof useTranslation>['t'],
  navigateToDestination: (featureId: FeatureId, destination: CommandDestination) => void,
  options: { showContext?: boolean } = {}
): ActionSheetOption {
  const feature = FEATURE_REGISTRY.find((item) => item.id === action.featureId);
  const featureTitle = feature
    ? t(`${feature.translationKey}.title`, { defaultValue: feature.id })
    : action.featureId;

  return {
    label: t(action.labelKey, { defaultValue: action.defaultLabel }),
    description: options.showContext
      ? t('command.actionContext', {
          defaultValue: `Action in ${featureTitle}`,
          feature: featureTitle,
        })
      : undefined,
    icon: action.icon as any,
    testID: `qa.component.command-sheet.action.${action.id}`,
    onPress: () => navigateToDestination(action.featureId, action.destination),
  };
}

export function UniversalCommandSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation({ ns: 'common' });
  const navigation = useNavigation<NavigationProp>();
  const { recentFeatures, trackFeature } = useRecentFeatures();
  const favoriteFeatures = useHomePreferencesStore((state) => state.favoriteFeatures);
  const customTabs = useHomePreferencesStore((state) => state.customTabs);
  const spaces = useHomePreferencesStore((state) => state.spaces);

  const navigateToDestination = useCallback(
    (featureId: FeatureId, destination: CommandDestination) => {
      trackFeature(featureId);
      navigateToRootRoute(
        navigation as unknown as NavigationLike,
        destination.route,
        destination.getParams?.()
      );
    },
    [navigation, trackFeature]
  );

  const orderedPrimaryActions = useMemo<ReadonlyArray<CommandAction>>(() => {
    const recentRank = new Map<FeatureId, number>(
      recentFeatures.map((featureId, index) => [featureId, index])
    );

    return [...PRIMARY_ACTIONS].sort((a, b) => {
      const aRank = recentRank.get(a.featureId) ?? Number.MAX_SAFE_INTEGER;
      const bRank = recentRank.get(b.featureId) ?? Number.MAX_SAFE_INTEGER;
      return aRank - bRank;
    });
  }, [recentFeatures]);

  const continueAction = useMemo(
    () => orderedPrimaryActions.find((action) => recentFeatures.includes(action.featureId)) ?? null,
    [orderedPrimaryActions, recentFeatures]
  );

  const continueOptions = useMemo<ActionSheetOption[]>(
    () => (continueAction ? [createActionOption(continueAction, t, navigateToDestination)] : []),
    [continueAction, navigateToDestination, t]
  );

  const suggestedOptions = useMemo<ActionSheetOption[]>(
    () =>
      orderedPrimaryActions
        .filter((action) => action.id !== continueAction?.id)
        .slice(0, 4)
        .map((action) => createActionOption(action, t, navigateToDestination)),
    [continueAction?.id, navigateToDestination, orderedPrimaryActions, t]
  );

  const moreOptions = useMemo<ActionSheetOption[]>(
    () =>
      orderedPrimaryActions
        .filter((action) => action.id !== continueAction?.id)
        .slice(4)
        .map((action) => createActionOption(action, t, navigateToDestination)),
    [continueAction?.id, navigateToDestination, orderedPrimaryActions, t]
  );

  const surfacedActionFeatureIds = useMemo(
    () =>
      new Set<FeatureId>([
        ...(continueAction ? [continueAction.featureId] : []),
        ...orderedPrimaryActions
          .filter((action) => action.id !== continueAction?.id)
          .slice(0, 4)
          .map((action) => action.featureId),
      ]),
    [continueAction, orderedPrimaryActions]
  );

  const recentOptions = useMemo<ActionSheetOption[]>(() => {
    const options: ActionSheetOption[] = [];

    recentFeatures.slice(0, 4).forEach((featureId) => {
      if (surfacedActionFeatureIds.has(featureId)) {
        return;
      }

      const feature = FEATURE_REGISTRY.find((item) => item.id === featureId);

      if (!feature) {
        return;
      }

      options.push({
        label: t(`${feature.translationKey}.title`, { defaultValue: feature.id }),
        icon: feature.icon as any,
        testID: `qa.component.command-sheet.recent.${feature.id}`,
        onPress: () => navigateToDestination(feature.id, { route: feature.route }),
      });
    });

    return options;
  }, [navigateToDestination, recentFeatures, surfacedActionFeatureIds, t]);

  const allActionOptions = useMemo<ActionSheetOption[]>(
    () =>
      PRIMARY_ACTIONS.map((action) =>
        createActionOption(action, t, navigateToDestination, { showContext: true })
      ),
    [navigateToDestination, t]
  );

  const allFeatureOptions = useMemo<ActionSheetOption[]>(() => {
    const tabFeatureIds = customTabs.map((tab) => tab.id).filter(isFeatureId);
    const spaceFeatureIds = spaces.flatMap((space) => space.featureIds);
    const orderedFeatureIds = uniqueFeatureIds([
      favoriteFeatures,
      recentFeatures,
      tabFeatureIds,
      spaceFeatureIds,
      FEATURE_REGISTRY.map((feature) => feature.id),
    ]);

    return orderedFeatureIds
      .map((featureId) => FEATURE_REGISTRY.find((feature) => feature.id === featureId))
      .filter((feature): feature is FeatureRegistryItem => Boolean(feature))
      .map((feature) => ({
        label: t(`${feature.translationKey}.title`, { defaultValue: feature.id }),
        description: t('command.featureContext', { defaultValue: 'Feature' }),
        icon: feature.icon as any,
        badge: favoriteFeatures.includes(feature.id)
          ? t('command.favoriteBadge', { defaultValue: 'Pinned' })
          : recentFeatures.includes(feature.id)
            ? t('command.recentBadge', { defaultValue: 'Recent' })
            : undefined,
        badgeVariant: favoriteFeatures.includes(feature.id) ? 'info' : 'default',
        testID: `qa.component.command-sheet.feature.${feature.id}`,
        onPress: () => navigateToDestination(feature.id, { route: feature.route }),
      }));
  }, [customTabs, favoriteFeatures, navigateToDestination, recentFeatures, spaces, t]);

  const searchSections = useMemo<ActionSheetSection[]>(
    () => [
      {
        title: t('command.actions', { defaultValue: 'Actions' }),
        options: allActionOptions,
      },
      {
        title: t('command.features', { defaultValue: 'Features' }),
        options: allFeatureOptions,
      },
    ],
    [allActionOptions, allFeatureOptions, t]
  );

  const sections = useMemo<ActionSheetSection[]>(() => {
    const nextSections: ActionSheetSection[] = [];

    if (continueOptions.length > 0) {
      nextSections.push({
        title: t('command.continue', { defaultValue: 'Continue' }),
        options: continueOptions,
      });
    }

    nextSections.push({
      title: t('command.suggested', { defaultValue: 'Suggested' }),
      options: suggestedOptions,
    });

    if (moreOptions.length > 0) {
      nextSections.push({
        title: t('command.moreActions', { defaultValue: 'More actions' }),
        options: moreOptions,
      });
    }

    if (recentOptions.length > 0) {
      nextSections.push({
        title: t('command.recent', { defaultValue: 'Recent features' }),
        options: recentOptions,
      });
    }

    return nextSections;
  }, [continueOptions, moreOptions, recentOptions, suggestedOptions, t]);

  return (
    <ActionSheet
      visible={visible}
      onClose={onClose}
      size="md"
      density="compact"
      variant="glass"
      title={t('command.title', { defaultValue: 'What do you want to do?' })}
      description={t('command.subtitle', {
        defaultValue: 'Fast capture and recent features.',
      })}
      sections={sections}
      searchSections={searchSections}
      searchable
      searchPlaceholder={t('command.search', { defaultValue: 'Search action or feature...' })}
      showCancel={false}
      testID="qa.component.command-sheet.root"
    />
  );
}
