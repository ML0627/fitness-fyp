import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Platform, StyleSheet, View } from 'react-native';
import ActivityScreen from '../boundary/ActivityScreen';
import ClubScreen from '../boundary/ClubScreen';
import HomeScreen from '../boundary/HomeScreen';
import RecordScreen from '../boundary/RecordScreen';
import ScheduleScreen from '../boundary/ScheduleScreen';
import { colors } from '../theme/colors';
import { AuthStackParamList, MainTabParamList } from './types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Home'>;

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabNavigator({ route }: Props) {
  const user = route?.params?.user;

  return (
    <Tab.Navigator
      initialRouteName="Home"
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
        initialParams={{ user }}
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
        options={{
          tabBarLabel: 'Schedule',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'calendar' : 'calendar-outline'}
              size={21}
              color={color}
            />
          ),
        }}
      />

      <Tab.Screen
        name="Activity"
        component={ActivityScreen}
        options={{
          tabBarLabel: 'Activity',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'stats-chart' : 'stats-chart-outline'}
              size={21}
              color={color}
            />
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
});
