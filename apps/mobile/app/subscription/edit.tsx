import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { Settings, Subscription } from 'reminder-engine';
import {
  addSubscription,
  deleteSubscription,
  getSettings,
  getSubscription,
  updateSubscription,
  useDb,
} from '@/db';
import {
  emptyForm,
  toFormValues,
  validateForm,
  type CycleUnit,
  type FormValues,
} from '@/form';
import { syncAfterChange } from '@/notifications';
import { PRESETS, presetToForm } from '@/presets';
import { useFocusLoad } from '@/use-focus-load';
import { Button, LoadGate, TextField, useStyles, type Colors } from '@/ui';

const UNITS: CycleUnit[] = ['day', 'week', 'month', 'year'];

type Field = {
  key: Exclude<keyof FormValues, 'unit'>;
  label: string;
  keyboard?: 'decimal-pad' | 'number-pad' | 'url' | 'numbers-and-punctuation';
  multiline?: boolean;
};

const FIELDS_BEFORE_CYCLE: Field[] = [
  { key: 'name', label: 'Name' },
  { key: 'price', label: 'Price', keyboard: 'decimal-pad' },
  { key: 'currency', label: 'Currency (3 letters)' },
];
const FIELDS_AFTER_CYCLE: Field[] = [
  {
    key: 'firstChargeDate',
    label: 'First charge date (YYYY-MM-DD)',
    keyboard: 'numbers-and-punctuation',
  },
  {
    key: 'trialEndDate',
    label: 'Trial end date, optional (YYYY-MM-DD)',
    keyboard: 'numbers-and-punctuation',
  },
  { key: 'cancelUrl', label: 'Cancel page URL, optional', keyboard: 'url' },
  {
    key: 'offsets',
    label: 'Remind days before, comma separated',
    keyboard: 'numbers-and-punctuation',
  },
  { key: 'category', label: 'Category, optional' },
  { key: 'notes', label: 'Notes, optional', multiline: true },
];

function Form(props: { existing?: Subscription; settings: Settings }) {
  const styles = useStyles(makeStyles);
  const { existing, settings } = props;
  const db = useDb();
  const router = useRouter();
  const [values, setValues] = useState<FormValues>(() =>
    existing ? toFormValues(existing) : emptyForm(settings),
  );
  const [submitted, setSubmitted] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const result = validateForm(values);
  const errors = result.ok ? {} : result.errors;

  const set = (patch: Partial<FormValues>) => {
    setValues((v) => ({ ...v, ...patch }));
  };

  const [busy, setBusy] = useState(false);

  // Guards against a double tap writing twice before navigation.
  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setSubmitted(true);
    if (!result.ok) return;
    if (existing) {
      await updateSubscription(db, {
        ...result.value,
        id: existing.id,
        createdAt: existing.createdAt,
        status: existing.status,
      });
    } else {
      await addSubscription(db, { ...result.value, status: 'active' });
    }
    await syncAfterChange(db, !existing);
    router.back();
  };

  const confirmDelete = () => {
    if (!existing) return;
    Alert.alert('Delete subscription?', `${existing.name} will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void run(async () => {
            await deleteSubscription(db, existing.id);
            await syncAfterChange(db);
            router.dismissTo('/');
          });
        },
      },
    ]);
  };

  const renderField = (f: Field) => (
    <TextField
      key={f.key}
      testID={f.key}
      label={f.label}
      value={values[f.key]}
      onChangeText={(text) => {
        set({ [f.key]: f.key === 'currency' ? text.toUpperCase() : text });
      }}
      error={submitted ? errors[f.key] : undefined}
      keyboard={f.keyboard}
      autoCapitalize={f.key === 'currency' ? 'characters' : 'none'}
      multiline={f.multiline}
      maxLength={f.key === 'currency' ? 3 : undefined}
    />
  );

  return (
    <View style={styles.content}>
      <Stack.Screen
        options={{ title: existing ? 'Edit subscription' : 'Add subscription' }}
      />
      {!existing && (
        <View style={styles.field}>
          <Text style={styles.label}>Quick fill</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.presets}>
              {PRESETS.map((p) => (
                <Pressable
                  key={p.name}
                  accessibilityRole="button"
                  accessibilityLabel={`Fill in ${p.name}`}
                  onPress={() => {
                    set(presetToForm(p));
                  }}
                  style={styles.preset}
                >
                  <Text style={styles.unitText}>{p.name}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </View>
      )}
      {FIELDS_BEFORE_CYCLE.map(renderField)}
      <View style={styles.field}>
        <Text style={styles.label}>Billing cycle</Text>
        <View style={styles.units}>
          {UNITS.map((unit) => (
            <Pressable
              key={unit}
              accessibilityRole="button"
              accessibilityLabel={`Bill every ${unit}`}
              accessibilityState={{ selected: values.unit === unit }}
              onPress={() => {
                set({ unit });
              }}
              style={[styles.unit, values.unit === unit && styles.unitOn]}
            >
              <Text
                style={[
                  styles.unitText,
                  values.unit === unit && styles.unitTextOn,
                ]}
              >
                {values.unit === unit ? `${unit} (selected)` : unit}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      {renderField({
        key: 'every',
        label: 'Every (number of cycles)',
        keyboard: 'number-pad',
      })}
      {FIELDS_AFTER_CYCLE.map(renderField)}
      {saveError !== undefined && (
        <Text accessibilityRole="alert" style={styles.error}>
          {saveError}
        </Text>
      )}
      {submitted && !result.ok && (
        <Text accessibilityRole="alert" style={styles.error}>
          Fix the highlighted fields to save.
        </Text>
      )}
      <Button
        label="Save"
        variant="primary"
        disabled={busy}
        onPress={() => {
          void run(save);
        }}
      />
      {existing && (
        <Button label="Delete" variant="danger" onPress={confirmDelete} />
      )}
    </View>
  );
}

export default function Edit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const db = useDb();
  const state = useFocusLoad(
    useCallback(async () => {
      const settings = await getSettings(db);
      if (id === undefined) return { settings, existing: undefined };
      const existing = await getSubscription(db, id);
      if (!existing) throw new Error('Subscription not found.');
      return { settings, existing };
    }, [db, id]),
  );
  return (
    <LoadGate state={state}>
      {({ settings, existing }) => (
        <Form existing={existing} settings={settings} />
      )}
    </LoadGate>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    content: { padding: 16, gap: 12 },
    field: { gap: 4 },
    label: { fontSize: 14, color: colors.muted },
    error: { fontSize: 14, color: colors.danger },
    units: { flexDirection: 'row', gap: 8 },
    presets: { flexDirection: 'row', gap: 8 },
    preset: {
      minHeight: 44,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    unit: {
      flex: 1,
      minHeight: 44,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
    },
    unitOn: { borderColor: colors.accent, borderWidth: 2 },
    unitText: { fontSize: 14, color: colors.text, textAlign: 'center' },
    unitTextOn: { fontWeight: '700' },
  });
