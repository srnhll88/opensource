/**
 * Design System V2 - Animation Components and Utilities Export
 * @module animations
 *
 * Central export point for all animation components, effects, gestures, and utilities.
 *
 * @version 8.0.0 - Premium Edition
 * @updated 2025-12-25
 */

// ============================================================================
// TRANSITION COMPONENTS
// ============================================================================

export { FadeIn, FadeOut, FadeInOut, FadeInDown, FadeInUp, FadeInLeft, FadeInRight } from './Fade';

export {
  SlideInUp,
  SlideInDown,
  SlideInLeft,
  SlideInRight,
  SlideOutUp,
  SlideOutDown,
  SlideOutLeft,
  SlideOutRight,
  BouncySlideUp,
  BouncySlideDown,
  ElasticSlideLeft,
  ElasticSlideRight,
  SnappySlideUp,
  WobblySlide,
  OvershootSlide,
  FastSlide,
  SlowSlide,
} from './Slide';

export {
  ScaleIn,
  ScaleOut,
  ScaleInOut,
  ScalePulse,
  PopIn,
  PopOut,
  ElasticScaleIn,
  WobblyScale,
  ZoomInScale,
  ZoomOutScale,
  Heartbeat,
  Breathe,
  AttentionPulse,
  SubtleScaleIn,
  ScaleFromTopLeft,
  ScaleFromTopRight,
  ScaleFromBottomLeft,
  ScaleFromBottomRight,
} from './Scale';

// ============================================================================
// NEW PREMIUM ANIMATION COMPONENTS
// ============================================================================

export {
  Stagger,
  StaggerItem,
  FadeStagger,
  SlideUpStagger,
  ZoomStagger,
  BounceStagger,
  FastStagger,
  SlowStagger,
} from './Stagger';

export {
  Shimmer,
  ShimmerPlaceholder,
  ShimmerGroup,
  SubtleShimmer,
  IntenseShimmer,
  RainbowShimmer,
  FastShimmer,
  SlowShimmer,
} from './Shimmer';

export {
  ParallaxLayer,
  ParallaxScrollView,
  ParallaxImage,
  useParallaxOffset,
  FastParallaxLayer,
  SlowParallaxLayer,
  CinematicParallaxLayer,
} from './Parallax';

export {
  MorphIcon,
  MorphToggle,
  MorphShape,
  MorphContainer,
  MenuMorph,
  HeartMorph,
  BookmarkMorph,
  PlayPauseMorph,
  PlusCheckMorph,
  ThemeMorph,
  EyeMorph,
  ChevronMorph,
} from './Morph';

export {
  AnimatedNumber,
  RollingNumber,
  Counter,
  Percentage,
  Currency,
  CompactNumber,
  FastCounter,
  BounceCounter,
  ScoreCounter,
} from './AnimatedNumber';

export {
  PathAnimation,
  MultiPathAnimation,
  AnimatedCirclePath,
  AnimatedCheckmark,
  AnimatedCross,
  AnimatedArrow,
  AnimatedHeart,
  AnimatedStar,
  AnimatedInfinity,
  AnimatedLightning,
  LoadingSpinner,
  PRESET_PATHS,
} from './PathAnimation';

export { Rotate, RotateIn, RotateOut, SpinningLoader, RotateToggle } from './Rotate';

export { FlipIn, FlipOut, FlipCard, Flip3D } from './Flip';

// ============================================================================
// EFFECT COMPONENTS
// ============================================================================

export {
  RippleEffect,
  Ripple,
  NativeRipple,
  ThemedRipple,
  UnboundedRipple,
  PrimaryRipple,
  SuccessRipple,
  ErrorRipple,
  FastRipple,
  SlowRipple,
  CenteredRipple,
} from './effects/Ripple';

export { SkeletonLoader, SkeletonItem, ContentLoader } from './effects/Shimmer';

