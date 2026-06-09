# Design System v2

> The design system powering this template is a **production-grade, token-first UI library** with 100+ components, 35 token modules, 32 hooks, and a sophisticated LiquidGlass design language. It rivals Material Design and Apple's HIG in architectural depth.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Token Architecture — 35 Modules](#2-token-architecture--35-modules)
3. [Component Catalog](#3-component-catalog)
4. [LiquidGlass Design Language](#4-liquidglass-design-language)
5. [Theme Customization Guide](#5-theme-customization-guide)
6. [Motion System](#6-motion-system)
7. [Density System](#7-density-system)
8. [Accessibility — WCAG 2.2](#8-accessibility--wcag-22)
9. [Code Examples](#9-code-examples)

---

## 1. Overview

The design system lives entirely within `design-system-v2/` and is structured into six primary layers:

```
design-system-v2/
├── tokens/          # 35 design token modules (pure constants, no RN deps)
├── components/      # 110+ React Native components
├── hooks/           # 32 utility and theme hooks
├── animations/      # 11 animation primitives + effects + gestures
├── forms/           # 16 form modules (FormBuilder, FormWizard, validators)
├── theme/           # ThemeProvider, themes.ts, runtime resolver
├── accessibility/   # Screen reader helpers, focus management
└── premium/         # LiquidGlass, IPhoneGlassCards, GlassTabBar
```

**Guiding principles:**

- **Token-first**: No hard-coded values anywhere. Every color, size, radius, shadow, and duration comes from a token.
- **Composable**: Every component accepts `sx` (style-override) props and exposes sub-components for maximum flexibility.
- **Accessible by default**: Every interactive component ships with correct `accessibilityRole`, `accessibilityLabel`, and `accessibilityState`.
- **Motion-safe**: All animations respect `prefers-reduced-motion` via `useReducedMotion()`.
- **Offline-aware**: The `OfflineStatus` component surfaces sync state automatically.

---

## 2. Token Architecture — 35 Modules

All token files live in `design-system-v2/tokens/` and export pure TypeScript constants (no React Native imports — safe to use in any environment).

| #   | File                    | Category      | Description                                                         |
| --- | ----------------------- | ------------- | ------------------------------------------------------------------- |
| 1   | `animations.ts`         | Motion        | Easing curves, spring configs, duration presets                     |
| 2   | `borders.ts`            | Shape         | Border width scale and style constants                              |
| 3   | `breakpoints.ts`        | Responsive    | Device width breakpoints (xs → 2xl) + helpers                       |
| 4   | `colorAliases.ts`       | Color         | Human-readable aliases for palette slots                            |
| 5   | `colorRoles.ts`         | Color         | Semantic role mapping (surface, on-surface, error, etc.)            |
| 6   | `colorScience.ts`       | Color         | Perceptual color algorithms: APCA contrast, deltaE, sRGB transforms |
| 7   | `colors.ts`             | Color         | Full color palette — 20+ hue families × 12 steps each               |
| 8   | `componentTokens.ts`    | Components    | Per-component default token overrides                               |
| 9   | `contracts.ts`          | Types         | TypeScript contracts for the token shape                            |
| 10  | `contrastMatrix.ts`     | Accessibility | Pre-computed WCAG 2.2 / APCA contrast matrix for all color pairs    |
| 11  | `density.ts`            | Layout        | Adaptive density scale: compact / regular / comfortable             |
| 12  | `effects.ts`            | Visual        | Blur, backdrop, overlay intensity values                            |
| 13  | `elevationRecipes.ts`   | Shadow        | Material-3-style elevation recipes (level 0–5)                      |
| 14  | `gradients.ts`          | Color         | 30+ gradient presets (linear, radial, conic, mesh)                  |
| 15  | `haptics.ts`            | Interaction   | Haptic feedback intensity presets                                   |
| 16  | `iconography.ts`        | Icons         | Icon size scale, weight, optical-size adjustments                   |
| 17  | `index.ts`              | Barrel        | Re-exports all tokens; the single import point                      |
| 18  | `interactionRecipes.ts` | Interaction   | Press, hover, focus state recipes                                   |
| 19  | `layout.ts`             | Layout        | Max-width containers, column widths                                 |
| 20  | `motion.ts`             | Motion        | Duration scale, easing library, transition presets                  |
| 21  | `motionSensitivity.ts`  | Accessibility | Maps `prefers-reduced-motion` to safe alternatives                  |
| 22  | `opacity.ts`            | Visual        | Opacity scale (disabled, ghost, overlay states)                     |
| 23  | `palette.ts`            | Color         | Raw OKLCH palette — the authoritative color source                  |
| 24  | `radii.ts`              | Shape         | Border-radius scale (none → full / pill)                            |
| 25  | `responsiveRecipes.ts`  | Responsive    | Pre-built responsive style recipes for common patterns              |
| 26  | `shadows.ts`            | Shadow        | Platform-aware shadow presets (iOS + Android elevation)             |
| 27  | `sizes.ts`              | Layout        | Touch target sizes, icon sizes, avatar sizes                        |
| 28  | `space.ts`              | Layout        | 4-pt spacing scale (0 → 96)                                         |
| 29  | `stateLayers.ts`        | Interaction   | Material-3 state layer opacities for pressed/hovered/focused        |
| 30  | `surfaceTinting.ts`     | Color         | Material-3 surface tinting — applies hue tint at elevation          |
| 31  | `typography.ts`         | Typography    | Font families, size scale, line heights, letter spacing             |
| 32  | `visualIntensity.ts`    | Visual        | Visual intensity scale (subtle → vivid)                             |
| 33  | `visualRecipes.ts`      | Visual        | Composite visual style recipes (card, badge, chip variants)         |
| 34  | `zIndex.ts`             | Layout        | Z-index ladder (base → modal → tooltip → toast)                     |
| 35  | `tsconfig.tokens.json`  | Tooling       | Isolated TypeScript config for token-only compilation               |

### Color Science Deep Dive

`colorScience.ts` implements a full perceptual color pipeline:

```typescript
import { colorScience } from '../design-system-v2/tokens/colorScience';

// Compute APCA (Accessible Perceptual Contrast Algorithm) contrast ratio
const contrast = colorScience.apcaContrast('#1a1a2e', '#ffffff');
// → 98.4 (well above WCAG 3.0 threshold of 60 for body text)

// Generate a harmonious palette from a seed color
const palette = colorScience.generatePalette('#6366f1', { steps: 12 });

// Find the lightest text color that achieves ≥ 60 APCA on a given background
const safeText = colorScience.bestTextColor(background, candidates);
```

---

## 3. Component Catalog

All components are in `design-system-v2/components/`. They are individually importable — **never import from the barrel** (`design-system-v2/index.ts`), as this causes Hermes bundler issues.

```typescript
// ✅ Correct
import { Button } from '../design-system-v2/components/Button';
import { Card } from '../design-system-v2/components/Card';

// ❌ Wrong
import { Button, Card } from '../design-system-v2';
```

### Layout & Structure

- **Layout**: Box, Stack, Flex, Grid, Center, Container, Spacer, Divider, AspectRatio, MasterDetail, KeyboardAwareView, SafeView

### Typography

- **Typography**: Text, InlineHeader

### Inputs

- **Inputs**: Input, NumberInput, PhoneInput, PinInput, AutoComplete, TagInput, SearchBar, ColorPicker, Slider, Rating, Switch, Checkbox, Radio, FileUpload

### Buttons

- **Buttons**: Button, IconButton, FAB, SpeedDial, Pressable, AppPressable

### Feedback & Status

- **Feedback**: Toast, ToastProvider, Alert, ProgressBar, CircularProgress, Badge, Chip, OfflineStatus, Celebration, CelebrationProvider, CountdownTimer

### Selection & Navigation Components

- **Navigation**: Tabs, SegmentedControl, BottomBar, GlassTabBar, Breadcrumb, Pagination, Stepper

### Overlays & Modals

- **Overlays**: Modal, BottomSheet, ActionSheet, Drawer, Popover, Tooltip, ContextMenu, InputDialog, CommandPalette

### Data Display

- **Data**: Card, LiquidGlassCard, IPhoneGlassCards, List, DataGrid, Table, Timeline, TreeView, Accordion, Collapsible, Avatar, AvatarGroup, Image, CachedImage, ImageViewer, Watermark

### Charts & Data Visualization

- **Charts**: Chart, PieChart

### State Components

- **State**: EmptyState, ErrorState, SkeletonCard, SkeletonComposer, ErrorBoundary

### Premium / Glass Components

- **Premium**: LiquidGlassCard, GlassTabBar, IPhoneGlassCards, BlurView, AnimatedGradientBg

### Screen Shell

- **Shell**: SafeView, StickyBottomBar

### Animations

- **Animations**: Fade, Slide, Scale, Flip, Rotate, Morph, Parallax, Stagger, Shimmer, PathAnimation, SharedTransition, AnimatedNumber

### Forms System

- **Forms**: FormProvider, useForm, FormBuilder, FormWizard, FormField, FormInput, FormCheckbox, FormSwitch, FormRadio, FormSelect, FormDatePicker, FormTextArea, FormError, FormProgress, validators.ts

---

## 4. LiquidGlass Design Language

LiquidGlass is the template's premium visual aesthetic, inspired by Apple's iOS design direction. It uses real backdrop blur, translucent surfaces, and dynamic light refraction to create a sense of depth and materiality.

### Core Properties

```typescript
// from design-system-v2/components/liquidGlassCard.tokens.ts
export const LiquidGlassTokens = {
  // Backdrop blur intensity
  blur: {
    subtle: 8,
    moderate: 16, // standard card
    intense: 32, // modal / overlay
    ultra: 64, // full-screen glass
  },

  // Surface transparency
  opacity: {
    light: { surface: 0.72, border: 0.18 },
    dark: { surface: 0.52, border: 0.28 },
  },

  // Specular highlight (simulates glass reflection)
  highlight: {
    topEdge: 'rgba(255,255,255,0.45)',
    leftEdge: 'rgba(255,255,255,0.20)',
  },

  // Inner shadow (creates depth below surface)
  innerShadow: 'inset 0 1px 0 rgba(255,255,255,0.3)',
};
```

### Using LiquidGlassCard

```typescript
import { LiquidGlassCard } from '../design-system-v2/components/LiquidGlassCard';

<LiquidGlassCard
  blurIntensity="moderate"
  variant="elevated"
  style={{ borderRadius: 24, padding: 20 }}
>
  <Text variant="heading3">Today's Summary</Text>
</LiquidGlassCard>
```

### GlassTabBar

Replaces the standard bottom tab bar with a frosted-glass panel that floats above the content:

```typescript
// In your navigator tabBar option:
tabBar={(props) => <GlassTabBar {...props} blurType="light" tint="default" />}
```

---

## 5. Theme Customization Guide

The theme system uses `design-system-v2/theme/ThemeProvider.tsx` and resolves tokens at runtime based on the active color scheme.

### Built-in Themes

Defined in `design-system-v2/theme/themes.ts`:

| Theme ID     | Description                                   |
| ------------ | --------------------------------------------- |
| `default`    | System-adaptive light/dark with indigo accent |
| `ocean`      | Deep blue palette                             |
| `forest`     | Green nature palette                          |
| `sunset`     | Warm amber/rose palette                       |
| `monochrome` | Grayscale for minimal UIs                     |

### Creating a Custom Theme

A theme is a function that accepts the base token set and returns overrides:

```typescript
// myApp/themes/brandTheme.ts
import type { ThemeOverride } from '../design-system-v2/theme';
import { colorScience } from '../design-system-v2/tokens/colorScience';

// 1. Define your brand seed color
const BRAND_HUE = '#E63946'; // vivid red

// 2. Use colorScience to generate a full palette automatically
const brandPalette = colorScience.generatePalette(BRAND_HUE, {
  steps: 12,
  model: 'oklch', // perceptual uniformity
  darkMode: true, // include dark-mode variants
});

// 3. Export the theme override
export const brandTheme: ThemeOverride = {
  id: 'brand',
  displayName: 'Brand Red',

  colors: {
    interactive: {
      primary: brandPalette[600],
      primaryHover: brandPalette[700],
      onPrimary: '#ffffff',
    },
    semantic: {
      success: '#16a34a',
      error: brandPalette[500],
      warning: '#d97706',
    },
  },

  // Override specific component tokens
  componentTokens: {
    button: {
      borderRadius: 9999, // pill-shaped buttons
    },
    card: {
      borderRadius: 20,
    },
  },
};
```

---

## 6. Motion System

The motion system ensures all animations are **purposeful, performant, and accessible**.

### Duration Scale (`motion.ts`)

| Token     | Duration | Use Case                                   |
| --------- | -------- | ------------------------------------------ |
| `instant` | 0 ms     | Immediate state changes (no animation)     |
| `fast`    | 120 ms   | Micro-interactions (button press feedback) |
| `normal`  | 250 ms   | Standard UI transitions                    |
| `slow`    | 400 ms   | Emphasized transitions (modal, drawer)     |
| `crawl`   | 600 ms   | Complex multi-step animations              |

### Easing Curves

```typescript
import { motion } from '../design-system-v2/tokens/motion';

Animated.timing(value, {
  duration: motion.duration.normal,
  easing: motion.easing.emphasizedDecelerate, // Material-3 curves
  useNativeDriver: true,
});
```

### Reduced Motion Support

Every animation component checks `useReducedMotion()` and either removes or minimizes animations:

```typescript
import { useReducedMotion } from '../design-system-v2/hooks/useReducedMotion';

function AnimatedCard({ children }) {
  const reducedMotion = useReducedMotion();

  const animStyle = useAnimatedStyle(() => ({
    opacity: withTiming(visible ? 1 : 0, {
      duration: reducedMotion ? 0 : 250,
    }),
    transform: reducedMotion ? [] : [{
      translateY: withSpring(visible ? 0 : 20),
    }],
  }));

  return <Animated.View style={animStyle}>{children}</Animated.View>;
}
```

---

## 7. Density System

The density system adapts spacing and sizing for different layouts:

- `compact` (0.75×): Information-dense dashboards, data tables.
- `regular` (1.0×): Default for most screens.
- `comfortable` (1.25×): Accessibility-focused layouts.

---

## 8. Accessibility — WCAG 2.2

The design system targets **WCAG 2.2 AA** compliance across all components.

- **Contrast Compliance**: APCA contrast validation using `contrastMatrix.ts` and `colorScience.apcaContrast()`.
- **Screen Reader Support**: Native `accessibilityRole`, `accessibilityLabel`, and `accessibilityState` parameters on active controls.
- **Focus Management**: Active focus trapping inside overlay modals and dynamic focus rings.
- **Touch Targets**: 44×44 pt minimum touch targets enforced by layout tokens.

---

## 9. Code Examples

### Example 1: Basic Screen with Design System Components

```typescript
import React from 'react';
import { SafeView } from '../design-system-v2/components/SafeView';
import { Stack } from '../design-system-v2/components/Stack';
import { Text } from '../design-system-v2/components/Text';
import { Card } from '../design-system-v2/components/Card';
import { Button } from '../design-system-v2/components/Button';
import { EmptyState } from '../design-system-v2/components/EmptyState';
import { useTheme } from '../design-system-v2/theme';

export function TaskListScreen() {
  const { theme } = useTheme();
  const tasks = []; // from useQuery reactive subscription

  return (
    <SafeView
      header={{ title: 'Tasks', showSearch: true }}
      background={theme.colors.surface.base}
    >
      {tasks.length === 0 ? (
        <EmptyState
          icon="checkbox-outline"
          title="No tasks yet"
          description="Create your first task to start tracking progress."
          action={{ label: 'Add Task', onPress: () => {} }}
        />
      ) : (
        <Stack gap={3} padding={4}>
          {tasks.map(task => (
            <Card
              key={task.id}
              variant="elevated"
              onPress={() => {}}
            >
              <Card.Header title={task.title} subtitle={task.due_date} />
            </Card>
          ))}
        </Stack>
      )}
    </SafeView>
  );
}
```

### Example 2: Form with Validation

```typescript
import { FormProvider, FormInput, FormSelect, FormBuilder } from '../design-system-v2/forms';
import { validators } from '../design-system-v2/forms/validators';
import { z } from 'zod';

const schema = z.object({
  title: z.string().min(1).max(100),
  category: z.string(),
  priority: z.string(),
});

export function TaskForm({ onSubmit }) {
  return (
    <FormProvider schema={schema} onSubmit={onSubmit}>
      <FormInput
        name="title"
        label="Task Title"
        placeholder="e.g. Finish implementation plan"
        autoFocus
      />
      <FormSelect
        name="category"
        label="Category"
        options={[
          { label: 'Work', value: 'work' },
          { label: 'Personal', value: 'personal' },
        ]}
      />
      <Button type="submit" label="Save Task" fullWidth />
    </FormProvider>
  );
}
```
