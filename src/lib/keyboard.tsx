import type { ComponentProps, ReactNode } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import {
  KeyboardAvoidingView as RNKCKeyboardAvoidingView,
  KeyboardAwareScrollView as RNKCKeyboardAwareScrollView,
  KeyboardChatScrollView as RNKCKeyboardChatScrollView,
  KeyboardProvider,
} from 'react-native-keyboard-controller';

export {
  KeyboardEvents,
  KeyboardStickyView,
  KeyboardToolbar,
  useKeyboardController,
  useKeyboardHandler,
  useReanimatedKeyboardAnimation,
} from 'react-native-keyboard-controller';

interface AppKeyboardProviderProps {
  children: ReactNode;
}

/**
 * Root keyboard provider wrapping react-native-keyboard-controller on native.
 * Skipped on web where software keyboard resizing is browser-managed and extra
 * animated/context wrappers deepen SSR rendering needlessly.
 */
export function AppKeyboardProvider({ children }: AppKeyboardProviderProps) {
  if (Platform.OS === 'web') {
    return <>{children}</>;
  }

  return (
    <KeyboardProvider preserveEdgeToEdge preload>
      {children}
    </KeyboardProvider>
  );
}

/** KeyboardAvoidingView wrapper that renders a plain View on web. */
export function KeyboardAvoidingView({
  behavior: _behavior,
  enabled: _enabled,
  keyboardVerticalOffset: _keyboardVerticalOffset,
  contentContainerStyle: _contentContainerStyle,
  automaticOffset: _automaticOffset,
  ref: _ref,
  ...props
}: ComponentProps<typeof RNKCKeyboardAvoidingView>) {
  if (Platform.OS === 'web') {
    return <View {...props} />;
  }
  return (
    <RNKCKeyboardAvoidingView
      ref={_ref}
      behavior={_behavior}
      enabled={_enabled}
      keyboardVerticalOffset={_keyboardVerticalOffset}
      contentContainerStyle={_contentContainerStyle}
      automaticOffset={_automaticOffset}
      {...props}
    />
  );
}

/** KeyboardAwareScrollView wrapper that renders a plain ScrollView on web. */
export function KeyboardAwareScrollView({
  bottomOffset: _bottomOffset,
  extraKeyboardSpace: _extraKeyboardSpace,
  disableScrollOnKeyboardHide: _disableScrollOnKeyboardHide,
  enabled: _enabled,
  ref: _ref,
  ...props
}: ComponentProps<typeof RNKCKeyboardAwareScrollView>) {
  if (Platform.OS === 'web') {
    return <ScrollView {...props} />;
  }
  return (
    <RNKCKeyboardAwareScrollView
      ref={_ref}
      bottomOffset={_bottomOffset}
      extraKeyboardSpace={_extraKeyboardSpace}
      disableScrollOnKeyboardHide={_disableScrollOnKeyboardHide}
      enabled={_enabled}
      {...props}
    />
  );
}

/** KeyboardChatScrollView wrapper that renders a plain ScrollView on web. */
export function KeyboardChatScrollView({
  extraContentPadding: _extraContentPadding,
  inverted: _inverted,
  keyboardLiftBehavior: _keyboardLiftBehavior,
  offset: _offset,
  freeze: _freeze,
  ref: _ref,
  ...props
}: ComponentProps<typeof RNKCKeyboardChatScrollView>) {
  if (Platform.OS === 'web') {
    return <ScrollView {...props} />;
  }
  return (
    <RNKCKeyboardChatScrollView
      ref={_ref}
      extraContentPadding={_extraContentPadding}
      inverted={_inverted}
      keyboardLiftBehavior={_keyboardLiftBehavior}
      offset={_offset}
      freeze={_freeze}
      {...props}
    />
  );
}