export {
  Pulse,
  PulseIndicator,
  Heartbeat as HeartbeatPulse, // Renamed to avoid conflict with Heartbeat from Scale
  BreathingEffect,
  AttentionSeeker,
} from './effects/Pulse';

export { Shake, ShakeOnError, ContinuousShake, Wobble, Jiggle, ErrorShake } from './effects/Shake';

export {
  BounceIn,
  BounceOut,
  Bounce,
  BounceOnPress,
  BouncingBall,
  ElasticBounce,
  JumpingDots,
} from './effects/Bounce';

// Gesture Components
export { Swipeable, SwipeableList, SwipeableCard } from './gestures/Swipeable';

export { Draggable, DragDropProvider, DropZone, SortableList } from './gestures/Draggable';

export { Pinchable, ZoomableImage, ZoomView } from './gestures/Pinchable';

// Utility Functions
// NOTE: durations and easings renamed to avoid conflict with tokens/animations exports
export {
  durations as animationDurations,
  delays,
  easings as animationEasings,
  customCurves,
  calculateStagger,
  calculateDuration,
  frames,
  sequence,
  parallel,
  loop,
} from './utils/timing';

export {
  springPresets,
  responseSpringPresets,
  gravitySpringPresets,
  materialSpringPresets,
  iosSpringPresets,
  calculateSpringFromResponse,
  calculateDampingRatio,
  calculateNaturalFrequency,
  calculateSettlingTime,
  createSpring,
  combineSpringConfigs,
  type SpringConfig,
} from './utils/spring';

// ============================================================================
// DEFAULT COLLECTIONS EXPORT
// ============================================================================

import FadeAnimations from './Fade';
import SlideAnimations from './Slide';
import ScaleAnimations from './Scale';
import RotateAnimations from './Rotate';
import FlipAnimations from './Flip';
import StaggerAnimations from './Stagger';
import ShimmerAnimations from './Shimmer';
import ParallaxAnimations from './Parallax';
import MorphAnimations from './Morph';
import AnimatedNumberAnimations from './AnimatedNumber';
import PathAnimations from './PathAnimation';
import RippleEffects from './effects/Ripple';
import ShimmerEffects from './effects/Shimmer';
import PulseEffects from './effects/Pulse';
import ShakeEffects from './effects/Shake';
import BounceEffects from './effects/Bounce';
import SwipeableGestures from './gestures/Swipeable';
import DraggableGestures from './gestures/Draggable';
import PinchableGestures from './gestures/Pinchable';
import timingUtils from './utils/timing';
import springUtils from './utils/spring';

export const Animations = {
  Fade: FadeAnimations,
  Slide: SlideAnimations,
  Scale: ScaleAnimations,
  Rotate: RotateAnimations,
  Flip: FlipAnimations,
  Stagger: StaggerAnimations,
  Shimmer: ShimmerAnimations,
  Parallax: ParallaxAnimations,
  Morph: MorphAnimations,
  AnimatedNumber: AnimatedNumberAnimations,
  Path: PathAnimations,
};

export const Effects = {
  Ripple: RippleEffects,
  Shimmer: ShimmerEffects,
  Pulse: PulseEffects,
  Shake: ShakeEffects,
  Bounce: BounceEffects,
};

export const Gestures = {
  Swipeable: SwipeableGestures,
  Draggable: DraggableGestures,
  Pinchable: PinchableGestures,
};

export const Utils = {
  timing: timingUtils,
  spring: springUtils,
};

// ============================================================================
// SHARED ELEMENT TRANSITIONS
// ============================================================================

export {
  SharedElement,
  HeroTransition,
  ZoomTransition,
  PageTransitions,
  usePageTransition,
  sharedElementRegistry,
} from './SharedTransition';

// ============================================================================
// PAGE TRANSITIONS (React Navigation + Reanimated presets)
// ============================================================================

export { transitionPresets, pageTransitions } from './pageTransitions';

// Default export for convenience
export default {
  Animations,
  Effects,
  Gestures,
  Utils,
};
