/**
 * @fileoverview Live Theme Preview Component
 * @module ThemePreview
 *
 * Preview all components with current theme settings in real-time.
 */

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TextInput,
  Animated,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../ThemeProvider';
import { createThemeEditorTokens, type ThemeEditorTokens } from './themeTooling';
import { themeToolingPalette } from '../../tokens/palette';
import { borderRadius, coloredShadows, spacing, typography } from '../../tokens';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import Icon from '../../components/Icon';
import Avatar from '../../components/Avatar';
import Divider from '../../components/Divider';
import Chip from '../../components/Chip';
import ProgressBar from '../../components/ProgressBar';

const toolingControls = themeToolingPalette.controls;

type SpacingPreviewKey =
  | 'spacingXS'
  | 'spacingS'
  | 'spacingM'
  | 'spacingL'
  | 'spacingXL'
  | 'spacingXXL';

export interface ThemePreviewProps {
  showInteractive?: boolean;
  showStates?: boolean;
  showTypography?: boolean;
  showColors?: boolean;
  compactMode?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const ThemePreview: React.FC<ThemePreviewProps> = ({
  showInteractive = true,
  showStates = true,
  showTypography = true,
  showColors = true,
  compactMode = false,
  style,
}) => {
  const { theme: currentTheme, isDark } = useTheme();
  const theme = useMemo(() => createThemeEditorTokens(currentTheme), [currentTheme]);
  const [switchValue, setSwitchValue] = useState(false);
  const [textInputValue, setTextInputValue] = useState('Sample text');
  const [selectedChip, setSelectedChip] = useState(1);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const handlePreviewPress = useCallback(() => {}, []);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const colorEntries: Array<{ label: string; value: string }> = [
    { label: 'Primary', value: theme.primary },
    { label: 'Secondary', value: theme.secondary },
    { label: 'Accent', value: theme.accent },
    { label: 'Background', value: theme.background },
    { label: 'Surface', value: theme.surface },
    { label: 'Text', value: theme.text },
    { label: 'Text Secondary', value: theme.textSecondary },
    { label: 'Border', value: theme.border },
    { label: 'Error', value: theme.error },
    { label: 'Warning', value: theme.warning },
    { label: 'Success', value: theme.success },
    { label: 'Info', value: theme.info },
    { label: 'Disabled', value: theme.disabled },
  ];

  const spacingEntries: Array<{ label: string; key: SpacingPreviewKey }> = [
    { label: 'XS', key: 'spacingXS' },
    { label: 'S', key: 'spacingS' },
    { label: 'M', key: 'spacingM' },
    { label: 'L', key: 'spacingL' },
    { label: 'XL', key: 'spacingXL' },
    { label: 'XXL', key: 'spacingXXL' },
  ];

  const renderColorSwatches = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Color Palette</Text>
      <View style={styles.colorGrid}>
        {colorEntries.map((entry) => (
          <View key={entry.label} style={styles.colorItem}>
            <View style={[styles.colorSwatch, { backgroundColor: entry.value }]} />
            <Text style={[styles.colorLabel, { color: theme.textSecondary }]}>{entry.label}</Text>
            <Text style={[styles.colorValue, { color: theme.textSecondary }]}>{entry.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  const renderTypography = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Typography</Text>

      <Text
        style={[
          styles.typographySample,
          { color: theme.text, fontSize: theme.fontSizeXLarge || 24 },
        ]}
      >
        Extra Large Heading
      </Text>
      <Text
        style={[
          styles.typographySample,
          { color: theme.text, fontSize: theme.fontSizeLarge || 18 },
        ]}
      >
        Large Heading
      </Text>
      <Text
        style={[styles.typographySample, { color: theme.text, fontSize: theme.fontSizeBase || 16 }]}
      >
        Base Body Text - Lorem ipsum dolor sit amet
      </Text>
      <Text
        style={[
          styles.typographySample,
          { color: theme.textSecondary, fontSize: theme.fontSizeSmall || 14 },
        ]}
      >
        Small Secondary Text - consectetur adipiscing elit
      </Text>

      <View style={styles.fontWeights}>
        <Text style={[styles.weightSample, { color: theme.text, fontWeight: '300' }]}>Light</Text>
        <Text style={[styles.weightSample, { color: theme.text, fontWeight: '400' }]}>Regular</Text>
        <Text style={[styles.weightSample, { color: theme.text, fontWeight: '500' }]}>Medium</Text>
        <Text style={[styles.weightSample, { color: theme.text, fontWeight: '700' }]}>Bold</Text>
      </View>
    </View>
  );

  const renderButtons = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Buttons</Text>

      <View style={styles.buttonRow}>
        <Button
          title="Primary"
          variant="primary"
          size="small"
          onPress={handlePreviewPress}
          accessibilityRole="button"
          accessibilityLabel="Preview primary button"
        />
        <Button
          title="Secondary"
          variant="secondary"
          size="small"
          onPress={handlePreviewPress}
          accessibilityRole="button"
          accessibilityLabel="Preview secondary button"
        />
        <Button
          title="Outline"
          variant="outline"
          size="small"
          onPress={handlePreviewPress}
          accessibilityRole="button"
          accessibilityLabel="Preview outline button"
        />
      </View>

      <View style={styles.buttonRow}>
        <Button
          title="Large Button"
          variant="primary"
          size="large"
          onPress={handlePreviewPress}
          accessibilityRole="button"
          accessibilityLabel="Preview large button"
        />
      </View>

      <View style={styles.buttonRow}>
        <Button
          title="With Icon"
          icon="star"
          variant="primary"
          onPress={handlePreviewPress}
          accessibilityRole="button"
          accessibilityLabel="Preview button with icon"
        />
        <Button
          title="Loading"
          loading
          variant="secondary"
          onPress={handlePreviewPress}
          accessibilityRole="button"
          accessibilityLabel="Preview loading button"
        />
        <Button
          title="Disabled"
          disabled
          variant="outline"
          onPress={handlePreviewPress}
          accessibilityRole="button"
          accessibilityLabel="Preview disabled button"
        />
      </View>
    </View>
  );

  const renderFormElements = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Form Elements</Text>

      <TextInput
        style={[
          styles.textInput,
          {
            color: theme.text,
            borderColor: theme.border,
            backgroundColor: isDark
              ? toolingControls.modalSurfaceDark
              : toolingControls.modalSurfaceLight,
          },
        ]}
        value={textInputValue}
        onChangeText={setTextInputValue}
        placeholder="Enter text..."
        placeholderTextColor={theme.disabled}
      />

      <View style={styles.switchRow}>
        <Text style={[styles.switchLabel, { color: theme.text }]}>Toggle Switch</Text>
        <Switch
          value={switchValue}
          onValueChange={setSwitchValue}
          trackColor={{ false: theme.disabled, true: theme.primary }}
          thumbColor={
            switchValue ? toolingControls.modalSurfaceLight : toolingControls.switchThumbOff
          }
        />
      </View>

      <View style={styles.chipRow}>
        {[1, 2, 3].map((i) => (
          <Chip
            key={i}
            label={`Option ${i}`}
            selected={selectedChip === i}
            onPress={() => setSelectedChip(i)}
          />
        ))}
      </View>
    </View>
  );

  const renderCards = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Cards & Containers</Text>

      <Card style={styles.card}>
        <View style={styles.cardHeader}>
          <Avatar size="sm" name="John Doe" accessibilityLabel="Preview avatar for John Doe" />
          <View style={styles.cardHeaderText}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Card Title</Text>
            <Text style={[styles.cardSubtitle, { color: theme.textSecondary }]}>Card subtitle</Text>
          </View>
        </View>
        <Divider />
        <Text style={[styles.cardContent, { color: theme.text }]}>
          This is a sample card component with avatar, title, subtitle, and content area.
        </Text>
        <View style={styles.cardActions}>
          <Button
            title="Action"
            variant="link"
            size="small"
            onPress={handlePreviewPress}
            accessibilityRole="button"
            accessibilityLabel="Preview card action"
          />
          <Button
            title="Learn More"
            variant="primary"
            size="small"
            onPress={handlePreviewPress}
            accessibilityRole="button"
            accessibilityLabel="Preview card learn more action"
          />
        </View>
      </Card>
    </View>
  );

  const renderFeedback = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Feedback & Status</Text>

      <View style={styles.badgeRow}>
        <Badge label="3" variant="primary" />
        <Badge label="New" variant="secondary" />
        <Badge label="!" variant="error" />
        <Badge label="99+" variant="success" />
      </View>

      <View style={styles.progressContainer}>
        <Text style={[styles.progressLabel, { color: theme.textSecondary }]}>
          Progress Bar (65%)
        </Text>
        <ProgressBar progress={0.65} height={8} />
      </View>

      <View style={styles.statusRow}>
        <View style={styles.statusItem}>
          <Icon name="check-circle" size={24} color={theme.success} />
          <Text style={[styles.statusText, { color: theme.success }]}>Success</Text>
        </View>
        <View style={styles.statusItem}>
          <Icon name="alert-circle" size={24} color={theme.error} />
          <Text style={[styles.statusText, { color: theme.error }]}>Error</Text>
        </View>
        <View style={styles.statusItem}>
          <Icon name="alert-triangle" size={24} color={theme.warning} />
          <Text style={[styles.statusText, { color: theme.warning }]}>Warning</Text>
        </View>
        <View style={styles.statusItem}>
          <Icon name="info" size={24} color={theme.info} />
          <Text style={[styles.statusText, { color: theme.info }]}>Info</Text>
        </View>
      </View>
    </View>
  );

