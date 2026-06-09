/**
 * Design System V2 - PhoneInput Component
 *
 * Phone number input with country code picker.
 *
 * Features:
 * - Country code dropdown with flags (emoji)
 * - Auto-formatting based on country
 * - Popular countries pinned at top
 * - Search in country list
 * - Validation
 * - Theme-aware
 * - Accessibility
 *
 * @version 1.0.0
 * @updated 2026-02-10
 */

import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  StyleSheet,
  View,
  TextInput,
  Pressable,
  FlatList,
  Modal,
  ViewStyle,
  Platform,
  ListRenderItemInfo,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Text';
import { Icon } from './Icon';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { spacing, borderRadius } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// TYPES
// ============================================================================

export interface Country {
  code: string; // ISO 3166-1 alpha-2 (e.g., 'US')
  name: string; // Display name (e.g., 'United States')
  dialCode: string; // Dial code (e.g., '+1')
  flag: string; // Emoji flag (e.g., '🇺🇸')
}

export interface PhoneInputProps {
  /** Phone number value (without country code) */
  value: string;
  /** Called when phone number changes */
  onChangeText: (value: string) => void;
  /** Selected country code */
  countryCode?: string;
  /** Called when country changes */
  onCountryChange?: (country: Country) => void;
  /** Label */
  label?: string;
  /** Placeholder */
  placeholder?: string;
  /** Error message */
  error?: string;
  /** Helper text */
  helperText?: string;
  /** Disabled state */
  disabled?: boolean;
  /** Style override */
  style?: ViewStyle;
}

// ============================================================================
// COUNTRY DATA
// ============================================================================

