# ⚡ Performance Budgets & Guidelines

This document outlines the performance budgets, list virtualization best practices, Reanimated guidelines, and startup measurements for the **Expo Local-First Starter Kit**.

---

## 📊 Performance Budgets

To keep the template sponsor-grade and high-performing, we enforce and track the following metrics:

| Metric                          | Target   | Enforced By                                                            |
| :------------------------------ | :------- | :--------------------------------------------------------------------- |
| **Web JS Bundle Size**          | < 5.5 MB | CI via `perf:check` (sums all `dist/_expo/static/js/web/*.js` bundles) |
| **App Startup Time (Dev / JS)** | < 150ms  | Module initialization to first interactive screen log                  |
| **List Frame Rate (UI Thread)** | 60 FPS   | Manual profiling and audit checks                                      |
| **List Frame Rate (JS Thread)** | 60 FPS   | Manual profiling and audit checks                                      |

---

## 🚀 Startup Metric Instrumentation

Startup speed is measured from the moment the React Native entry point is loaded up to the completion of the root layout's initial mount.

### How It Works

1. At the very top of [App.js](../App.js), a high-precision start timestamp is recorded:
   ```javascript
   const startupStart = Date.now();
   ```
2. When the main `App` component mounts, the time elapsed is calculated and logged:
   ```javascript
   const duration = Date.now() - startupStart;
   logger.child('App').info(`Startup Time: ${duration}ms`);
   ```
3. In `__DEV__`, this time is printed in console logs, e.g. `[App] Startup Time: 84ms`.

---

## 📋 List Virtualization Audit Checklist

When implementing lists (such as task lists, notification lists, or feeds), standard `FlatList` elements must configure virtualization properties correctly to prevent memory leaks and frame drops.

### Virtualization Properties

Always specify these properties for dynamic or long lists:

```tsx
<FlatList
  data={items}
  keyExtractor={keyExtractor} // Memoized (item) => item.id
  renderItem={renderItem} // Memoized via useCallback
  initialNumToRender={10} // Render just enough to fill the screen initially
  maxToRenderPerBatch={10} // Limit chunk sizes per batch
  windowSize={5} // Lower window size to reclaim offscreen memory
  removeClippedSubviews={true} // Unmount offscreen views (highly recommended for complex lists)
/>
```

### Row Component Memoization

All child rows within lists must be wrapped in `React.memo` to prevent redundant re-renders. For example:

```tsx
export const TaskCard = React.memo(function TaskCard({
  task,
  onPress,
  onToggleStatus,
}: TaskCardProps) {
  // ...
});
```

---

## 🎨 Reanimated & Animation Guidelines

To maintain **60 FPS** UI frame rate during animation execution:

1. **Use Worklets**: Ensure all calculations for animations run on the UI thread using `useAnimatedStyle` and `useSharedValue`.
2. **Avoid JS Thread Hookups**: Never bridge Reanimated values to React state inside high-frequency scroll listeners.
3. **Optimized Layout Transitions**: Use Reanimated's layout transitions (`Layout.springify()`) sparingly on large lists to avoid cell collision checks on the JS thread.
