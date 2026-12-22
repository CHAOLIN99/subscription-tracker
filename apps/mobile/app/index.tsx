import { Link, Stack, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { monthlyTotal, nextChargeDate } from 'reminder-engine';
import type { Subscription } from 'reminder-engine';
import { listSubscriptions, useDb } from '@/db';
import { daysUntil, dueLabel, todayLocal, trialLabel } from '@/dates';
import { formatMoney, formatTotals } from '@/money';
import { useFocusLoad } from '@/use-focus-load';
import { Button, LoadGate, useStyles, type Colors } from '@/ui';

const DUE_SOON_DAYS = 3;

function Row(props: { sub: Subscription; today: string }) {
  const styles = useStyles(makeStyles);
  const { sub, today } = props;
  const active = sub.status === 'active';
  const next = nextChargeDate(sub, today);
  const days = daysUntil(today, next);
  const trialDays =
    sub.trialEndDate !== undefined && sub.trialEndDate >= today
      ? daysUntil(today, sub.trialEndDate)
      : undefined;
  const dueSoon = active && days <= DUE_SOON_DAYS;
  return (
    <Link href={`/subscription/${sub.id}`} asChild>
      <Pressable
        accessibilityRole="button"
        // Link asChild rejects style arrays.
        style={StyleSheet.flatten([styles.row, dueSoon && styles.rowDue])}
      >
        <View style={styles.rowMain}>
          <Text style={styles.name}>{sub.name}</Text>
          <Text style={styles.muted}>
            {active ? `Next charge ${next}` : 'Cancelled'}
          </Text>
          {dueSoon && <Text style={styles.badge}>{dueLabel(days)}</Text>}
          {active && trialDays !== undefined && (
            <Text style={styles.badge}>{trialLabel(trialDays)}</Text>
          )}
        </View>
        <Text style={styles.price}>
          {formatMoney(sub.priceMinor, sub.currency)}
        </Text>
      </Pressable>
    </Link>
  );
}

export default function Home() {
  const styles = useStyles(makeStyles);
  const db = useDb();
  const router = useRouter();
  const state = useFocusLoad(useCallback(() => listSubscriptions(db), [db]));
  const goAdd = () => {
    router.push('/subscription/edit');
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.headerButtons}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Settings"
                onPress={() => {
                  router.push('/settings');
                }}
                style={styles.headerButton}
              >
                <Text style={styles.headerButtonText}>Settings</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add subscription"
                onPress={goAdd}
                style={styles.headerButton}
              >
                <Text style={styles.headerButtonText}>Add</Text>
              </Pressable>
            </View>
          ),
        }}
      />
      <LoadGate state={state}>
        {(subs) => {
          if (subs.length === 0) {
            return (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>No subscriptions yet</Text>
                <Button
                  label="Add subscription"
                  variant="primary"
                  onPress={goAdd}
                />
              </View>
            );
          }
          const today = todayLocal();
          const active = subs
            .filter((s) => s.status === 'active')
            .map((s) => ({ sub: s, next: nextChargeDate(s, today) }))
            .sort((a, b) => a.next.localeCompare(b.next));
          const cancelled = subs.filter((s) => s.status === 'cancelled');
          const totals = formatTotals(monthlyTotal(active.map((a) => a.sub)));
          return (
            <View style={styles.list}>
              <Text accessibilityRole="header" style={styles.heading}>
                Monthly total
              </Text>
              {totals.length === 0 ? (
                <Text style={styles.muted}>No active subscriptions</Text>
              ) : (
                totals.map((t) => (
                  <Text key={t} style={styles.total}>
                    {t}
                  </Text>
                ))
              )}
              {active.length > 0 && (
                <>
                  <Text accessibilityRole="header" style={styles.heading}>
                    Upcoming
                  </Text>
                  {active.map(({ sub }) => (
                    <Row key={sub.id} sub={sub} today={today} />
                  ))}
                </>
              )}
              {cancelled.length > 0 && (
                <>
                  <Text accessibilityRole="header" style={styles.heading}>
                    Cancelled
                  </Text>
                  {cancelled.map((sub) => (
                    <Row key={sub.id} sub={sub} today={today} />
                  ))}
                </>
              )}
            </View>
          );
        }}
      </LoadGate>
    </>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    list: { padding: 16, gap: 8 },
    heading: {
      fontSize: 20,
      fontWeight: '700',
      marginTop: 12,
      color: colors.text,
    },
    total: { fontSize: 28, fontWeight: '700', color: colors.text },
    muted: { fontSize: 14, color: colors.muted },
    row: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      padding: 12,
      gap: 12,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    rowDue: { backgroundColor: colors.warnBg },
    rowMain: { flex: 1, gap: 2 },
    name: { fontSize: 17, fontWeight: '600', color: colors.text },
    price: { fontSize: 17, color: colors.text },
    badge: { fontSize: 14, fontWeight: '700', color: colors.text },
    empty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 16,
      padding: 24,
    },
    emptyText: { fontSize: 17, color: colors.text },
    headerButtons: { flexDirection: 'row' },
    headerButton: {
      minHeight: 44,
      minWidth: 44,
      justifyContent: 'center',
      alignItems: 'center',
    },
    headerButtonText: { fontSize: 17, color: colors.accent },
  });
