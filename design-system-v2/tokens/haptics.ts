/**
 * Design System V2 - Haptic Tokens
 *
 * Semantic haptic events and choreographed sequences. Execution lives in
 * `utils/haptics.ts`; this file only defines what to play.
 *
 * @version 2.0.0
 * @updated 2026-03-07
 */

export type HapticWeight = 'feather' | 'light' | 'medium' | 'firm' | 'heavy';
export type ExpoHapticImpactStyle = 'light' | 'medium' | 'heavy';

export interface HapticImpulse {
  weight: HapticWeight;
  delayMs: number;
}

export interface HapticSequence {
  impulses: readonly HapticImpulse[];
  intent: string;
}

export interface HapticEvent extends HapticImpulse {}

const impulse = (weight: HapticWeight, delayMs = 0): HapticImpulse => ({
  weight,
  delayMs,
});

export const hapticEvents = {
  navigate: impulse('light'),
  navigateBack: impulse('feather'),
  tabSwitch: impulse('light'),

  primaryAction: impulse('medium'),
  secondaryAction: impulse('light'),
  destructiveAction: impulse('heavy'),
  toggle: impulse('light'),

  itemSelect: impulse('feather'),
  checkboxToggle: impulse('light'),
  chipSelect: impulse('feather'),
  sliderTick: impulse('feather'),

  success: impulse('medium'),
  warning: impulse('medium'),
  error: impulse('heavy'),

  longPress: impulse('firm'),
  swipeDismiss: impulse('medium'),
  pullRefresh: impulse('medium'),
  dragStart: impulse('light'),
  dragSnap: impulse('firm'),
  dragDrop: impulse('medium'),
} as const satisfies Record<string, HapticEvent>;

export type HapticEventKey = keyof typeof hapticEvents;

export const hapticSequences = {
  achievement: {
    intent: 'Achievement unlocked with a rising cadence.',
    impulses: [impulse('light', 0), impulse('medium', 80), impulse('heavy', 160)],
  },
  levelComplete: {
    intent: 'Level or stage completed.',
    impulses: [
      impulse('medium', 0),
      impulse('light', 100),
      impulse('medium', 200),
      impulse('heavy', 350),
    ],
  },
  errorShake: {
    intent: 'Validation error or rejected action.',
    impulses: [impulse('light', 0), impulse('light', 60), impulse('light', 120)],
  },
  confirm: {
    intent: 'Clean confirmation with certainty.',
    impulses: [impulse('firm', 0)],
  },
  premiumMoment: {
    intent: 'Celebratory premium experience moment.',
    impulses: [
      impulse('feather', 0),
      impulse('light', 60),
      impulse('medium', 130),
      impulse('firm', 220),
      impulse('heavy', 330),
    ],
  },
  pickerTick: {
    intent: 'Subtle picker or wheel tick.',
    impulses: [impulse('feather', 0)],
  },
} as const satisfies Record<string, HapticSequence>;

export type HapticSequenceName = keyof typeof hapticSequences;

export const componentHapticMap = {
  button: {
    press: hapticEvents.primaryAction,
    longPress: hapticEvents.longPress,
  },
  buttonDestructive: {
    press: hapticEvents.destructiveAction,
  },
  buttonSecondary: {
    press: hapticEvents.secondaryAction,
  },
  card: {
    press: hapticEvents.itemSelect,
    longPress: hapticEvents.longPress,
  },
  chip: {
    select: hapticEvents.chipSelect,
  },
  checkbox: {
    toggle: hapticEvents.checkboxToggle,
  },
  toggle: {
    change: hapticEvents.toggle,
  },
  tab: {
    switch: hapticEvents.tabSwitch,
  },
  slider: {
    tick: hapticEvents.sliderTick,
    settle: hapticEvents.dragDrop,
  },
  fab: {
    press: hapticEvents.primaryAction,
  },
  listItem: {
    select: hapticEvents.itemSelect,
    swipe: hapticEvents.swipeDismiss,
    longPress: hapticEvents.longPress,
  },
  pullToRefresh: {
    trigger: hapticEvents.pullRefresh,
  },
  modal: {
    open: hapticEvents.secondaryAction,
    dismiss: hapticEvents.navigateBack,
  },
} as const;

export type ComponentHapticKey = keyof typeof componentHapticMap;

export const hapticWeightToExpo: Record<HapticWeight, ExpoHapticImpactStyle> = {
  feather: 'light',
  light: 'light',
  medium: 'medium',
  firm: 'heavy',
  heavy: 'heavy',
};

export default {
  hapticEvents,
  hapticSequences,
  componentHapticMap,
  hapticWeightToExpo,
};
