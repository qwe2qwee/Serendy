import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { ProductVisual } from '@/components/ProductVisual';
import type { AssistantViewModel } from '@/features/assistant/viewmodel/useAssistantViewModel';
import { KeyboardAvoidingView, KeyboardChatScrollView } from '@/lib/keyboard';
import { enterPreset, exitPreset, radius, space, touch, type, useMotion, useTheme } from '@/theme';

/**
 * Presentational Assistant chat view (DI 6.6 & 11).
 * Uses KeyboardChatScrollView + KeyboardAvoidingView from @/lib/keyboard.
 */
export function AssistantView({
  inputText,
  messages,
  suggestions,
  showSuggestions,
  canResetConversation,
  onChangeInput,
  onSubmitPrompt,
  onOpenProduct,
  onResetConversation,
}: AssistantViewModel) {
  const theme = useTheme();
  const { reduced } = useMotion();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: theme.bg }]}>
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <View style={styles.header}>
          <Text style={[styles.heading, { color: theme.textHeading }]}>Assistant</Text>
          {canResetConversation ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Start a new chat"
              onPress={onResetConversation}
              style={styles.newChatButton}
            >
              <Text style={[styles.newChatText, { color: theme.accentText }]}>New chat</Text>
            </Pressable>
          ) : null}
        </View>

        <KeyboardChatScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.chatContent}
        >
          {messages.map((msg) => (
            <View key={msg.id} style={styles.messageGroup}>
              {msg.role === 'user' ? (
                <View style={[styles.userBubble, { backgroundColor: theme.surface3 }]}>
                  <Text style={[styles.messageText, { color: theme.textHeading }]}>{msg.text}</Text>
                </View>
              ) : (
                <View style={styles.assistantBlock}>
                  <Text style={[styles.messageText, { color: theme.textBody }]}>{msg.text}</Text>
                  {showSuggestions && msg.id === 'welcome' ? (
                    <Animated.View
                      entering={enterPreset(reduced)}
                      exiting={exitPreset(reduced)}
                      style={styles.suggestionsRow}
                    >
                      {suggestions.map((suggestion) => (
                        <Pressable
                          key={suggestion}
                          accessibilityRole="button"
                          onPress={() => onSubmitPrompt(suggestion)}
                          style={[styles.suggestionChip, { backgroundColor: theme.surface2 }]}
                        >
                          <Text style={[styles.suggestionText, { color: theme.textBody }]}>
                            {suggestion}
                          </Text>
                        </Pressable>
                      ))}
                    </Animated.View>
                  ) : null}
                  {msg.products && msg.products.length > 0 ? (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.miniRow}
                    >
                      {msg.products.map(({ item, formattedPrice, reason }) => (
                        <AnimatedPressable
                          key={item.productId}
                          accessibilityRole="button"
                          accessibilityLabel={`${item.title}, ${formattedPrice}`}
                          onPress={() => onOpenProduct(item.productId)}
                          style={[styles.miniCard, { backgroundColor: theme.surface1 }]}
                        >
                          <ProductVisual
                            source={item.imageSource}
                            title={item.title}
                            aspectRatio={1}
                            style={styles.miniImage}
                          />
                          <Text numberOfLines={2} style={[styles.miniTitle, { color: theme.textHeading }]}>
                            {item.title}
                          </Text>
                          <Text style={[styles.miniPrice, { color: theme.textBody }]}>
                            {formattedPrice}
                          </Text>
                          <Text numberOfLines={2} style={[styles.miniReason, { color: theme.textMuted }]}>
                            {reason}
                          </Text>
                        </AnimatedPressable>
                      ))}
                    </ScrollView>
                  ) : null}
                </View>
              )}
            </View>
          ))}
        </KeyboardChatScrollView>

        <View style={[styles.composerWrap, { borderTopColor: theme.divider, backgroundColor: theme.bg }]}>
          <View style={styles.inputRow}>
            <TextInput
              value={inputText}
              onChangeText={onChangeInput}
              placeholder="Ask for a product, category, or budget..."
              placeholderTextColor={theme.textMuted}
              returnKeyType="send"
              onSubmitEditing={() => onSubmitPrompt()}
              style={[
                styles.input,
                {
                  backgroundColor: theme.surface2,
                  borderColor: theme.borderStrong,
                  color: theme.textBody,
                },
              ]}
            />
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel="Send prompt"
              onPress={() => onSubmitPrompt()}
              style={[styles.sendButton, { backgroundColor: theme.accentFill }]}
              pressedStyle={{ backgroundColor: theme.accentFillPressed }}
            >
              <SymbolView
                name={{ ios: 'paperplane.fill', android: 'send', web: 'send' }}
                size={18}
                tintColor={theme.onAccentFill}
              />
            </AnimatedPressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  header: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.sm,
  },
  heading: {
    ...type.display,
  },
  newChatButton: {
    minHeight: touch.min,
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  newChatText: {
    ...type.label,
  },
  chatContent: {
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    gap: space.md,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  messageGroup: {
    gap: space.sm,
  },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '82%',
    borderRadius: radius.button,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  assistantBlock: {
    gap: space.sm,
  },
  messageText: {
    ...type.body,
  },
  miniRow: {
    gap: space.sm,
    paddingVertical: space.xs,
  },
  miniCard: {
    width: 172,
    borderRadius: radius.button,
    padding: space.sm,
    gap: space.xs,
  },
  miniImage: {
    borderRadius: radius.input,
  },
  miniTitle: {
    ...type.label,
  },
  miniPrice: {
    ...type.price,
    fontSize: 15,
    lineHeight: 20,
  },
  miniReason: {
    ...type.caption,
  },
  composerWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    gap: space.sm,
  },
  suggestionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: touch.gap,
  },
  suggestionChip: {
    minHeight: 36,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionText: {
    ...type.label,
  },
  inputRow: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: touch.gap,
  },
  input: {
    flex: 1,
    minHeight: touch.min,
    borderRadius: radius.input,
    borderWidth: 1,
    paddingHorizontal: space.md,
    ...type.body,
  },
  sendButton: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
