import { client, DATABASE_ID, databases } from '@/lib/appwrite';
import { useAuth } from '@/lib/auth-context';
import { Habit, HabitCompletion } from '@/types/database.type';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Query } from 'react-native-appwrite';

function formatDate(iso?: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString();
}

export default function Streaks() {
  const { user } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [completedToday, setCompletedToday] = useState<string[]>([]);
  const [completions, setCompletions] = useState<HabitCompletion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);

    // initial load
    Promise.all([fetchHabits(), fetchTodayCompletions(), fetchAllCompletions()])
      .finally(() => setLoading(false));

    // realtime subscriptions: update UI when habits or completions change
    const habitsChannel = `databases.${DATABASE_ID}.collections.habits.documents`;
    const completionsChannel = `databases.${DATABASE_ID}.collections.habit_completion.documents`;

    const unsubHabits = client.subscribe(habitsChannel, (response: any) => {
      const { events } = response;
      if (events.some((e: string) => e.includes('.create') || e.includes('.update') || e.includes('.delete'))) {
        fetchHabits();
      }
    });

    const unsubCompletions = client.subscribe(completionsChannel, (response: any) => {
      const { events } = response;
      if (events.some((e: string) => e.includes('.create') || e.includes('.update') || e.includes('.delete'))) {
        fetchTodayCompletions();
        fetchAllCompletions();
      }
    });

    return () => {
      try { unsubHabits(); } catch {}
      try { unsubCompletions(); } catch {}
    };
  }, [user?.$id]);

  const fetchHabits = async () => {
    if (!user) return;
    try {
      const res = await databases.listDocuments<Habit>(DATABASE_ID, 'habits', [Query.equal('user_id', user.$id)]);
      setHabits(res.documents as Habit[]);
    } catch (err) {
      console.error('fetchHabits', err);
    }
  };

  const fetchTodayCompletions = async () => {
    if (!user) return;
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const res = await databases.listDocuments<HabitCompletion>(DATABASE_ID, 'habit_completion', [
        Query.equal('user_id', user.$id),
        Query.greaterThanEqual('completed_at', today.toISOString()),
      ]);
      const docs = res.documents as unknown as HabitCompletion[];
      setCompletedToday(docs.map((d) => d.habit_id));
    } catch (err) {
      console.error('fetchTodayCompletions', err);
    }
  };

  const fetchAllCompletions = async () => {
    if (!user) return;
    try {

      const all: HabitCompletion[] = [];
      const limit = 200; 
      let offset = 0;
      while (true) {
        const res = await databases.listDocuments<HabitCompletion>(DATABASE_ID, 'habit_completion', [Query.equal('user_id', user.$id)], limit, offset);
        const docs = res.documents as unknown as HabitCompletion[];
        all.push(...docs);
        if (!docs || docs.length < limit) break;
        offset += limit;
      }
      setCompletions(all);
    } catch (err) {
      console.error('fetchAllCompletions', err);
    }
  };

  
  const computeStreaks = (datesIso: string[]) => {
    if (!datesIso || datesIso.length === 0) return { total: 0, current: 0, best: 0 };
    const dayMs = 24 * 60 * 60 * 1000;
    const dayIndices = datesIso.map((iso) => {
      const d = new Date(iso);
      return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / dayMs);
    });

    
    const keys = Array.from(new Set(dayIndices)).sort((a, b) => a - b);

    const total = datesIso.length; 

    let best = 0;
    let run = 1;
    for (let i = 1; i < keys.length; i++) {
      if (keys[i] === keys[i - 1] + 1) {
        run++;
      } else {
        if (run > best) best = run;
        run = 1;
      }
    }
    if (run > best) best = run;

    const today = new Date();
    const todayIndex = Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / dayMs);
    let current = 0;
    const keySet = new Set(keys);
    let cursor = todayIndex;
    while (keySet.has(cursor)) {
      current++;
      cursor -= 1;
    }

    return { total, current, best };
  };

  const statsByHabit = useMemo(() => {
    const map: Record<string, { total: number; current: number; best: number }> = {};
    const grouped: Record<string, string[]> = {};
    completions.forEach((c) => {
      if (!grouped[c.habit_id]) grouped[c.habit_id] = [];
      grouped[c.habit_id].push(c.completed_at);
    });
    habits.forEach((h) => {
      const dates = grouped[h.$id] ?? [];
      map[h.$id] = computeStreaks(dates);
    });
    return map;
  }, [completions, habits]);

  const top3 = [...habits].sort((a, b) => (statsByHabit[b.$id]?.best ?? 0) - (statsByHabit[a.$id]?.best ?? 0)).slice(0, 3);
  const others = [...habits].sort((a, b) => (statsByHabit[b.$id]?.best ?? 0) - (statsByHabit[a.$id]?.best ?? 0)).slice(3);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.header}>Streaks</Text>

      {loading ? (
        <Text style={styles.subtle}>Loading...</Text>
      ) : (
        <>
          <Text style={styles.sectionTitle}>Leaderboard</Text>
          <View style={styles.leaderboard}>
            {top3.length === 0 && <Text style={styles.subtle}>No habits yet</Text>}
            {top3.map((h, i) => (
              <View key={h.$id} style={styles.leaderItem}>
                <View style={[styles.rankBadge, i === 0 ? styles.rank1 : i === 1 ? styles.rank2 : styles.rank3]}>
                  {/* cool icon per rank */}
                  <MaterialCommunityIcons
                    name={i === 0 ? 'crown' : i === 1 ? 'medal' : 'star'}
                    size={20}
                    color="#fff"
                  />
                </View>
                <View style={styles.leaderContent}>
                  <Text style={styles.leaderTitle}>{h.title}</Text>
                </View>
                <View style={{ alignItems: 'center' }}>
                  <MaterialCommunityIcons name="fire" size={18} color="#FF9500" />
                  <Text style={styles.leaderStreak}>{statsByHabit[h.$id]?.best ?? 0}d</Text>
                </View>
              </View>
            ))}
          </View>

          <Text style={[styles.sectionTitle, { marginTop: 18 }]}>All habits</Text>
          {habits.length === 0 && <Text style={styles.subtle}>No habits created yet.</Text>}
          {habits.map((h) => {
            const stats = statsByHabit[h.$id] ?? { total: 0, current: 0, best: 0 };
            return (
              <View key={h.$id} style={styles.row}>
                <View>
                  <Text style={styles.rowTitle}>{h.title}</Text>
                  <Text style={styles.rowSubtitle}>Last: {formatDate(h.last_completed)}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <View style={styles.metricsRow}>
                      <View style={styles.metricItem}>
                        <MaterialCommunityIcons name="calendar-check" size={14} color="#8E8E93" />
                        <Text style={styles.metricNum}>{stats.current}</Text>
                        <Text style={styles.metricLabel}>current</Text>
                      </View>
                      <View style={styles.metricItem}>
                        <MaterialCommunityIcons name="fire" size={14} color="#FF9500" />
                        <Text style={styles.metricNum}>{stats.best}</Text>
                        <Text style={styles.metricLabel}>best</Text>
                      </View>
                      <View style={styles.metricItem}>
                        <MaterialCommunityIcons name="history" size={14} color="#8E8E93" />
                        <Text style={styles.metricNum}>{stats.total}</Text>
                        <Text style={styles.metricLabel}>total</Text>
                      </View>
                  </View>
                  {completedToday.includes(h.$id) ? (
                    <Text style={styles.completedFlag}>Completed today</Text>
                  ) : (
                    <Text style={styles.notCompletedFlag}>Not done</Text>
                  )}
                </View>
              </View>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#fff',
  },
  header: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0046FF',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  topRow: {
    flexDirection: 'row',
    gap: 12,
  },
  topCard: {
    flex: 1,
    backgroundColor: '#F8FAFF',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  topStreak: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FF9500',
  },
  topTitle: {
    marginTop: 8,
    fontWeight: '700',
  },
  topSubtitle: {
    marginTop: 4,
    color: '#8E8E93',
    fontSize: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#fff',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E6E9EE',
  },
  rowTitle: { fontWeight: '700' },
  rowSubtitle: { color: '#8E8E93', fontSize: 12 },
  streakNum: { fontWeight: '900', color: '#FF9500' },
  completedFlag: { color: '#4CAF50', marginTop: 4, fontSize: 12, fontWeight: '700' },
  notCompletedFlag: { color: '#8E8E93', marginTop: 4, fontSize: 12 },
  metricsRow: { flexDirection: 'row', gap: 12 },
  metricItem: { alignItems: 'center', minWidth: 56 },
  metricNum: { fontWeight: '900', fontSize: 16, color: '#1A1A1A' },
  metricLabel: { fontSize: 11, color: '#8E8E93', textTransform: 'uppercase', marginTop: 2 },
  subtle: { color: '#8E8E93' },
  leaderboard: { marginBottom: 12 },
  leaderItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#fff', marginBottom: 8, borderWidth: 1, borderColor: '#E6E9EE' },
  rankBadge: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  rankText: { fontWeight: '900', color: '#fff' },
  rank1: { backgroundColor: '#FFD700' },
  rank2: { backgroundColor: '#C0C0C0' },
  rank3: { backgroundColor: '#CD7F32' },
  leaderContent: { flex: 1, marginLeft: 12 },
  leaderTitle: { fontWeight: '800' },
  leaderSubtitle: { color: '#8E8E93', fontSize: 12, marginTop: 2 },
  leaderStreak: { fontWeight: '900', color: '#FF9500', marginLeft: 12 },
});

