/**
 * Design System V2 - AI UI Components
 *
 * Components for AI-powered chat interfaces and interactions.
 *
 * Components:
 * - ChatBubble: User/assistant message bubbles
 * - StreamingText: Character-by-character text rendering
 * - TypingIndicator: "AI is thinking..." animation
 * - CodeBlock: Syntax-highlighted code display
 * - MarkdownRenderer: Basic markdown rendering
 * - AIFeedbackButtons: Thumbs up/down feedback
 * - AISearchBar: Search with AI suggestions
 *
 * @version 1.0.0
 * @updated 2026-02-09
 */

import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  FlatList,
  ListRenderItemInfo,
  ViewStyle,
  TextStyle,
  Platform,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  withDelay,
  withSpring,
  FadeIn,
  FadeOut,
  SlideInDown,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import * as Clipboard from 'expo-clipboard';
import { Text } from './Text';
import { Icon, IconName } from './Icon';
import { useTheme } from '../theme';
import { spacing, borderRadius } from '../tokens';
import { useHaptic } from '../hooks/useHaptic';
import { useAccessibilitySnapshot } from '../hooks/accessibilityShared';
import { withOpacity } from '../utils/colorUtils';

// ============================================================================
// CHAT BUBBLE
// ============================================================================

export type ChatRole = 'user' | 'assistant' | 'system';
export type MessageStatus = 'sending' | 'sent' | 'error';

