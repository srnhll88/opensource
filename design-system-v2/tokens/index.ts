/**
 * Design System V2 - Token Exports
 *
 * IMPORTANT: No wildcard `export *` allowed here.
 * Hermes crashes with "property is not configurable" when
 * multiple files export the same name via `export *`.
 *
 * @version 5.0.0 — Advanced Edition
 * @updated 2026-03-05
 */

// ============================================================================
// FEATURE 1: COLOR SCIENCE (OKLCH)
// ============================================================================

export {
  oklchToHex,
  oklchToRgba,
  hexToOklch,
  lightenOklch,
  darkenOklch,
  saturate,
  desaturate,
  rotateHue,
  mixOklch,
  generateTonalScale,
  generateOKLCHGradient,
  lightenHex,
  darkenHex,
  mixHex,
  tintedSurface,
  contrastRatio,
  accessibleForeground,
  oceanicDepthsOKLCH,
} from './colorScience';
export type { OKLCHColor, OKLabColor } from './colorScience';
export { default as colorScience } from './colorScience';

// ============================================================================
// FOUNDATIONS
// ============================================================================

export {
  palette,
  baseColors,
  brandPalette,
  semanticPalette,
  neutralPalette,
  accentPalette,
  surfacePalette,
  oledPalette,
  warmPalette,
  colorScales,
  gradientStopPalette,
  rgbChannels,
  themePresetPalettes,
  themeToolingPalette,
} from './palette';
export { default as paletteTokens } from './palette';
export type { ThemeLike, ThemeColorSystem } from './contracts';
export { colorRoles, resolveColorRoles } from './colorRoles';
export type { ColorRoleScheme, ColorRoleSchemeInput } from './colorRoles';
export {
  colorRoleContrastPairs,
  evaluateColorRoleContrastMatrix,
  getColorRoleContrastFailures,
  getRoleContrastRatio,
} from './contrastMatrix';
export type {
  ColorContrastResult,
  ColorRoleContrastPair,
  ColorRoleName,
  ContrastUsage,
} from './contrastMatrix';

// ============================================================================
// FEATURE 2: SURFACE TINTING
// ============================================================================

export {
  getDarkSurface,
  getLightSurface,
  getSurface,
  getSurfaceScale,
  darkSurfaces,
  lightSurfaces,
  surfaceScales,
  surfaceStateTints,
  getPressedSurfaceTint,
  getHoveredSurfaceTint,
  getSelectedSurfaceTint,
  getGlassSurface,
  glassSurfaceIntensities,
  DARK_ELEVATION_TINT_STRENGTHS,
} from './surfaceTinting';
export type {
  ElevationTintLevel,
  SurfaceRole,
  SurfaceMode,
  SurfaceStateName,
  GlassSurfaceIntensity,
} from './surfaceTinting';
export { default as surfaceTinting } from './surfaceTinting';

// ============================================================================
// FEATURE 3: TYPOGRAPHY (Optical)
// ============================================================================

export {
  fontFamilies,
  fontWeights,
  typography,
  getOpticalStyle,
  getTypographyScaleFactor,
  getFontSizeToken,
  getTypographyPreset,
  scaleFontSize,
  typeFeatures,
  fontSizeScale,
} from './typography';
export type {
  TypographyPreset,
  OpticalStyles,
  FontFamily,
  FontWeight,
  FontSize,
  LineHeight,
  LetterSpacing,
} from './typography';
export { default as typographyTokens } from './typography';

// ============================================================================
// FEATURE 6: ADAPTIVE MOTION
// ============================================================================

export {
  MotionScale,
  motionProfiles,
  getScaledDuration,
  getScaledSpring,
  getAdaptiveTiming,
  getAdaptiveSpring,
  getMotionProfile,
  getAdaptiveStaggerDelay,
  shouldAnimate,
  shouldUseScale,
  shouldUseSlide,
  shouldUseSharedTransition,
} from './motionSensitivity';
export type { MotionScaleValue, MotionProfile, MotionProfileName } from './motionSensitivity';
export { default as motionSensitivity } from './motionSensitivity';

// ============================================================================
// FEATURE 7: HAPTICS
// ============================================================================

export { hapticEvents, hapticSequences, componentHapticMap, hapticWeightToExpo } from './haptics';
export type {
  HapticWeight,
  ExpoHapticImpactStyle,
  HapticImpulse,
  HapticSequence,
  HapticEvent,
  HapticEventKey,
  HapticSequenceName,
  ComponentHapticKey,
} from './haptics';
export { default as hapticTokens } from './haptics';

// ============================================================================
// FEATURE 8: VISUAL INTENSITY
// ============================================================================