  const renderSpacing = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Spacing & Layout</Text>

      <View style={styles.spacingGrid}>
        {spacingEntries.map((entry) => {
          const value = theme[entry.key];
          return (
            <View key={entry.label} style={styles.spacingItem}>
              <View
                style={[
                  styles.spacingBox,
                  { width: value, height: value, backgroundColor: theme.primary },
                ]}
              />
              <Text style={[styles.spacingLabel, { color: theme.textSecondary }]}>
                {entry.label}
              </Text>
              <Text style={[styles.spacingValue, { color: theme.textSecondary }]}>{value}px</Text>
            </View>
          );
        })}
      </View>
    </View>
  );

  return (
    <Animated.ScrollView
      style={[styles.container, style, { backgroundColor: theme.background, opacity: fadeAnim }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Theme Preview</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {isDark ? 'Dark Mode' : 'Light Mode'} - Live Preview
        </Text>
      </View>

      {showColors && renderColorSwatches()}
      {showTypography && renderTypography()}
      {showInteractive && (
        <>
          {renderButtons()}
          {renderFormElements()}
          {renderCards()}
          {showStates && renderFeedback()}
        </>
      )}
      {!compactMode && renderSpacing()}
    </Animated.ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: spacing[4],
    paddingBottom: spacing[8],
  },
  header: {
    marginBottom: spacing[6],
  },
  title: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: 'bold',
    marginBottom: spacing[1],
  },
  subtitle: {
    fontSize: typography.fontSize.sm,
  },
  section: {
    marginBottom: spacing[8],
  },
  sectionTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: '600',
    marginBottom: spacing[4],
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -spacing[2],
  },
  colorItem: {
    width: '33.3333%',
    minWidth: spacing[24],
    padding: spacing[2],
    alignItems: 'center',
  },
  colorSwatch: {
    width: spacing[14],
    height: spacing[14],
    borderRadius: borderRadius.md,
    marginBottom: spacing[2],
    ...coloredShadows.slate.sm,
  },
  colorLabel: {
    fontSize: typography.fontSize.xs,
    textAlign: 'center',
    marginBottom: spacing[0.5],
  },
  colorValue: {
    fontSize: typography.fontSize.xs,
    fontFamily: typography.fontFamily.mono,
  },
  typographySample: {
    marginBottom: spacing[3],
  },
  fontWeights: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginTop: spacing[4],
  },
  weightSample: {
    fontSize: typography.fontSize.sm,
  },
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: spacing[3],
    gap: spacing[2],
  },
  textInput: {
    height: spacing[12],
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing[3],
    fontSize: typography.fontSize.base,
    marginBottom: spacing[4],
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[4],
    paddingVertical: spacing[2],
  },
  switchLabel: {
    fontSize: typography.fontSize.base,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  card: {
    padding: spacing[4],
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  cardHeaderText: {
    marginLeft: spacing[3],
    flex: 1,
  },
  cardTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: '600',
  },
  cardSubtitle: {
    fontSize: typography.fontSize.sm,
    marginTop: spacing[0.5],
  },
  cardContent: {
    marginVertical: spacing[3],
    fontSize: typography.fontSize.sm,
    lineHeight: typography.lineHeights.sm,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing[2],
    marginTop: spacing[2],
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
    marginBottom: spacing[5],
  },
  progressContainer: {
    marginBottom: spacing[5],
  },
  progressLabel: {
    fontSize: typography.fontSize.sm,
    marginBottom: spacing[2],
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
    gap: spacing[3],
  },
  statusItem: {
    alignItems: 'center',
  },
  statusText: {
    fontSize: typography.fontSize.xs,
    marginTop: spacing[1],
  },
  spacingGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing[3],
  },
  spacingItem: {
    alignItems: 'center',
    minWidth: spacing[16],
    flexGrow: 1,
  },
  spacingBox: {
    borderRadius: borderRadius.sm,
    marginBottom: spacing[2],
  },
  spacingLabel: {
    fontSize: typography.fontSize.xs,
    marginBottom: spacing[0.5],
  },
  spacingValue: {
    fontSize: typography.fontSize.xs,
  },
});

export default ThemePreview;
