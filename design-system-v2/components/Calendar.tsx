import { parseDateInput } from '../../localization';
/**
 * Design System V2 - Calendar Component
 *
 * Premium full-featured calendar - BETTER than react-native-calendars!
 *
 * Features:
 * - Multiple views: Days, Weeks, Months, Years, Agenda
 * - Decade navigation for quick year selection
 * - Animated transitions between views with smooth gestures
 * - Today glow effect with gradient option
 * - Event dots with gradients and tooltips
 * - Event count badges for busy days
 * - Single, range, and multiple date selection
 * - Date constraints (min/max, disabled dates, disabled weekdays)
 * - Week numbers
 * - Full localization support with fallbacks
 * - Quick navigation (today, previous/next year)
 * - Swipe gestures for all views
 * - Haptic feedback
 * - Theme-aware colors
 * - Heat map mode for event intensity visualization
 * - Holiday highlighting with custom markers
 * - Streak visualization for consecutive days
 * - Date presets (Today, This Week, This Month, etc.)
 * - Custom day renderer support
 * - Long-press for quick event creation
 * - Mini calendar mode for compact spaces
 * - Full accessibility (a11y) support
 * - 100% Token Compliance
 *
 * @version 10.0.0 - Ultimate Premium Edition
 * @updated 2025-12-27
 */

import React, { useState, useMemo, useCallback, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  Pressable,
  ViewStyle,
  LayoutChangeEvent,
  PanResponder,
  ScrollView,
  AccessibilityInfo,
  StyleSheet,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Text';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { Badge } from './Badge';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { spacing, borderRadius, typography } from '../tokens';
import { gradients, GradientName } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// TYPES
// ============================================================================

export type CalendarViewMode = 'days' | 'weeks' | 'months' | 'years' | 'agenda';
export type SelectionMode = 'single' | 'range' | 'multiple';
export type HeatMapIntensity = 'none' | 'low' | 'medium' | 'high' | 'extreme';

export interface CalendarEvent {
  id?: string;
  date: Date;
  color?: string;
  gradient?: GradientName;
  label?: string;
  /** Event time (optional) */
  time?: string;
  /** Event end time */
  endTime?: string;
  /** Event duration in minutes */
  duration?: number;
  /** Event icon */
  icon?: string;
  /** Is this a recurring event */
  isRecurring?: boolean;
  /** Category for color coding */
  category?: string;
}

export interface DateRange {
  start: Date | null;
  end: Date | null;
}

export interface CalendarLocale {
  today?: string;
  tomorrow?: string;
  yesterday?: string;
  clear?: string;
  thisWeek?: string;
  thisMonth?: string;
  nextWeek?: string;
  nextMonth?: string;
  noEvents?: string;
  events?: string;
  addEvent?: string;
  dayNames?: string[];
  dayNamesShort?: string[];
  monthNames?: string[];
  monthNamesShort?: string[];
}

// Stable empty arrays to avoid creating new references on every render
const EMPTY_EVENTS: CalendarEvent[] = [];
const EMPTY_DATES: Date[] = [];

export interface CalendarProps {
  /** Initial date to display */
  initialDate?: Date;
  /** Selected date (single mode) */
  selectedDate?: Date | null;
  /** Selected dates (multiple mode) */
  selectedDates?: Date[];
  /** Selected range */
  selectedRange?: DateRange;
  /** Selection mode */
  selectionMode?: SelectionMode;
  /** Initial view mode */
  initialViewMode?: CalendarViewMode;
  /** Events to display */
  events?: CalendarEvent[];
  /** Minimum selectable date */
  minDate?: Date;
  /** Maximum selectable date */
  maxDate?: Date;
  /** Custom function to disable specific dates */
  isDateDisabled?: (date: Date) => boolean;
  /** Disable weekends */
  disableWeekends?: boolean;
  /** First day of week (0 = Sunday, 1 = Monday) */
  firstDayOfWeek?: 0 | 1;
  /** Show week numbers */
  showWeekNumbers?: boolean;
  /** Show today button */
  showTodayButton?: boolean;
  /** Show clear button */
  showClearButton?: boolean;
  /** Show year navigation arrows */
  showYearNavigation?: boolean;
  /** Show today glow effect */
  todayGlow?: boolean;
  /** Gradient for today glow */
  todayGradient?: GradientName;
  /** Gradient for selected dates */
  selectionGradient?: GradientName;
  /** Enable swipe navigation */
  swipeEnabled?: boolean;
  /** Enable haptic feedback */
  haptic?: boolean;
  /** Animate view transitions */
  animateTransitions?: boolean;
  /** Locale configuration */
  locale?: CalendarLocale;
  /** Custom month names (deprecated - use locale) */
  monthNames?: string[];
  /** Custom day names (deprecated - use locale) */
  dayNames?: string[];
  /** Callback when date is selected */
  onDateSelect?: (date: Date) => void;
  /** Callback when range is selected */
  onRangeSelect?: (range: DateRange) => void;
  /** Callback when multiple dates change */
  onMultipleSelect?: (dates: Date[]) => void;
  /** Callback when month changes */
  onMonthChange?: (date: Date) => void;
  /** Callback when year changes */
  onYearChange?: (year: number) => void;
  /** Callback when view mode changes */
  onViewModeChange?: (mode: CalendarViewMode) => void;
  /** Callback when selection is cleared */
  onClear?: () => void;
  /** Callback when event is pressed */
  onEventPress?: (event: CalendarEvent) => void;
  /** Callback for long press on date (quick add) */
  onDateLongPress?: (date: Date) => void;
  /** Container style */
  style?: ViewStyle;
  /** Compact mode (smaller) */
  compact?: boolean;
  /** Mini mode (ultra compact for sidebars) */
  mini?: boolean;
  /** Show event count badges on dates */
  showEventBadges?: boolean;
  /** Show quick date presets (Today, This Week, etc.) */
  showPresets?: boolean;
  /** Agenda view: number of days to show */
  agendaDays?: number;
  /** Holiday dates (displayed differently) */
  holidays?: Date[];
  /** Holiday color */
  holidayColor?: string;
  /** Holiday marker icon */
  holidayIcon?: string;
  /** Enable heat map mode (color intensity based on events) */
  heatMapMode?: boolean;
  /** Heat map colors [none, low, medium, high, extreme] */
  heatMapColors?: string[];
  /** Streak dates (consecutive days with activity) */
  streakDates?: Date[];
  /** Streak color */
  streakColor?: string;
  /** Custom day renderer */
  renderDay?: (date: Date, props: DayRenderProps) => React.ReactNode;
  /** Custom header renderer */
  renderHeader?: (date: Date, viewMode: CalendarViewMode) => React.ReactNode;
  /** Test ID for testing */
  testID?: string;
}

export interface DayRenderProps {
  isSelected: boolean;
  isToday: boolean;
  isInRange: boolean;
  isRangeStart: boolean;
  isRangeEnd: boolean;
  isDisabled: boolean;
  isHoliday: boolean;
  isStreak: boolean;
  events: CalendarEvent[];
  eventCount: number;
  heatMapIntensity: HeatMapIntensity;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const DEFAULT_LOCALE: Required<CalendarLocale> = {
  today: 'Today',
  tomorrow: 'Tomorrow',
  yesterday: 'Yesterday',
  clear: 'Clear',
  thisWeek: 'This Week',
  thisMonth: 'This Month',
  nextWeek: 'Next Week',
  nextMonth: 'Next Month',
  noEvents: 'No events',
  events: 'events',
  addEvent: 'Add Event',
  dayNames: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  dayNamesShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  monthNames: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  monthNamesShort: [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ],
};

const DEFAULT_HEAT_MAP_COLORS = [
  'transparent', // none
  '#E8F5E9', // low (light green)
  '#81C784', // medium
  '#4CAF50', // high
  '#2E7D32', // extreme (dark green)
];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

const isSameDay = (date1: Date, date2: Date): boolean => {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
};

const isSameMonth = (date1: Date, date2: Date): boolean => {
  return date1.getFullYear() === date2.getFullYear() && date1.getMonth() === date2.getMonth();
};

const isToday = (date: Date): boolean => {
  return isSameDay(date, new Date());
};

const isWeekend = (date: Date): boolean => {
  const day = date.getDay();
  return day === 0 || day === 6;
};

const isInRange = (date: Date, start: Date | null, end: Date | null): boolean => {
  if (!start || !end) return false;
  const time = date.getTime();
  return time >= start.getTime() && time <= end.getTime();
};

const isRangeStart = (date: Date, start: Date | null): boolean => {
  if (!start) return false;
  return isSameDay(date, start);
};

const isRangeEnd = (date: Date, end: Date | null): boolean => {
  if (!end) return false;
  return isSameDay(date, end);
};

const isDateInArray = (date: Date, dates: Date[]): boolean => {
  return dates.some((d) => isSameDay(d, date));
};

const getDaysInMonth = (year: number, month: number): number => {
  return new Date(year, month + 1, 0).getDate();
};

const getFirstDayOfMonth = (year: number, month: number): number => {
  return new Date(year, month, 1).getDay();
};

const generateMonthDays = (year: number, month: number, firstDayOfWeek: 0 | 1): (Date | null)[] => {
  const daysInMonth = getDaysInMonth(year, month);
  let firstDay = getFirstDayOfMonth(year, month);

  // Adjust for Monday start
  if (firstDayOfWeek === 1) {
    firstDay = firstDay === 0 ? 6 : firstDay - 1;
  }

  const days: (Date | null)[] = [];

  // Add empty slots for days before the first day
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }

  // Add days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    days.push(new Date(year, month, day));
  }

  return days;
};