export {
  visualIntensityModes,
  visualIntensityProfiles,
  getIntensityProfile,
  getContextIntensity,
  contextIntensityDefaults,
  scaleShadowOpacity,
  resolveGradient,
  scaleBorderOpacity,
  scaleBlurIntensity,
  shouldRenderGlow,
  shouldRenderDepth,
} from './visualIntensity';
export type {
  VisualIntensity,
  VisualIntensityProfile,
  VisualIntensityProfileName,
  VisualContextName,
} from './visualIntensity';
export { default as visualIntensity } from './visualIntensity';

// ============================================================================
// COLORS
// ============================================================================

export {
  semanticTones,
  primaryScale,
  secondaryScale,
  neutralScale,
  semanticScales,
  brandColorScales,
  accentColors,
  themeColorSchemes,
  lightThemeColors,
  darkThemeColors,
  oledThemeColors,
  warmLightThemeColors,
  warmDarkThemeColors,
  lightColorRoles,
  darkColorRoles,
  oledColorRoles,
  warmLightColorRoles,
  warmDarkColorRoles,
  glassColorSchemes,
} from './colors';
export type {
  ColorScaleStep,
  ColorScale,
  SemanticToneName,
  ThemeColorSchemeName,
  GlassSchemeName,
  SemanticTone,
  ThemeColorScheme,
  GlassColorScheme,
} from './colors';
export { default as colorTokens } from './colors';

// ============================================================================
// SPACE
// ============================================================================

export {
  getDeviceScale,
  deviceScale,
  scale,
  spacing,
  semanticSpacing,
  getResponsiveSpacing,
  pxToUnit,
  unitToPx,
} from './space';
export type { SpacingKey } from './space';
export { default as spaceTokens } from './space';

// ============================================================================
// RADII
// ============================================================================

export { radii, borderRadius } from './radii';
export type { RadiusToken, BorderRadiusKey } from './radii';
export { default as radiiTokens } from './radii';

// ============================================================================
// SIZES
// ============================================================================

export {
  touchTargets,
  illustrationSizes,
  avatarSizes,
  navigationSizes,
  controlSizes,
  containerSizes,
  progressSizes,
  featureSizes,
  feedbackSizes,
  componentSizes,
  getModalMaxWidth,
  getModalMaxHeight,
  getDrawerWidth,
  getDrawerWidthLarge,
} from './sizes';
export type { AvatarSizeKey, TouchTargetKey } from './sizes';
export { default as sizeTokens } from './sizes';

// ============================================================================
// LAYOUT
// ============================================================================

export { layoutMetrics, safeAreaInsetsFallback, safeAreaFallback } from './layout';
export { default as layoutTokens } from './layout';

// ============================================================================
// SPACING COMPATIBILITY
// ============================================================================

// ============================================================================
// SHADOWS
// ============================================================================

export {
  shadowColorPalette,
  shadows,
  darkShadows,
  glassShadows,
  semanticShadows,
  coloredShadows,
  glowShadows,
  coloredShadowColors,
  glowShadowColors,
  premiumShadows,
  boldSemanticShadows,
  innerShadowStyles,
  getShadowForMode,
  createGlow,
  combineShadows,
  getGlassShadow,
} from './shadows';
export type {
  GlowColor,
  ColoredShadowColor,
  ColoredShadowSize,
  ShadowSize,
  SemanticShadow,
  PremiumShadowSize,
  GlassShadow,
} from './shadows';
export { default as shadowTokens } from './shadows';

// ============================================================================
// ANIMATIONS (Includes Feature 4: Velocity Springs)
// ============================================================================

export {
  durations,
  easings,
  springConfigs,
  timingConfigs,
  animationPresets,
  pressScales,
  staggerDelays,
  maxStaggerDelay,
  gestureVelocity,
  gestureDistance,
  layoutAnimations,
  createVelocitySpring,
  velocitySpringPresets,
} from './animations';
export type {
  DurationToken,
  EasingToken,
  SpringPresetName,
  AnimationPresetName,
  PressScaleName,
  StaggerDelayName,
  VelocitySpringConfig,
} from './animations';
export { default as animationTokens } from './animations';

// ============================================================================
// MOTION (Includes Feature 5: Choreography Grid)
// ============================================================================

export {
  choreographyGrid,
  snapToGrid,
  enterTransitions,
  exitTransitions,
  stateTransitions,
  sharedTransitions,
  microMotions,
  reducedMotionAlternatives,
  staggerPatterns,
  getStaggerDelay,
} from './motion';
export type {
  MotionIntent,
  EnterTransitionName,
  ExitTransitionName,
  StateTransitionName,
  SharedTransitionName,
  MicroMotionName,
  ReducedMotionAlternativeName,
  StaggerPatternName,
} from './motion';
export { default as motionTokens } from './motion';

