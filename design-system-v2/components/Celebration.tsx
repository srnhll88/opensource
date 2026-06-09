/**
 * Design System V2 - Celebration Component (Enhanced)
 *
 * Professional celebration animations for achievements, milestones, and completions.
 * Features physics-based particles, layered effects, and polished animations.
 *
 * @version 2.0.0
 */

import React, {
  memo,
  forwardRef,
  useImperativeHandle,
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
} from 'react';
import { View, StyleSheet, Animated, Easing, ViewStyle, useWindowDimensions } from 'react-native';
import { Text } from './Text';
import { Icon } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { accentPalette, brandPalette } from '../tokens/palette';
import { getContrastingTextColor, withOpacity } from '../utils/colorUtils';

type CelebrationTransform = NonNullable<ViewStyle['transform']>;

// ============================================================================
// TYPES
// ============================================================================

export type CelebrationType =
  | 'confetti'
  | 'fireworks'
  | 'stars'
  | 'emoji'
  | 'glow'
  | 'badge'
  | 'checkmark';

export interface CelebrationConfig {
  duration?: number;
  intensity?: 'low' | 'medium' | 'high';
  colors?: string[];
  emoji?: string;
  message?: string;
  haptic?: boolean;
}

export interface CelebrationHandle {
  trigger: (type: CelebrationType, config?: CelebrationConfig) => void;
  confetti: (config?: CelebrationConfig) => void;
  fireworks: (config?: CelebrationConfig) => void;
  stars: (config?: CelebrationConfig) => void;
  emoji: (emoji: string, config?: CelebrationConfig) => void;
  glow: (config?: CelebrationConfig) => void;
  badge: (message: string, config?: CelebrationConfig) => void;
  checkmark: (config?: CelebrationConfig) => void;
  stop: () => void;
}

type ParticleShape = 'rectangle' | 'circle' | 'star' | 'diamond' | 'triangle';

interface Particle {
  id: number;
  translateX: Animated.Value;
  translateY: Animated.Value;
  startX: number;
  startY: number;
  scale: Animated.Value;
  scaleX: Animated.Value;
  scaleY: Animated.Value;
  rotation: Animated.Value;
  rotationY: Animated.Value;
  opacity: Animated.Value;
  color: string;
  size: number;
  shape: ParticleShape;
  emoji?: string;
  layer: number; // For depth effect
}

