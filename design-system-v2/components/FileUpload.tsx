/**
 * Design System V2 - FileUpload Component
 *
 * File and image upload with preview.
 *
 * @version 2.0.0
 * @updated 2025-11-03
 */

import React, { useMemo, useState, useCallback } from 'react';
import { View, Pressable, Image, StyleSheet, ViewStyle, useWindowDimensions } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Text } from './Text';
import { Icon } from './Icon';
import { Button } from './Button';
import { ActionSheet, type ActionSheetOption } from './ActionSheet';
import { useTheme } from '../theme';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { borderWidth, semanticOpacity, spacing, borderRadius, touchTargets } from '../tokens';
import { withOpacity } from '../utils/colorUtils';

export type FileType = 'image' | 'video' | 'document' | 'any';

export interface FileUploadProps {
  value?: string; // URI of uploaded file
  onChange: (uri: string | null) => void;
  type?: FileType;
  label?: string;
  placeholder?: string;
  maxSize?: number; // MB
  disabled?: boolean;
  style?: ViewStyle;
  sampleUri?: string;
  sampleLabel?: string;
}

type UploadNotice = {
  tone: 'success' | 'warning' | 'error';
  title: string;
  message: string;
};

export const FileUpload: React.FC<FileUploadProps> = ({
  value,
  onChange,
  type = 'image',
  label,
  placeholder = 'Upload file',
  maxSize = 10,
  disabled = false,
  style,
  sampleUri,
  sampleLabel = 'Use sample file',
}) => {
  const { theme } = useTheme();
  const { trigger, notification } = useHaptic();
  const { screenReader } = useAccessibilitySnapshot();
  const { width: screenWidth } = useWindowDimensions();
  const [loading, setLoading] = useState(false);
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [notice, setNotice] = useState<UploadNotice | null>(null);
  const shouldTriggerHaptics = !screenReader;
  const previewHeight = useMemo(
    () => Math.max(180, Math.min(Math.round(screenWidth * 0.58), 320)),
    [screenWidth]
  );
  const selectedFileName = useMemo(() => {
    if (!value) return null;
    const rawName = value.split('/').pop()?.split('?')[0] ?? 'selected-file';
    return decodeURIComponent(rawName);
  }, [value]);

  const emitSelection = useCallback(() => {
    if (shouldTriggerHaptics) {
      trigger('selection');
    }
  }, [shouldTriggerHaptics, trigger]);

  const emitLight = useCallback(() => {
    if (shouldTriggerHaptics) {
      trigger('light');
    }
  }, [shouldTriggerHaptics, trigger]);

  const emitNotification = useCallback(
    (kind: 'success' | 'warning' | 'error') => {
      if (shouldTriggerHaptics) {
        notification(kind);
      }
    },
    [shouldTriggerHaptics, notification]
  );

  const showNotice = useCallback(
    (tone: UploadNotice['tone'], title: string, message: string) => {
      setNotice({ tone, title, message });
      emitNotification(tone);
    },
    [emitNotification]
  );

  const validateSize = useCallback(
    (bytes?: number | null) => {
      if (!bytes || maxSize <= 0) return true;
      const maxBytes = maxSize * 1024 * 1024;
      if (bytes > maxBytes) {
        showNotice('warning', 'File too large', `Choose a file smaller than ${maxSize}MB.`);
        return false;
      }
      return true;
    },
    [maxSize, showNotice]
  );

  const requestPermissions = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showNotice('warning', 'Permission required', 'Grant photo access to choose media.');
      return false;
    }
    return true;
  };

  const handlePickImage = async () => {
    if (disabled) return;
    emitSelection();

    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    setLoading(true);

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes:
          type === 'video'
            ? ImagePicker.MediaTypeOptions.Videos
            : type === 'image'
              ? ImagePicker.MediaTypeOptions.Images
              : ImagePicker.MediaTypeOptions.All,
        allowsEditing: type === 'image',
        quality: 0.8,
        aspect: [4, 3],
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        if (!validateSize(asset.fileSize)) {
          return;
        }
        showNotice('success', 'Image selected', 'The selected image is ready to preview.');
        onChange(asset.uri);
      }
    } catch (error) {
      showNotice('error', 'Image picker failed', 'Try again or choose another source.');
    } finally {
      setLoading(false);
    }
  };

  const handleTakePhoto = async () => {
    if (disabled) return;
    emitSelection();

    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      showNotice('warning', 'Permission required', 'Grant camera access to take a photo.');
      return;
    }

    setLoading(true);

    try {
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.8,
        aspect: [4, 3],
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        if (!validateSize(asset.fileSize)) {
          return;
        }
        showNotice('success', 'Photo captured', 'The captured photo is ready to preview.');
        onChange(asset.uri);
      }
    } catch (error) {
      showNotice('error', 'Camera failed', 'Try again or choose from the library.');
    } finally {
      setLoading(false);
    }
  };

  const handlePickDocument = async () => {
    if (disabled) return;
    emitSelection();

    setLoading(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        multiple: false,
        copyToCacheDirectory: true,
        type: '*/*',
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        if (!validateSize(asset.size)) {
          return;
        }
        showNotice('success', 'Document selected', 'The selected document is ready.');
        onChange(asset.uri);
      }
    } catch (error) {
      showNotice('error', 'Document picker failed', 'Try again or choose another source.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = () => {
    emitLight();
    setNotice(null);
    onChange(null);
  };

  const showOptions = () => {
    emitSelection();
    setOptionsVisible(true);
  };

  const closeOptions = useCallback(() => {
    setOptionsVisible(false);
  }, []);

  const runOption = useCallback(
    (handler: () => Promise<void>) => {
      closeOptions();
      setTimeout(() => {
        void handler();
      }, 220);
    },
    [closeOptions]
  );

  const handleUseSample = useCallback(async () => {
    if (!sampleUri || disabled) return;
    emitSelection();
    setLoading(false);
    showNotice('success', 'Sample loaded', 'The showcase sample is ready to preview.');
    onChange(sampleUri);
  }, [disabled, emitSelection, onChange, sampleUri, showNotice]);

  const uploadOptions = useMemo<ActionSheetOption[]>(() => {
    const sampleOption: ActionSheetOption[] = sampleUri
      ? [
          {
            label: sampleLabel,
            icon:
              type === 'document'
                ? 'file-text'
                : type === 'video'
                  ? 'video'
                  : type === 'any'
                    ? 'file'
                    : 'image',
            onPress: () => runOption(handleUseSample),
          },
        ]
      : [];

    if (type === 'document') {
      return [
        ...sampleOption,
        {
          label: 'Choose document',
          icon: 'file-text',
          onPress: () => runOption(handlePickDocument),
        },
      ];
    }

    if (type === 'any') {
      return [
        ...sampleOption,
        { label: 'Take photo', icon: 'camera', onPress: () => runOption(handleTakePhoto) },
        { label: 'Choose media', icon: 'image', onPress: () => runOption(handlePickImage) },
        {
          label: 'Choose document',
          icon: 'file-text',
          onPress: () => runOption(handlePickDocument),
        },
      ];
    }

    if (type === 'video') {
      return [
        ...sampleOption,
        { label: 'Choose video', icon: 'video', onPress: () => runOption(handlePickImage) },
      ];
    }

    return [
      ...sampleOption,
      { label: 'Take photo', icon: 'camera', onPress: () => runOption(handleTakePhoto) },
      { label: 'Choose from library', icon: 'image', onPress: () => runOption(handlePickImage) },
    ];
  }, [
    handlePickDocument,
    handlePickImage,
    handleTakePhoto,
    handleUseSample,
    runOption,
    sampleLabel,
    sampleUri,
    type,
  ]);

  const getFileIcon = () => {
    switch (type) {
      case 'image':
        return 'image';
      case 'video':
        return 'video';
      case 'document':
        return 'file-text';
      default:
        return 'file';
    }
  };

  const helperText =
    type === 'document'
      ? `Documents up to ${maxSize}MB`
      : type === 'video'
        ? `Videos up to ${maxSize}MB`
        : type === 'any'
          ? `Media or documents up to ${maxSize}MB`
          : `Images up to ${maxSize}MB`;

  return (
    <View style={[styles.container, style]}>
      {label && (
        <Text
          variant="bodySmall"
          color={theme.colors.text.secondary}
          style={{ marginBottom: spacing[2] }}
        >
          {label}
        </Text>
      )}

      {notice && (
        <View
          style={[
            styles.notice,
            {
              backgroundColor: withOpacity(
                notice.tone === 'success'
                  ? theme.colors.semantic.success
                  : notice.tone === 'warning'
                    ? theme.colors.semantic.warning
                    : theme.colors.semantic.error,
                0.12
              ),
              borderColor: withOpacity(
                notice.tone === 'success'
                  ? theme.colors.semantic.success
                  : notice.tone === 'warning'
                    ? theme.colors.semantic.warning
                    : theme.colors.semantic.error,
                0.34
              ),
            },
          ]}
          accessibilityRole="text"
        >
          <Icon
            name={
              notice.tone === 'success'
                ? 'check-circle'
                : notice.tone === 'warning'
                  ? 'alert-triangle'
                  : 'alert-circle'
            }
            size={20}
            color={
              notice.tone === 'success'
                ? theme.colors.semantic.success
                : notice.tone === 'warning'
                  ? theme.colors.semantic.warning
                  : theme.colors.semantic.error
            }
          />
          <View style={styles.noticeContent}>
            <Text variant="bodySmall" weight="semibold" color={theme.colors.text.primary}>
              {notice.title}
            </Text>
            <Text
              variant="caption"
              color={theme.colors.text.secondary}
              style={{ marginTop: spacing[1] }}
            >
              {notice.message}
            </Text>
          </View>
        </View>
      )}

      {value ? (
        <View style={styles.preview}>
          {type === 'image' ? (
            <Image
              source={{ uri: value }}
              style={[
                styles.image,
                {
                  height: previewHeight,
                  borderRadius: borderRadius.lg,
                  backgroundColor: theme.colors.surface.tertiary,
                },
              ]}
              resizeMode="cover"
            />
          ) : (
            <View
              style={[
                styles.filePreview,
                {
                  backgroundColor: theme.colors.surface.secondary,
                  borderRadius: borderRadius.lg,
                  padding: spacing[4],
                },
              ]}
              accessible
              accessibilityLabel="Selected file"
            >
              <Icon name={getFileIcon()} size={48} color={theme.colors.text.tertiary} />
              <Text
                variant="body"
                color={theme.colors.text.secondary}
                style={{ marginTop: spacing[2] }}
              >
                File selected
              </Text>
              {selectedFileName && (
                <Text
                  variant="caption"
                  color={theme.colors.text.tertiary}
                  align="center"
                  style={{ marginTop: spacing[1] }}
                >
                  {selectedFileName}
                </Text>
              )}
            </View>
          )}

          <View style={[styles.actions, { marginTop: spacing[2] }]}>
            <Button
              variant="outline"
              size="sm"
              onPress={handleRemove}
              accessibilityRole="button"
              accessibilityLabel="Remove selected file"
            >
              <Icon name="trash-2" size="sm" color={theme.colors.semantic.error} />
              <Text
                variant="button"
                color={theme.colors.semantic.error}
                style={{ marginLeft: spacing[2] }}
              >
                Remove
              </Text>
            </Button>
          </View>
        </View>
      ) : (
        <Pressable
          style={({ pressed }) => [
            styles.uploadArea,
            {
              backgroundColor:
                pressed && !disabled
                  ? theme.colors.surface.tertiary
                  : theme.colors.surface.secondary,
              borderRadius: borderRadius.lg,
              borderWidth: borderWidth.regular,
              borderStyle: 'dashed',
              borderColor:
                pressed && !disabled
                  ? theme.colors.interactive.primary
                  : theme.colors.border.primary,
              padding: spacing[6],
            },
            disabled && styles.disabled,
          ]}
          onPress={showOptions}
          disabled={disabled || loading}
          accessibilityRole="button"
          accessibilityLabel={label || placeholder}
          accessibilityHint={`Maximum file size ${maxSize} megabytes`}
          accessibilityState={{ disabled: disabled || loading, busy: loading }}
        >
          <View
            style={[
              styles.iconBadge,
              { backgroundColor: withOpacity(theme.colors.interactive.primary, 0.12) },
            ]}
          >
            <Icon name={getFileIcon()} size={44} color={theme.colors.interactive.primary} />
          </View>
          <Text
            variant="body"
            color={theme.colors.text.secondary}
            align="center"
            style={{ marginTop: spacing[3] }}
          >
            {placeholder}
          </Text>
          <Text
            variant="caption"
            color={theme.colors.text.tertiary}
            align="center"
            style={{ marginTop: spacing[1] }}
          >
            {helperText}
          </Text>
        </Pressable>
      )}

      <ActionSheet
        visible={optionsVisible}
        onClose={closeOptions}
        title="Upload file"
        description="Choose a source"
        options={uploadOptions}
        showCancel
        cancelLabel="Cancel"
        variant="filled"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {},
  uploadArea: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: spacing[44],
  },
  preview: {
    alignItems: 'center',
    width: '100%',
  },
  image: {
    width: '100%',
  },
  filePreview: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 150,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  iconBadge: {
    width: touchTargets.spacious + spacing[3],
    height: touchTargets.spacious + spacing[3],
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: semanticOpacity.disabled,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[2],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    marginBottom: spacing[3],
    borderWidth: borderWidth.thin,
    borderRadius: borderRadius.md,
  },
  noticeContent: {
    flex: 1,
  },
});

export default FileUpload;