// ============================================================================
// BREAKPOINTS
// ============================================================================

export {
  breakpoints,
  deviceCategories,
  getCurrentBreakpoint,
  getDeviceCategory,
  selectByBreakpoint,
  selectByDevice,
} from './breakpoints';
export type { Breakpoint, DeviceCategory, ResponsiveValue } from './breakpoints';
export { default as breakpointTokens } from './breakpoints';

// ============================================================================
// REMAINING CATEGORIES
// ============================================================================

export { zIndex, semanticZIndex } from './zIndex';
export type { ZIndexKey, SemanticZIndexKey } from './zIndex';

export { opacity, semanticOpacity } from './opacity';
export type { OpacityKey } from './opacity';

export { borderWidth, semanticBorderWidth, borderStyle } from './borders';
export type { BorderWidthKey, BorderStyleKey } from './borders';

export { blurIntensity, semanticBlur, saturation, brightness, glassTints } from './effects';
export type { BlurIntensityKey, SaturationLevel, BrightnessLevel, GlassTintName } from './effects';

export {
  gradients,
  primaryGradients,
  secondaryGradients,
  accentGradients,
  darkGradients,
  semanticGradients,
  glassGradients,
  effectGradients,
  premiumGradients,
  gradientDirections,
  getGradient,
  createGradientWithOpacity,
} from './gradients';
export type {
  GradientTuple,
  GradientStops,
  GradientName,
  GradientDirection,
  PrimaryGradientName,
  SecondaryGradientName,
  AccentGradientName,
  DarkGradientName,
  SemanticGradientName,
  GlassGradientName,
  EffectGradientName,
  PremiumGradientName,
} from './gradients';

// ============================================================================
// ICONOGRAPHY
// ============================================================================

export {
  iconSize,
  iconRoleSize,
  iconTextAlignment,
  iconGap,
  iconContainer,
  iconWeightMap,
  iconPaddingRatio,
  iconColorMap,
  getIconSizeForText,
  getIconRoleSize,
  getIconContainer,
} from './iconography';
export type {
  IconSizeToken,
  IconRoleSize,
  IconTextContext,
  IconGapSize,
  IconContainerSize,
  IconContainerContext,
  IconWeight,
} from './iconography';

export { getComponentTokens, componentTokens } from './componentTokens';
export type { ComponentTokenGroup } from './componentTokens';

export {
  stateContentOpacity,
  stateOverlayOpacity,
  stateBorderBoost,
  stateScale,
  stateLayerRecipes,
  getStateLayerRecipe,
  getStateContentOpacity,
} from './stateLayers';
export type { VisualState, StateLayerRecipe } from './stateLayers';

export {
  elevationShadowMap,
  elevationGlassMap,
  elevationGlowSizeMap,
  getElevationRecipe,
  getGlowRecipe,
} from './elevationRecipes';
export type {
  ElevationLevel,
  ElevationIntent,
  ElevationAccent,
  ElevationGlowSize,
} from './elevationRecipes';
export { getInteractionRecipe, interactionRecipes } from './interactionRecipes';
export {
  breakpointDensityProfileMap,
  getResponsiveRecipe,
  getResponsiveRecipeForDensity,
  responsiveRecipes,
} from './responsiveRecipes';
export type {
  DensityProfile,
  ResponsiveKind,
  ResponsiveRecipe,
  ResponsiveRecipeOptions,
} from './responsiveRecipes';
export { getButtonVisualRecipe, getCardVisualRecipe, getFabVisualRecipe } from './visualRecipes';
export type {
  VisualVariant,
  VisualSize,
  VisualTone,
  VisualRecipeOptions,
  ButtonVisualRecipeOptions,
  FabVisualRecipeOptions,
  ButtonVisualRecipe,
  CardVisualRecipe,
  FabVisualRecipe,
} from './visualRecipes';
export {
  getDensityTokens,
  densityModes,
  densityScaleFactors,
  densitySpacing,
  densitySizing,
  densityTypography,
  densityBorders,
  densityProfiles,
  scaleDensity,
  selectByDensity,
} from './density';
export type {
  DensityMode,
  DensityTokens,
  DensitySpacing,
  DensitySizing,
  DensityTypography,
  DensityBorders,
} from './density';
export { colorFor, resolveSemanticColorAliases } from './colorAliases';
export type { SemanticColorAliases, SemanticColors } from './colorAliases';
