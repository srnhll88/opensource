// audit-ignore PERF-LIST-005: index key is used only for static visual/order-preserving surfaces.
/**
 * Design System V2 - LegacyFormWizard Component
 *
 * Multi-step form with progress indicator, step navigation,
 * per-step validation, and animated transitions.
 *
 * @version 1.0.0
 * @updated 2026-02-14
 *
 * Legacy multi-step wizard retained for backward compatibility.
 * New code should use the canonical advanced wizard surface from `design-system-v2/forms`.
 *
 * @example
 * ```tsx
 * <LegacyFormWizard
 *   steps={[
 *     {
 *       title: 'Personal Info',
 *       icon: 'user',
 *       fields: [
 *         { name: 'name', label: 'Full Name', icon: 'user' },
 *         { name: 'email', label: 'Email', type: 'email' },
 *       ],
 *     },
 *     {
 *       title: 'Preferences',
 *       icon: 'settings',
 *       fields: [
 *         { name: 'theme', label: 'Theme', type: 'select', options: ['Light', 'Dark'] },
 *         { name: 'notify', label: 'Notifications', type: 'switch' },
 *       ],
 *     },
 *   ]}
 *   onComplete={(data) => createAccount(data)}
 *   submitLabel="Create Account"
 * />
 * ```
 */

import React, { useCallback, useState } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, { SlideInRight, SlideOutLeft } from 'react-native-reanimated';
import { Text } from '../../components/Text';
import { Icon } from '../../components/Icon';
import { Button } from '../../components/Button';
import { ProgressBar } from '../../components/ProgressBar';
import { VStack } from '../../components/Stack';
import { useTheme } from '../../theme';
import { useHaptic } from '../../hooks/useHaptic';
import { spacing } from '../../tokens';
import { FormBuilder, FormField } from '../FormBuilder';

// ============================================================================
// TYPES
// ============================================================================

export interface LegacyWizardStep {
  /** Step title */
  title: string;
  /** Step description */
  description?: string;
  /** Step icon (Feather) */
  icon?: string;
  /** Fields for this step */
  fields: FormField[];
  /** Optional Zod schema for this step's validation */
  schema?: {
    safeParse: (data: any) => {
      success: boolean;
      error?: { issues: Array<{ path: (string | number)[]; message: string }> };
    };
  };
  /** Custom content renderer (replaces field auto-generation) */
  render?: (props: {
    values: Record<string, any>;
    updateValue: (name: string, value: any) => void;
    errors: Record<string, string>;
  }) => React.ReactNode;
}

export interface LegacyFormWizardProps {
  /** Wizard steps */
  steps: LegacyWizardStep[];
  /** Called when all steps are completed */
  onComplete: (data: Record<string, any>) => void | Promise<void>;
  /** Called on each step change */
  onStepChange?: (step: number) => void;
  /** Submit button label */
  submitLabel?: string;
  /** Loading state for final submit */
  loading?: boolean;
  /** Show step numbers in indicator */
  showStepNumbers?: boolean;
  /** Allow navigating back to previous steps */
  allowBack?: boolean;
  /** Style override */
  style?: ViewStyle;
}

// ============================================================================
// STEP INDICATOR
// ============================================================================

interface StepIndicatorProps {
  steps: LegacyWizardStep[];
  currentStep: number;
  showNumbers: boolean;
}

