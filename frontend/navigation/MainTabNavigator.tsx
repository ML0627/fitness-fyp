import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import ActivityScreen from '../boundary/ActivityScreen';
import ClubScreen from '../boundary/ClubScreen';
import HomeScreen from '../boundary/HomeScreen';
import { sharedReceiveNotificationBoundary } from '../boundary/ReceiveNotification';
import RecordScreen from '../boundary/RecordScreen';
import ScheduleScreen from '../boundary/ScheduleScreen';
import { guestController } from '../control/GuestController';
import { sharedReceiveNotificationController } from '../control/ReceiveNotificationController';
import { colors } from '../theme/colors';
import { AuthStackParamList, MainTabParamList } from './types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Home'>;

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabNavigator({ route }: Props) {
  const isGuest = guestController.isGuest(route?.params?.user, route?.params?.isGuest);
  const user = isGuest ? undefined : route?.params?.user;
  const showProfileSetup = !isGuest && Boolean(route?.params?.showProfileSetup);
  const initialTab = route?.params?.initialTab ?? 'Home';
  const accountId = user?.accountId || 'guest';

  const [unreadReminders, setUnreadReminders] = useState(0);

  useEffect(() => {
    let active = true;
    const refreshBadge = async () => {
      const due = await sharedReceiveNotificationBoundary.viewReminders(accountId);
      if (active) {
        setUnreadReminders(due.filter((r) => !r.getIsRead()).length);
      }
    };
    refreshBadge();
    const unsub = sharedReceiveNotificationController.subscribe(() => {
      setUnreadReminders(sharedReceiveNotificationController.getUnreadCount(accountId));
    });
    return () => {
      active = false;
      unsub();
    };
  }, [accountId]);

  return (
    <Tab.Navigator
      initialRouteName={initialTab}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabBarLabel,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        initialParams={{ user, isGuest, showProfileSetup }}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={22}
              color={color}
            />
          ),
        }}
      />

      <Tab.Screen
        name="Club"
        component={ClubScreen}
        initialParams={{ user, isGuest }}
        options={{
          tabBarLabel: 'Clubs',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'people' : 'people-outline'}
              size={22}
              color={color}
            />
          ),
        }}
      />

      <Tab.Screen
        name="Record"
        component={RecordScreen}
        initialParams={{ user, isGuest }}
        options={{
          tabBarLabel: 'Record',
          tabBarLabelStyle: [styles.tabBarLabel, styles.recordLabel],
          tabBarIcon: ({ focused }) => (
            <View style={[styles.recordIconWrap, focused && styles.recordIconWrapActive]}>
              <Ionicons
                name="radio-button-on"
                size={24}
                color="#FFFFFF"
              />
            </View>
          ),
        }}
      />

      <Tab.Screen
        name="Schedule"
        component={ScheduleScreen}
        initialParams={{ user, isGuest }}
        options={{
          tabBarLabel: 'Schedule',
          tabBarIcon: ({ color, focused }) => (
            <View style={styles.tabIconWrap}>
              <Ionicons
                name={focused ? 'calendar' : 'calendar-outline'}
                size={21}
                color={color}
              />
              {isGuest ? (
                <View style={styles.lockDot}>
                  <Ionicons name="lock-closed" size={8} color="#FFFFFF" />
                </View>
              ) : unreadReminders > 0 ? (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadBadgeText}>
                    {unreadReminders > 9 ? '9+' : unreadReminders}
                  </Text>
                </View>
              ) : null}
            </View>
          ),
        }}
      />

      <Tab.Screen
        name="Activity"
        component={ActivityScreen}
        initialParams={{ user, isGuest }}
        options={{
          tabBarLabel: 'Activity',
          tabBarIcon: ({ color, focused }) => (
            <View style={styles.tabIconWrap}>
              <Ionicons
                name={focused ? 'stats-chart' : 'stats-chart-outline'}
                size={21}
                color={color}
              />
              {isGuest ? (
                <View style={styles.lockDot}>
                  <Ionicons name="lock-closed" size={8} color="#FFFFFF" />
                </View>
              ) : unreadReminders > 0 ? (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadBadgeText}>
                    {unreadReminders > 9 ? '9+' : unreadReminders}
                  </Text>
                </View>
              ) : null}
            </View>
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#FFFFFF',
    borderTopColor: '#E5E7EB',
    borderTopWidth: 1,
    height: Platform.OS === 'ios' ? 88 : 68,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 28 : 10,
    elevation: 0,
    shadowOpacity: 0,
  },
  tabBarLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  recordLabel: {
    color: colors.text,
    fontWeight: '700',
  },
  recordIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 6,
  },
  recordIconWrapActive: {
    backgroundColor: '#000000',
    transform: [{ scale: 1.04 }],
  },
  tabIconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockDot: {
    position: 'absolute',
    top: -3,
    right: -7,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  unreadBadge: {
    position: 'absolute',
    top: -5,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: '#D92D20',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  unreadBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
});
