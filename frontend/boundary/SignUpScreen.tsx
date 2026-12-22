// # Actor: Guest (US #48 Register an Account with PDPA Consent)
// Boundary Screen for Use Case #48: Create Account (Guest User)
// Opened from: WelcomeScreen.tsx ("Create Account") or LoginScreen.tsx
// Controller used: CreateAccountController.ts (creates Account entity in entity/Account.ts)
// Modal used: components/PDPAConsentModal.tsx
// Navigates to: Home (MainTabNavigator) on success, WelcomeScreen on PDPA decline
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CreateAccountController,
  CreateAccountErrors,
  CreateAccountFormData,
} from '../control/CreateAccountController';
import { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import AuthTextInput from './components/AuthTextInput';
import PDPAConsentModal from './components/PDPAConsentModal';
import PrimaryButton from './components/PrimaryButton';

type Props = NativeStackScreenProps<AuthStackParamList, 'SignUp'>;

const createAccountController = new CreateAccountController();

export default function SignUpScreen(props: Props) {
  const navigation = props.navigation;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pdpaAccepted, setPdpaAccepted] = useState(false);

  const [errors, setErrors] = useState<CreateAccountErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [showPdpaModal, setShowPdpaModal] = useState(false);

  // Step 1: Validate username, email, password, confirmPassword via CreateAccountController
  // Step 2: If valid and PDPA not accepted yet, open PDPAConsentModal
  // Step 3: After user accepts PDPA, create the Firebase account + profile and navigate to Home
  async function handleSubmit(acceptedFromModal?: boolean) {
    if (submitting) return;

    let hasAcceptedPdpa = pdpaAccepted;
    if (acceptedFromModal === true) {
      hasAcceptedPdpa = true;
    }

    const formData: CreateAccountFormData = {
      name: name,
      email: email,
      password: password,
      confirmPassword: confirmPassword,
      pdpaAccepted: true,
    };

    // Check input fields first so invalid fields show errors before the PDPA modal appears
    const checkResult = createAccountController.createAccount(formData);
    if (checkResult.ok === false) {
      setErrors(checkResult.errors);
      return;
    }

    setErrors({});

    // Ask for PDPA consent before finishing sign up
    if (hasAcceptedPdpa === false) {
      setShowPdpaModal(true);
      return;
    }

    setSubmitting(true);
    try {
      // Validates again, then creates the Firebase Auth user and saves users/{uid} in Firestore
      const result = await createAccountController.register(formData);

      if (result.ok === false) {
        setErrors(result.errors);
        return;
      }

      // Sign up succeeded -> go to Home tabs with the new User and prompt first-time profile setup
      navigation.reset({
        index: 0,
        routes: [
          {
            name: 'Home',
            params: { user: result.user, isGuest: false, showProfileSetup: true },
          },
        ],
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            hitSlop={10}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>

          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>
            Join ClubFit and start training with your club today.
          </Text>

          <View style={styles.form}>
            <AuthTextInput
              label="Username"
              placeholder="e.g. john_doe"
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              error={errors.name}
              autoCapitalize="none"
            />

            <AuthTextInput
              label="Email"
              placeholder="you@example.com"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              error={errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <AuthTextInput
              label="Password"
              placeholder="Create a strong password"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
              }}
              error={errors.password}
              secureTextEntry
            />

            <AuthTextInput
              label="Confirm Password"
              placeholder="Repeat your password"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (errors.confirmPassword) {
                  setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                }
              }}
              error={errors.confirmPassword}
              secureTextEntry
            />
          </View>

          <Text style={styles.termsText}>
            By continuing, you agree to ClubFit's Terms of Service and Privacy Policy.
          </Text>

          {/* General error (network problem, unexpected Firebase error...) */}
          {errors.general ? (
            <View style={styles.generalErrorBox}>
              <Text style={styles.generalErrorText}>{errors.general}</Text>
            </View>
          ) : null}

          <PrimaryButton
            label={submitting ? 'Creating account...' : 'Continue'}
            onPress={() => handleSubmit()}
            disabled={submitting}
          />

          <View style={styles.loginRow}>
            <Text style={styles.loginPrompt}>Already have an account? </Text>
            <Pressable onPress={() => navigation.navigate('Login')}>
              <Text style={styles.loginLink}>Log In</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* PDPA Consent popup shown after SignUp fields are valid */}
      <PDPAConsentModal
        visible={showPdpaModal}
        onAccept={() => {
          setShowPdpaModal(false);
          setPdpaAccepted(true);
          handleSubmit(true);
        }}
        onDecline={() => {
          // Declining PDPA cancels registration and goes back to WelcomeScreen
          setShowPdpaModal(false);
          setPdpaAccepted(false);
          navigation.reset({
            index: 0,
            routes: [{ name: 'Welcome' }],
          });
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textMuted,
    marginBottom: 24,
  },
  form: {
    gap: 16,
    marginBottom: 16,
  },
  termsText: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
    marginBottom: 16,
  },
  generalErrorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  generalErrorText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  loginPrompt: {
    fontSize: 14,
    color: colors.textMuted,
  },
  loginLink: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
});