export interface ChatBubbleProps {
  message: string;
  role: ChatRole;
  timestamp?: string;
  avatar?: React.ReactNode;
  status?: MessageStatus;
  showTimestamp?: boolean;
  onLongPress?: () => void;
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({
  message,
  role,
  timestamp,
  avatar,
  status = 'sent',
  showTimestamp = true,
  onLongPress,
}) => {
  const { theme } = useTheme();

  const isUser = role === 'user';
  const isSystem = role === 'system';

  const bubbleStyle = useMemo((): ViewStyle => {
    if (isSystem) {
      return {
        alignSelf: 'center',
        backgroundColor: theme.colors.surface.secondary,
        borderRadius: borderRadius.md,
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[1.5],
        maxWidth: '85%',
      };
    }
    return {
      alignSelf: isUser ? 'flex-end' : 'flex-start',
      backgroundColor: isUser ? theme.colors.interactive.primary : theme.colors.surface.primary,
      borderRadius: borderRadius.lg,
      borderBottomRightRadius: isUser ? borderRadius.xs : borderRadius.lg,
      borderBottomLeftRadius: isUser ? borderRadius.lg : borderRadius.xs,
      paddingHorizontal: spacing[3],
      paddingVertical: spacing[2],
      maxWidth: '80%',
      ...theme.shadows.sm,
    };
  }, [isUser, isSystem, theme]);

  const textColor = isUser
    ? theme.colors.text.inverse
    : isSystem
      ? theme.colors.text.secondary
      : theme.colors.text.primary;

  const statusIcon = useMemo((): { name: IconName; color: string } | null => {
    if (!isUser) return null;
    switch (status) {
      case 'sending':
        return { name: 'clock', color: theme.colors.text.disabled };
      case 'error':
        return { name: 'alert-circle', color: theme.colors.semantic.error };
      case 'sent':
        return { name: 'check', color: theme.colors.text.disabled };
      default:
        return null;
    }
  }, [status, isUser, theme]);

  return (
    <Animated.View entering={FadeIn.duration(200)} style={styles.bubbleWrapper}>
      <View style={[styles.bubbleRow, { flexDirection: isUser ? 'row-reverse' : 'row' }]}>
        {avatar && !isSystem && (
          <View
            style={[
              styles.avatarContainer,
              isUser ? { marginLeft: spacing[2] } : { marginRight: spacing[2] },
            ]}
          >
            {avatar}
          </View>
        )}
        <Pressable
          onLongPress={onLongPress}
          accessibilityRole="text"
          style={({ pressed }) => [bubbleStyle, pressed && onLongPress ? { opacity: 0.92 } : null]}
        >
          <Text
            variant={isSystem ? 'caption' : 'body'}
            color={textColor}
            style={isSystem ? { textAlign: 'center' as const } : undefined}
          >
            {message}
          </Text>
        </Pressable>
      </View>
      {showTimestamp && timestamp && (
        <View style={[styles.timestampRow, { alignSelf: isUser ? 'flex-end' : 'flex-start' }]}>
          <Text variant="caption" color={theme.colors.text.tertiary}>
            {timestamp}
          </Text>
          {statusIcon && (
            <Icon
              name={statusIcon.name}
              size={12}
              color={statusIcon.color}
              style={{ marginLeft: spacing[1] }}
            />
          )}
        </View>
      )}
    </Animated.View>
  );
};

// ============================================================================
// STREAMING TEXT
// ============================================================================

export interface StreamingTextProps {
  text: string;
  speed?: number;
  onComplete?: () => void;
  showCursor?: boolean;
  cursorChar?: string;
  textColor?: string;
  textVariant?: string;
}

export const StreamingText: React.FC<StreamingTextProps> = ({
  text,
  speed = 30,
  onComplete,
  showCursor = true,
  cursorChar = '|',
  textColor,
  textVariant = 'body',
}) => {
  const { theme } = useTheme();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const [displayedText, setDisplayedText] = useState('');
  const [isComplete, setIsComplete] = useState(false);
  const cursorOpacity = useSharedValue(1);
  const indexRef = useRef(0);
  const effectiveSpeed = reduceMotion || screenReader ? 0 : speed;

  useEffect(() => {
    if (reduceMotion || screenReader) {
      setDisplayedText(text);
      setIsComplete(true);
      onComplete?.();
      return;
    }

    setDisplayedText('');
    indexRef.current = 0;
    setIsComplete(false);

    const interval = setInterval(() => {
      if (indexRef.current < text.length) {
        setDisplayedText(text.slice(0, indexRef.current + 1));
        indexRef.current++;
      } else {
        clearInterval(interval);
        setIsComplete(true);
        onComplete?.();
      }
    }, effectiveSpeed);

    return () => clearInterval(interval);
  }, [effectiveSpeed, onComplete, reduceMotion, screenReader, text]);

  useEffect(() => {
    if (showCursor && !reduceMotion && !screenReader) {
      cursorOpacity.value = withRepeat(
        withSequence(withTiming(0, { duration: 500 }), withTiming(1, { duration: 500 })),
        -1,
        true
      );
      return;
    }
    cursorOpacity.value = 1;
  }, [cursorOpacity, reduceMotion, screenReader, showCursor]);

  const cursorStyle = useAnimatedStyle(() => ({
    opacity: cursorOpacity.value,
  }));

  const color = textColor || theme.colors.text.primary;

  return (
    <View style={styles.streamingContainer}>
      <Text variant={textVariant as any} color={color}>
        {displayedText}
        {showCursor && !isComplete && (
          <Animated.Text style={[{ color, fontWeight: '300' }, cursorStyle]}>
            {cursorChar}
          </Animated.Text>
        )}
      </Text>
    </View>
  );
};

// ============================================================================
// TYPING INDICATOR
// ============================================================================

export interface TypingIndicatorProps {
  visible?: boolean;
  label?: string;
}

export const TypingIndicator: React.FC<TypingIndicatorProps> = ({ visible = true, label }) => {
  const { theme } = useTheme();
  const { reduceMotion, screenReader } = useAccessibilitySnapshot();
  const dot1 = useSharedValue(0);
  const dot2 = useSharedValue(0);
  const dot3 = useSharedValue(0);

  useEffect(() => {
    if (visible && !reduceMotion && !screenReader) {
      dot1.value = withRepeat(
        withSequence(
          withTiming(-6, { duration: 300, easing: Easing.out(Easing.ease) }),
          withTiming(0, { duration: 300, easing: Easing.in(Easing.ease) })
        ),
        -1
      );
      dot2.value = withDelay(
        150,
        withRepeat(
          withSequence(
            withTiming(-6, { duration: 300, easing: Easing.out(Easing.ease) }),
            withTiming(0, { duration: 300, easing: Easing.in(Easing.ease) })
          ),
          -1
        )
      );
      dot3.value = withDelay(
        300,
        withRepeat(
          withSequence(
            withTiming(-6, { duration: 300, easing: Easing.out(Easing.ease) }),
            withTiming(0, { duration: 300, easing: Easing.in(Easing.ease) })
          ),
          -1
        )
      );
      return;
    }
    dot1.value = 0;
    dot2.value = 0;
    dot3.value = 0;
  }, [dot1, dot2, dot3, reduceMotion, screenReader, visible]);

  const dotStyle1 = useAnimatedStyle(() => ({
    transform: [{ translateY: dot1.value }],
  }));
  const dotStyle2 = useAnimatedStyle(() => ({
    transform: [{ translateY: dot2.value }],
  }));
  const dotStyle3 = useAnimatedStyle(() => ({
    transform: [{ translateY: dot3.value }],
  }));

  if (!visible) return null;

  const dotBase: ViewStyle = {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.text.tertiary,
    marginHorizontal: 2,
  };

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(200)}
      style={[styles.typingContainer, { backgroundColor: theme.colors.surface.primary }]}
    >
      <View style={styles.dotsRow}>
        <Animated.View style={[dotBase, dotStyle1]} />
        <Animated.View style={[dotBase, dotStyle2]} />
        <Animated.View style={[dotBase, dotStyle3]} />
      </View>
      {label && (
        <Text
          variant="caption"
          color={theme.colors.text.tertiary}
          style={{ marginLeft: spacing[2] }}
        >
          {label}
        </Text>
      )}
    </Animated.View>
  );
};

