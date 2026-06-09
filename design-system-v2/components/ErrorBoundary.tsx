/**
 * Design System V2 - Error Boundary
 *
 * Catches JavaScript errors in their child component tree, logs those errors,
 * and displays a fallback UI instead of the component tree that crashed.
 *
 * @version 2.0.0
 * @updated 2025-12-01
 */

import { logger } from '../../shared/logger';
import { captureException } from '../../observability/sentry';

const log = logger.child('ErrorBoundary');

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text } from './Text';
import { Icon } from './Icon';
import { borderRadius, spacing, touchTargets } from '../tokens';

interface Props {
  children: ReactNode;
  fallback?: (error: Error, reset: () => void) => ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  theme?: any;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

// Themed fallback component
const ThemedFallback: React.FC<{
  error: Error;
  onReset: () => void;
  theme?: any;
}> = ({ error, onReset, theme }) => {
  // Default colors for when theme is not available (should rarely happen)
  const colors = theme?.colors || {
    semantic: { error: '#EF4444', errorLight: '#FEF2F2' },
    border: { error: '#FCA5A5' },
    text: { inverse: '#FFFFFF', primary: '#991B1B', secondary: '#B91C1C' },
    surface: { error: '#FEF2F2' },
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface.error || colors.semantic.errorLight,
          borderColor: colors.border.error,
        },
      ]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Icon name="alert-triangle" size={32} color={colors.semantic.error} />
      <Text variant="h5" style={[styles.title, { color: colors.semantic.error }]}>
        Something went wrong
      </Text>
      <Text variant="bodySmall" style={[styles.message, { color: colors.text.secondary }]}>
        {error.message || error.toString()}
      </Text>
      <TouchableOpacity
        style={[styles.button, { backgroundColor: colors.semantic.error }]}
        onPress={onReset}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Try again"
        accessibilityHint="Attempts to recover from this error"
      >
        <Text variant="button" style={{ color: colors.text.inverse }}>
          Try Again
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
    captureException(error, { errorInfo: errorInfo as any });
    log.error('ErrorBoundary caught an error', { error, errorInfo });
  }

  reset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.reset);
      }

      return (
        <ThemedFallback error={this.state.error} onReset={this.reset} theme={this.props.theme} />
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    padding: spacing[5],
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 150,
    margin: spacing[4],
  },
  title: {
    marginTop: spacing[3],
    marginBottom: spacing[2],
    textAlign: 'center',
  },
  message: {
    marginBottom: spacing[4],
    textAlign: 'center',
  },
  button: {
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.lg,
    minWidth: touchTargets.minimum,
    minHeight: touchTargets.minimum,
    justifyContent: 'center',
  },
});

export default ErrorBoundary;
