/**
 * @fileoverview Theme Exporter Component
 * @module ThemeExporter
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
  Share,
  Platform,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../ThemeProvider';
import type { ThemeEditorTokens } from './themeTooling';
import Icon from '../../components/Icon';
import Button from '../../components/Button';
import { borderRadius, spacing, typography } from '../../tokens';
import { withOpacity } from '../../utils/colorUtils';

type ExportableTheme = ThemeEditorTokens | Record<string, unknown>;

export interface ThemeExporterProps {
  theme: ExportableTheme;
  onExport?: (format: string, data: string) => void;
  showPreview?: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const ThemeExporter: React.FC<ThemeExporterProps> = ({
  theme,
  onExport,
  showPreview = true,
}) => {
  const { theme: currentTheme, isDark } = useTheme();
  const colors = currentTheme.colors;
  const [selectedFormat, setSelectedFormat] = useState<'json' | 'typescript' | 'css'>('json');
  const [copied, setCopied] = useState(false);

  const generateJSON = useCallback(() => {
    return JSON.stringify(theme, null, 2);
  }, [theme]);

  const generateTypeScript = useCallback(() => {
    return `export const customTheme = ${JSON.stringify(theme, null, 2)} as const;

export type CustomTheme = typeof customTheme;`;
  }, [theme]);

  const generateCSS = useCallback(() => {
    const flattenTheme = (
      value: Record<string, unknown>,
      prefix = ''
    ): Array<{ key: string; value: string | number }> => {
      return Object.entries(value).flatMap(([key, item]) => {
        const normalizedKey = key.replace(/([A-Z])/g, '-$1').toLowerCase();
        const nextKey = prefix ? `${prefix}-${normalizedKey}` : normalizedKey;

        if (typeof item === 'string' || typeof item === 'number') {
          return [{ key: nextKey, value: item }];
        }

        if (item && typeof item === 'object' && !Array.isArray(item)) {
          return flattenTheme(item as Record<string, unknown>, nextKey);
        }

        return [];
      });
    };

    const themeRecord = isRecord(theme) ? theme : {};
    const cssVars = flattenTheme(themeRecord)
      .map((entry) => `  --${entry.key}: ${entry.value};`)
      .join('\n');

    return `:root {\n${cssVars}\n}`;
  }, [theme]);

  const getExportData = useCallback(() => {
    switch (selectedFormat) {
      case 'typescript':
        return generateTypeScript();
      case 'css':
        return generateCSS();
      default:
        return generateJSON();
    }
  }, [selectedFormat, generateJSON, generateTypeScript, generateCSS]);

  const handleCopy = useCallback(async () => {
    const data = getExportData();
    await Clipboard.setStringAsync(data);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    onExport?.(selectedFormat, data);
  }, [getExportData, selectedFormat, onExport]);

  const handleShare = useCallback(async () => {
    const data = getExportData();
    try {
      await Share.share({
        message: data,
        title: `Theme Export (${selectedFormat})`,
      });
      onExport?.(selectedFormat, data);
    } catch (error) {
      Alert.alert('Error', 'Failed to share theme');
    }
  }, [getExportData, selectedFormat, onExport]);

  const handleDownload = useCallback(() => {
    const data = getExportData();
    Alert.alert('Export Theme', `Theme exported as ${selectedFormat}`, [{ text: 'OK' }]);
    onExport?.(selectedFormat, data);
  }, [getExportData, selectedFormat, onExport]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background.primary }]}>
      <Text style={[styles.title, { color: colors.text.primary }]}>Export Theme</Text>

      <View style={styles.formatSelector}>
        {(['json', 'typescript', 'css'] as const).map((format) => (
          <Pressable
            key={format}
            style={[
              styles.formatButton,
              selectedFormat === format && styles.formatButtonActive,
              {
                borderColor:
                  selectedFormat === format ? colors.primary.main : colors.border.primary,
                backgroundColor:
                  selectedFormat === format
                    ? withOpacity(colors.primary.main, 0.12)
                    : 'transparent',
              },
            ]}
            onPress={() => setSelectedFormat(format)}
            accessibilityRole="button"
            accessibilityLabel={`Export as ${format.toUpperCase()}`}
            accessibilityState={{ selected: selectedFormat === format }}
          >
            <Text
              style={[
                styles.formatButtonText,
                {
                  color: selectedFormat === format ? colors.primary.main : colors.text.primary,
                },
              ]}
            >
              {format.toUpperCase()}
            </Text>
          </Pressable>
        ))}
      </View>

      {showPreview && (
        <ScrollView
          style={[
            styles.preview,
            { backgroundColor: isDark ? colors.background.tertiary : colors.surface.secondary },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.previewText, { color: colors.text.primary }]} selectable>
            {getExportData()}
          </Text>
        </ScrollView>
      )}

      <View style={styles.actions}>
        <Button
          title={copied ? 'Copied!' : 'Copy to Clipboard'}
          icon={copied ? 'check' : 'clipboard'}
          onPress={handleCopy}
          variant="primary"
          accessibilityRole="button"
          accessibilityLabel={copied ? 'Copied theme export' : 'Copy theme export to clipboard'}
        />

        {Platform.OS !== 'web' && (
          <Button
            title="Share"
            icon="share-2"
            onPress={handleShare}
            variant="secondary"
            accessibilityRole="button"
            accessibilityLabel="Share theme export"
          />
        )}

        <Button
          title="Download"
          icon="download"
          onPress={handleDownload}
          variant="outline"
          accessibilityRole="button"
          accessibilityLabel="Download theme export"
        />
      </View>

      <View style={styles.info}>
        <Icon name="info" size={16} color={colors.text.secondary} />
        <Text style={[styles.infoText, { color: colors.text.secondary }]}>
          Export format: {selectedFormat.toUpperCase()} |{' '}
          {Object.keys(isRecord(theme) ? theme : {}).length} root keys
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing[4],
  },
  title: {
    fontSize: typography.fontSize.lg,
    fontWeight: '600',
    marginBottom: spacing[4],
  },
  formatSelector: {
    flexDirection: 'row',
    marginBottom: spacing[4],
    gap: spacing[2],
  },
  formatButton: {
    flex: 1,
    paddingVertical: spacing[2.5],
    paddingHorizontal: spacing[4],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  formatButtonActive: {
    borderWidth: 2,
  },
  formatButtonText: {
    fontSize: typography.fontSize.sm,
    fontWeight: '500',
  },
  preview: {
    height: spacing[80],
    borderRadius: borderRadius.md,
    padding: spacing[3],
    marginBottom: spacing[4],
  },
  previewText: {
    fontSize: typography.fontSize.xs,
    fontFamily: typography.fontFamily.mono,
    lineHeight: typography.lineHeights.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing[2],
    marginBottom: spacing[4],
  },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    fontSize: typography.fontSize.xs,
    marginLeft: spacing[1.5],
  },
});

export default ThemeExporter;