// ============================================================================
// CODE BLOCK
// ============================================================================

export interface CodeBlockProps {
  code: string;
  language?: string;
  showLineNumbers?: boolean;
  copyable?: boolean;
  maxHeight?: number;
}

type CodeLineItem = {
  id: string;
  line: string;
  lineNumber: number;
};

export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  language,
  showLineNumbers = true,
  copyable = true,
  maxHeight = 300,
}) => {
  const { theme } = useTheme();
  const { success } = useHaptic();
  const { screenReader, reduceTransparency } = useAccessibilitySnapshot();
  const [copied, setCopied] = useState(false);
  const codeBackground = reduceTransparency
    ? theme.colors.surface.secondary
    : withOpacity(theme.colors.background.overlay, theme.isDark ? 0.92 : 0.88);
  const codeHeaderBackground = withOpacity(
    theme.colors.background.overlay,
    theme.isDark ? 0.82 : 0.74
  );
  const codeTextColor = theme.isDark ? theme.colors.text.inverse : theme.colors.text.primary;
  const codeLineColor = theme.colors.text.tertiary;

  const lines = useMemo<CodeLineItem[]>(
    () =>
      code.split('\n').map((line, index) => ({
        id: `${index + 1}-${line}`,
        line,
        lineNumber: index + 1,
      })),
    [code]
  );

  const handleCopy = useCallback(async () => {
    await Clipboard.setStringAsync(code);
    if (!screenReader) {
      success();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [code, screenReader, success]);

  const codeScrollStyle = useMemo(
    () => [styles.codeScroll, { maxHeight, backgroundColor: codeBackground }],
    [codeBackground, maxHeight]
  );

  const renderCodeLine = useCallback(
    ({ item }: ListRenderItemInfo<CodeLineItem>) => (
      <View style={styles.codeLine}>
        {showLineNumbers && (
          <Text variant="caption" color={codeLineColor} style={styles.lineNumber}>
            {String(item.lineNumber).padStart(3, ' ')}
          </Text>
        )}
        <Text variant="caption" color={codeTextColor} style={styles.codeText} selectable>
          {item.line || ' '}
        </Text>
      </View>
    ),
    [codeLineColor, codeTextColor, showLineNumbers]
  );

  return (
    <View style={[styles.codeBlockContainer, { borderRadius: borderRadius.md }]}>
      {/* Header */}
      <View style={[styles.codeHeader, { backgroundColor: codeHeaderBackground }]}>
        {language && (
          <View
            style={[
              styles.langBadge,
              { backgroundColor: withOpacity(theme.colors.interactive.primary, 0.16) },
            ]}
          >
            <Text variant="caption" color={theme.colors.interactive.primary}>
              {language}
            </Text>
          </View>
        )}
        {copyable && (
          <Pressable onPress={handleCopy} style={styles.copyButton} accessibilityRole="button">
            <Icon
              name={copied ? 'check' : 'clipboard'}
              size={14}
              color={copied ? theme.colors.semantic.success : codeLineColor}
            />
            <Text
              variant="caption"
              color={copied ? theme.colors.semantic.success : codeLineColor}
              style={{ marginLeft: spacing[1] }}
            >
              {copied ? 'Copied' : 'Copy'}
            </Text>
          </Pressable>
        )}
      </View>

      {/* Code */}
      <ScrollView
        horizontal
        style={codeScrollStyle}
        contentContainerStyle={styles.codeScrollContent}
      >
        <FlatList
          data={lines}
          renderItem={renderCodeLine}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.codeContent}
          nestedScrollEnabled
          initialNumToRender={24}
          maxToRenderPerBatch={32}
          windowSize={7}
        />
      </ScrollView>
    </View>
  );
};

// ============================================================================
// MARKDOWN RENDERER (Basic)
// ============================================================================

export interface MarkdownRendererProps {
  content: string;
  maxWidth?: number;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, maxWidth }) => {
  const { theme } = useTheme();

  const elements = useMemo(() => {
    const lines = content.split('\n');
    const result: React.ReactNode[] = [];
    let inCodeBlock = false;
    let codeLines: string[] = [];
    let codeLang = '';

    lines.forEach((line, idx) => {
      // Code block fence
      if (line.startsWith('```')) {
        if (inCodeBlock) {
          result.push(
            <CodeBlock key={`code-${idx}`} code={codeLines.join('\n')} language={codeLang} />
          );
          codeLines = [];
          codeLang = '';
          inCodeBlock = false;
        } else {
          inCodeBlock = true;
          codeLang = line.slice(3).trim();
        }
        return;
      }

      if (inCodeBlock) {
        codeLines.push(line);
        return;
      }

      // Headers
      if (line.startsWith('### ')) {
        result.push(
          <Text
            key={idx}
            variant="bodyBold"
            color={theme.colors.text.primary}
            style={{ marginVertical: spacing[1] }}
          >
            {line.slice(4)}
          </Text>
        );
        return;
      }
      if (line.startsWith('## ')) {
        result.push(
          <Text
            key={idx}
            variant="h3"
            color={theme.colors.text.primary}
            style={{ marginVertical: spacing[1.5] }}
          >
            {line.slice(3)}
          </Text>
        );
        return;
      }
      if (line.startsWith('# ')) {
        result.push(
          <Text
            key={idx}
            variant="h2"
            color={theme.colors.text.primary}
            style={{ marginVertical: spacing[2] }}
          >
            {line.slice(2)}
          </Text>
        );
        return;
      }

      // Bullet list
      if (line.startsWith('- ') || line.startsWith('* ')) {
        result.push(
          <View key={idx} style={styles.listItem}>
            <Text
              variant="body"
              color={theme.colors.text.secondary}
              style={{ marginRight: spacing[2] }}
            >
              {'\u2022'}
            </Text>
            <Text variant="body" color={theme.colors.text.primary} style={{ flex: 1 }}>
              {renderInlineMarkdown(line.slice(2), theme)}
            </Text>
          </View>
        );
        return;
      }

      // Empty line
      if (line.trim() === '') {
        result.push(<View key={idx} style={{ height: spacing[2] }} />);
        return;
      }

      // Regular paragraph
      result.push(
        <Text
          key={idx}
          variant="body"
          color={theme.colors.text.primary}
          style={{ marginVertical: spacing[0.5] }}
        >
          {renderInlineMarkdown(line, theme)}
        </Text>
      );
    });

    return result;
  }, [content, theme]);

  return <View style={maxWidth ? { maxWidth } : undefined}>{elements}</View>;
};

