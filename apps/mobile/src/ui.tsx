import { useMemo, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import type { Loaded } from './use-focus-load';

const light = {
  text: '#111111',
  muted: '#555555',
  border: '#cccccc',
  accent: '#0a5cd6',
  onAccent: '#ffffff',
  danger: '#b00020',
  warnBg: '#fff1cc',
  background: '#ffffff',
};

// Text on every dark surface here is at least 7:1; onAccent is black because white on the light
// dark-mode blue would be under 3:1.
const dark: Colors = {
  text: '#f2f2f2',
  muted: '#b0b0b0',
  border: '#555555',
  accent: '#6ea8ff',
  onAccent: '#000000',
  danger: '#ff6b81',
  warnBg: '#5c4500',
  background: '#121212',
};

export type Colors = typeof light;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

// `make` must be a module-level function so the styles are only rebuilt when the scheme changes.
export function useStyles<T>(make: (c: Colors) => T): T {
  const c = useColors();
  return useMemo(() => make(c), [c, make]);
}

export function Button(props: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
}) {
  const variant = props.variant ?? 'secondary';
  const styles = useStyles(makeStyles);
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

export function TextField(props: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  keyboard?: 'decimal-pad' | 'number-pad' | 'url' | 'numbers-and-punctuation';
  multiline?: boolean;
  maxLength?: number;
  autoCapitalize?: 'none' | 'characters';
  testID?: string;
}) {
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput
        accessibilityLabel={props.label}
        testID={props.testID}
        value={props.value}
        onChangeText={props.onChangeText}
        keyboardType={props.keyboard}
        autoCapitalize={props.autoCapitalize ?? 'none'}
        autoCorrect={false}
        multiline={props.multiline}
        maxLength={props.maxLength}
        style={[styles.input, props.error !== undefined && styles.inputError]}
      />
      {props.error !== undefined && (
        <Text accessibilityRole="alert" style={styles.error}>
          {props.error}
        </Text>
      )}
    </View>
  );
}

export function Notice(props: {
  text: string;
  isError?: boolean;
  fill?: boolean;
}) {
  const styles = useStyles(makeStyles);
  const colors = useColors();
  return (
    <View style={[styles.notice, props.fill && styles.noticeFill]}>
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
  const styles = useStyles(makeStyles);
  // The scroll view is the screen root in every state: iOS insets only the scroll view a screen
  // shows first below its translucent header.
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.screen}
      keyboardShouldPersistTaps="handled"
    >
      {state.status === 'loading' ? (
        <Notice fill text="Loading…" />
      ) : state.status === 'error' ? (
        <Notice fill isError text={`Something went wrong: ${state.message}`} />
      ) : (
        props.children(state.data)
      )}
    </ScrollView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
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
    onPrimary: { color: colors.onAccent },
    field: { gap: 4 },
    label: { fontSize: 14, color: colors.muted },
    input: {
      minHeight: 44,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      paddingHorizontal: 12,
      fontSize: 16,
      color: colors.text,
    },
    inputError: { borderColor: colors.danger, borderWidth: 2 },
    error: { fontSize: 14, color: colors.danger },
    notice: { alignItems: 'center', justifyContent: 'center', padding: 24 },
    noticeFill: { flex: 1 },
    noticeText: { fontSize: 16, color: colors.text, textAlign: 'center' },
  });
