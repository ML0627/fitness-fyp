import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '../boundary/LoginScreen';
import SignUpScreen from '../boundary/SignUpScreen';
import WelcomeScreen from '../boundary/WelcomeScreen';
import MainTabNavigator from './MainTabNavigator';
import { AuthStackParamList } from './types';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export default function AuthNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Welcome"
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: '#F3F6F4' },
      }}
    >
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
      <Stack.Screen name="Home" component={MainTabNavigator} />
    </Stack.Navigator>
  );
}
