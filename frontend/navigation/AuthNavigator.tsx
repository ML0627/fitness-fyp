import { createNativeStackNavigator } from '@react-navigation/native-stack';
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
import MainTabNavigator from './MainTabNavigator';
import { AuthStackParamList } from './types';
import {AdminStackParamList} from './types';
import AdminNavigator from './AdminNavigator';


const Stack = createNativeStackNavigator<AuthStackParamList>();

export default function AuthNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Welcome"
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
      <Stack.Screen name="Home" component={MainTabNavigator} />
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
