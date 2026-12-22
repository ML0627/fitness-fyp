// # Actor: Registered User / System Admin (US #20 Log In — routes by Account.role)
// Boundary Screen for Use Case #20: Log In (Registered User)
// Opened from: WelcomeScreen.tsx ("Sign In") or SignUpScreen.tsx ("Log In")
// Controller used: LoginController.ts (returns Account entity)
// Navigates to: Home (MainTabNavigator) on success, SignUpScreen on "Sign Up"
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
import { authErrorMessage, resetPassword } from '../../services/authServices';
import { LoginController, LoginErrors } from '../control/LoginController';
import { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import AuthTextInput from './components/AuthTextInput';
import PrimaryButton from './components/PrimaryButton';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

const loginController = new LoginController();

export default function LoginScreen(props: Props) {
  const navigation = props.navigation;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  // Login button handler (calls LoginController.login -> Firebase Auth)
  async function handleSubmit() {
    setSubmitting(true);

    try {
      const result = await loginController.login(email, password);

      if (result.ok === false) {
        setErrors(result.errors);
        return;
      }

      setErrors({});

      // Admin accounts go to the admin dashboard, everyone else to Home
      if (result.isAdmin) {
        navigation.reset({
          index: 0,
          routes: [{ name: 'AdminDashBoard' }],
        });
      } else {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Home', params: { user: result.user, isGuest: false } }],
        });
      }
    } finally {
      setSubmitting(false);
    }
  }

  // Google Sign-In button handler (calls LoginController.loginWithGoogle)
  async function handleGoogleSignIn() {
    setGoogleSubmitting(true);
    try {
      const result = await loginController.loginWithGoogle();
      if (result.ok === false) {
        Alert.alert('Google Sign-In Error', result.errors.general || 'Authentication failed.');
        return;
      }

      navigation.reset({
        index: 0,
        routes: [{ name: 'Home', params: { user: result.user, isGuest: false } }],
      });
    } finally {
      setGoogleSubmitting(false);
    }
  }

  // Forgot Password link handler (sends a real Firebase reset email)
  async function handleForgotPassword() {
    const trimmedEmail = email.trim();

    if (trimmedEmail === '') {
      Alert.alert('Reset Password', 'Please enter your email above to receive a password reset link.');
      return;
    }

    try {
      await resetPassword(trimmedEmail);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/invalid-email' || code === 'auth/network-request-failed') {
        Alert.alert('Reset Password', authErrorMessage(err));
        return;
      }
      // Any other error: stay silent so we don't reveal whether the email has an account
    }

    Alert.alert(
      'Reset Password',
      'If an account exists for ' + trimmedEmail + ', a password reset link has been sent.',
    );
  }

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
          <Pressable
            onPress={() =>
              navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Welcome')
            }
            hitSlop={8}
            style={styles.backBtn}
          >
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
                if (errors.email || errors.general) {
                  setErrors((current) => ({ ...current, email: undefined, general: undefined }));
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
                if (errors.password || errors.general) {
                  setErrors((current) => ({ ...current, password: undefined, general: undefined }));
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

          {/* General error (wrong password, suspended account, network...) */}
          {errors.general ? (
            <View style={styles.generalErrorBox}>
              <Text style={styles.generalErrorText}>{errors.general}</Text>
            </View>
          ) : null}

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
  generalErrorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  generalErrorText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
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