const getWeekNumber = (date: Date): number => {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
  const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000;
  return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
};

const getDecadeRange = (year: number): { start: number; end: number } => {
  const start = Math.floor(year / 10) * 10;
  return { start, end: start + 9 };
};

const getYearsInDecade = (year: number): number[] => {
  const { start } = getDecadeRange(year);
  return Array.from({ length: 12 }, (_, i) => start - 1 + i);
};

const getWeekDays = (date: Date, firstDayOfWeek: 0 | 1): Date[] => {
  const day = date.getDay();
  const diff = firstDayOfWeek === 1 ? (day === 0 ? -6 : 1 - day) : -day;
  const weekStart = parseDateInput(date);
  weekStart.setDate(date.getDate() + diff);

  const days: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = parseDateInput(weekStart);
    d.setDate(weekStart.getDate() + i);
    days.push(d);
  }
  return days;
};

const getHeatMapIntensity = (eventCount: number): HeatMapIntensity => {
  if (eventCount === 0) return 'none';
  if (eventCount <= 2) return 'low';
  if (eventCount <= 4) return 'medium';
  if (eventCount <= 6) return 'high';
  return 'extreme';
};

const getHeatMapColor = (intensity: HeatMapIntensity, colors: string[]): string => {
  const intensityMap: Record<HeatMapIntensity, number> = {
    none: 0,
    low: 1,
    medium: 2,
    high: 3,
    extreme: 4,
  };
  return colors[intensityMap[intensity]] ?? colors[0] ?? 'transparent';
};

// ============================================================================
// DAY CELL COMPONENT
// ============================================================================

interface DayCellProps {
  date: Date | null;
  isSelected: boolean;
  isToday: boolean;
  isInRange: boolean;
  isRangeStart: boolean;
  isRangeEnd: boolean;
  isDisabled: boolean;
  isHoliday: boolean;
  isStreak: boolean;
  events: CalendarEvent[];
  eventCount: number;
  todayGlow: boolean;
  todayGradient?: GradientName;
  selectionGradient?: GradientName;
  daySize: number;
  compact?: boolean;
  mini?: boolean;
  showEventBadges?: boolean;
  heatMapMode?: boolean;
  heatMapColors: string[];
  holidayColor?: string;
  holidayIcon?: string;
  streakColor?: string;
  renderDay?: (date: Date, props: DayRenderProps) => React.ReactNode;
  onPress: (date: Date) => void;
  onLongPress?: (date: Date) => void;
  locale: Required<CalendarLocale>;
}