// Helper for inline markdown (bold, italic, code)
function renderInlineMarkdown(text: string, theme: any): React.ReactNode {
  // Simple inline code
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <Text
          key={i}
          variant="caption"
          color={theme.colors.semantic.info}
          style={[styles.inlineCode, { backgroundColor: theme.colors.surface.secondary }]}
        >
          {part.slice(1, -1)}
        </Text>
      );
    }
    // Bold
    const boldParts = part.split(/(\*\*[^*]+\*\*)/g);
    return boldParts.map((bp, j) => {
      if (bp.startsWith('**') && bp.endsWith('**')) {
        return (
          <Text key={`${i}-${j}`} variant="bodyBold" color={theme.colors.text.primary}>
            {bp.slice(2, -2)}
          </Text>
        );
      }
      return bp;
    });
  });
}

// ============================================================================
// AI FEEDBACK BUTTONS
// ============================================================================

export interface AIFeedbackButtonsProps {
  onThumbsUp?: () => void;
  onThumbsDown?: () => void;
  onCopy?: () => void;
  selected?: 'up' | 'down' | null;
  messageText?: string;
}

export const AIFeedbackButtons: React.FC<AIFeedbackButtonsProps> = ({
  onThumbsUp,
  onThumbsDown,
  onCopy,
  selected = null,
  messageText,
}) => {
  const { theme } = useTheme();
  const { selection } = useHaptic();
  const { screenReader } = useAccessibilitySnapshot();
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    if (messageText) {
      await Clipboard.setStringAsync(messageText);
    }
    if (!screenReader) {
      selection();
    }
    setCopied(true);
    onCopy?.();
    setTimeout(() => setCopied(false), 2000);
  }, [messageText, onCopy, screenReader, selection]);

  const btnStyle = useCallback(
    (active: boolean): ViewStyle => ({
      padding: spacing[1.5],
      borderRadius: borderRadius.sm,
      backgroundColor: active ? withOpacity(theme.colors.interactive.primary, 0.12) : 'transparent',
      marginHorizontal: spacing[0.5],
    }),
    [theme.colors.interactive.primary]
  );

  const handleThumbsUp = useCallback(() => {
    if (!screenReader) {
      selection();
    }
    onThumbsUp?.();
  }, [onThumbsUp, screenReader, selection]);

  const handleThumbsDown = useCallback(() => {
    if (!screenReader) {
      selection();
    }
    onThumbsDown?.();
  }, [onThumbsDown, screenReader, selection]);

  return (
    <View style={styles.feedbackRow}>
      <Pressable
        style={btnStyle(selected === 'up')}
        onPress={handleThumbsUp}
        accessibilityRole="button"
        accessibilityLabel="Thumbs up"
      >
        <Icon
          name="thumbs-up"
          size={16}
          color={selected === 'up' ? theme.colors.interactive.primary : theme.colors.text.tertiary}
        />
      </Pressable>

      <Pressable
        style={btnStyle(selected === 'down')}
        onPress={handleThumbsDown}
        accessibilityRole="button"
        accessibilityLabel="Thumbs down"
      >
        <Icon
          name="thumbs-down"
          size={16}
          color={selected === 'down' ? theme.colors.semantic.error : theme.colors.text.tertiary}
        />
      </Pressable>

      {(onCopy || messageText) && (
        <Pressable
          style={btnStyle(false)}
          onPress={handleCopy}
          accessibilityRole="button"
          accessibilityLabel={copied ? 'Copied AI response' : 'Copy AI response'}
        >
          <Icon
            name={copied ? 'check' : 'clipboard'}
            size={16}
            color={copied ? theme.colors.semantic.success : theme.colors.text.tertiary}
          />
        </Pressable>
      )}
    </View>
  );
};

