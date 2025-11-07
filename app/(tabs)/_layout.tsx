
import { AuthProvider, useAuth } from '@/lib/auth-context';
import Feather from '@expo/vector-icons/Feather';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Tabs, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

function RouteGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user , isLoadingUser } = useAuth();
  const segments = useSegments();


  useEffect(() => {
    const isAuthGroup = segments[0] === 'auth' || segments[0] === 'login';
    if (!user && !isAuthGroup && !isLoadingUser) {
      router.replace('/auth');
    }
    else if( user && isAuthGroup && !isLoadingUser) {
      router.replace('/');
    }
  }, [user, segments]);


  if (!user) return null;

  return <>{children}</>;
}

export default function TabsLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <AuthProvider>
      <PaperProvider>
      <SafeAreaProvider>
    <RouteGuard>
      <Tabs screenOptions={{ headerStyle : {backgroundColor : "white"} , headerShadowVisible : false  , tabBarStyle : {backgroundColor : "white"}, tabBarActiveTintColor : "#0046FF" , tabBarInactiveTintColor : "gray" }}>
        <Tabs.Screen
          name="index"
          options={{
            title: "Today's Habits",
            tabBarIcon: ({ color }: { color: string }) => (
              <MaterialCommunityIcons name="calendar-today" size={24} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="streaks"
          options={{
            title: "Streaks",
            tabBarIcon: ({ color }: { color: string }) => (
              <MaterialCommunityIcons name="chart-line" size={24} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="add-habit"
          options={{
            title: "Add Habit",
            tabBarIcon: ({ color }: { color: string }) => (
              <MaterialCommunityIcons name="plus-circle" size={24} color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="login"
          options={{
            title: "Login Page",
            tabBarIcon: ({ color }: { color: string }) => (
              <Feather name="log-in" size={24} color={color} />
            ),
          }}
        />
      </Tabs>
    </RouteGuard>
    </SafeAreaProvider>
    </PaperProvider>
    </AuthProvider>
    </GestureHandlerRootView>
  );
}
