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
import { ActivityLevel, FitnessGoal, Gender } from '../entity/User';
import { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import AuthTextInput from './components/AuthTextInput';
import PDPAConsentModal from './components/PDPAConsentModal';
import PrimaryButton from './components/PrimaryButton';

type Props = NativeStackScreenProps<AuthStackParamList, 'SignUp'>;

const createAccountController = new CreateAccountController();

const GENDER_OPTIONS: { label: string; value: Gender }[] = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Other', value: 'other' },
  { label: 'Prefer not to say', value: 'prefer_not_to_say' },
];

const GOAL_OPTIONS: { label: string; value: FitnessGoal; icon: keyof typeof Ionicons.glyphMap }[] = [
  { label: 'Lose Weight', value: 'weight_loss', icon: 'flame-outline' },
  { label: 'Build Muscle', value: 'build_muscle', icon: 'barbell-outline' },
  { label: 'Stay Fit & Healthy', value: 'stay_fit', icon: 'heart-outline' },
  { label: 'Improve Endurance', value: 'improve_endurance', icon: 'bicycle-outline' },
  { label: 'Strength Training', value: 'increase_strength', icon: 'flash-outline' },
];

const ACTIVITY_OPTIONS: { label: string; value: ActivityLevel; desc: string }[] = [
  { label: 'Sedentary', value: 'sedentary', desc: 'Little to no exercise' },
  { label: 'Lightly Active', value: 'lightly_active', desc: '1–2 workouts / week' },
  { label: 'Moderately Active', value: 'moderately_active', desc: '3–5 workouts / week' },
  { label: 'Very Active', value: 'very_active', desc: '6+ workouts / week' },
];

