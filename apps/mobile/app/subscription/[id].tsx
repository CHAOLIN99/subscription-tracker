import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { monthlyTotal, nextChargeDate } from 'reminder-engine';
import { getSubscription, updateSubscription, useDb } from '@/db';
import { daysUntil, todayLocal, trialLabel } from '@/dates';
import { formatMoney } from '@/money';
import { syncAfterChange } from '@/notifications';
import { useFocusLoad } from '@/use-focus-load';
import { Button, LoadGate, Notice, useStyles, type Colors } from '@/ui';

export default function Detail() {
  const styles = useStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useDb();
  const router = useRouter();
  const [actionError, setActionError] = useState<string>();
  const state = useFocusLoad(
    useCallback(() => getSubscription(db, id), [db, id]),
  );

  return (
    <LoadGate state={state}>
      {(sub) => {
        if (!sub) return <Notice fill isError text="Subscription not found." />;
        const today = todayLocal();
        const active = sub.status === 'active';
        // Scale the price, not the rounded monthly figure, so the yearly total is rounded once.
        const yearly =
          monthlyTotal([{ ...sub, priceMinor: sub.priceMinor * 12 }])[
            sub.currency
          ] ?? 0;
        const trialDays =
          sub.trialEndDate !== undefined && sub.trialEndDate >= today
            ? daysUntil(today, sub.trialEndDate)
            : undefined;
        const cancelUrl = sub.cancelUrl;
        const facts: [string, string][] = [
          ['Price', formatMoney(sub.priceMinor, sub.currency)],
          ...(active
            ? ([
                ['Next charge', nextChargeDate(sub, today)],
                ['Per year', formatMoney(yearly, sub.currency)],
              ] as [string, string][])
            : [['Status', 'Cancelled'] as [string, string]]),
          ...(trialDays === undefined || !active
            ? []
            : [
                [
                  'Trial ends',
                  `${sub.trialEndDate ?? ''} (${trialLabel(trialDays)})`,
                ] as [string, string],
              ]),
        ];
        const markCancelled = async () => {
          try {
            await updateSubscription(db, { ...sub, status: 'cancelled' });
            await syncAfterChange(db);
            router.back();
          } catch (e) {
            setActionError(e instanceof Error ? e.message : String(e));
          }
        };
        return (
          <View style={styles.content}>
            <Stack.Screen options={{ title: sub.name }} />
            <Text accessibilityRole="header" style={styles.title}>
              {sub.name}
            </Text>
            {facts.map(([label, value]) => (
              <View key={label} style={styles.fact}>
                <Text style={styles.label}>{label}</Text>
                <Text style={styles.value}>{value}</Text>
              </View>
            ))}
            {cancelUrl !== undefined && (
              <Button
                label="Open cancel page"
                onPress={() => {
                  void Linking.openURL(cancelUrl);
                }}
              />
            )}
            {active && (
              <Button
                label="I cancelled it"
                onPress={() => {
                  void markCancelled();
                }}
              />
            )}
            {actionError !== undefined && (
              <Text accessibilityRole="alert" style={styles.error}>
                {actionError}
              </Text>
            )}
            <Button
              label="Edit"
              variant="primary"
              onPress={() => {
                router.push({
                  pathname: '/subscription/edit',
                  params: { id: sub.id },
                });
              }}
            />
          </View>
        );
      }}
    </LoadGate>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    content: { padding: 16, gap: 12 },
    title: { fontSize: 28, fontWeight: '700', color: colors.text },
    fact: { gap: 2 },
    label: { fontSize: 14, color: colors.muted },
    error: { fontSize: 14, color: colors.danger },
    value: { fontSize: 18, color: colors.text },
  });
