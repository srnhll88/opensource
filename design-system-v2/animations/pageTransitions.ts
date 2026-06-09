/**
 * Design System V2 - Page Transition Presets
 *
 * Two APIs:
 * 1. transitionPresets - Reanimated entering/exiting for Animated.View
 * 2. pageTransitions - React Navigation NativeStack screenOptions
 *
 * @version 1.0.0
 * @updated 2026-02-14
 *
 * @example
 * ```tsx
 * // Reanimated
 * <Animated.View entering={transitionPresets.slideFromRight.entering}>
 *
 * // React Navigation
 * <Stack.Screen options={pageTransitions.slideFromRight} />
 * ```
 */

import {
  SlideInRight,
  SlideOutLeft,
  SlideInDown,
  SlideOutDown,
  SlideInUp,
  SlideOutUp,
  FadeIn,
  FadeOut,
  ZoomIn,
  ZoomOut,
} from 'react-native-reanimated';

// ============================================================================
// REANIMATED PRESETS (for Animated.View entering/exiting)
// ============================================================================

export const transitionPresets = {
  slideFromRight: {
    entering: SlideInRight.duration(250).springify().damping(18),
    exiting: SlideOutLeft.duration(200),
  },
  slideFromBottom: {
    entering: SlideInDown.duration(300).springify().damping(18),
    exiting: SlideOutDown.duration(200),
  },
  slideFromTop: {
    entering: SlideInUp.duration(300).springify().damping(18),
    exiting: SlideOutUp.duration(200),
  },
  fadeThrough: {
    entering: FadeIn.duration(200).delay(100),
    exiting: FadeOut.duration(100),
  },
  zoomIn: {
    entering: ZoomIn.duration(250).springify().damping(15),
    exiting: ZoomOut.duration(200),
  },
  sharedAxis: {
    entering: FadeIn.duration(250).delay(50),
    exiting: FadeOut.duration(150),
  },
  tabSwitch: {
    entering: FadeIn.duration(150),
    exiting: FadeOut.duration(100),
  },
  none: {
    entering: undefined,
    exiting: undefined,
  },
} as const;

// ============================================================================
// REACT NAVIGATION PRESETS (for NativeStack screenOptions)
// ============================================================================

export const pageTransitions = {
  slideFromRight: {
    animation: 'slide_from_right' as const,
    animationDuration: 250,
  },
  modalPresent: {
    animation: 'slide_from_bottom' as const,
    animationDuration: 300,
    presentation: 'modal' as const,
  },
  fade: {
    animation: 'fade' as const,
    animationDuration: 200,
  },
  fadeFromBottom: {
    animation: 'fade_from_bottom' as const,
    animationDuration: 250,
  },
  none: {
    animation: 'none' as const,
  },
  fullScreenModal: {
    animation: 'slide_from_bottom' as const,
    animationDuration: 300,
    presentation: 'fullScreenModal' as const,
  },
  transparentModal: {
    animation: 'fade' as const,
    animationDuration: 200,
    presentation: 'transparentModal' as const,
  },
} as const;

export default { transitionPresets, pageTransitions };
