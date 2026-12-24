import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, StyleSheet, Text, View } from 'react-native';
import {
  getSettings,
  listSubscriptions,
  updateSettings,
  useDb,
  type Db,
} from '@/db';
import { toIcs } from '@/calendar';
import { toCsv, toJson } from '@/export';
import {
  toSettingsForm,
  validateSettingsForm,
  type SettingsFormValues,
} from '@/form';
import {
  askForPermission,
  getPermissionState,
  syncAfterChange,
  type PermissionState,
} from '@/notifications';
import { useFocusLoad } from '@/use-focus-load';
import {
  Button,
  LoadGate,
  Notice,
  TextField,
  useStyles,
  type Colors,
} from '@/ui';

const PERMISSION_LABEL: Record<PermissionState, string> = {
  allowed: 'Allowed',
  'not-allowed': 'Not allowed',
  'not-asked': 'Not asked',
};

const EXPORTS = {
  csv: { label: 'Export CSV', mimeType: 'text/csv' },
  json: { label: 'Export JSON', mimeType: 'application/json' },
  ics: { label: 'Export calendar', mimeType: 'text/calendar' },
};
type ExportKind = keyof typeof EXPORTS;
const EXPORT_KINDS: ExportKind[] = ['csv', 'json', 'ics'];

async function exportText(db: Db, kind: ExportKind): Promise<string> {
  const subs = await listSubscriptions(db);
  if (kind === 'csv') return toCsv(subs);
  if (kind === 'json') return toJson(subs);
  return toIcs(subs, await getSettings(db), new Date());
}

const FIELDS: {
  key: keyof SettingsFormValues;
  label: string;
  keyboard?: 'numbers-and-punctuation';
}[] = [
  {
    key: 'reminderTime',
    label: 'Reminder time (HH:mm, 24-hour)',
    keyboard: 'numbers-and-punctuation',
  },
  {
    key: 'offsets',
    label: 'Default remind days before, comma separated',
    keyboard: 'numbers-and-punctuation',
  },
  { key: 'currency', label: 'Display currency (3 letters)' },
];

function SettingsForm(props: {
  initial: SettingsFormValues;
  permission: PermissionState;
}) {
  const db = useDb();
  const styles = useStyles(makeStyles);
  const [values, setValues] = useState(props.initial);
  const [permission, setPermission] = useState(props.permission);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError?: boolean }>();
  const result = validateSettingsForm(values);
  const errors = result.ok ? {} : result.errors;

  // Returning from system settings fires no focus event, so re-read on foreground.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        getPermissionState().then(setPermission, () => undefined);
      }
    });
    return () => {
      sub.remove();
    };
  }, []);

  // Settings actions are best-effort UI: any failure becomes an error notice.
  const attempt = async (action: () => Promise<string | undefined>) => {
    try {
      const text = await action();
      setMessage(text === undefined ? undefined : { text });
    } catch (e) {
      setMessage({
        text: e instanceof Error ? e.message : String(e),
        isError: true,
      });
    }
  };

  const save = () =>
    attempt(async () => {
      setSubmitted(true);
      if (!result.ok) return undefined;
      await updateSettings(db, result.value);
      await syncAfterChange(db);
      return 'Saved.';
    });

  const exportAs = (kind: ExportKind) =>
    attempt(async () => {
      const text = await exportText(db, kind);
      const file = new File(Paths.cache, `subscriptions.${kind}`);
      file.create({ overwrite: true });
      await file.write(text);
      if (!(await Sharing.isAvailableAsync())) {
        throw new Error('Sharing is not available on this device.');
      }
      await Sharing.shareAsync(file.uri, {
        mimeType: EXPORTS[kind].mimeType,
        dialogTitle: EXPORTS[kind].label,
      });
      return undefined;
    });

  const fixPermission = () =>
    attempt(async () => {
      if (permission === 'not-asked') {
        await askForPermission();
        await syncAfterChange(db);
        setPermission(await getPermissionState());
      } else {
        await Linking.openSettings();
      }
      return undefined;
    });

  return (
    <View style={styles.content}>
      {FIELDS.map((f) => (
        <TextField
          key={f.key}
          label={f.label}
          value={values[f.key]}
          onChangeText={(text) => {
            setMessage(undefined);
            setValues((v) => ({
              ...v,
              [f.key]: f.key === 'currency' ? text.toUpperCase() : text,
            }));
          }}
          error={submitted ? errors[f.key] : undefined}
          keyboard={f.keyboard}
          autoCapitalize={f.key === 'currency' ? 'characters' : 'none'}
          maxLength={f.key === 'currency' ? 3 : undefined}
        />
      ))}
      <Button
        label="Save"
        variant="primary"
        onPress={() => {
          void save();
        }}
      />
      {message !== undefined && (
        <Notice text={message.text} isError={message.isError} />
      )}
      <Text accessibilityRole="header" style={styles.heading}>
        Notifications
      </Text>
      <Text style={styles.value}>
        Permission: {PERMISSION_LABEL[permission]}
      </Text>
      {permission !== 'allowed' && (
        <Button
          label={
            permission === 'not-asked'
              ? 'Turn on reminders'
              : 'Open system settings'
          }
          onPress={() => {
            void fixPermission();
          }}
        />
      )}
      <Text accessibilityRole="header" style={styles.heading}>
        Export
      </Text>
      {EXPORT_KINDS.map((kind) => (
        <Button
          key={kind}
          label={EXPORTS[kind].label}
          onPress={() => {
            void exportAs(kind);
          }}
        />
      ))}
    </View>
  );
}

export default function Settings() {
  const db = useDb();
  const state = useFocusLoad(
    useCallback(async () => {
      const [settings, permission] = await Promise.all([
        getSettings(db),
        getPermissionState(),
      ]);
      return { initial: toSettingsForm(settings), permission };
    }, [db]),
  );
  return (
    <LoadGate state={state}>
      {({ initial, permission }) => (
        <SettingsForm initial={initial} permission={permission} />
      )}
    </LoadGate>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    content: { padding: 16, gap: 12 },
    heading: {
      fontSize: 20,
      fontWeight: '700',
      marginTop: 12,
      color: colors.text,
    },
    value: { fontSize: 18, color: colors.text },
  });