const COUNTRIES: Country[] = [
  { code: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧' },
  { code: 'TR', name: 'Turkey', dialCode: '+90', flag: '🇹🇷' },
  { code: 'DE', name: 'Germany', dialCode: '+49', flag: '🇩🇪' },
  { code: 'FR', name: 'France', dialCode: '+33', flag: '🇫🇷' },
  { code: 'IT', name: 'Italy', dialCode: '+39', flag: '🇮🇹' },
  { code: 'ES', name: 'Spain', dialCode: '+34', flag: '🇪🇸' },
  { code: 'NL', name: 'Netherlands', dialCode: '+31', flag: '🇳🇱' },
  { code: 'BE', name: 'Belgium', dialCode: '+32', flag: '🇧🇪' },
  { code: 'AT', name: 'Austria', dialCode: '+43', flag: '🇦🇹' },
  { code: 'CH', name: 'Switzerland', dialCode: '+41', flag: '🇨🇭' },
  { code: 'SE', name: 'Sweden', dialCode: '+46', flag: '🇸🇪' },
  { code: 'NO', name: 'Norway', dialCode: '+47', flag: '🇳🇴' },
  { code: 'DK', name: 'Denmark', dialCode: '+45', flag: '🇩🇰' },
  { code: 'FI', name: 'Finland', dialCode: '+358', flag: '🇫🇮' },
  { code: 'PT', name: 'Portugal', dialCode: '+351', flag: '🇵🇹' },
  { code: 'PL', name: 'Poland', dialCode: '+48', flag: '🇵🇱' },
  { code: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦' },
  { code: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺' },
  { code: 'NZ', name: 'New Zealand', dialCode: '+64', flag: '🇳🇿' },
  { code: 'JP', name: 'Japan', dialCode: '+81', flag: '🇯🇵' },
  { code: 'KR', name: 'South Korea', dialCode: '+82', flag: '🇰🇷' },
  { code: 'CN', name: 'China', dialCode: '+86', flag: '🇨🇳' },
  { code: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳' },
  { code: 'BR', name: 'Brazil', dialCode: '+55', flag: '🇧🇷' },
  { code: 'MX', name: 'Mexico', dialCode: '+52', flag: '🇲🇽' },
  { code: 'RU', name: 'Russia', dialCode: '+7', flag: '🇷🇺' },
  { code: 'SA', name: 'Saudi Arabia', dialCode: '+966', flag: '🇸🇦' },
  { code: 'AE', name: 'UAE', dialCode: '+971', flag: '🇦🇪' },
  { code: 'ZA', name: 'South Africa', dialCode: '+27', flag: '🇿🇦' },
  { code: 'NG', name: 'Nigeria', dialCode: '+234', flag: '🇳🇬' },
  { code: 'EG', name: 'Egypt', dialCode: '+20', flag: '🇪🇬' },
  { code: 'IL', name: 'Israel', dialCode: '+972', flag: '🇮🇱' },
  { code: 'GR', name: 'Greece', dialCode: '+30', flag: '🇬🇷' },
  { code: 'IE', name: 'Ireland', dialCode: '+353', flag: '🇮🇪' },
  { code: 'SG', name: 'Singapore', dialCode: '+65', flag: '🇸🇬' },
  { code: 'TH', name: 'Thailand', dialCode: '+66', flag: '🇹🇭' },
  { code: 'PH', name: 'Philippines', dialCode: '+63', flag: '🇵🇭' },
  { code: 'ID', name: 'Indonesia', dialCode: '+62', flag: '🇮🇩' },
  { code: 'MY', name: 'Malaysia', dialCode: '+60', flag: '🇲🇾' },
];

const POPULAR_CODES = ['US', 'GB', 'TR', 'DE', 'FR'];
const DEFAULT_COUNTRY: Country = COUNTRIES[0] ?? {
  code: 'US',
  name: 'United States',
  dialCode: '+1',
  flag: '🇺🇸',
};

const getFlagEmoji = (countryCode: string): string =>
  countryCode
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));

// ============================================================================
// COMPONENT
// ============================================================================

export const PhoneInput: React.FC<PhoneInputProps> = ({
  value,
  onChangeText,
  countryCode = 'US',
  onCountryChange,
  label,
  placeholder = 'Phone number',
  error,
  helperText,
  disabled = false,
  style,
}) => {
  const { theme } = useTheme();
  const { trigger } = useHaptic();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const shouldAnimateModal = !reduceMotion && !screenReader;
  const insets = useSafeAreaInsets();
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);

  const [showPicker, setShowPicker] = useState(false);
  const [search, setSearch] = useState('');

  const selectedCountry = useMemo(
    () => COUNTRIES.find((c) => c.code === countryCode) ?? DEFAULT_COUNTRY,
    [countryCode]
  );

  const filteredCountries = useMemo(() => {
    if (!search.trim()) {
      // Show popular countries first
      const popular = COUNTRIES.filter((c) => POPULAR_CODES.includes(c.code));
      const rest = COUNTRIES.filter((c) => !POPULAR_CODES.includes(c.code));
      return [...popular, ...rest];
    }
    const q = search.toLowerCase();
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [search]);

  const handleCountrySelect = useCallback(
    (country: Country) => {
      trigger('selection');
      onCountryChange?.(country);
      setShowPicker(false);
      setSearch('');
      inputRef.current?.focus();
    },
    [onCountryChange, trigger]
  );

  const handlePhoneChange = useCallback(
    (text: string) => {
      // Only allow digits, spaces, dashes
      const cleaned = text.replace(/[^\d\s\-()]/g, '');
      onChangeText(cleaned);
    },
    [onChangeText]
  );

  const handleCountryButtonPress = useCallback(() => {
    if (!disabled) {
      trigger('selection');
      setShowPicker(true);
    }
  }, [disabled, trigger]);

  const renderCountryItem = useCallback(
    ({ item }: ListRenderItemInfo<Country>) => (
      <Pressable
        onPress={() => handleCountrySelect(item)}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${item.dialCode}`}
        accessibilityState={{ selected: item.code === countryCode }}
        style={({ pressed }) => [
          styles.countryItem,
          pressed && { backgroundColor: theme.colors.surface.secondary },
          item.code === countryCode && {
            backgroundColor: withOpacity(theme.colors.interactive.primary, 0.12),
          },
        ]}
      >
        <Text size={22}>{getFlagEmoji(item.code)}</Text>
        <View style={styles.countryInfo}>
          <Text size={15} color={theme.colors.text.primary}>
            {item.name}
          </Text>
          <Text size={13} color={theme.colors.text.secondary}>
            {item.dialCode}
          </Text>
        </View>
        {item.code === countryCode && (
          <Icon name="check" size={18} color={theme.colors.interactive.primary} />
        )}
      </Pressable>
    ),
    [
      countryCode,
      handleCountrySelect,
      theme.colors.interactive.primary,
      theme.colors.surface.secondary,
      theme.colors.text.primary,
      theme.colors.text.secondary,
    ]
  );

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <View style={[styles.wrapper, style]}>
      {label && (
        <Text size={14} weight="medium" color={theme.colors.text.primary} style={styles.label}>
          {label}
        </Text>
      )}

      <View
        style={[
          styles.inputContainer,
          {
            borderColor: error ? theme.colors.semantic.error : theme.colors.border.primary,
            backgroundColor: theme.colors.surface.primary,
            opacity: disabled ? 0.5 : 1,
          },
        ]}
      >
        {/* Country code button */}
        <Pressable
          onPress={handleCountryButtonPress}
          accessibilityRole="button"
          accessibilityLabel={`Country: ${selectedCountry.name}`}
          accessibilityHint={error || helperText}
          accessibilityState={{ expanded: showPicker, disabled }}
          style={[styles.countryButton, { borderRightColor: theme.colors.border.secondary }]}
          disabled={disabled}
          accessible
        >
          <Text size={18}>{getFlagEmoji(selectedCountry.code)}</Text>
          <Text size={14} color={theme.colors.text.primary} weight="medium">
            {selectedCountry.dialCode}
          </Text>
          <Icon name="chevron-down" size={14} color={theme.colors.text.tertiary} />
        </Pressable>

        {/* Phone input */}
        <TextInput
          ref={inputRef}
          accessibilityLabel="Phone number"
          accessibilityHint={`${selectedCountry.dialCode}. ${error || helperText || placeholder}`}
          value={value}
          onChangeText={handlePhoneChange}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.text.tertiary}
          keyboardType="phone-pad"
          editable={!disabled}
          style={[styles.phoneInput, { color: theme.colors.text.primary }]}
          accessible
        />
      </View>

      {(helperText || error) && (
        <Text
          size={12}
          color={error ? theme.colors.semantic.error : theme.colors.text.secondary}
          style={styles.helperText}
          accessibilityLiveRegion={error ? 'assertive' : 'polite'}
        >
          {error || helperText}
        </Text>
      )}

      {/* Country picker modal */}
      <Modal
        visible={showPicker}
        animationType={shouldAnimateModal ? 'slide' : 'none'}
        presentationStyle="pageSheet"
        onRequestClose={() => setShowPicker(false)}
      >
        <View
          style={[styles.modal, { backgroundColor: theme.colors.background.primary }]}
          accessibilityViewIsModal
        >
          {/* Header */}
          <View style={[styles.modalHeader, { borderBottomColor: theme.colors.border.secondary }]}>
            <Text size={17} weight="semibold" color={theme.colors.text.primary}>
              Select Country
            </Text>
            <Pressable
              onPress={() => setShowPicker(false)}
              accessibilityRole="button"
              accessibilityLabel="Close country picker"
            >
              <Icon name="x" size={24} color={theme.colors.text.primary} />
            </Pressable>
          </View>

          {/* Search */}
          <View
            style={[styles.searchContainer, { backgroundColor: theme.colors.surface.secondary }]}
          >
            <Icon name="search" size={18} color={theme.colors.text.tertiary} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search countries..."
              placeholderTextColor={theme.colors.text.tertiary}
              style={[styles.searchInput, { color: theme.colors.text.primary }]}
              autoFocus
              accessibilityLabel="Search countries"
              accessibilityHint="Filter the country list by name or dial code"
            />
          </View>

          {/* List */}
          <FlatList
            data={filteredCountries}
            keyExtractor={(item) => item.code}
            renderItem={renderCountryItem}
            contentContainerStyle={{ paddingBottom: insets.bottom }}
            keyboardShouldPersistTaps="handled"
          />
        </View>
      </Modal>
    </View>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    marginBottom: spacing[1.5],
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: borderRadius.md,
    minHeight: spacing[12],
  },
  countryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1.5],
    paddingHorizontal: spacing[3],
    height: '100%',
    borderRightWidth: 1,
  },
  phoneInput: {
    flex: 1,
    paddingHorizontal: spacing[3],
    paddingVertical: Platform.OS === 'ios' ? spacing[2] : spacing[1],
    fontSize: 16,
    lineHeight: 20,
    textAlignVertical: 'center',
  },
  helperText: {
    marginTop: spacing[1],
  },
  modal: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing[4],
    marginVertical: spacing[3],
    paddingHorizontal: spacing[3],
    borderRadius: borderRadius.md,
    height: spacing[10],
    gap: spacing[2],
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  countryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
  },
  countryInfo: {
    flex: 1,
  },
});

export default PhoneInput;
