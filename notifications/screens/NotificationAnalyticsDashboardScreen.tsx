/**
 * NotificationAnalyticsDashboardScreen.tsx
 * Analytics dashboard for notification metrics and insights.
 */

import { logger } from '../../shared/logger';

const log = logger.child('NotificationAnalyticsDashboardScreen');

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Screen } from '../../design-system-v2/components/screen';
import { Card } from '../../design-system-v2/components/Card';
import { Chart } from '../../design-system-v2/components/Chart';
import { EmptyState } from '../../design-system-v2/components/EmptyState';
import { HStack, VStack } from '../../design-system-v2/components/Stack';
import { Icon } from '../../design-system-v2/components/Icon';
import { IconButton } from '../../design-system-v2/components/IconButton';
import { SegmentedControl } from '../../design-system-v2/components/SegmentedControl';
import { Text } from '../../design-system-v2/components/Text';
import { spacing } from '../../design-system-v2/tokens';
import { useTheme } from '../../design-system-v2/theme';
import { alert } from '../../design-system-v2/utils/alert';
import { useTranslation } from '../../localization';
import { NotificationAnalytics } from '../core/NotificationAnalytics';
import type { AnalyticsTimeRange, CategoryMetrics, PriorityMetrics } from '../types';

type TimeRangeOption = { label: string; value: AnalyticsTimeRange };