export default function SignUpScreen({ navigation }: Props) {
  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [gender, setGender] = useState<Gender | undefined>('male');
  const [age, setAge] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>('build_muscle');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderately_active');
  const [pdpaAccepted, setPdpaAccepted] = useState(false);

  // UI state
  const [errors, setErrors] = useState<CreateAccountErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [showPdpaModal, setShowPdpaModal] = useState(false);

  const handleSubmit = (overridePdpa?: boolean) => {
    const isConsentGiven = overridePdpa !== undefined ? overridePdpa : pdpaAccepted;

    // If PDPA consent has not yet been accepted, prompt the PDPA pop-up modal
    if (!isConsentGiven) {
      setShowPdpaModal(true);
      return;
    }

    setSubmitting(true);
    try {
      const formData: CreateAccountFormData = {
        name,
        email,
        password,
        confirmPassword,
        gender,
        age,
        height,
        weight,
        fitnessGoal,
        activityLevel,
        pdpaAccepted: isConsentGiven,
      };

      const result = createAccountController.createAccount(formData);
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }

      setErrors({});
      // Directly navigates to the Home page after successful registration
      navigation.replace('Home', { user: result.user });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePdpaModalAccept = () => {
    setPdpaAccepted(true);
    setShowPdpaModal(false);
    if (errors.pdpaConsent) {
      setErrors((prev) => ({ ...prev, pdpaConsent: undefined }));
    }
    // Automatically submit once consented
    handleSubmit(true);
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
          showsVerticalScrollIndicator={false}
        >
          {/* Back Button */}
          <Pressable onPress={() => navigation.navigate('Welcome')} hitSlop={8} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color={colors.primary} />
            <Text style={styles.back}>Back</Text>
          </Pressable>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Create account</Text>
            <Text style={styles.subtitle}>
              Fill in your details and fitness metrics to personalize your workout plan.
            </Text>
          </View>

          {/* SECTION 1: Account Credentials */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="person-circle-outline" size={20} color={colors.primary} />
              <Text style={styles.sectionTitle}>Account Credentials</Text>
            </View>

            <AuthTextInput
              label="Full Name"
              value={name}
              onChangeText={(value) => {
                setName(value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              error={errors.name}
              autoCapitalize="words"
              autoComplete="name"
              placeholder="e.g. Alex Tan"
              textContentType="name"
            />

            <AuthTextInput
              label="Email Address"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              error={errors.email}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              placeholder="alex.tan@gmail.com"
              textContentType="emailAddress"
            />

            <AuthTextInput
              label="Password"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
              }}
              error={errors.password}
              isPassword
              autoCapitalize="none"
              autoComplete="password-new"
              placeholder="At least 8 characters"
              textContentType="newPassword"
            />

            <AuthTextInput
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={(value) => {
                setConfirmPassword(value);
                if (errors.confirmPassword) {
                  setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                }
              }}
              error={errors.confirmPassword}
              isPassword
              autoCapitalize="none"
              autoComplete="password-new"
              placeholder="Re-enter your password"
              textContentType="newPassword"
            />
          </View>

          {/* SECTION 2: Body & Health Metrics */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="fitness-outline" size={20} color={colors.primary} />
              <Text style={styles.sectionTitle}>Fitness Metrics</Text>
            </View>

            {/* Gender selection */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Gender</Text>
              <View style={styles.chipRow}>
                {GENDER_OPTIONS.map((opt) => (
                  <Pressable
                    key={opt.value}
                    style={[styles.chip, gender === opt.value && styles.chipActive]}
                    onPress={() => setGender(opt.value)}
                  >
                    <Text style={[styles.chipText, gender === opt.value && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {errors.gender ? <Text style={styles.errorText}>{errors.gender}</Text> : null}
            </View>

            {/* Age, Height, Weight row */}
            <View style={styles.metricsRow}>
              <View style={styles.metricInputWrapper}>
                <AuthTextInput
                  label="Age"
                  value={age}
                  onChangeText={(val) => {
                    setAge(val);
                    if (errors.age) setErrors((prev) => ({ ...prev, age: undefined }));
                  }}
                  error={errors.age}
                  keyboardType="numeric"
                  placeholder="24"
                />
              </View>

              <View style={styles.metricInputWrapper}>
                <AuthTextInput
                  label="Height (cm)"
                  value={height}
                  onChangeText={(val) => {
                    setHeight(val);
                    if (errors.height) setErrors((prev) => ({ ...prev, height: undefined }));
                  }}
                  error={errors.height}
                  keyboardType="numeric"
                  placeholder="175"
                />
              </View>

              <View style={styles.metricInputWrapper}>
                <AuthTextInput
                  label="Weight (kg)"
                  value={weight}
                  onChangeText={(val) => {
                    setWeight(val);
                    if (errors.weight) setErrors((prev) => ({ ...prev, weight: undefined }));
                  }}
                  error={errors.weight}
                  keyboardType="numeric"
                  placeholder="70"
                />
              </View>
            </View>
          </View>

          {/* SECTION 3: Fitness Goal & Activity */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="trophy-outline" size={20} color={colors.primary} />
              <Text style={styles.sectionTitle}>Goals & Lifestyle</Text>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Primary Goal</Text>
              <View style={styles.goalsGrid}>
                {GOAL_OPTIONS.map((opt) => {
                  const isSelected = fitnessGoal === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      style={[styles.goalCard, isSelected && styles.goalCardActive]}
                      onPress={() => setFitnessGoal(opt.value)}
                    >
                      <Ionicons
                        name={opt.icon}
                        size={20}
                        color={isSelected ? colors.primary : colors.textMuted}
                      />
                      <Text style={[styles.goalText, isSelected && styles.goalTextActive]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Activity Level</Text>
              <View style={styles.activityList}>
                {ACTIVITY_OPTIONS.map((opt) => {
                  const isSelected = activityLevel === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      style={[styles.activityCard, isSelected && styles.activityCardActive]}
                      onPress={() => setActivityLevel(opt.value)}
                    >
                      <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                        {isSelected ? <View style={styles.radioInner} /> : null}
                      </View>
                      <View style={styles.activityInfo}>
                        <Text style={[styles.activityLabel, isSelected && styles.activityLabelActive]}>
                          {opt.label}
                        </Text>
                        <Text style={styles.activityDesc}>{opt.desc}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          {/* SECTION 4: PDPA Consent Section */}
          <View style={[styles.sectionCard, styles.pdpaSectionCard]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
              <Text style={styles.sectionTitle}>PDPA Consent & Privacy Notice</Text>
            </View>

            <Text style={styles.pdpaIntro}>
              ClubFit complies with the Personal Data Protection Act (PDPA). Your fitness and biometric data is stored securely and used solely to formulate customized workout metrics.
            </Text>

            <Pressable
              style={styles.pdpaViewTermsBtn}
              onPress={() => setShowPdpaModal(true)}
            >
              <Ionicons name="document-text-outline" size={16} color={colors.primary} />
              <Text style={styles.pdpaViewTermsText}>Read Full PDPA Consent Notice (Pop-up)</Text>
            </Pressable>

            {/* Checkbox agreement */}
            <Pressable
              style={styles.pdpaCheckboxRow}
              onPress={() => {
                setPdpaAccepted((prev) => !prev);
                if (errors.pdpaConsent) {
                  setErrors((prev) => ({ ...prev, pdpaConsent: undefined }));
                }
              }}
            >
              <View style={[styles.checkbox, pdpaAccepted && styles.checkboxActive]}>
                {pdpaAccepted ? (
                  <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                ) : null}
              </View>
              <Text style={styles.pdpaCheckboxLabel}>
                I consent to the collection, use, and disclosure of my personal and health data in accordance with the PDPA Consent Notice.
              </Text>
            </Pressable>

            {errors.pdpaConsent ? (
              <Text style={styles.errorText}>{errors.pdpaConsent}</Text>
            ) : null}
          </View>

          {/* Submit Button */}
          <PrimaryButton
            label={submitting ? 'Creating Profile...' : 'Agree & Create Account'}
            onPress={() => handleSubmit()}
            disabled={submitting}
            style={styles.submit}
          />

          {/* Link to Login */}
          <Pressable onPress={() => navigation.navigate('Login')} style={styles.switchRow}>
            <Text style={styles.switchText}>
              Already have an account? <Text style={styles.switchLink}>Log In</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* PDPA Pop-up Modal */}
      <PDPAConsentModal
        visible={showPdpaModal}
        onAccept={handlePdpaModalAccept}
        onDecline={() => setShowPdpaModal(false)}
      />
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
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 16,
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
    gap: 6,
    marginBottom: 4,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
  },
  pdpaSectionCard: {
    backgroundColor: '#F7FAF8',
    borderColor: '#C6DDD1',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '500',
  },
  chipTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricInputWrapper: {
    flex: 1,
  },
  goalsGrid: {
    gap: 8,
  },
  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  goalCardActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  goalText: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
  },
  goalTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  activityList: {
    gap: 8,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  activityCardActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: colors.primary,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  activityInfo: {
    flex: 1,
  },
  activityLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  activityLabelActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  activityDesc: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
  },
  pdpaIntro: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  pdpaViewTermsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  pdpaViewTermsText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  pdpaCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingTop: 4,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    backgroundColor: colors.surface,
  },
  checkboxActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pdpaCheckboxLabel: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: colors.text,
    fontWeight: '500',
  },
  errorText: {
    fontSize: 12,
    color: colors.danger,
    marginTop: 2,
  },
  submit: {
    marginTop: 8,
  },
  switchRow: {
    alignItems: 'center',
    paddingVertical: 12,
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