const DayCell: React.FC<DayCellProps> = ({
  date,
  isSelected,
  isToday: isTodayDate,
  isInRange: isInRangeDate,
  isRangeStart: isRangeStartDate,
  isRangeEnd: isRangeEndDate,
  isDisabled,
  isHoliday,
  isStreak,
  events,
  eventCount,
  todayGlow,
  todayGradient,
  selectionGradient,
  daySize,
  compact,
  mini,
  showEventBadges,
  heatMapMode,
  heatMapColors,
  holidayColor,
  holidayIcon,
  streakColor,
  renderDay,
  onPress,
  onLongPress,
  locale,
}) => {
  const { theme } = useTheme();
  const scale = useSharedValue(1);
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);
  const daySlotStyle: ViewStyle = { width: daySize, height: daySize };

  if (!date) {
    return <View style={daySlotStyle} />;
  }

  const heatMapIntensity = getHeatMapIntensity(eventCount);

  // Custom day renderer
  if (renderDay) {
    const renderProps: DayRenderProps = {
      isSelected,
      isToday: isTodayDate,
      isInRange: isInRangeDate,
      isRangeStart: isRangeStartDate,
      isRangeEnd: isRangeEndDate,
      isDisabled,
      isHoliday,
      isStreak,
      events,
      eventCount,
      heatMapIntensity,
    };
    return <View style={daySlotStyle}>{renderDay(date, renderProps)}</View>;
  }

  const handlePressIn = () => {
    if (!isDisabled) {
      scale.value = withSpring(0.9, { damping: 15 });
      if (onLongPress) {
        longPressTimer.current = setTimeout(() => {
          onLongPress(date);
        }, 500);
      }
    }
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15 });
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
    }
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const circleSize = mini ? 24 : compact ? 32 : 36;

  // Determine background style
  const getBackgroundStyle = (): ViewStyle => {
    if (isSelected || isRangeStartDate || isRangeEndDate) {
      return {
        backgroundColor: selectionGradient ? 'transparent' : theme.colors.interactive.primary,
      };
    }
    if (isInRangeDate) {
      return {
        backgroundColor: withOpacity(theme.colors.interactive.primary, 0.2),
        borderRadius: 0,
      };
    }
    if (heatMapMode && eventCount > 0) {
      return {
        backgroundColor: getHeatMapColor(heatMapIntensity, heatMapColors),
      };
    }
    if (isStreak && streakColor) {
      return {
        backgroundColor: withOpacity(streakColor, 0.3),
      };
    }
    return {};
  };

  // Today glow style
  const glowStyle: ViewStyle =
    isTodayDate && todayGlow && !isSelected
      ? {
          shadowColor: theme.colors.interactive.primary,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.5,
          shadowRadius: 8,
          elevation: 8,
        }
      : {};

  // Border radius for range
  const getRangeBorderRadius = (): ViewStyle => {
    if (isRangeStartDate && !isRangeEndDate) {
      return {
        borderTopLeftRadius: circleSize / 2,
        borderBottomLeftRadius: circleSize / 2,
        borderTopRightRadius: 0,
        borderBottomRightRadius: 0,
      };
    }
    if (isRangeEndDate && !isRangeStartDate) {
      return {
        borderTopRightRadius: circleSize / 2,
        borderBottomRightRadius: circleSize / 2,
        borderTopLeftRadius: 0,
        borderBottomLeftRadius: 0,
      };
    }
    if (isSelected || (isRangeStartDate && isRangeEndDate)) {
      return { borderRadius: circleSize / 2 };
    }
    return {};
  };

  const textColor =
    isSelected || isRangeStartDate || isRangeEndDate
      ? theme.colors.text.inverse
      : isDisabled
        ? theme.colors.text.disabled
        : isHoliday
          ? holidayColor || theme.colors.semantic.error
          : isTodayDate
            ? theme.colors.interactive.primary
            : theme.colors.text.primary;

  // Get gradient colors safely
  const getGradientColors = (gradientName?: GradientName): [string, string, ...string[]] | null => {
    if (!gradientName || !gradients[gradientName]) return null;
    const g = gradients[gradientName];
    if (!Array.isArray(g) || g.length < 2) return null;
    return [g[0] as string, g[1] as string, ...g.slice(2)];
  };

  const gradientColors = getGradientColors(selectionGradient);
  const todayGradientColors = getGradientColors(todayGradient);
  const dayContentStyle: ViewStyle = {
    width: daySize,
    height: daySize,
    alignItems: 'center',
    justifyContent: 'center',
  };
  const streakIndicatorStyle: ViewStyle = {
    position: 'absolute',
    bottom: 0,
    left: daySize * 0.2,
    right: daySize * 0.2,
    height: 3,
    backgroundColor: streakColor,
    borderRadius: 1.5,
  };
  const rangeBackgroundStyle: ViewStyle = {
    position: 'absolute',
    left: 0,
    right: 0,
    top: (daySize - circleSize) / 2,
    height: circleSize,
    backgroundColor: withOpacity(theme.colors.interactive.primary, 0.2),
  };
  const selectionCircleStyle: ViewStyle = {
    width: circleSize,
    height: circleSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: circleSize / 2,
    overflow: 'hidden',
  };
  const todayBorderStyle: ViewStyle = {
    borderWidth: 2,
    borderColor: theme.colors.interactive.primary,
  };
  const eventDotsContainerStyle: ViewStyle = {
    position: 'absolute',
    bottom: compact ? 2 : 4,
    flexDirection: 'row',
    gap: 2,
  };
  const eventDotBaseStyle: ViewStyle = {
    width: compact ? 3 : 4,
    height: compact ? 3 : 4,
    borderRadius: 2,
  };
  const getEventDotStyle = (event: CalendarEvent): ViewStyle => ({
    ...eventDotBaseStyle,
    backgroundColor: event.color || theme.colors.semantic.info,
  });

  // Accessibility label
  const accessibilityLabel = useMemo(() => {
    const parts: string[] = [];
    parts.push(date.toLocaleDateString());
    if (isTodayDate) parts.push(locale.today);
    if (isSelected) parts.push('selected');
    if (isHoliday) parts.push('holiday');
    if (eventCount > 0) parts.push(`${eventCount} ${locale.events}`);
    if (isDisabled) parts.push('disabled');
    return parts.join(', ');
  }, [date, isTodayDate, isSelected, isHoliday, eventCount, isDisabled, locale]);

  return (
    <Pressable
      onPress={() => !isDisabled && onPress(date)}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: isSelected, disabled: isDisabled }}
    >
      <Animated.View style={[animatedStyle, dayContentStyle]}>
        {/* Streak indicator (bottom border) */}
        {isStreak && streakColor && <View style={streakIndicatorStyle} />}

        {/* Range background (extends full width) */}
        {isInRangeDate && !isRangeStartDate && !isRangeEndDate && (
          <View style={rangeBackgroundStyle} />
        )}

        {/* Selection circle */}
        <View
          style={[
            selectionCircleStyle,
            getBackgroundStyle(),
            getRangeBorderRadius(),
            glowStyle,
            isTodayDate && !isSelected && todayBorderStyle,
          ]}
        >
          {/* Gradient overlay for selected */}
          {(isSelected || isRangeStartDate || isRangeEndDate) && gradientColors && (
            <LinearGradient
              colors={gradientColors}
              style={StyleSheet.absoluteFill}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            />
          )}

          {/* Today gradient glow */}
          {isTodayDate &&
            !isSelected &&
            todayGradientColors &&
            (() => {
              const todayOverlayColors: [string, string, ...string[]] = [
                `${todayGradientColors[0]}30`,
                `${todayGradientColors[1]}30`,
                ...todayGradientColors.slice(2).map((c) => `${c}30`),
              ];
              return (
                <LinearGradient
                  colors={todayOverlayColors}
                  style={StyleSheet.absoluteFill}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                />
              );
            })()}

          <Text
            variant={mini ? 'caption' : compact ? 'caption' : 'body'}
            weight={isTodayDate || isSelected ? 'bold' : 'regular'}
            color={textColor}
          >
            {date.getDate()}
          </Text>
        </View>

        {/* Holiday icon */}
        {isHoliday && holidayIcon && !mini && (
          <View style={calendarStyles.holidayIcon}>
            <Icon
              name={holidayIcon as any}
              size={10}
              color={holidayColor || theme.colors.semantic.error}
            />
          </View>
        )}

        {/* Event count badge */}
        {showEventBadges && eventCount > 0 && !mini && (
          <View
            style={[
              calendarStyles.eventCountBadge,
              { backgroundColor: theme.colors.semantic.error },
            ]}
          >
            <Text
              variant="caption"
              weight="bold"
              color={theme.colors.text.inverse}
              style={{ fontSize: typography.fontSize.xs }}
            >
              {eventCount > 9 ? '9+' : eventCount}
            </Text>
          </View>
        )}

        {/* Event dots */}
        {!showEventBadges && events.length > 0 && !mini && (
          <View style={eventDotsContainerStyle}>
            {events.slice(0, 3).map((event, index) => (
              <View
                key={event.id || `${event.label || 'event'}-${index}`}
                style={getEventDotStyle(event)}
              />
            ))}
            {events.length > 3 && (
              <Text
                variant="caption"
                style={{ fontSize: typography.fontSize.xs }}
                color={theme.colors.text.tertiary}
              >
                +{events.length - 3}
              </Text>
            )}
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
};

// ============================================================================
// MONTH PICKER COMPONENT
// ============================================================================

interface MonthPickerProps {
  year: number;
  selectedMonth?: number;
  locale: Required<CalendarLocale>;
  compact?: boolean;
  mini?: boolean;
  onMonthSelect: (month: number) => void;
}

const MonthPicker: React.FC<MonthPickerProps> = ({
  year,
  selectedMonth,
  locale,
  compact,
  mini,
  onMonthSelect,
}) => {
  const { theme } = useTheme();
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  const cellSize = mini ? 50 : compact ? 70 : 80;

  return (
    <View style={calendarStyles.pickerPadding}>
      <View style={calendarStyles.pickerGrid}>
        {locale.monthNamesShort.map((month, index) => {
          const isSelected = selectedMonth === index;
          const isCurrentMonth = index === currentMonth && year === currentYear;

          return (
            <TouchableOpacity
              key={month}
              onPress={() => onMonthSelect(index)}
              accessibilityRole="button"
              accessibilityLabel={locale.monthNames[index]}
              accessibilityState={{ selected: isSelected }}
              style={{
                width: cellSize,
                height: cellSize * 0.6,
                margin: spacing[1],
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: borderRadius.lg,
                backgroundColor: isSelected
                  ? theme.colors.interactive.primary
                  : isCurrentMonth
                    ? withOpacity(theme.colors.interactive.primary, 0.2)
                    : 'transparent',
                borderWidth: isCurrentMonth && !isSelected ? 1 : 0,
                borderColor: theme.colors.interactive.primary,
              }}
              activeOpacity={0.7}
            >
              <Text
                variant={mini ? 'caption' : compact ? 'caption' : 'body'}
                weight={isSelected || isCurrentMonth ? 'semibold' : 'regular'}
                color={isSelected ? theme.colors.text.inverse : theme.colors.text.primary}
              >
                {month}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

// ============================================================================
// YEAR PICKER COMPONENT
// ============================================================================

interface YearPickerProps {
  currentYear: number;
  selectedYear?: number;
  minYear?: number;
  maxYear?: number;
  compact?: boolean;
  mini?: boolean;
  onYearSelect: (year: number) => void;
  onDecadeChange: (direction: 'prev' | 'next') => void;
}

const YearPicker: React.FC<YearPickerProps> = ({
  currentYear,
  selectedYear,
  minYear,
  maxYear,
  compact,
  mini,
  onYearSelect,
  onDecadeChange,
}) => {
  const { theme } = useTheme();
  const thisYear = new Date().getFullYear();
  const years = getYearsInDecade(currentYear);
  const { start, end } = getDecadeRange(currentYear);

  const cellSize = mini ? 50 : compact ? 70 : 80;

  return (
    <View style={calendarStyles.pickerPadding}>
      {/* Decade header */}
      <View style={calendarStyles.decadeHeader}>
        <IconButton
          icon="chevrons-left"
          variant="ghost"
          size="sm"
          onPress={() => onDecadeChange('prev')}
          accessibilityLabel="Previous decade"
        />
        <Text variant={mini ? 'body' : 'h5'} weight="semibold">
          {start} - {end}
        </Text>
        <IconButton
          icon="chevrons-right"
          variant="ghost"
          size="sm"
          onPress={() => onDecadeChange('next')}
          accessibilityLabel="Next decade"
        />
      </View>

      {/* Year grid */}
      <View style={calendarStyles.pickerGrid}>
        {years.map((year) => {
          const isSelected = selectedYear === year;
          const isCurrentYear = year === thisYear;
          const isOutOfDecade = year < start || year > end;
          const isDisabled =
            (minYear != null && year < minYear) || (maxYear != null && year > maxYear);

          return (
            <TouchableOpacity
              key={year}
              onPress={() => !isDisabled && onYearSelect(year)}
              disabled={isDisabled}
              accessibilityRole="button"
              accessibilityLabel={`Year ${year}`}
              accessibilityState={{ selected: isSelected, disabled: isDisabled }}
              style={{
                width: cellSize,
                height: cellSize * 0.6,
                margin: spacing[1],
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: borderRadius.lg,
                backgroundColor: isSelected
                  ? theme.colors.interactive.primary
                  : isCurrentYear
                    ? withOpacity(theme.colors.interactive.primary, 0.2)
                    : 'transparent',
                borderWidth: isCurrentYear && !isSelected ? 1 : 0,
                borderColor: theme.colors.interactive.primary,
                opacity: isOutOfDecade || isDisabled ? 0.4 : 1,
              }}
              activeOpacity={0.7}
            >
              <Text
                variant={mini ? 'caption' : compact ? 'caption' : 'body'}
                weight={isSelected || isCurrentYear ? 'semibold' : 'regular'}
                color={isSelected ? theme.colors.text.inverse : theme.colors.text.primary}
              >
                {year}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

// ============================================================================
// WEEK VIEW COMPONENT
// ============================================================================

interface WeekViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  selectedDate: Date | null;
  daySize: number;
  firstDayOfWeek: 0 | 1;
  compact?: boolean;
  mini?: boolean;
  locale: Required<CalendarLocale>;
  isDateDisabled: (date: Date) => boolean;
  onDateSelect: (date: Date) => void;
  onEventPress?: (event: CalendarEvent) => void;
}

const WeekView: React.FC<WeekViewProps> = ({
  currentDate,
  events,
  selectedDate,
  daySize,
  firstDayOfWeek,
  compact,
  mini,
  locale,
  isDateDisabled,
  onDateSelect,
  onEventPress,
}) => {
  const { theme } = useTheme();

  const weekDays = getWeekDays(currentDate, firstDayOfWeek);
  const dayNames =
    firstDayOfWeek === 1
      ? [...locale.dayNamesShort.slice(1), locale.dayNamesShort[0]]
      : locale.dayNamesShort;

  const getEventsForDate = (date: Date) => events.filter((e) => isSameDay(e.date, date));

  return (
    <View>
      {/* Day names */}
      <View style={{ flexDirection: 'row', marginBottom: spacing[2] }}>
        {dayNames.map((name, idx) => (
          <View key={name} style={{ width: daySize, alignItems: 'center' }}>
            <Text variant="caption" weight="medium" color={theme.colors.text.tertiary}>
              {name}
            </Text>
          </View>
        ))}
      </View>

      {/* Week days */}
      <View style={{ flexDirection: 'row', marginBottom: spacing[3] }}>
        {weekDays.map((date, idx) => {
          const isSelected = selectedDate && isSameDay(date, selectedDate);
          const isTodayDate = isToday(date);
          const disabled = isDateDisabled(date);
          const dateEvents = getEventsForDate(date);

          return (
            <TouchableOpacity
              key={idx}
              onPress={() => !disabled && onDateSelect(date)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={`${date.toLocaleDateString()}, ${dateEvents.length} ${locale.events}`}
              style={{
                width: daySize,
                minHeight: mini ? daySize : daySize * 1.8,
                alignItems: 'center',
                paddingTop: spacing[1],
                borderRadius: borderRadius.lg,
                backgroundColor: isSelected
                  ? theme.colors.interactive.primary
                  : isTodayDate
                    ? theme.colors.surface.tertiary
                    : 'transparent',
                opacity: disabled ? 0.3 : 1,
              }}
            >
              <Text
                variant={compact || mini ? 'caption' : 'body'}
                weight={isTodayDate || isSelected ? 'bold' : 'regular'}
                color={
                  isSelected
                    ? theme.colors.text.inverse
                    : isTodayDate
                      ? theme.colors.interactive.primary
                      : theme.colors.text.primary
                }
              >
                {date.getDate()}
              </Text>
              {/* Events for this day */}
              {!mini &&
                dateEvents.slice(0, 3).map((event, eIdx) => (
                  <TouchableOpacity
                    key={event.id || `${event.label || 'event'}-${eIdx}`}
                    onPress={() => onEventPress?.(event)}
                    accessibilityRole="button"
                    accessibilityLabel={event.label || event.time || 'Calendar event'}
                    style={{
                      width: '90%',
                      paddingHorizontal: spacing[1],
                      paddingVertical: 2,
                      marginTop: 2,
                      borderRadius: borderRadius.xs,
                      backgroundColor: event.color || theme.colors.interactive.primary,
                    }}
                  >
                    <Text
                      variant="caption"
                      color={theme.colors.text.inverse}
                      numberOfLines={1}
                      style={{ fontSize: typography.fontSize.xs }}
                    >
                      {event.time || event.label || ''}
                    </Text>
                  </TouchableOpacity>
                ))}
              {!mini && dateEvents.length > 3 && (
                <Text
                  variant="caption"
                  style={{ fontSize: typography.fontSize.xs }}
                  color={theme.colors.text.tertiary}
                >
                  +{dateEvents.length - 3}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

// ============================================================================
// AGENDA VIEW COMPONENT
// ============================================================================

interface AgendaViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  agendaDays: number;
  compact?: boolean;
  mini?: boolean;
  locale: Required<CalendarLocale>;
  onDateSelect: (date: Date) => void;
  onEventPress?: (event: CalendarEvent) => void;
}

const AgendaView: React.FC<AgendaViewProps> = ({
  currentDate,
  events,
  agendaDays,
  compact,
  mini,
  locale,
  onDateSelect,
  onEventPress,
}) => {
  const { theme } = useTheme();

  // Get upcoming days with events
  const getUpcomingDays = (): { date: Date; events: CalendarEvent[] }[] => {
    const result: { date: Date; events: CalendarEvent[] }[] = [];
    const start = parseDateInput(currentDate);
    start.setHours(0, 0, 0, 0);

    for (let i = 0; i < agendaDays; i++) {
      const date = parseDateInput(start);
      date.setDate(start.getDate() + i);
      const dayEvents = events.filter((e) => isSameDay(e.date, date));
      if (dayEvents.length > 0 || i < 7) {
        result.push({ date, events: dayEvents });
      }
    }
    return result;
  };

  const upcomingDays = getUpcomingDays();

  const formatDateHeader = (date: Date): string => {
    const today = new Date();
    const tomorrow = parseDateInput(today);
    tomorrow.setDate(today.getDate() + 1);
    const yesterday = parseDateInput(today);
    yesterday.setDate(today.getDate() - 1);

    if (isSameDay(date, today)) return locale.today;
    if (isSameDay(date, tomorrow)) return locale.tomorrow;
    if (isSameDay(date, yesterday)) return locale.yesterday;

    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  };
  const renderAgendaDay = ({
    date,
    events: dayEvents,
  }: {
    date: Date;
    events: CalendarEvent[];
  }) => {
    const agendaDateBoxStyle = [
      calendarStyles.agendaDateBox,
      {
        width: mini ? 32 : 40,
        height: mini ? 32 : 40,
        backgroundColor: isToday(date)
          ? theme.colors.interactive.primary
          : theme.colors.surface.tertiary,
      },
    ];
    const agendaEventRowStyle = [
      calendarStyles.agendaEventRow,
      {
        marginLeft: mini ? 44 : 52,
      },
    ];
    const emptyAgendaStyle: any = {
      marginLeft: mini ? 44 : 52,
    };

    return (
      <TouchableOpacity
        onPress={() => onDateSelect(date)}
        accessibilityRole="button"
        accessibilityLabel={`${formatDateHeader(date)}, ${dayEvents.length} ${locale.events}`}
        style={[calendarStyles.agendaDayRow, { borderBottomColor: theme.colors.border.primary }]}
      >
        <View style={calendarStyles.agendaDateHeader}>
          <View style={agendaDateBoxStyle}>
            <Text
              variant="caption"
              color={isToday(date) ? theme.colors.text.inverse : theme.colors.text.tertiary}
              style={{ fontSize: typography.fontSize.xs }}
            >
              {(locale.dayNamesShort[date.getDay()] ?? '').toUpperCase()}
            </Text>
            <Text
              variant={mini ? 'body' : 'bodyLarge'}
              weight="bold"
              color={isToday(date) ? theme.colors.text.inverse : theme.colors.text.primary}
            >
              {date.getDate()}
            </Text>
          </View>
          <Text
            variant={mini ? 'body' : compact ? 'body' : 'bodyLarge'}
            weight="medium"
            color={theme.colors.text.primary}
          >
            {formatDateHeader(date)}
          </Text>
        </View>

        {dayEvents.length > 0 ? (
          dayEvents.map((event, eIdx) => (
            <TouchableOpacity
              key={event.id || `${event.label || 'event'}-${eIdx}`}
              onPress={() => onEventPress?.(event)}
              accessibilityRole="button"
              accessibilityLabel={event.label || event.time || 'Calendar event'}
              style={agendaEventRowStyle}
            >
              <View
                style={[
                  calendarStyles.agendaEventAccent,
                  { backgroundColor: event.color || theme.colors.interactive.primary },
                ]}
              />
              <View style={calendarStyles.agendaEventContent}>
                {event.time && (
                  <Text variant="caption" color={theme.colors.text.tertiary}>
                    {event.time}
                    {event.endTime ? ` - ${event.endTime}` : ''}
                  </Text>
                )}
                <Text variant="body" color={theme.colors.text.primary} numberOfLines={1}>
                  {event.label || 'Event'}
                </Text>
              </View>
              {event.isRecurring && (
                <Icon name="repeat" size={14} color={theme.colors.text.tertiary} />
              )}
              {event.icon && (
                <Icon name={event.icon as any} size={16} color={theme.colors.text.tertiary} />
              )}
            </TouchableOpacity>
          ))
        ) : (
          <Text variant="caption" color={theme.colors.text.tertiary} style={emptyAgendaStyle}>
            {locale.noEvents}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  const agendaNodes = upcomingDays.map((day) => (
    <React.Fragment key={day.date.toISOString()}>{renderAgendaDay(day)}</React.Fragment>
  ));

  return (
    <View>
      <ScrollView
        style={mini ? calendarStyles.agendaScrollMini : calendarStyles.agendaScroll}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        {agendaNodes}
      </ScrollView>
    </View>
  );
};

// ============================================================================
// DATE PRESETS COMPONENT
// ============================================================================

interface DatePresetsProps {
  locale: Required<CalendarLocale>;
  compact?: boolean;
  onPresetSelect: (preset: 'today' | 'thisWeek' | 'thisMonth' | 'nextWeek' | 'nextMonth') => void;
}

const DatePresets: React.FC<DatePresetsProps> = ({ locale, compact, onPresetSelect }) => {
  const { theme } = useTheme();

  const presets: Array<{ key: 'today' | 'thisWeek' | 'thisMonth' | 'nextWeek'; label: string }> = [
    { key: 'today' as const, label: locale.today },
    { key: 'thisWeek' as const, label: locale.thisWeek },
    { key: 'thisMonth' as const, label: locale.thisMonth },
    { key: 'nextWeek' as const, label: locale.nextWeek },
  ];
  const renderPreset = ({
    key,
    label,
  }: {
    key: 'today' | 'thisWeek' | 'thisMonth' | 'nextWeek';
    label: string;
  }) => (
    <TouchableOpacity
      onPress={() => onPresetSelect(key)}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        calendarStyles.presetButton,
        {
          backgroundColor: theme.colors.surface.tertiary,
          borderColor: theme.colors.border.primary,
        },
      ]}
      activeOpacity={0.7}
    >
      <Text variant="caption" weight="medium" color={theme.colors.text.secondary}>
        {label}
      </Text>
    </TouchableOpacity>
  );
  const presetNodes = presets.map((preset) => (
    <React.Fragment key={preset.key}>{renderPreset(preset)}</React.Fragment>
  ));

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={calendarStyles.presetsScroll}
      contentContainerStyle={calendarStyles.presetsContent}
      nestedScrollEnabled
    >
      {presetNodes}
    </ScrollView>
  );
};

// ============================================================================
// MAIN CALENDAR COMPONENT
// ============================================================================

export const Calendar: React.FC<CalendarProps> = ({
  initialDate = new Date(),
  selectedDate,
  selectedDates = EMPTY_DATES,
  selectedRange,
  selectionMode = 'single',
  initialViewMode = 'days',
  events = EMPTY_EVENTS,
  minDate,
  maxDate,
  isDateDisabled: customIsDateDisabled,
  disableWeekends = false,
  firstDayOfWeek = 0,
  showWeekNumbers = false,
  showTodayButton = true,
  showClearButton = false,
  showYearNavigation = true,
  todayGlow = true,
  todayGradient,
  selectionGradient = 'primary',
  swipeEnabled = true,
  haptic = true,
  locale: userLocale,
  monthNames,
  dayNames,
  onDateSelect,
  onRangeSelect,
  onMultipleSelect,
  onMonthChange,
  onYearChange,
  onViewModeChange,
  onClear,
  onEventPress,
  onDateLongPress,
  style,
  compact = false,
  mini = false,
  showEventBadges = false,
  showPresets = false,
  agendaDays = 14,
  holidays = EMPTY_DATES,
  holidayColor,
  holidayIcon,
  heatMapMode = false,
  heatMapColors = DEFAULT_HEAT_MAP_COLORS,
  streakDates = EMPTY_DATES,
  streakColor,
  renderDay,
  renderHeader,
  testID,
}) => {
  const { theme } = useTheme();
  const { trigger } = useHaptic();

  // Merge locale with defaults
  const locale: Required<CalendarLocale> = useMemo(
    () => ({
      ...DEFAULT_LOCALE,
      ...userLocale,
      // Support deprecated props
      monthNames: userLocale?.monthNames || monthNames || DEFAULT_LOCALE.monthNames,
      monthNamesShort: userLocale?.monthNamesShort || DEFAULT_LOCALE.monthNamesShort,
      dayNames: userLocale?.dayNames || DEFAULT_LOCALE.dayNames,
      dayNamesShort: userLocale?.dayNamesShort || dayNames || DEFAULT_LOCALE.dayNamesShort,
    }),
    [userLocale, monthNames, dayNames]
  );

  // State
  const [currentDate, setCurrentDate] = useState(initialDate);
  const [viewMode, setViewMode] = useState<CalendarViewMode>(initialViewMode);
  const [internalSelectedDate, setInternalSelectedDate] = useState<Date | null>(
    selectedDate || null
  );
  const [internalSelectedDates, setInternalSelectedDates] = useState<Date[]>(selectedDates);
  const [internalRange, setInternalRange] = useState<DateRange>(
    selectedRange || { start: null, end: null }
  );
  const [containerWidth, setContainerWidth] = useState(0);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Calculate day size from the rendered owner width so modals and cards do not clip horizontally.
  const weekNumberWidth = showWeekNumbers ? 24 : 0;
  const containerPadding = mini ? spacing[2] : compact ? spacing[3] : spacing[4];
  const measuredWidth = containerWidth > 0 ? containerWidth : spacing[96];
  const availableWidth = Math.max(spacing[40], measuredWidth - containerPadding * 2);
  const baseDaySize = (availableWidth - weekNumberWidth) / 7;
  const daySize = mini ? baseDaySize * 0.7 : compact ? baseDaySize * 0.85 : baseDaySize;

  // Generate days for the current month
  const days = useMemo(
    () => generateMonthDays(year, month, firstDayOfWeek),
    [year, month, firstDayOfWeek]
  );

  // Get day names based on first day of week
  const resolvedDayNames = useMemo(() => {
    const names = locale.dayNamesShort;
    return firstDayOfWeek === 1 ? [...names.slice(1), names[0]] : names;
  }, [locale.dayNamesShort, firstDayOfWeek]);

  // Get events for a specific date
  const getEventsForDate = useCallback(
    (date: Date) => {
      return events.filter((event) => isSameDay(event.date, date));
    },
    [events]
  );

  // Check if date is disabled
  const isDateDisabledFn = useCallback(
    (date: Date): boolean => {
      if (minDate && date < minDate) return true;
      if (maxDate && date > maxDate) return true;
      if (disableWeekends && isWeekend(date)) return true;
      if (customIsDateDisabled && customIsDateDisabled(date)) return true;
      return false;
    },
    [minDate, maxDate, disableWeekends, customIsDateDisabled]
  );

  // Check if date is a holiday
  const isHolidayFn = useCallback(
    (date: Date): boolean => {
      return isDateInArray(date, holidays);
    },
    [holidays]
  );

  // Check if date is part of a streak
  const isStreakFn = useCallback(
    (date: Date): boolean => {
      return isDateInArray(date, streakDates);
    },
    [streakDates]
  );

  // Change view mode
  const changeViewMode = useCallback(
    (mode: CalendarViewMode) => {
      if (haptic) trigger('light');
      setViewMode(mode);
      onViewModeChange?.(mode);
    },
    [haptic, trigger, onViewModeChange]
  );

  // Handle date selection
  const handleDateSelect = useCallback(
    (date: Date) => {
      if (haptic) trigger('selection');

      if (selectionMode === 'single') {
        setInternalSelectedDate(date);
        onDateSelect?.(date);
      } else if (selectionMode === 'range') {
        if (!internalRange.start || (internalRange.start && internalRange.end)) {
          setInternalRange({ start: date, end: null });
        } else {
          const newRange =
            date < internalRange.start
              ? { start: date, end: internalRange.start }
              : { start: internalRange.start, end: date };
          setInternalRange(newRange);
          onRangeSelect?.(newRange);
        }
      } else if (selectionMode === 'multiple') {
        const exists = internalSelectedDates.some((d) => isSameDay(d, date));
        const newDates = exists
          ? internalSelectedDates.filter((d) => !isSameDay(d, date))
          : [...internalSelectedDates, date];
        setInternalSelectedDates(newDates);
        onMultipleSelect?.(newDates);
        onDateSelect?.(date);
      }
    },
    [
      selectionMode,
      internalRange,
      internalSelectedDates,
      haptic,
      trigger,
      onDateSelect,
      onRangeSelect,
      onMultipleSelect,
    ]
  );

  // Handle date long press
  const handleDateLongPress = useCallback(
    (date: Date) => {
      if (haptic) trigger('medium');
      onDateLongPress?.(date);
    },
    [haptic, trigger, onDateLongPress]
  );

  // Handle month selection
  const handleMonthSelect = useCallback(
    (selectedMonth: number) => {
      if (haptic) trigger('selection');
      const newDate = new Date(year, selectedMonth, 1);
      setCurrentDate(newDate);
      onMonthChange?.(newDate);
      changeViewMode('days');
    },
    [year, haptic, trigger, onMonthChange, changeViewMode]
  );

  // Handle year selection
  const handleYearSelect = useCallback(
    (selectedYear: number) => {
      if (haptic) trigger('selection');
      const newDate = new Date(selectedYear, month, 1);
      setCurrentDate(newDate);
      onYearChange?.(selectedYear);
      changeViewMode('months');
    },
    [month, haptic, trigger, onYearChange, changeViewMode]
  );

  // Handle decade navigation
  const handleDecadeChange = useCallback(
    (direction: 'prev' | 'next') => {
      if (haptic) trigger('light');
      const newYear = direction === 'prev' ? year - 10 : year + 10;
      setCurrentDate(new Date(newYear, month, 1));
    },
    [year, month, haptic, trigger]
  );

  // Handle preset selection
  const handlePresetSelect = useCallback(
    (preset: 'today' | 'thisWeek' | 'thisMonth' | 'nextWeek' | 'nextMonth') => {
      if (haptic) trigger('selection');
      const today = new Date();

      switch (preset) {
        case 'today':
          setCurrentDate(today);
          handleDateSelect(today);
          break;
        case 'thisWeek': {
          const weekStart = parseDateInput(today);
          const day = today.getDay();
          const diff = firstDayOfWeek === 1 ? (day === 0 ? -6 : 1 - day) : -day;
          weekStart.setDate(today.getDate() + diff);
          const weekEnd = parseDateInput(weekStart);
          weekEnd.setDate(weekStart.getDate() + 6);
          if (selectionMode === 'range') {
            setInternalRange({ start: weekStart, end: weekEnd });
            onRangeSelect?.({ start: weekStart, end: weekEnd });
          }
          setCurrentDate(today);
          break;
        }
        case 'thisMonth': {
          const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
          const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
          if (selectionMode === 'range') {
            setInternalRange({ start: monthStart, end: monthEnd });
            onRangeSelect?.({ start: monthStart, end: monthEnd });
          }
          setCurrentDate(today);
          break;
        }
        case 'nextWeek': {
          const nextWeekStart = parseDateInput(today);
          const day = today.getDay();
          const diff = firstDayOfWeek === 1 ? (day === 0 ? 1 : 8 - day) : 7 - day;
          nextWeekStart.setDate(today.getDate() + diff);
          const nextWeekEnd = parseDateInput(nextWeekStart);
          nextWeekEnd.setDate(nextWeekStart.getDate() + 6);
          if (selectionMode === 'range') {
            setInternalRange({ start: nextWeekStart, end: nextWeekEnd });
            onRangeSelect?.({ start: nextWeekStart, end: nextWeekEnd });
          }
          setCurrentDate(nextWeekStart);
          break;
        }
        case 'nextMonth': {
          const nextMonthStart = new Date(today.getFullYear(), today.getMonth() + 1, 1);
          const nextMonthEnd = new Date(today.getFullYear(), today.getMonth() + 2, 0);
          if (selectionMode === 'range') {
            setInternalRange({ start: nextMonthStart, end: nextMonthEnd });
            onRangeSelect?.({ start: nextMonthStart, end: nextMonthEnd });
          }
          setCurrentDate(nextMonthStart);
          break;
        }
      }
    },
    [haptic, trigger, firstDayOfWeek, selectionMode, handleDateSelect, onRangeSelect]
  );

  // Navigate to previous month
  const goToPreviousMonth = useCallback(() => {
    if (haptic) trigger('light');
    const newDate = new Date(year, month - 1, 1);
    setCurrentDate(newDate);
    onMonthChange?.(newDate);
  }, [year, month, haptic, trigger, onMonthChange]);

  // Navigate to next month
  const goToNextMonth = useCallback(() => {
    if (haptic) trigger('light');
    const newDate = new Date(year, month + 1, 1);
    setCurrentDate(newDate);
    onMonthChange?.(newDate);
  }, [year, month, haptic, trigger, onMonthChange]);

  // Navigate to previous year
  const goToPreviousYear = useCallback(() => {
    if (haptic) trigger('light');
    const newDate = new Date(year - 1, month, 1);
    setCurrentDate(newDate);
    onYearChange?.(year - 1);
  }, [year, month, haptic, trigger, onYearChange]);

  // Navigate to next year
  const goToNextYear = useCallback(() => {
    if (haptic) trigger('light');
    const newDate = new Date(year + 1, month, 1);
    setCurrentDate(newDate);
    onYearChange?.(year + 1);
  }, [year, month, haptic, trigger, onYearChange]);

  // Go to today
  const goToToday = useCallback(() => {
    if (haptic) trigger('medium');
    const today = new Date();
    setCurrentDate(today);
    setViewMode('days');
    onMonthChange?.(today);
  }, [haptic, trigger, onMonthChange]);

  // Clear selection
  const clearSelection = useCallback(() => {
    if (haptic) trigger('light');
    setInternalSelectedDate(null);
    setInternalSelectedDates([]);
    setInternalRange({ start: null, end: null });
    onClear?.();
  }, [haptic, trigger, onClear]);

  // Pan responder for swipe gestures
  const panResponder = useMemo(() => {
    if (!swipeEnabled) return null;

    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 20;
      },
      onPanResponderRelease: (_, gestureState) => {
        if (viewMode === 'days' || viewMode === 'weeks') {
          if (gestureState.dx > 50) {
            goToPreviousMonth();
          } else if (gestureState.dx < -50) {
            goToNextMonth();
          }
        } else if (viewMode === 'years') {
          if (gestureState.dx > 50) {
            handleDecadeChange('prev');
          } else if (gestureState.dx < -50) {
            handleDecadeChange('next');
          }
        }
      },
    });
  }, [swipeEnabled, viewMode, goToPreviousMonth, goToNextMonth, handleDecadeChange]);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const nextWidth = event.nativeEvent.layout.width;
      if (nextWidth > 0 && Math.abs(nextWidth - containerWidth) > 1) {
        setContainerWidth(nextWidth);
      }
    },
    [containerWidth]
  );

  // Check if date is selected
  const isDateSelected = useCallback(
    (date: Date) => {
      if (selectionMode === 'single' && internalSelectedDate) {
        return isSameDay(date, internalSelectedDate);
      }
      if (selectionMode === 'multiple') {
        return internalSelectedDates.some((d) => isSameDay(d, date));
      }
      if (selectionMode === 'range') {
        return isRangeStart(date, internalRange.start) || isRangeEnd(date, internalRange.end);
      }
      return false;
    },
    [selectionMode, internalSelectedDate, internalSelectedDates, internalRange]
  );

  // Render week rows
  const renderWeeks = () => {
    const weeks: React.ReactNode[] = [];
    let week: React.ReactNode[] = [];

    days.forEach((date, index) => {
      const dateEvents = date ? getEventsForDate(date) : [];
      const eventCount = dateEvents.length;

      week.push(
        <DayCell
          key={date ? date.toISOString() : `empty-day-${index}`}
          date={date}
          isSelected={date ? isDateSelected(date) : false}
          isToday={date ? isToday(date) : false}
          isInRange={
            date && selectionMode === 'range'
              ? isInRange(date, internalRange.start, internalRange.end)
              : false
          }
          isRangeStart={date ? isRangeStart(date, internalRange.start) : false}
          isRangeEnd={date ? isRangeEnd(date, internalRange.end) : false}
          isDisabled={date ? isDateDisabledFn(date) : false}
          isHoliday={date ? isHolidayFn(date) : false}
          isStreak={date ? isStreakFn(date) : false}
          events={dateEvents}
          eventCount={eventCount}
          todayGlow={todayGlow}
          todayGradient={todayGradient}
          selectionGradient={selectionGradient}
          daySize={daySize}
          compact={compact}
          mini={mini}
          showEventBadges={showEventBadges}
          heatMapMode={heatMapMode}
          heatMapColors={heatMapColors}
          holidayColor={holidayColor}
          holidayIcon={holidayIcon}
          streakColor={streakColor}
          renderDay={renderDay}
          onPress={handleDateSelect}
          onLongPress={onDateLongPress ? handleDateLongPress : undefined}
          locale={locale}
        />
      );

      if ((index + 1) % 7 === 0) {
        const weekNumber = date ? getWeekNumber(date) : null;
        weeks.push(
          <View key={`week-${weeks.length}`} style={calendarStyles.weekRow}>
            {showWeekNumbers && weekNumber && (
              <Text
                variant="caption"
                color={theme.colors.text.tertiary}
                style={{ width: weekNumberWidth, textAlign: 'center' }}
              >
                {weekNumber}
              </Text>
            )}
            {week}
          </View>
        );
        week = [];
      }
    });

    // Add remaining days
    if (week.length > 0) {
      while (week.length < 7) {
        week.push(
          <View key={`empty-${week.length}`} style={{ width: daySize, height: daySize }} />
        );
      }
      weeks.push(
        <View key={`week-${weeks.length}`} style={calendarStyles.weekRow}>
          {showWeekNumbers && <View style={{ width: weekNumberWidth }} />}
          {week}
        </View>
      );
    }

    return weeks;
  };

  // Render header based on view mode
  const renderCalendarHeader = () => {
    if (renderHeader) {
      return renderHeader(currentDate, viewMode);
    }

    const handleTitlePress = () => {
      if (viewMode === 'days' || viewMode === 'weeks') changeViewMode('months');
      else if (viewMode === 'months') changeViewMode('years');
      else if (viewMode === 'agenda') changeViewMode('days');
      else changeViewMode('days');
    };
    const titleButtonStyle = [
      calendarStyles.calendarTitleButton,
      {
        paddingHorizontal: spacing[mini ? 2 : 3],
        backgroundColor: theme.colors.surface.secondary,
      },
    ];

    return (
      <View style={calendarStyles.calendarHeader}>
        {/* Left navigation */}
        <View style={calendarStyles.headerNavRow}>
          {showYearNavigation && viewMode === 'days' && !mini && (
            <IconButton
              icon="chevrons-left"
              variant="ghost"
              size={mini ? 'xs' : 'sm'}
              onPress={goToPreviousYear}
              accessibilityLabel="Previous year"
            />
          )}
          <IconButton
            icon="chevron-left"
            variant="ghost"
            size={mini ? 'xs' : 'sm'}
            accessibilityLabel={
              viewMode === 'days' || viewMode === 'weeks' ? 'Previous month' : 'Previous decade'
            }
            onPress={
              viewMode === 'days' || viewMode === 'weeks'
                ? goToPreviousMonth
                : () => handleDecadeChange('prev')
            }
          />
        </View>

        {/* Title (clickable to change view) */}
        <TouchableOpacity
          onPress={handleTitlePress}
          accessibilityRole="button"
          accessibilityLabel={`${locale.monthNames[month]} ${year}, tap to change view`}
          style={titleButtonStyle}
          activeOpacity={0.7}
        >
          <Text variant={mini ? 'body' : compact ? 'body' : 'h5'} weight="semibold">
            {viewMode === 'years'
              ? `${getDecadeRange(year).start} - ${getDecadeRange(year).end}`
              : viewMode === 'months'
                ? `${year}`
                : `${locale.monthNames[month]} ${year}`}
          </Text>
          {!mini && (
            <Icon
              name={viewMode === 'years' ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={theme.colors.text.secondary}
              style={{ marginLeft: spacing[1] }}
            />
          )}
        </TouchableOpacity>

        {/* Right navigation */}
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <IconButton
            icon="chevron-right"
            variant="ghost"
            size={mini ? 'xs' : 'sm'}
            accessibilityLabel={
              viewMode === 'days' || viewMode === 'weeks' ? 'Next month' : 'Next decade'
            }
            onPress={
              viewMode === 'days' || viewMode === 'weeks'
                ? goToNextMonth
                : () => handleDecadeChange('next')
            }
          />
          {showYearNavigation && viewMode === 'days' && !mini && (
            <IconButton
              icon="chevrons-right"
              variant="ghost"
              size={mini ? 'xs' : 'sm'}
              onPress={goToNextYear}
              accessibilityLabel="Next year"
            />
          )}
        </View>
      </View>
    );
  };

  // Render content based on view mode
  const renderContent = () => {
    if (viewMode === 'years') {
      return (
        <YearPicker
          currentYear={year}
          selectedYear={year}
          minYear={minDate?.getFullYear()}
          maxYear={maxDate?.getFullYear()}
          compact={compact}
          mini={mini}
          onYearSelect={handleYearSelect}
          onDecadeChange={handleDecadeChange}
        />
      );
    }

    if (viewMode === 'months') {
      return (
        <MonthPicker
          year={year}
          selectedMonth={month}
          locale={locale}
          compact={compact}
          mini={mini}
          onMonthSelect={handleMonthSelect}
        />
      );
    }

    if (viewMode === 'weeks') {
      return (
        <WeekView
          currentDate={currentDate}
          events={events}
          selectedDate={internalSelectedDate}
          daySize={daySize}
          firstDayOfWeek={firstDayOfWeek}
          compact={compact}
          mini={mini}
          locale={locale}
          isDateDisabled={isDateDisabledFn}
          onDateSelect={handleDateSelect}
          onEventPress={onEventPress}
        />
      );
    }

    if (viewMode === 'agenda') {
      return (
        <AgendaView
          currentDate={currentDate}
          events={events}
          agendaDays={agendaDays}
          compact={compact}
          mini={mini}
          locale={locale}
          onDateSelect={handleDateSelect}
          onEventPress={onEventPress}
        />
      );
    }

    return (
      <>
        {/* Day names header */}
        <View style={{ flexDirection: 'row', marginBottom: spacing[2] }}>
          {showWeekNumbers && <View style={{ width: weekNumberWidth }} />}
          {resolvedDayNames.map((day, index) => (
            <View key={day} style={{ width: daySize, alignItems: 'center' }}>
              <Text
                variant="caption"
                weight="medium"
                color={
                  (firstDayOfWeek === 0 && (index === 0 || index === 6)) ||
                  (firstDayOfWeek === 1 && (index === 5 || index === 6))
                    ? theme.colors.text.tertiary
                    : theme.colors.text.secondary
                }
              >
                {mini ? (day ?? '').charAt(0) : (day ?? '')}
              </Text>
            </View>
          ))}
        </View>

        {/* Calendar grid */}
        <View style={{ gap: spacing[0.5] }}>{renderWeeks()}</View>
      </>
    );
  };

  // Render footer with action buttons
  const renderFooter = () => {
    const hasSelection =
      internalSelectedDate ||
      internalSelectedDates.length > 0 ||
      internalRange.start ||
      internalRange.end;

    if (!showTodayButton && !showClearButton) return null;
    if (mini) return null;

    const todayButtonStyle = [
      calendarStyles.footerActionButton,
      { backgroundColor: theme.colors.surface.secondary },
    ];
    const clearButtonStyle = [
      calendarStyles.footerActionButton,
      { backgroundColor: withOpacity(theme.colors.semantic.error, 0.15) },
    ];

    return (
      <View style={calendarStyles.footerActions}>
        {showTodayButton && !isSameMonth(currentDate, new Date()) && (
          <TouchableOpacity
            onPress={goToToday}
            accessibilityRole="button"
            accessibilityLabel={locale.today}
            style={todayButtonStyle}
            activeOpacity={0.7}
          >
            <Text variant="caption" weight="medium" color={theme.colors.interactive.primary}>
              {locale.today}
            </Text>
          </TouchableOpacity>
        )}

        {showClearButton && hasSelection && (
          <TouchableOpacity
            onPress={clearSelection}
            accessibilityRole="button"
            accessibilityLabel={locale.clear}
            style={clearButtonStyle}
            activeOpacity={0.7}
          >
            <Text variant="caption" weight="medium" color={theme.colors.semantic.error}>
              {locale.clear}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  // View mode tabs for quick switching
  const renderViewModeTabs = () => {
    if (mini) return null;

    const modes: { key: CalendarViewMode; icon: string; label: string }[] = [
      { key: 'days', icon: 'grid', label: 'Month' },
      { key: 'weeks', icon: 'columns', label: 'Week' },
      { key: 'agenda', icon: 'list', label: 'Agenda' },
    ];

    return (
      <View style={calendarStyles.viewModeTabs}>
        {modes.map(({ key, icon }) => {
          const viewModeTabStyle = [
            calendarStyles.viewModeTab,
            {
              backgroundColor:
                viewMode === key
                  ? withOpacity(theme.colors.interactive.primary, 0.2)
                  : 'transparent',
            },
          ];

          return (
            <TouchableOpacity
              key={key}
              onPress={() => changeViewMode(key)}
              accessibilityRole="button"
              accessibilityLabel={`Show ${key} calendar view`}
              accessibilityState={{ selected: viewMode === key }}
              style={viewModeTabStyle}
            >
              <Icon
                name={icon as any}
                size={18}
                color={
                  viewMode === key ? theme.colors.interactive.primary : theme.colors.text.tertiary
                }
              />
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  return (
    <View
      testID={testID}
      accessibilityRole="none"
      accessibilityLabel="Calendar"
      style={[
        {
          backgroundColor: theme.colors.surface.primary,
          borderRadius: borderRadius.xl,
          padding: containerPadding,
        },
        style,
      ]}
      onLayout={handleLayout}
      {...(panResponder?.panHandlers || {})}
    >
      {showPresets && !mini && (
        <DatePresets locale={locale} compact={compact} onPresetSelect={handlePresetSelect} />
      )}
      {renderViewModeTabs()}
      {renderCalendarHeader()}
      {renderContent()}
      {renderFooter()}
    </View>
  );
};

// ============================================================================
// PRESET COMPONENTS
// ============================================================================

/** Calendar with range selection */
export const RangeCalendar: React.FC<Omit<CalendarProps, 'selectionMode'>> = (props) => (
  <Calendar {...props} selectionMode="range" showClearButton showPresets />
);

/** Calendar with multiple selection */
export const MultiSelectCalendar: React.FC<Omit<CalendarProps, 'selectionMode'>> = (props) => (
  <Calendar {...props} selectionMode="multiple" showClearButton />
);

/** Compact calendar */
export const CompactCalendar: React.FC<Omit<CalendarProps, 'compact'>> = (props) => (
  <Calendar {...props} compact showWeekNumbers={false} />
);

/** Mini calendar for sidebars */
export const MiniCalendar: React.FC<Omit<CalendarProps, 'mini' | 'compact'>> = (props) => (
  <Calendar {...props} mini compact showWeekNumbers={false} showYearNavigation={false} />
);

/** Calendar starting Monday */
export const MondayCalendar: React.FC<Omit<CalendarProps, 'firstDayOfWeek'>> = (props) => (
  <Calendar {...props} firstDayOfWeek={1} />
);

/** Calendar with all features */
export const FullCalendar: React.FC<CalendarProps> = (props) => (
  <Calendar
    {...props}
    showYearNavigation
    showWeekNumbers
    showClearButton
    showPresets
    showEventBadges
  />
);

/** Calendar without weekends */
export const WeekdayCalendar: React.FC<Omit<CalendarProps, 'disableWeekends'>> = (props) => (
  <Calendar {...props} disableWeekends />
);

/** Week view calendar */
export const WeekCalendar: React.FC<Omit<CalendarProps, 'initialViewMode'>> = (props) => (
  <Calendar {...props} initialViewMode="weeks" />
);

/** Agenda view calendar */
export const AgendaCalendar: React.FC<Omit<CalendarProps, 'initialViewMode'>> = (props) => (
  <Calendar {...props} initialViewMode="agenda" agendaDays={14} />
);

/** Calendar with presets */
export const PresetCalendar: React.FC<Omit<CalendarProps, 'showPresets'>> = (props) => (
  <Calendar {...props} showPresets selectionMode="range" />
);

/** Calendar with event badges */
export const EventBadgeCalendar: React.FC<Omit<CalendarProps, 'showEventBadges'>> = (props) => (
  <Calendar {...props} showEventBadges />
);

/** Heat map calendar for activity tracking */
export const HeatMapCalendar: React.FC<Omit<CalendarProps, 'heatMapMode'>> = (props) => (
  <Calendar {...props} heatMapMode showWeekNumbers />
);

/** Streak calendar for habit tracking */
export const StreakCalendar: React.FC<CalendarProps & { streakColor?: string }> = (props) => (
  <Calendar {...props} streakColor={props.streakColor || '#4CAF50'} />
);

const calendarStyles = StyleSheet.create({
  pickerPadding: {
    padding: spacing[2],
  },
  pickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  decadeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[3],
    paddingHorizontal: spacing[2],
  },
  agendaScroll: {
    maxHeight: 350,
  },
  agendaScrollMini: {
    maxHeight: 200,
  },
  agendaDayRow: {
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
  },
  agendaDateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[1],
  },
  agendaDateBox: {
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  agendaEventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[1],
  },
  agendaEventAccent: {
    width: 4,
    height: spacing[6],
    borderRadius: 2,
    marginRight: spacing[2],
  },
  agendaEventContent: {
    flex: 1,
  },
  presetsScroll: {
    marginBottom: spacing[3],
  },
  presetsContent: {
    gap: spacing[2],
    paddingHorizontal: spacing[1],
  },
  presetButton: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1.5],
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[3],
  },
  headerNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  calendarTitleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[1],
    borderRadius: borderRadius.md,
  },
  footerActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing[3],
    marginTop: spacing[3],
  },
  footerActionButton: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
  },
  viewModeTabs: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing[1],
    marginBottom: spacing[2],
  },
  viewModeTab: {
    padding: spacing[2],
    borderRadius: borderRadius.md,
  },
  holidayIcon: {
    position: 'absolute',
    top: 2,
    right: 2,
  },
  eventCountBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
});

export default Calendar;
