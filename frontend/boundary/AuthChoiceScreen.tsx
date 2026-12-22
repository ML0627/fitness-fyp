// # Actor: Guest / Registered User (Auth Entry Screen)
// Boundary Screen: Sign Up or Login choice screen
// Navigates to: SignUpScreen.tsx or LoginScreen.tsx
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PrimaryButton from './components/PrimaryButton';
import { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<AuthStackParamList, 'AuthChoice'>;

export default function AuthChoiceScreen(props: Props) {
  const navigation = props.navigation;

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.content}>
        <Text style={styles.title}>Sign Up or Login</Text>
        <Text style={styles.subtitle}>
          Choose how you want to continue with ClubFit.
        </Text>

        <View style={styles.actions}>
          <PrimaryButton
            label="Sign Up"
            onPress={() => navigation.navigate('SignUp')}
          />
          <PrimaryButton
            label="Login"
            variant="outline"
            onPress={() => navigation.navigate('Login')}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 24,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textMuted,
    marginBottom: 28,
  },
  actions: {
    gap: 12,
  },
});