const StepIndicator: React.FC<StepIndicatorProps> = ({ steps, currentStep, showNumbers }) => {
  const { theme } = useTheme();

  return (
    <View style={styles.indicatorContainer}>
      {steps.map((step, index) => {
        const isCompleted = index < currentStep;
        const isCurrent = index === currentStep;
        const isUpcoming = index > currentStep;

        return (
          <React.Fragment key={index}>
            {/* Step circle */}
            <View
              style={[
                styles.stepCircle,
                {
                  backgroundColor: isCompleted
                    ? theme.colors.semantic.success
                    : isCurrent
                      ? theme.colors.interactive.primary
                      : theme.colors.surface.secondary,
                  borderWidth: isCurrent ? 2 : 0,
                  borderColor: theme.colors.interactive.primary,
                },
              ]}
            >
              {isCompleted ? (
                <Icon name="check" size={14} color={theme.colors.text.onSecondary} />
              ) : showNumbers ? (
                <Text
                  variant="caption"
                  size={12}
                  weight="bold"
                  color={isCurrent ? theme.colors.text.onSecondary : theme.colors.text.tertiary}
                >
                  {index + 1}
                </Text>
              ) : step.icon ? (
                <Icon
                  name={step.icon}
                  size={14}
                  color={isCurrent ? theme.colors.text.onSecondary : theme.colors.text.tertiary}
                />
              ) : null}
            </View>

            {/* Connector line */}
            {index < steps.length - 1 && (
              <View
                style={[
                  styles.connector,
                  {
                    backgroundColor: isCompleted
                      ? theme.colors.semantic.success
                      : theme.colors.border.secondary,
                  },
                ]}
              />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const LegacyFormWizard: React.FC<LegacyFormWizardProps> = ({
  steps,
  onComplete,
  onStepChange,
  submitLabel = 'Complete',
  loading = false,
  showStepNumbers = true,
  allowBack = true,
  style,
}) => {
  const { theme } = useTheme();
  const { trigger } = useHaptic();

  const [currentStep, setCurrentStep] = useState(0);
  const [values, setValues] = useState<Record<string, any>>({});
  const [stepErrors, setStepErrors] = useState<Record<string, string>>({});

  const step = steps[currentStep];
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === steps.length - 1;
  const progress = (currentStep + 1) / steps.length;

  const updateValue = useCallback((name: string, value: any) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    // Clear error when value changes
    setStepErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }, []);

  const validateCurrentStep = useCallback((): boolean => {
    if (!step?.schema) return true;

    const result = step.schema.safeParse(values);
    if (!result.success && result.error) {
      const newErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const fieldName = String(issue.path[0]);
        if (!newErrors[fieldName]) {
          newErrors[fieldName] = issue.message;
        }
      });
      setStepErrors(newErrors);
      return false;
    }

    setStepErrors({});
    return true;
  }, [step, values]);

  const handleNext = useCallback(async () => {
    if (!validateCurrentStep()) {
      trigger('error');
      return;
    }

    trigger('light');

    if (isLastStep) {
      await onComplete(values);
    } else {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      setStepErrors({});
      onStepChange?.(nextStep);
    }
  }, [validateCurrentStep, isLastStep, currentStep, values, onComplete, onStepChange, trigger]);

  const handleBack = useCallback(() => {
    if (isFirstStep) return;
    trigger('light');
    const prevStep = currentStep - 1;
    setCurrentStep(prevStep);
    setStepErrors({});
    onStepChange?.(prevStep);
  }, [isFirstStep, currentStep, onStepChange, trigger]);

  if (!step) {
    return null;
  }

  return (
    <VStack spacing={4} style={style}>
      {/* Progress bar */}
      <ProgressBar progress={progress} height={4} />

      {/* Step indicator */}
      <StepIndicator steps={steps} currentStep={currentStep} showNumbers={showStepNumbers} />

      {/* Step header */}
      <View style={{ marginBottom: spacing[2] }}>
        <Text variant="h4" weight="bold" color={theme.colors.text.primary}>
          {step.title}
        </Text>
        {step.description && (
          <Text
            variant="body"
            color={theme.colors.text.secondary}
            style={{ marginTop: spacing[1] }}
          >
            {step.description}
          </Text>
        )}
      </View>

      {/* Step content */}
      <Animated.View
        key={currentStep}
        entering={SlideInRight.duration(250)}
        exiting={SlideOutLeft.duration(200)}
      >
        {step.render ? (
          step.render({ values, updateValue, errors: stepErrors })
        ) : (
          <FormBuilder
            fields={step.fields}
            initialValues={values}
            onSubmit={() => {}} // We handle submit ourselves
            schema={step.schema}
            validateOnChange
            style={{ gap: spacing[3] }}
          />
        )}
      </Animated.View>

      {/* Navigation buttons */}
      <View style={styles.buttonRow}>
        {allowBack && !isFirstStep && (
          <Button variant="outline" onPress={handleBack} icon="arrow-left" style={{ flex: 1 }}>
            Back
          </Button>
        )}
        <Button
          onPress={handleNext}
          loading={isLastStep && loading}
          icon={isLastStep ? 'check' : 'arrow-right'}
          iconPosition="right"
          style={{ flex: isFirstStep || !allowBack ? 1 : 2 }}
        >
          {isLastStep ? submitLabel : 'Next'}
        </Button>
      </View>

      {/* Step counter */}
      <Text variant="caption" color={theme.colors.text.disabled} align="center">
        Step {currentStep + 1} of {steps.length}
      </Text>
    </VStack>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  indicatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[2],
  },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connector: {
    height: 2,
    width: 32,
    marginHorizontal: spacing[1],
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing[3],
    marginTop: spacing[4],
  },
});

export default LegacyFormWizard;