// ============================================================================
// AI SEARCH BAR
// ============================================================================

export interface AISearchSuggestion {
  id: string;
  text: string;
  icon?: IconName;
}

export interface AISearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  suggestions?: AISearchSuggestion[];
  onSelectSuggestion?: (suggestion: AISearchSuggestion) => void;
  isLoading?: boolean;
}

export const AISearchBar: React.FC<AISearchBarProps> = ({
  value,
  onChangeText,
  placeholder = 'Ask AI...',
  suggestions = [],
  onSelectSuggestion,
  isLoading = false,
}) => {
  const { theme } = useTheme();
  const { selection } = useHaptic();
  const { screenReader } = useAccessibilitySnapshot();
  const [focused, setFocused] = useState(false);
  const showSuggestions = focused && (suggestions.length > 0 || isLoading);

  const handleFocus = useCallback(() => {
    setFocused(true);
  }, []);

  const handleBlur = useCallback(() => {
    setTimeout(() => setFocused(false), 200);
  }, []);

  const handleClearSearch = useCallback(() => {
    onChangeText('');
  }, [onChangeText]);

  const handleSuggestionPress = useCallback(
    (suggestion: AISearchSuggestion) => {
      if (!screenReader) {
        selection();
      }
      onSelectSuggestion?.(suggestion);
    },
    [onSelectSuggestion, screenReader, selection]
  );

  const renderSuggestionItem = useCallback(
    ({ item: suggestion }: ListRenderItemInfo<AISearchSuggestion>) => (
      <Pressable
        style={[styles.suggestionItem, { borderBottomColor: theme.colors.border.secondary }]}
        onPress={() => handleSuggestionPress(suggestion)}
        accessibilityRole="button"
        accessibilityLabel={suggestion.text}
      >
        <Icon
          name={suggestion.icon || 'zap'}
          size={14}
          color={theme.colors.interactive.primary}
          style={{ marginRight: spacing[2] }}
        />
        <Text
          variant="body"
          color={theme.colors.text.primary}
          numberOfLines={1}
          style={styles.suggestionText}
        >
          {suggestion.text}
        </Text>
      </Pressable>
    ),
    [
      handleSuggestionPress,
      theme.colors.border.secondary,
      theme.colors.interactive.primary,
      theme.colors.text.primary,
    ]
  );

  return (
    <View style={{ zIndex: 100 }}>
      <View
        style={[
          styles.searchContainer,
          {
            backgroundColor: theme.colors.surface.primary,
            borderColor: focused ? theme.colors.border.focus : theme.colors.border.primary,
            borderRadius: borderRadius.md,
          },
        ]}
      >
        <Icon
          name="search"
          size={18}
          color={theme.colors.text.tertiary}
          style={{ marginRight: spacing[2] }}
        />
        <TextInput
          accessibilityLabel="AI search"
          accessibilityHint="Type a question or search prompt"
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.text.disabled}
          style={[styles.searchInput, { color: theme.colors.text.primary }]}
          onFocus={handleFocus}
          onBlur={handleBlur}
        />
        {isLoading && <Icon name="loader" size={16} color={theme.colors.interactive.primary} />}
        {value.length > 0 && !isLoading && (
          <Pressable
            onPress={handleClearSearch}
            accessibilityRole="button"
            accessibilityLabel="Clear AI search"
          >
            <Icon name="x" size={16} color={theme.colors.text.tertiary} />
          </Pressable>
        )}
      </View>

      {showSuggestions && (
        <Animated.View
          entering={SlideInDown.duration(200)}
          style={[
            styles.suggestionsContainer,
            {
              backgroundColor: theme.colors.surface.elevated,
              borderColor: theme.colors.border.primary,
              borderRadius: borderRadius.md,
              ...theme.shadows.md,
            },
          ]}
        >
          {isLoading ? (
            <View style={styles.suggestionLoading}>
              <TypingIndicator label="Searching..." />
            </View>
          ) : (
            <FlatList
              data={suggestions}
              renderItem={renderSuggestionItem}
              keyExtractor={(suggestion) => suggestion.id}
              keyboardShouldPersistTaps="handled"
            />
          )}
        </Animated.View>
      )}
    </View>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  bubbleWrapper: {
    marginVertical: 4,
    paddingHorizontal: 12,
  },
  bubbleRow: {
    alignItems: 'flex-end',
  },
  avatarContainer: {
    marginBottom: 4,
  },
  timestampRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    paddingHorizontal: 4,
  },
  streamingContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    marginHorizontal: 12,
    marginVertical: 4,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  codeBlockContainer: {
    overflow: 'hidden',
    marginVertical: 8,
  },
  codeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  langBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  codeScroll: {},
  codeScrollContent: {
    minWidth: '100%',
  },
  codeContent: {
    padding: 12,
  },
  codeLine: {
    flexDirection: 'row',
    minHeight: 20,
  },
  lineNumber: {
    width: spacing[8],
    textAlign: 'right',
    marginRight: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  codeText: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 13,
  },
  inlineCode: {
    paddingHorizontal: 4,
    borderRadius: 3,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  listItem: {
    flexDirection: 'row',
    marginVertical: 2,
    paddingLeft: 8,
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    padding: 0,
  },
  suggestionsContainer: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 4,
    borderWidth: 1,
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  suggestionText: {
    flex: 1,
  },
  suggestionLoading: {
    padding: 12,
    alignItems: 'center',
  },
});

export default {
  ChatBubble,
  StreamingText,
  TypingIndicator,
  CodeBlock,
  MarkdownRenderer,
  AIFeedbackButtons,
  AISearchBar,
};
