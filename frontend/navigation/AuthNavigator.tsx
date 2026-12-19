import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { loadSession, logout, SessionResult } from '../../services/authServices';
import { auth } from '../../services/firebaseConfig';
import AuthChoiceScreen from '../boundary/AuthChoiceScreen';
import ClubChallengeDetailScreen from '../boundary/ClubChallengeDetailScreen';
import ClubDetailScreen from '../boundary/ClubDetailScreen';
import ClubMembersScreen from '../boundary/ClubMembersScreen';
import LoginScreen from '../boundary/LoginScreen';
import MemberProfileScreen from '../boundary/MemberProfileScreen';
import ProfileScreen from '../boundary/ProfileScreen';
import UpdateAccountScreen from '../boundary/UpdateAccountScreen';
import SignUpScreen from '../boundary/SignUpScreen';
import WelcomeScreen from '../boundary/WelcomeScreen';
import { colors } from '../theme/colors';
import MainTabNavigator from './MainTabNavigator';
import { AuthStackParamList } from './types';
import AdminNavigator from './AdminNavigator';


const Stack = createNativeStackNavigator<AuthStackParamList>();

type RestoredSession = Extract<SessionResult, { ok: true }>;

// Runs once when the app starts: checks whether Firebase still has a saved login
// (restored from AsyncStorage) and, if so, loads that user's Firestore profile.
// Login / SignUp screens navigate by themselves, so this only handles the first launch.
function useRestoreSession() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<RestoredSession | null>(null);

  useEffect(() => {
    let handled = false;

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        // Clear any previously restored session (e.g. after logging out) so it cannot leak into Guest mode
        setSession(null);
        if (!handled) {
          handled = true;
          setReady(true);
        }
        return;
      }

      if (handled) return;
      handled = true;

      try {
        const result = await loadSession(fbUser);
        if (result.ok) {
          setSession(result);
        } else {
          // No profile document, or the account was suspended -> sign out
          await logout();
        }
      } catch {
        // Could not reach Firestore (offline, etc.) -> fall back to the Welcome screen
      }

      setReady(true);
    });

    return unsubscribe;
  }, []);

  return { ready, session };
}

export default function AuthNavigator() {
  const { ready, session } = useRestoreSession();

  // Wait for Firebase to report the saved login state before showing any screen
  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  let initialRoute: 'Welcome' | 'Home' | 'AdminDashBoard' = 'Welcome';
  if (session) {
    initialRoute = session.isAdmin ? 'AdminDashBoard' : 'Home';
  }

  return (
    <Stack.Navigator
      initialRouteName={initialRoute}
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: '#FFFFFF' },
      }}
    >
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="AuthChoice" component={AuthChoiceScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
      <Stack.Screen
        name="Home"
        component={MainTabNavigator}
        initialParams={{ user: session?.user, isGuest: !session?.user }}
      />
      <Stack.Screen name="AdminDashBoard" component={AdminNavigator} />


      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="UpdateAccount" component={UpdateAccountScreen} />
      <Stack.Screen name="ClubDetail" component={ClubDetailScreen} />
      <Stack.Screen name="ClubMembers" component={ClubMembersScreen} />
      <Stack.Screen name="ClubChallengeDetail" component={ClubChallengeDetailScreen} />
      <Stack.Screen name="MemberProfile" component={MemberProfileScreen} />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});