export function NotificationAnalyticsDashboardScreen() {
  const { t } = useTranslation({ ns: 'notifications' });
  const { theme } = useTheme();
  const analytics = NotificationAnalytics.getInstance();

  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRange, setSelectedRange] = useState<AnalyticsTimeRange>('week');
  const [totalSent, setTotalSent] = useState(0);
  const [totalDelivered, setTotalDelivered] = useState(0);
  const [totalInteracted, setTotalInteracted] = useState(0);
  const [totalDismissed, setTotalDismissed] = useState(0);
  const [deliveryRate, setDeliveryRate] = useState(0);
  const [interactionRate, setInteractionRate] = useState(0);
  const [dismissalRate, setDismissalRate] = useState(0);
  const [categoryMetrics, setCategoryMetrics] = useState<CategoryMetrics[]>([]);
  const [priorityMetrics, setPriorityMetrics] = useState<PriorityMetrics[]>([]);
  const [dailyBreakdown, setDailyBreakdown] = useState<
    Array<{ date: string; sent: number; interacted: number }>
  >([]);

  const timeRanges: TimeRangeOption[] = useMemo(
    () => [
      { label: t('analytics.last7Days'), value: 'week' },
      { label: t('analytics.last30Days'), value: 'month' },
    ],
    [t]
  );

  const loadMetrics = useCallback(async () => {
    try {
      const timeMetrics = await analytics.getMetricsByTimeRange(selectedRange);

      setTotalSent(timeMetrics.totalSent);
      setTotalDelivered(timeMetrics.totalDelivered);
      setTotalInteracted(timeMetrics.totalInteracted);
      setTotalDismissed(timeMetrics.totalDismissed);
      setDeliveryRate(timeMetrics.deliveryRate ?? 0);
      setInteractionRate(timeMetrics.interactionRate ?? 0);
      setDismissalRate(timeMetrics.dismissalRate ?? 0);
      setCategoryMetrics(analytics.getCategoryMetrics());
      setPriorityMetrics(analytics.getPriorityMetrics());

      if (timeMetrics.dailyBreakdown) {
        setDailyBreakdown(
          Array.from(timeMetrics.dailyBreakdown.values()).map((day: any) => ({
            date: day.date,
            sent: day.sent,
            interacted: day.interacted,
          }))
        );
      } else {
        setDailyBreakdown([]);
      }
    } catch (error) {
      log.error('[AnalyticsDashboard] Load metrics error:', error);
    } finally {
      setIsLoading(false);
    }
  }, [analytics, selectedRange]);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadMetrics();
    setRefreshing(false);
  }, [loadMetrics]);

  const handleReset = useCallback(() => {
    alert.show({
      title: t('analytics.reset'),
      message: t('analytics.resetConfirm'),
      buttons: [
        { text: t('common.dismiss'), style: 'cancel' },
        {
          text: t('analytics.reset'),
          style: 'destructive',
          onPress: async () => {
            await analytics.resetAnalytics();
            await loadMetrics();
          },
        },
      ],
      type: 'warning',
    });
  }, [analytics, loadMetrics, t]);

  const handleExport = useCallback(async () => {
    try {
      const data = await analytics.exportAnalytics('json');
      const fileUri = `${FileSystem.cacheDirectory}notification-analytics-${Date.now()}.json`;
      await FileSystem.writeAsStringAsync(fileUri, data, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/json',
          dialogTitle: t('analytics.export'),
        });
      } else {
        alert.show(t('analytics.export'), fileUri);
      }
    } catch (error) {
      log.error('[AnalyticsDashboard] Export error:', error);
    }
  }, [analytics, t]);

  const categoryChartData = useMemo(() => {
    return categoryMetrics.map((metric) => ({
      value: metric.totalSent,
      label: metric.category,
    }));
  }, [categoryMetrics]);

  const trendChartData = useMemo(() => {
    return dailyBreakdown.map((day) => ({
      value: day.sent,
      label: day.date.slice(-5),
    }));
  }, [dailyBreakdown]);

  const interactionTrendData = useMemo(() => {
    return dailyBreakdown.map((day) => ({
      value: day.interacted,
      label: day.date.slice(-5),
    }));
  }, [dailyBreakdown]);

  const hasData = totalSent > 0;

  return (
    <Screen
      preset="default"
      headerTitle={t('analytics.title')}
      headerActions={
        <HStack space={1}>
          <IconButton icon="download" onPress={handleExport} size="sm" />
          <IconButton icon="trash-2" onPress={handleReset} size="sm" />
        </HStack>
      }
      scroll
    >
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ paddingBottom: spacing[6] }}
      >
        <VStack space={4} p={4}>
          <SegmentedControl
            options={timeRanges}
            value={selectedRange}
            onValueChange={(value) => setSelectedRange(value as AnalyticsTimeRange)}
          />

          {!hasData && !isLoading ? (
            <EmptyState
              icon="bar-chart-2"
              title={t('analytics.noData')}
              description={t('analytics.noDataDescription')}
            />
          ) : (
            <>
              <Text variant="h2" color={theme.colors.text.primary}>
                {t('analytics.overview')}
              </Text>
              <HStack space={2} style={{ flexWrap: 'wrap' }}>
                <MetricCard
                  icon="send"
                  label={t('analytics.totalSent')}
                  value={totalSent}
                  color={theme.colors.primary.main}
                />
                <MetricCard
                  icon="check-circle"
                  label={t('analytics.totalDelivered')}
                  value={totalDelivered}
                  color={theme.colors.text.success}
                />
                <MetricCard
                  icon="mouse-pointer"
                  label={t('analytics.totalInteracted')}
                  value={totalInteracted}
                  color={theme.colors.secondary.main}
                />
                <MetricCard
                  icon="x-circle"
                  label={t('analytics.totalDismissed')}
                  value={totalDismissed}
                  color={theme.colors.text.warning}
                />
              </HStack>

              <Text variant="h2" color={theme.colors.text.primary}>
                {t('analytics.engagement')}
              </Text>
              <HStack space={2} style={{ flexWrap: 'wrap' }}>
                <RateCard
                  label={t('analytics.deliveryRate')}
                  value={deliveryRate}
                  color={theme.colors.text.success}
                />
                <RateCard
                  label={t('analytics.interactionRate')}
                  value={interactionRate}
                  color={theme.colors.secondary.main}
                />
                <RateCard
                  label={t('analytics.dismissalRate')}
                  value={dismissalRate}
                  color={theme.colors.text.warning}
                />
              </HStack>

              {trendChartData.length > 1 && (
                <>
                  <Text variant="h2" color={theme.colors.text.primary}>
                    {t('analytics.trends')}
                  </Text>
                  <Card variant="elevated">
                    <VStack p={4}>
                      <Chart
                        type="area"
                        series={[
                          {
                            data: trendChartData,
                            color: theme.colors.primary.main,
                            label: t('analytics.totalSent'),
                          },
                          {
                            data: interactionTrendData,
                            color: theme.colors.secondary.main,
                            label: t('analytics.totalInteracted'),
                          },
                        ]}
                        height={200}
                        showGrid
                        showXLabels
                        showYLabels
                        showLegend
                        legendPosition="bottom"
                        animate
                        enableTooltip
                        gradientFill
                      />
                    </VStack>
                  </Card>
                </>
              )}

              {categoryChartData.length > 0 && (
                <>
                  <Text variant="h2" color={theme.colors.text.primary}>
                    {t('analytics.byCategory')}
                  </Text>
                  <Card variant="elevated">
                    <VStack p={4}>
                      <Chart
                        type="bar"
                        data={categoryChartData}
                        height={200}
                        showGrid
                        showXLabels
                        showYLabels
                        animate
                        enableTooltip
                      />
                    </VStack>
                  </Card>
                </>
              )}

              {priorityMetrics.length > 0 && (
                <>
                  <Text variant="h2" color={theme.colors.text.primary}>
                    {t('analytics.byPriority')}
                  </Text>
                  <Card variant="elevated">
                    <VStack p={4}>
                      <Chart
                        type="donut"
                        data={priorityMetrics.map((metric) => ({
                          value: metric.totalSent,
                          label: metric.priority,
                        }))}
                        height={200}
                        showLegend
                        legendPosition="bottom"
                        animate
                      />
                    </VStack>
                  </Card>
                </>
              )}
            </>
          )}
        </VStack>
      </ScrollView>
    </Screen>
  );
}

interface MetricCardProps {
  icon: string;
  label: string;
  value: number;
  color: string;
}

function MetricCard({ icon, label, value, color }: MetricCardProps) {
  const { theme } = useTheme();

  return (
    <Card variant="elevated" flex={1} minWidth={spacing[36]}>
      <VStack space={1} p={4}>
        <HStack space={1} align="center">
          <Icon name={icon as any} size={16} color={color} />
          <Text variant="caption" style={{ color: theme.colors.text.secondary }}>
            {label}
          </Text>
        </HStack>
        <Text variant="h1" color={theme.colors.text.primary}>
          {value.toLocaleString()}
        </Text>
      </VStack>
    </Card>
  );
}

interface RateCardProps {
  label: string;
  value: number;
  color: string;
}

function RateCard({ label, value, color }: RateCardProps) {
  const { theme } = useTheme();

  return (
    <Card variant="elevated" flex={1} minWidth={spacing[24]}>
      <VStack space={1} align="center" p={4}>
        <Text variant="caption" style={{ color: theme.colors.text.secondary }}>
          {label}
        </Text>
        <Text variant="h1" color={color}>
          {value}%
        </Text>
      </VStack>
    </Card>
  );
}

export default NotificationAnalyticsDashboardScreen;
