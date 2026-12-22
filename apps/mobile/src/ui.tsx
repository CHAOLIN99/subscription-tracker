import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Loaded } from './use-focus-load';

export const colors = {
  text: '#111111',
  muted: '#555555',
  border: '#cccccc',
  accent: '#0a5cd6',
  danger: '#b00020',
  warnBg: '#fff1cc',
  background: '#ffffff',
};

export function Button(props: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
}) {
  const variant = props.variant ?? 'secondary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityState={{ disabled: props.disabled ?? false }}
      disabled={props.disabled}
      onPress={props.onPress}
      style={[
        styles.button,
        variant === 'primary' && styles.primary,
        variant === 'danger' && styles.danger,
        props.disabled && styles.disabled,
      ]}
    >
      <Text
        style={[styles.buttonText, variant === 'primary' && styles.onPrimary]}
      >
        {props.label}
      </Text>
    </Pressable>
  );
}

export function Notice(props: { text: string; isError?: boolean }) {
  return (
    <View style={styles.notice}>
      <Text
        accessibilityRole={props.isError ? 'alert' : undefined}
        style={[styles.noticeText, props.isError && { color: colors.danger }]}
      >
        {props.text}
      </Text>
    </View>
  );
}

// Renders the loading and error states; children only see loaded data.
export function LoadGate<T>(props: {
  state: Loaded<T>;
  children: (data: T) => ReactNode;
}) {
  const { state } = props;
  // The scroll view is the screen root in every state: iOS insets only the scroll view a screen
  // shows first below its translucent header.
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.screen}
      keyboardShouldPersistTaps="handled"
    >
      {state.status === 'loading' ? (
        <Notice text="Loading…" />
      ) : state.status === 'error' ? (
        <Notice isError text={`Something went wrong: ${state.message}`} />
      ) : (
        props.children(state.data)
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1 },
  button: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  primary: { backgroundColor: colors.accent, borderColor: colors.accent },
  danger: { borderColor: colors.danger },
  disabled: { opacity: 0.5 },
  buttonText: { fontSize: 16, color: colors.text, textAlign: 'center' },
  onPrimary: { color: '#ffffff' },
  notice: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  noticeText: { fontSize: 16, color: colors.text, textAlign: 'center' },
});