interface Sparkle {
  id: number;
  x: number;
  y: number;
  scale: Animated.Value;
  opacity: Animated.Value;
  delay: number;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const SHAPES: ParticleShape[] = ['rectangle', 'circle', 'diamond', 'triangle'];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;
const randomSign = () => (Math.random() > 0.5 ? 1 : -1);
const pickRandom = <T,>(arr: T[]): T => {
  if (arr.length === 0) {
    throw new Error('pickRandom requires a non-empty array');
  }
  return arr[Math.floor(Math.random() * arr.length)] as T;
};

// Custom easing functions for more natural motion
const easeOutQuint = (t: number) => 1 - Math.pow(1 - t, 5);
const easeOutElastic = (t: number) => {
  const c4 = (2 * Math.PI) / 3;
  return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
};

// ============================================================================
// PARTICLE SHAPE COMPONENTS
// ============================================================================

interface ShapeProps {
  size: number;
  color: string;
}

const DiamondShape = memo(({ size, color }: ShapeProps) => (
  <View
    style={{
      width: size,
      height: size,
      backgroundColor: color,
      transform: [{ rotate: '45deg' }],
    }}
  />
));

const TriangleShape = memo(({ size, color }: ShapeProps) => (
  <View
    style={{
      width: 0,
      height: 0,
      borderLeftWidth: size / 2,
      borderRightWidth: size / 2,
      borderBottomWidth: size,
      borderLeftColor: 'transparent',
      borderRightColor: 'transparent',
      borderBottomColor: color,
    }}
  />
));

const StarShape = memo(({ size, color }: ShapeProps) => (
  <Icon name="star" size={size} color={color} />
));

// ============================================================================
// ENHANCED PARTICLE COMPONENT
// ============================================================================

interface ParticleViewProps {
  particle: Particle;
  type: 'confetti' | 'firework' | 'star' | 'emoji';
}

const ParticleView = memo(({ particle, type }: ParticleViewProps) => {
  const { theme } = useTheme();
  const particleTransform: CelebrationTransform = [
    { translateX: particle.translateX },
    { translateY: particle.translateY },
    { scale: particle.scale },
    { scaleX: particle.scaleX },
    { scaleY: particle.scaleY },
    {
      rotate: particle.rotation.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg'],
      }) as unknown as string,
    },
    { perspective: 1000 },
    {
      rotateY: particle.rotationY.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '180deg'],
      }) as unknown as string,
    },
  ];

  const baseStyle = {
    position: 'absolute' as const,
    left: particle.startX,
    top: particle.startY,
    opacity: particle.opacity,
    transform: particleTransform,
    // Depth based on layer
    zIndex: particle.layer,
  };

  if (type === 'emoji' && particle.emoji) {
    return (
      <Animated.Text
        style={[
          baseStyle,
          {
            fontSize: particle.size,
            textShadowColor: withOpacity(theme.colors.background.overlay, 0.28),
            textShadowOffset: { width: 1, height: 2 },
            textShadowRadius: 3,
          },
        ]}
      >
        {particle.emoji}
      </Animated.Text>
    );
  }

  if (type === 'star') {
    return (
      <Animated.View style={baseStyle}>
        <View
          style={{
            shadowColor: particle.color,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.8,
            shadowRadius: 4,
          }}
        >
          <StarShape size={particle.size} color={particle.color} />
        </View>
      </Animated.View>
    );
  }

  if (type === 'firework') {
    return (
      <Animated.View
        style={[
          baseStyle,
          {
            width: particle.size,
            height: particle.size,
            backgroundColor: particle.color,
            borderRadius: particle.size / 2,
            shadowColor: particle.color,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 1,
            shadowRadius: particle.size,
          },
        ]}
      />
    );
  }

  // Confetti with various shapes
  const renderShape = () => {
    const circleStyle: ViewStyle = {
      width: particle.size,
      height: particle.size,
      backgroundColor: particle.color,
      borderRadius: particle.size / 2,
    };
    const rectangleStyle: ViewStyle = {
      width: particle.size * 0.4,
      height: particle.size * 1.5,
      backgroundColor: particle.color,
      borderRadius: 2,
    };

    switch (particle.shape) {
      case 'circle':
        return <View style={circleStyle} />;
      case 'diamond':
        return <DiamondShape size={particle.size * 0.7} color={particle.color} />;
      case 'triangle':
        return <TriangleShape size={particle.size} color={particle.color} />;
      case 'star':
        return <StarShape size={particle.size} color={particle.color} />;
      default: // rectangle
        return <View style={rectangleStyle} />;
    }
  };

  return <Animated.View style={baseStyle}>{renderShape()}</Animated.View>;
});

// ============================================================================
// SPARKLE COMPONENT
// ============================================================================

interface SparkleViewProps {
  sparkle: Sparkle;
}

const SparkleView = memo(({ sparkle }: SparkleViewProps) => {
  const { theme } = useTheme();
  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(sparkle.delay),
        Animated.parallel([
          Animated.timing(sparkle.scale, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(sparkle.opacity, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(sparkle.scale, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(sparkle.opacity, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]),
        Animated.delay(randomInRange(200, 600)),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [sparkle]);

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: sparkle.x,
        top: sparkle.y,
        opacity: sparkle.opacity,
        transform: [{ scale: sparkle.scale }],
      }}
    >
      <Icon name="star" size={8} color={theme.colors.text.inverse} />
    </Animated.View>
  );
});

// ============================================================================
// GLOW PULSE EFFECT
// ============================================================================

interface GlowEffectProps {
  visible: boolean;
  color?: string;
  rings?: number;
}

