import type { ReactNode } from 'react';
import { KeyboardProvider } from 'react-native-keyboard-controller';

export {
  KeyboardAvoidingView,
  KeyboardAwareScrollView,
  KeyboardChatScrollView,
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
 * Root keyboard provider wrapping react-native-keyboard-controller.
 * Preserves Android edge-to-edge behavior and preloads the keyboard on iOS.
 */
export function AppKeyboardProvider({ children }: AppKeyboardProviderProps) {
  return (
    <KeyboardProvider preserveEdgeToEdge preload>
      {children}
    </KeyboardProvider>
  );
}
