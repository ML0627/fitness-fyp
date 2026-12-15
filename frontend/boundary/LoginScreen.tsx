import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AdminLoginController } from '../control/AdminLoginController';
import { LoginController, LoginErrors } from '../control/LoginController';
import { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import AuthTextInput from './components/AuthTextInput';
import PrimaryButton from './components/PrimaryButton';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

const loginController = new LoginController();
const adminLoginController = new AdminLoginController();

export default function LoginScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

// Login: admin accounts (profile.isAdmin) go to the Admin Dashboard, everyone else
// falls through to the normal user login below. Credentials are checked by Flask.----------------------------------
const handleSubmit = async () => {
  setSubmitting(true);

  try {
    // TODO: re-enable when Flask backend is running
    // const admin = await adminLoginController.loginAdmin(email, password);
    //
    // if (admin.ok) {
    //   setErrors({});
    //   navigation.replace('AdminDashBoard', { account: admin.account });
    //   return;
    // }
    //
    // if (admin.reason === 'suspended') {
    //   setErrors({ general: 'This account has been suspended.' });
    //   return;
    // }

    // Not an admin (or wrong admin credentials): existing normal user login
    const result = await loginController.login(email, password);

    if (!result.ok) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    navigation.replace('Home', { user: result.user });
  } finally {
    setSubmitting(false);
  }
};
//-------------------------------------------------------------------------------------------------------

/*original handle submit-----------------------------------------------------------------------------------
  const handleSubmit = () => {
    setSubmitting(true);
    try {
      const result = loginController.login(email, password);
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }

      setErrors({});
      // Directs to Home page on successful login
      navigation.replace('Home', { user: result.user });
    } finally {
      setSubmitting(false);
    }
  };
*///---------------------------------------------------------------------------------------------


  const handleGoogleSignIn = async () => {
    setGoogleSubmitting(true);
    try {
      const result = await loginController.loginWithGoogle();
      if (!result.ok) {
        Alert.alert('Google Sign-In Error', result.errors.general || 'Authentication failed.');
        return;
      }

      // Directs to Home page on successful Google login
      navigation.replace('Home', { user: result.user });
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleForgotPassword = () => {
    Alert.alert(
      'Reset Password',
      email
        ? `A password recovery link has been sent to ${email}.`
        : 'Please enter your email above to receive a password reset link.',
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {/* Back Button */}
          <Pressable onPress={() => navigation.navigate('Welcome')} hitSlop={8} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color={colors.primary} />
            <Text style={styles.back}>Back</Text>
          </Pressable>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>
              Log in with your email or Google account to track your workouts.
            </Text>
          </View>

          {/* Google / Gmail Sign In Button */}
          <Pressable
            style={({ pressed }) => [
              styles.googleBtn,
              pressed && styles.googleBtnPressed,
              googleSubmitting && styles.googleBtnDisabled,
            ]}
            onPress={handleGoogleSignIn}
            disabled={googleSubmitting || submitting}
          >
            {googleSubmitting ? (
              <ActivityIndicator color={colors.text} size="small" />
            ) : (
              <>
                <View style={styles.googleIconContainer}>
                  <Ionicons name="logo-google" size={20} color="#EA4335" />
                </View>
                <Text style={styles.googleBtnText}>Sign in with Google</Text>
              </>
            )}
          </Pressable>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR LOG IN WITH EMAIL</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Form */}
          <View style={styles.form}>
            <AuthTextInput
              label="Email"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                if (errors.email) {
                  setErrors((current) => ({ ...current, email: undefined }));
                }
              }}
              error={errors.email}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              placeholder="you@email.com"
              textContentType="emailAddress"
            />

            <AuthTextInput
              label="Password"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                if (errors.password) {
                  setErrors((current) => ({ ...current, password: undefined }));
                }
              }}
              error={errors.password}
              isPassword
              autoCapitalize="none"
              autoComplete="password"
              placeholder="Enter your password (min 8 chars)"
              textContentType="password"
            />

            <Pressable onPress={handleForgotPassword} style={styles.forgotBtn}>
              <Text style={styles.forgotText}>Forgot password?</Text>
            </Pressable>
          </View>

          {/* Submit Button */}
          <PrimaryButton
            label={submitting ? 'Logging in...' : 'Log In'}
            onPress={handleSubmit}
            disabled={submitting || googleSubmitting}
            style={styles.submit}
          />

          {/* Sign Up Navigation */}
          <Pressable onPress={() => navigation.navigate('SignUp')} style={styles.switchRow}>
            <Text style={styles.switchText}>
              Don't have an account? <Text style={styles.switchLink}>Create Account</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
    gap: 18,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  back: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary,
  },
  header: {
    gap: 8,
    marginTop: 4,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
  },
  googleBtn: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    gap: 12,
    marginTop: 8,
  },
  googleBtnPressed: {
    backgroundColor: colors.background,
    borderColor: colors.textMuted,
  },
  googleBtnDisabled: {
    opacity: 0.6,
  },
  googleIconContainer: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
  form: {
    gap: 14,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    paddingVertical: 4,
  },
  forgotText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
  },
  submit: {
    marginTop: 6,
  },
  switchRow: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  switchText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  switchLink: {
    color: colors.primary,
    fontWeight: '700',
  },
});