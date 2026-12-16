import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AdminStackParamList, AuthStackParamList } from './types';

import AdminDashBoardScreen from '../boundary/AdminDashBoardScreen';
import AdminCreateAccountScreen from '../boundary/AdminCreateAccountScreen';
import AdminCreateProfileScreen from '../boundary/AdminCreateProfileScreen';
import AdminSearchAccountScreen from '../boundary/AdminSearchAccountScreen';
import AdminSearchProfileScreen from '../boundary/AdminSearchProfileScreen';
import AdminSearchClubScreen from '../boundary/AdminSearchClubScreen';
import AdminViewAccountScreen from '../boundary/AdminViewAccountScreen';
import AdminViewProfileScreen from '../boundary/AdminViewProfileScreen';
import AdminViewClubScreen from '../boundary/AdminViewClubScreen';
import AdminUpdateAccountScreen from '../boundary/AdminUpdateAccountScreen';
import AdminUpdateProfileScreen from '../boundary/AdminUpdateProfileScreen';
import AdminClubMembersScreen from '../boundary/AdminClubMembersScreen';

const Stack = createNativeStackNavigator<AdminStackParamList>();


type Props = NativeStackScreenProps<AuthStackParamList, 'AdminDashBoard'>;

export default function AdminNavigator({ route }: Props) {
  const account = route.params?.account;

  return (
    <Stack.Navigator
      initialRouteName="AdminDashBoard"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: '#F3F6F4' },
      }}
    >
      <Stack.Screen
        name="AdminDashBoard"
        component={AdminDashBoardScreen}
        initialParams={{ account }}
      />
      <Stack.Screen name="AdminCreateAccount" component={AdminCreateAccountScreen} />
      <Stack.Screen name="AdminCreateProfile" component={AdminCreateProfileScreen} />
      <Stack.Screen name="AdminSearchAccount" component={AdminSearchAccountScreen} />
      <Stack.Screen name="AdminSearchProfile" component={AdminSearchProfileScreen} />
      <Stack.Screen name="AdminSearchClub" component={AdminSearchClubScreen} />
      <Stack.Screen name="AdminViewAccount" component={AdminViewAccountScreen} />
      <Stack.Screen name="AdminViewProfile" component={AdminViewProfileScreen} />
      <Stack.Screen name="AdminViewClub" component={AdminViewClubScreen} />
      <Stack.Screen name="AdminUpdateAccount" component={AdminUpdateAccountScreen} />
      <Stack.Screen name="AdminUpdateProfile" component={AdminUpdateProfileScreen} />
      <Stack.Screen name="AdminClubMembers" component={AdminClubMembersScreen} />
    </Stack.Navigator>
  );
}