const GlowEffect = memo(({ visible, color, rings = 3 }: GlowEffectProps) => {
  const { theme } = useTheme();
  const resolvedColor = color || theme.colors.semantic.warning;
  const animations = useRef(
    Array.from({ length: rings }, () => ({
      scale: new Animated.Value(0),
      opacity: new Animated.Value(0),
    }))
  ).current;

  useEffect(() => {
    if (visible) {
      const ringAnimations = animations.map((anim, index) =>
        Animated.sequence([
          Animated.delay(index * 150),
          Animated.parallel([
            Animated.timing(anim.scale, {
              toValue: 2 + index * 0.5,
              duration: 600,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.sequence([
              Animated.timing(anim.opacity, {
                toValue: 0.6 - index * 0.15,
                duration: 200,
                useNativeDriver: true,
              }),
              Animated.timing(anim.opacity, {
                toValue: 0,
                duration: 400,
                useNativeDriver: true,
              }),
            ]),
          ]),
        ])
      );

      Animated.parallel(ringAnimations).start(() => {
        animations.forEach((anim) => {
          anim.scale.setValue(0);
          anim.opacity.setValue(0);
        });
      });
    }
  }, [visible, animations]);

  if (!visible) return null;

  return (
    <View style={styles.glowContainer} pointerEvents="none">
      {animations.map((anim, index) => (
        <Animated.View
          key={`glow-ring-${index}`}
          style={[
            styles.glowRing,
            {
              backgroundColor: resolvedColor,
              opacity: anim.opacity,
              transform: [{ scale: anim.scale }],
            },
          ]}
        />
      ))}
    </View>
  );
});

// ============================================================================
// ENHANCED CHECKMARK ANIMATION
// ============================================================================

interface CheckmarkAnimationProps {
  visible: boolean;
  color?: string;
  size?: number;
}

const CheckmarkAnimation = memo(({ visible, color, size = 100 }: CheckmarkAnimationProps) => {
  const { theme } = useTheme();
  const resolvedColor = color || theme.colors.semantic.success;
  const iconColor = getContrastingTextColor(resolvedColor);
  const circleScale = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(0)).current;
  const checkOpacity = useRef(new Animated.Value(0)).current;
  const ringScale = useRef(new Animated.Value(0.8)).current;
  const ringOpacity = useRef(new Animated.Value(0)).current;
  const containerOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.sequence([
        // Fade in container
        Animated.timing(containerOpacity, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        // Pop in circle
        Animated.spring(circleScale, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
        // Draw checkmark with bounce
        Animated.parallel([
          Animated.spring(checkScale, {
            toValue: 1,
            tension: 80,
            friction: 6,
            useNativeDriver: true,
          }),
          Animated.timing(checkOpacity, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
          // Ring burst
          Animated.parallel([
            Animated.timing(ringScale, {
              toValue: 1.8,
              duration: 400,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.sequence([
              Animated.timing(ringOpacity, {
                toValue: 0.5,
                duration: 100,
                useNativeDriver: true,
              }),
              Animated.timing(ringOpacity, {
                toValue: 0,
                duration: 300,
                useNativeDriver: true,
              }),
            ]),
          ]),
        ]),
        // Hold
        Animated.delay(800),
        // Fade out
        Animated.timing(containerOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(() => {
        // Reset
        circleScale.setValue(0);
        checkScale.setValue(0);
        checkOpacity.setValue(0);
        ringScale.setValue(0.8);
        ringOpacity.setValue(0);
      });
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.checkmarkContainer, { opacity: containerOpacity }]}>
      {/* Burst ring */}
      <Animated.View
        style={[
          styles.checkmarkRing,
          {
            width: size * 1.5,
            height: size * 1.5,
            borderRadius: size * 0.75,
            borderColor: resolvedColor,
            opacity: ringOpacity,
            transform: [{ scale: ringScale }],
          },
        ]}
      />
      {/* Main circle */}
      <Animated.View
        style={[
          styles.checkmarkCircle,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: resolvedColor,
            transform: [{ scale: circleScale }],
            shadowColor: resolvedColor,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.4,
            shadowRadius: 12,
          },
        ]}
      >
        <Animated.View
          style={{
            opacity: checkOpacity,
            transform: [{ scale: checkScale }],
          }}
        >
          <Icon name="check" size={size * 0.5} color={iconColor} />
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
});

// ============================================================================
// ENHANCED BADGE REVEAL
// ============================================================================

interface BadgeRevealProps {
  visible: boolean;
  message?: string;
  color?: string;
  centerX: number;
  centerY: number;
}

const BadgeReveal = memo(({ visible, message, color, centerX, centerY }: BadgeRevealProps) => {
  const { theme } = useTheme();
  const resolvedColor = color || theme.colors.semantic.warning;
  const badgeTextColor = getContrastingTextColor(resolvedColor);
  const containerOpacity = useRef(new Animated.Value(0)).current;
  const badgeScale = useRef(new Animated.Value(0)).current;
  const badgeRotate = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslate = useRef(new Animated.Value(20)).current;
  const shimmerTranslate = useRef(new Animated.Value(-100)).current;
  const sparkles = useRef<Sparkle[]>(
    Array.from({ length: 8 }, (_, i) => ({
      id: i,
      x: centerX - 60 + Math.cos((i / 8) * Math.PI * 2) * 70,
      y: centerY - 60 + Math.sin((i / 8) * Math.PI * 2) * 70,
      scale: new Animated.Value(0),
      opacity: new Animated.Value(0),
      delay: i * 50,
    }))
  ).current;

  useEffect(() => {
    if (visible) {
      // Reset
      badgeScale.setValue(0);
      badgeRotate.setValue(0);
      textOpacity.setValue(0);
      textTranslate.setValue(20);
      shimmerTranslate.setValue(-100);

      Animated.sequence([
        Animated.timing(containerOpacity, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        // Badge entrance with spin
        Animated.parallel([
          Animated.spring(badgeScale, {
            toValue: 1,
            tension: 60,
            friction: 6,
            useNativeDriver: true,
          }),
          Animated.timing(badgeRotate, {
            toValue: 1,
            duration: 600,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
        // Shimmer effect
        Animated.timing(shimmerTranslate, {
          toValue: 100,
          duration: 400,
          useNativeDriver: true,
        }),
        // Text slide up
        Animated.parallel([
          Animated.timing(textOpacity, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.spring(textTranslate, {
            toValue: 0,
            tension: 80,
            friction: 10,
            useNativeDriver: true,
          }),
        ]),
        // Hold
        Animated.delay(1200),
        // Exit
        Animated.parallel([
          Animated.timing(containerOpacity, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(badgeScale, {
            toValue: 0.5,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.badgeContainer, { opacity: containerOpacity }]}>
      {/* Sparkles */}
      {sparkles.map((sparkle) => (
        <SparkleView key={sparkle.id} sparkle={sparkle} />
      ))}

      {/* Badge */}
      <Animated.View
        style={[
          styles.badge,
          {
            backgroundColor: resolvedColor,
            transform: [
              { scale: badgeScale },
              {
                rotate: badgeRotate.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['-180deg', '0deg'],
                }),
              },
            ],
            shadowColor: resolvedColor,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.5,
            shadowRadius: 16,
          },
        ]}
      >
        <Icon name="award" size={48} color={badgeTextColor} />
        {/* Shimmer overlay */}
        <Animated.View
          style={[
            styles.shimmer,
            {
              backgroundColor: withOpacity(badgeTextColor, 0.18),
              transform: [{ translateX: shimmerTranslate }],
            },
          ]}
        />
      </Animated.View>

      {/* Message */}
      {message && (
        <Animated.View
          style={{
            opacity: textOpacity,
            transform: [{ translateY: textTranslate }],
          }}
        >
          <Text
            variant="h4"
            weight="bold"
            align="center"
            style={[
              styles.badgeMessage,
              {
                color: badgeTextColor,
                textShadowColor: withOpacity(theme.colors.background.overlay, 0.4),
              },
            ]}
          >
            {message}
          </Text>
        </Animated.View>
      )}
    </Animated.View>
  );
});

// ============================================================================
// MAIN CELEBRATION COMPONENT
// ============================================================================

interface CelebrationProps {
  autoHide?: boolean;
}

const CelebrationComponent = forwardRef<CelebrationHandle, CelebrationProps>(
  ({ autoHide = true }, ref) => {
    const { theme } = useTheme();
    const { success } = useHaptic();
    const { screenReader, reduceMotion } = useAccessibilitySnapshot();
    const { width: screenWidth, height: screenHeight } = useWindowDimensions();
    const centerX = screenWidth / 2;
    const centerY = screenHeight / 2;
    const celebrationPalettes = useMemo(
      () => ({
        confetti: [
          theme.colors.interactive.primary,
          theme.colors.semantic.success,
          theme.colors.semantic.warning,
          theme.colors.semantic.info,
          accentPalette.violet,
          accentPalette.rose,
          accentPalette.orange,
          brandPalette.cyan,
        ],
        stars: [
          accentPalette.gold,
          theme.colors.semantic.warning,
          theme.colors.interactive.primary,
        ],
        fire: [
          accentPalette.orange,
          theme.colors.semantic.warning,
          accentPalette.rose,
          theme.colors.semantic.error,
        ],
        highlight: [accentPalette.gold, theme.colors.interactive.primary],
        success: [theme.colors.semantic.success, accentPalette.emerald, brandPalette.cyan],
      }),
      [theme]
    );
    const [particles, setParticles] = useState<Particle[]>([]);
    const [particleType, setParticleType] = useState<'confetti' | 'firework' | 'star' | 'emoji'>(
      'confetti'
    );
    const [showGlow, setShowGlow] = useState(false);
    const [showCheckmark, setShowCheckmark] = useState(false);
    const [showBadge, setShowBadge] = useState(false);
    const [badgeMessage, setBadgeMessage] = useState('');
    const [glowColor, setGlowColor] = useState<string>(theme.colors.semantic.warning);
    const [badgeColor, setBadgeColor] = useState<string>(accentPalette.gold);

    const particleIdRef = useRef(0);
    const animationsRef = useRef<Animated.CompositeAnimation[]>([]);
    const hideTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

    const scheduleHide = useCallback((callback: () => void, delayMs: number) => {
      const timer = setTimeout(() => {
        hideTimersRef.current = hideTimersRef.current.filter((entry) => entry !== timer);
        callback();
      }, delayMs);
      hideTimersRef.current = [...hideTimersRef.current, timer];
      return timer;
    }, []);

    // Create confetti particles with physics
    const createConfettiParticles = useCallback(
      (count: number, colors: string[]): Particle[] => {
        const particles: Particle[] = [];
        const layers = 3;

        for (let i = 0; i < count; i++) {
          const layer = i % layers;
          const layerScale = 0.6 + layer * 0.2;

          particles.push({
            id: particleIdRef.current++,
            translateX: new Animated.Value(0),
            translateY: new Animated.Value(0),
            startX: centerX + randomInRange(-30, 30),
            startY: centerY - 50,
            scale: new Animated.Value(0),
            scaleX: new Animated.Value(1),
            scaleY: new Animated.Value(1),
            rotation: new Animated.Value(0),
            rotationY: new Animated.Value(0),
            opacity: new Animated.Value(1),
            color: pickRandom(colors),
            size: randomInRange(8, 14) * layerScale,
            shape: pickRandom(SHAPES),
            layer,
          });
        }

        return particles;
      },
      [centerX, centerY]
    );

    // Create firework particles
    const createFireworkParticles = useCallback(
      (count: number, colors: string[], origin?: { x: number; y: number }): Particle[] => {
        const particles: Particle[] = [];
        const ox = origin?.x ?? centerX;
        const oy = origin?.y ?? centerY;

        for (let i = 0; i < count; i++) {
          particles.push({
            id: particleIdRef.current++,
            translateX: new Animated.Value(0),
            translateY: new Animated.Value(0),
            startX: ox,
            startY: oy,
            scale: new Animated.Value(0),
            scaleX: new Animated.Value(1),
            scaleY: new Animated.Value(1),
            rotation: new Animated.Value(0),
            rotationY: new Animated.Value(0),
            opacity: new Animated.Value(1),
            color: pickRandom(colors),
            size: randomInRange(4, 10),
            shape: 'circle',
            layer: Math.floor(Math.random() * 3),
          });
        }

        return particles;
      },
      [centerX, centerY]
    );

    // Create emoji particles
    const createEmojiParticles = useCallback(
      (count: number, emoji: string): Particle[] => {
        const particles: Particle[] = [];

        for (let i = 0; i < count; i++) {
          particles.push({
            id: particleIdRef.current++,
            translateX: new Animated.Value(0),
            translateY: new Animated.Value(0),
            startX: randomInRange(50, Math.max(50, screenWidth - 50)),
            startY: -50,
            scale: new Animated.Value(0),
            scaleX: new Animated.Value(1),
            scaleY: new Animated.Value(1),
            rotation: new Animated.Value(0),
            rotationY: new Animated.Value(0),
            opacity: new Animated.Value(1),
            color: theme.colors.text.inverse,
            size: randomInRange(24, 40),
            shape: 'circle',
            emoji,
            layer: Math.floor(Math.random() * 3),
          });
        }

        return particles;
      },
      [screenWidth, theme]
    );

    // Animate confetti with realistic physics
    const animateConfetti = useCallback(
      (particleList: Particle[], duration: number) => {
        const animations = particleList.map((particle, index) => {
          const delay = index * 15;
          const horizontalDistance = randomInRange(-screenWidth * 0.4, screenWidth * 0.4);
          const verticalDistance = screenHeight * 0.6 + randomInRange(0, 100);
          const rotations = randomInRange(3, 8);
          const flipCount = randomInRange(2, 5);

          return Animated.sequence([
            Animated.delay(delay),
            Animated.parallel([
              // Horizontal movement with wind effect
              Animated.timing(particle.translateX, {
                toValue: horizontalDistance,
                duration: duration,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
              }),
              // Vertical falling with gravity
              Animated.timing(particle.translateY, {
                toValue: verticalDistance,
                duration: duration,
                easing: Easing.bezier(0.25, 0.1, 0.25, 1),
                useNativeDriver: true,
              }),
              // Scale animation
              Animated.sequence([
                Animated.timing(particle.scale, {
                  toValue: 1,
                  duration: 150,
                  easing: Easing.out(Easing.back(2)),
                  useNativeDriver: true,
                }),
                Animated.timing(particle.scale, {
                  toValue: 0.7,
                  duration: duration - 150,
                  useNativeDriver: true,
                }),
              ]),
              // Tumbling rotation
              Animated.timing(particle.rotation, {
                toValue: rotations,
                duration: duration,
                useNativeDriver: true,
              }),
              // 3D flip effect
              Animated.timing(particle.rotationY, {
                toValue: flipCount,
                duration: duration,
                useNativeDriver: true,
              }),
              // Fade out at end
              Animated.sequence([
                Animated.delay(duration * 0.75),
                Animated.timing(particle.opacity, {
                  toValue: 0,
                  duration: duration * 0.25,
                  useNativeDriver: true,
                }),
              ]),
            ]),
          ]);
        });

        return Animated.parallel(animations);
      },
      [screenHeight, screenWidth]
    );

    // Animate fireworks with burst effect
    const animateFireworks = useCallback((particleList: Particle[], duration: number) => {
      const animations = particleList.map((particle, index) => {
        const angle = (index / particleList.length) * Math.PI * 2 + randomInRange(-0.2, 0.2);
        const distance = randomInRange(100, 180);
        const endX = Math.cos(angle) * distance;
        const endY = Math.sin(angle) * distance;

        return Animated.parallel([
          // Burst outward
          Animated.timing(particle.translateX, {
            toValue: endX,
            duration: duration * 0.5,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(particle.translateY, {
              toValue: endY - 30, // Slight upward bias
              duration: duration * 0.3,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            // Gravity fall
            Animated.timing(particle.translateY, {
              toValue: endY + 50,
              duration: duration * 0.5,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
          // Scale with trail effect
          Animated.sequence([
            Animated.timing(particle.scale, {
              toValue: 1.5,
              duration: 100,
              useNativeDriver: true,
            }),
            Animated.timing(particle.scale, {
              toValue: 0,
              duration: duration - 100,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
          // Fade
          Animated.timing(particle.opacity, {
            toValue: 0,
            duration: duration,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
        ]);
      });

      return Animated.parallel(animations);
    }, []);

    // Animate emoji rain
    const animateEmoji = useCallback(
      (particleList: Particle[], duration: number) => {
        const animations = particleList.map((particle, index) => {
          const delay = index * 80;
          const swayAmount = randomInRange(30, 60);
          const fallDistance = screenHeight + 100;

          return Animated.sequence([
            Animated.delay(delay),
            Animated.parallel([
              // Swaying horizontal motion
              Animated.sequence([
                Animated.timing(particle.translateX, {
                  toValue: swayAmount * randomSign(),
                  duration: duration * 0.25,
                  easing: Easing.inOut(Easing.sin),
                  useNativeDriver: true,
                }),
                Animated.timing(particle.translateX, {
                  toValue: -swayAmount * randomSign(),
                  duration: duration * 0.25,
                  easing: Easing.inOut(Easing.sin),
                  useNativeDriver: true,
                }),
                Animated.timing(particle.translateX, {
                  toValue: swayAmount * 0.5 * randomSign(),
                  duration: duration * 0.25,
                  easing: Easing.inOut(Easing.sin),
                  useNativeDriver: true,
                }),
                Animated.timing(particle.translateX, {
                  toValue: 0,
                  duration: duration * 0.25,
                  easing: Easing.inOut(Easing.sin),
                  useNativeDriver: true,
                }),
              ]),
              // Falling
              Animated.timing(particle.translateY, {
                toValue: fallDistance,
                duration: duration,
                easing: Easing.linear,
                useNativeDriver: true,
              }),
              // Pop in
              Animated.sequence([
                Animated.spring(particle.scale, {
                  toValue: 1,
                  tension: 100,
                  friction: 8,
                  useNativeDriver: true,
                }),
              ]),
              // Gentle rotation
              Animated.timing(particle.rotation, {
                toValue: randomInRange(-0.5, 0.5),
                duration: duration,
                useNativeDriver: true,
              }),
            ]),
          ]);
        });

        return Animated.stagger(50, animations);
      },
      [screenHeight]
    );

    // Stop all animations
    const stop = useCallback(() => {
      animationsRef.current.forEach((anim) => anim.stop());
      animationsRef.current = [];
      hideTimersRef.current.forEach((timer) => clearTimeout(timer));
      hideTimersRef.current = [];
      setParticles([]);
      setShowGlow(false);
      setShowCheckmark(false);
      setShowBadge(false);
    }, []);

    useEffect(() => stop, [stop]);

    // Main trigger function
    const trigger = useCallback(
      (type: CelebrationType, config: CelebrationConfig = {}) => {
        const {
          duration = 2500,
          intensity = 'medium',
          colors,
          emoji,
          message,
          haptic = true,
        } = config;
        const motionLimited = reduceMotion || screenReader;
        const resolvedDuration = motionLimited ? Math.min(duration, 900) : duration;
        const resolvedIntensity = motionLimited ? 'low' : intensity;
        const fallbackColors =
          colors && colors.length > 0
            ? colors
            : type === 'fireworks'
              ? celebrationPalettes.fire
              : type === 'stars'
                ? celebrationPalettes.stars
                : type === 'glow' || type === 'badge'
                  ? celebrationPalettes.highlight
                  : type === 'checkmark'
                    ? celebrationPalettes.success
                    : celebrationPalettes.confetti;

        stop();

        if (haptic && !screenReader) {
          success();
        }

        const particleCount =
          resolvedIntensity === 'low' ? 24 : resolvedIntensity === 'high' ? 88 : 52;

        switch (type) {
          case 'confetti': {
            const newParticles = createConfettiParticles(particleCount, fallbackColors);
            setParticles(newParticles);
            setParticleType('confetti');
            const anim = animateConfetti(newParticles, resolvedDuration);
            animationsRef.current.push(anim);
            anim.start(() => setParticles([]));
            break;
          }

          case 'fireworks': {
            // Multiple bursts
            const allParticles: Particle[] = [];
            const burstCount =
              resolvedIntensity === 'low' ? 1 : resolvedIntensity === 'high' ? 3 : 2;

            for (let i = 0; i < burstCount; i++) {
              const origin = {
                x: centerX + randomInRange(-80, 80),
                y: centerY + randomInRange(-60, 60),
              };
              allParticles.push(
                ...createFireworkParticles(
                  Math.floor(particleCount / burstCount),
                  fallbackColors,
                  origin
                )
              );
            }

            setParticles(allParticles);
            setParticleType('firework');
            const anim = animateFireworks(allParticles, resolvedDuration);
            animationsRef.current.push(anim);
            anim.start(() => setParticles([]));
            break;
          }

          case 'stars': {
            const newParticles = createFireworkParticles(particleCount, fallbackColors);
            setParticles(newParticles);
            setParticleType('star');
            const anim = animateFireworks(newParticles, resolvedDuration);
            animationsRef.current.push(anim);
            anim.start(() => setParticles([]));
            break;
          }

          case 'emoji': {
            const emojiChar = emoji || '🎉';
            const newParticles = createEmojiParticles(Math.floor(particleCount / 2), emojiChar);
            setParticles(newParticles);
            setParticleType('emoji');
            const anim = animateEmoji(newParticles, resolvedDuration);
            animationsRef.current.push(anim);
            anim.start(() => setParticles([]));
            break;
          }

          case 'glow': {
            setGlowColor(
              fallbackColors[0] ?? celebrationPalettes.highlight[0] ?? theme.colors.semantic.warning
            );
            setShowGlow(true);
            if (autoHide) {
              scheduleHide(() => setShowGlow(false), resolvedDuration);
            }
            break;
          }

          case 'badge': {
            setBadgeMessage(message || '');
            setBadgeColor(
              fallbackColors[0] ?? celebrationPalettes.highlight[0] ?? accentPalette.gold
            );
            setShowBadge(true);
            if (autoHide) {
              scheduleHide(() => setShowBadge(false), resolvedDuration + 1000);
            }
            break;
          }

          case 'checkmark': {
            setShowCheckmark(true);
            if (autoHide) {
              scheduleHide(() => setShowCheckmark(false), resolvedDuration);
            }
            break;
          }
        }
      },
      [
        animateConfetti,
        animateEmoji,
        animateFireworks,
        autoHide,
        celebrationPalettes,
        centerX,
        centerY,
        createConfettiParticles,
        createEmojiParticles,
        createFireworkParticles,
        reduceMotion,
        scheduleHide,
        screenReader,
        stop,
        success,
      ]
    );

    useImperativeHandle(
      ref,
      () => ({
        trigger,
        confetti: (config) => trigger('confetti', config),
        fireworks: (config) => trigger('fireworks', config),
        stars: (config) => trigger('stars', config),
        emoji: (emojiChar, config) => trigger('emoji', { ...config, emoji: emojiChar }),
        glow: (config) => trigger('glow', config),
        badge: (message, config) => trigger('badge', { ...config, message }),
        checkmark: (config) => trigger('checkmark', config),
        stop,
      }),
      [trigger, stop]
    );

    return (
      <View
        style={styles.container}
        pointerEvents="none"
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {particles.map((particle) => (
          <ParticleView key={particle.id} particle={particle} type={particleType} />
        ))}
        <GlowEffect visible={showGlow} color={glowColor} />
        <CheckmarkAnimation visible={showCheckmark} />
        <BadgeReveal
          visible={showBadge}
          message={badgeMessage}
          color={badgeColor}
          centerX={centerX}
          centerY={centerY}
        />
      </View>
    );
  }
);

// ============================================================================
// HOOK
// ============================================================================

export function useCelebration() {
  const celebrationRef = useRef<CelebrationHandle>(null);

  return {
    ref: celebrationRef,
    trigger: (type: CelebrationType, config?: CelebrationConfig) =>
      celebrationRef.current?.trigger(type, config),
    confetti: (config?: CelebrationConfig) => celebrationRef.current?.confetti(config),
    fireworks: (config?: CelebrationConfig) => celebrationRef.current?.fireworks(config),
    stars: (config?: CelebrationConfig) => celebrationRef.current?.stars(config),
    emoji: (emojiChar: string, config?: CelebrationConfig) =>
      celebrationRef.current?.emoji(emojiChar, config),
    glow: (config?: CelebrationConfig) => celebrationRef.current?.glow(config),
    badge: (message: string, config?: CelebrationConfig) =>
      celebrationRef.current?.badge(message, config),
    checkmark: (config?: CelebrationConfig) => celebrationRef.current?.checkmark(config),
    stop: () => celebrationRef.current?.stop(),
    CelebrationOverlay: <CelebrationComponent ref={celebrationRef} />,
  };
}

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
  },
  glowContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  glowRing: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  checkmarkContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkCircle: {
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
  },
  checkmarkRing: {
    position: 'absolute',
    borderWidth: 3,
  },
  badgeContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 12,
    overflow: 'hidden',
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    transform: [{ skewX: '-20deg' }],
    width: 30,
  },
  badgeMessage: {
    marginTop: 20,
    textShadowOffset: { width: 1, height: 2 },
    textShadowRadius: 6,
  },
});

// ============================================================================
// EXPORTS
// ============================================================================

export const Celebration = memo(CelebrationComponent);
export default Celebration;
