import { client, DATABASE_ID, databases, RealTimeResponse } from "@/lib/appwrite";
import { useAuth } from "@/lib/auth-context";
import { Habit, HabitCompletion } from "@/types/database.type";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { ID, Query } from "react-native-appwrite";
import { Swipeable } from "react-native-gesture-handler";
import { Button, Text } from "react-native-paper";
export default function Index() {
  const { signOut, user } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const SwipeableRefs = useRef<{ [key: string]: Swipeable | null }>({});
  const [completedHabits, setCompletedHabits] = useState<string[]>([]);
  useEffect(() => {
    if (!user) return;
    

    const channel = `databases.${DATABASE_ID}.collections.habits.documents`;
    const habitsSubscription = client.subscribe(channel,
    (response: RealTimeResponse) =>
    {
      const { events, payload } = response;
      if (events.includes('databases.*.collections.habits.documents.*.create')) {
        fetchHabits() ;
      }
      else if (events.includes('databases.*.collections.habits.documents.*.update')) {
        fetchHabits() ;
      }
      else if (events.includes('databases.*.collections.habits.documents.*.delete')) {
        setHabits((prev) => prev?.filter((habit) => habit.$id !== payload.$id));
      }
    });


    const completedChannel = `databases.${DATABASE_ID}.collections.habit_completion.documents`;
    const completedSubscription = client.subscribe(completedChannel,
    (response: RealTimeResponse) =>
    {
      const { events, payload } = response;
      if (events.includes('databases.*.collections.habit_completion.documents.*.create')) {
        fetchTodayCompletions() ;
      }
     
    
    });



    fetchHabits();
    fetchTodayCompletions();
    return () => {
      habitsSubscription();
      completedSubscription();
    };
  }, [user?.$id]);

  const fetchHabits = async () => {
    if (!user) return;
    try {
      const response = await databases.listDocuments<Habit>(DATABASE_ID, "habits", [Query.equal("user_id", user.$id)]);
      setHabits(response.documents as Habit[]);
    } catch (error) {
      console.error(error);
    }
  };
  const renderLeftAction = () => (
    <View style={{flex:1,  justifyContent: 'center', alignItems: 'flex-start', backgroundColor: "#4CAF50", borderRadius: 12, marginBottom: 12 }}>
      <MaterialCommunityIcons name="check-circle-outline" size={48} color="white" />
    </View>
  );

  const isHabitCompleted =(habitID : string) : boolean => {
    return completedHabits.includes(habitID);
  }

  const renderRightAction = () => (
    <View style={{flex :1, justifyContent: 'center', alignItems: 'flex-end', backgroundColor: "#ef3935", borderRadius: 12, marginBottom: 12 }}>
      <MaterialCommunityIcons name="trash-can-outline" size={48} color="white" />
    </View>
  );




  const handleDeleteHabit = async (id : string) => {
    try {
      await databases.deleteDocument(DATABASE_ID, "habits", id);


    } catch (error) {
      console.error("Error deleting habit:", error);
    }
  };
  const handleCompleteHabit = async (id : string) => {
    if(!user || completedHabits?.includes(id)) {
      return ;
    }

    const currentDate = new Date().toISOString();
    try {

      await databases.createDocument(DATABASE_ID, "habit_completion", ID.unique(), {
        habit_id: id,
        user_id: user.$id,
        completed_at: currentDate,
      });
    const habit = habits?.find((h) => h.$id === id);
    if(!habit) return ;
    await databases.updateDocument(DATABASE_ID, "habits", id, {
      streak_count : habit.streak_count + 1,
      last_completed : currentDate,
    });

    setCompletedHabits((prev) => [...prev, id]);
    setHabits((prev) => prev?.map((h) => h.$id === id ? { ...h, streak_count: h.streak_count + 1, last_completed: currentDate } : h));
    } catch (error) {
      console.error("Error completing habit:", error);
    }
  
  }
  const fetchTodayCompletions = async () => {
    if (!user) return;
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const response = await databases.listDocuments(DATABASE_ID, "habit_completion", 
      [Query.equal("user_id", user.$id),Query.greaterThanEqual("completed_at", today.toISOString())]);
      const completion = response.documents as unknown as HabitCompletion[];
      // track completed habit ids for today to prevent duplicate completions
      setCompletedHabits(completion.map(doc => doc.habit_id));
    } catch (error) {
      console.error(error);
    }
  };






  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.headerTitle}>Today's Habits</Text>
        <Button mode="text" onPress={() => {signOut()}} icon={"logout"} compact style={styles.signOutButton}>Sign Out</Button>
      </View>
     

      <ScrollView style={styles.list} contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        {habits?.length === 0 ? (
          <Text style={styles.emptyStateText}>No habits found , Add your first Habit ^-^</Text>
        ) : (
          (() => {
            const completed = habits.filter((h) => isHabitCompleted(h.$id));
            const incomplete = habits.filter((h) => !isHabitCompleted(h.$id));
            return (
              <>
                {/* Incomplete section */}
                <Text style={styles.sectionHeader}>Today's</Text>
                {incomplete.length === 0 ? (
                  <Text style={styles.emptyStateText}>No remaining habits for today.</Text>
                ) : (
                  incomplete.map((habit) => (
                    <Swipeable
                      ref={(ref) => { SwipeableRefs.current[habit.$id] = ref; }}
                      key={habit.$id}
                      renderLeftActions={renderLeftAction}
                      renderRightActions={renderRightAction}
                      onSwipeableOpen={(direction) => {
                        if (direction == "right") {
                          handleDeleteHabit(habit.$id)
                        } else if (direction == "left") {
                          handleCompleteHabit(habit.$id)
                        }
                        SwipeableRefs.current[habit.$id]?.close();
                      }}
                    >
                      <Pressable
                        style={({ pressed }) => [
                          styles.cardContent,
                          pressed && { backgroundColor: '#FAFAFA' }
                        ]}
                        android_ripple={{ color: '#F0F0F0' }}
                      >
                        <Text style={styles.cardtitle}>{habit.title}</Text>
                        <Text style={styles.cardDescription}>{habit.description}</Text>
                        <View style={styles.cardFooter}>
                          <View style={styles.streakBadge}>
                            <MaterialCommunityIcons name="fire" size={14} color="#FF9500" />
                            <Text style={styles.streakText}>{habit.streak_count} day streak</Text>
                          </View>
                          <View style={[styles.streakBadge, { backgroundColor: '#F0F7FF' }]}>
                            <MaterialCommunityIcons name="calendar" size={14} color="#0046FF" />
                            <Text style={[styles.streakText, { color: '#0046FF' }]}> 
                              {habit.frequency.charAt(0).toUpperCase() + habit.frequency.slice(1)}
                            </Text>
                          </View>
                        </View>
                      </Pressable>
                    </Swipeable>
                  ))
                )}

                {/* Completed section */}
                {completed.length > 0 && (
                  <>
                    <Text style={styles.sectionHeader}>Completed</Text>
                    {completed.map((habit) => (
                      <View key={habit.$id} style={[styles.cardContent, styles.completedCard]}>
                        <Text style={[styles.cardtitle, styles.completedText]}>{habit.title}</Text>
                        <Text style={[styles.cardDescription, styles.completedText]}>{habit.description}</Text>
                        <View style={styles.cardFooter}>
                          <View style={styles.streakBadge}>
                            <MaterialCommunityIcons name="fire" size={14} color="#FF9500" />
                            <Text style={styles.streakText}>{habit.streak_count} day streak</Text>
                          </View>
                          <View style={[styles.streakBadge, { backgroundColor: '#F0F7FF' }]}>
                            <MaterialCommunityIcons name="calendar" size={14} color="#0046FF" />
                            <Text style={[styles.streakText, { color: '#0046FF' }]}> 
                              {habit.frequency.charAt(0).toUpperCase() + habit.frequency.slice(1)}
                            </Text>
                          </View>
                        </View>
                      </View>
                    ))}
                  </>
                )}
              </>
            );
          })()
        )}
      </ScrollView>
    </View>
  );
}


const COLORS = {
  background: '#FFFFFF',
  primary: '#0046FF',
  muted: '#8E8E93',
  card: '#F8FAFF',
  border: '#E6E9EE',
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 16,
  },
  list: {
    flex: 1,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 12,
    marginBottom: 8,
  },
  completedCard: {
    opacity: 0.6,
    backgroundColor: '#FBFBFB',
  },
  completedText: {
    color: COLORS.muted,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitle: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  signOutButton: {
    height: 36,
  },
  emptyStateText: {
    textAlign: 'center',
    color: COLORS.muted,
    marginTop: 24,
    fontSize: 16,
  },
  cardContent: {
    backgroundColor: COLORS.background,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardtitle: {
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 8,
    color: '#1A1A1A',
    letterSpacing: -0.4,
  },
  cardDescription: {
    color: COLORS.muted,
    marginBottom: 16,
    fontSize: 15,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  cardFooterItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5E6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  streakText: {
    fontWeight: '900',
    fontSize: 12,
    color: '#FF9500',
  },
});