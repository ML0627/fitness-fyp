// Modal popup shown after account creation when a user hasn't filled in their fitness profile yet.
// Saves directly to Firestore via authServices.saveFitnessProfile.
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FitnessProfileUpdate, saveFitnessProfile } from '../../../services/authServices';
import { Account, ActivityLevel, FitnessGoal, Gender, toProfileGender } from '../../entity/Account';
import { colors } from '../../theme/colors';
import PrimaryButton from './PrimaryButton';

interface ProfileSetupModalProps {
  visible: boolean;
  user?: Account;
  onSaved: (profile: FitnessProfileUpdate) => void;
  onSkip: () => void;
}

const GENDER_OPTIONS: { label: string; value: Gender }[] = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Other', value: 'other' },
  { label: 'Prefer not to say', value: 'prefer_not_to_say' },
];

const GOAL_OPTIONS: { label: string; value: FitnessGoal }[] = [
  { label: 'Lose Weight', value: 'weight_loss' },
  { label: 'Build Muscle', value: 'build_muscle' },
  { label: 'Stay Fit', value: 'stay_fit' },
  { label: 'Improve Endurance', value: 'improve_endurance' },
  { label: 'Strength Training', value: 'increase_strength' },
];

const ACTIVITY_OPTIONS: { label: string; value: ActivityLevel }[] = [
  { label: 'Sedentary', value: 'sedentary' },
  { label: 'Lightly Active', value: 'lightly_active' },
  { label: 'Moderately Active', value: 'moderately_active' },
  { label: 'Very Active', value: 'very_active' },
];

export default function ProfileSetupModal({
  visible,
  user,
  onSaved,
  onSkip,
}: ProfileSetupModalProps) {
  const [gender, setGender] = useState<Gender | undefined>(toProfileGender(user?.gender));
  const [age, setAge] = useState(user?.age ? String(user.age) : '');
  const [height, setHeight] = useState(user?.height ? String(user.height) : '');
  const [weight, setWeight] = useState(user?.weight ? String(user.weight) : '');
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal | undefined>(user?.fitnessGoal);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel | undefined>(user?.activityLevel);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setGender(toProfileGender(user?.gender));
      setAge(user?.age ? String(user.age) : '');
      setHeight(user?.height ? String(user.height) : '');
      setWeight(user?.weight ? String(user.weight) : '');
      setFitnessGoal(user?.fitnessGoal);
      setActivityLevel(user?.activityLevel);
      setError('');
    }
  }, [visible, user]);

  async function handleSave() {
    if (saving) return;

    if (!gender) {
      setError('Please select your gender.');
      return;
    }

    const ageNum = Number(age.trim());
    if (!age.trim() || isNaN(ageNum) || ageNum < 13 || ageNum > 100) {
      setError('Enter a valid age between 13 and 100.');
      return;
    }

    const heightNum = Number(height.trim());
    if (!height.trim() || isNaN(heightNum) || heightNum < 80 || heightNum > 260) {
      setError('Enter a valid height between 80 and 260 cm.');
      return;
    }

    const weightNum = Number(weight.trim());
    if (!weight.trim() || isNaN(weightNum) || weightNum < 25 || weightNum > 350) {
      setError('Enter a valid weight between 25 and 350 kg.');
      return;
    }

    if (!fitnessGoal) {
      setError('Please select a fitness goal.');
      return;
    }

    if (!activityLevel) {
      setError('Please select your activity level.');
      return;
    }

    setError('');
    setSaving(true);
    const payload: FitnessProfileUpdate = {
      gender,
      age: ageNum,
      height: heightNum,
      weight: weightNum,
      fitnessGoal,
      activityLevel,
    };

    try {
      await saveFitnessProfile(payload);
      onSaved(payload);
    } catch {
      setError('Could not save your profile right now. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onSkip}
    >
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.header}>
            <View style={styles.headerTextWrap}>
              <Text style={styles.title}>Complete Your Profile</Text>
              <Text style={styles.subtitle}>
                Enter your details to personalize your fitness plan and BMI.
              </Text>
            </View>
            <Pressable onPress={onSkip} hitSlop={10} accessibilityLabel="Skip profile setup">
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Gender */}
            <Text style={styles.label}>Gender</Text>
            <View style={styles.chipWrap}>
              {GENDER_OPTIONS.map((opt) => {
                const selected = gender === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setGender(opt.value)}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Body metrics */}
            <View style={styles.metricsRow}>
              <View style={styles.metricInputWrap}>
                <Text style={styles.label}>Age</Text>
                <TextInput
                  style={styles.input}
                  value={age}
                  onChangeText={setAge}
                  placeholder="e.g. 22"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.metricInputWrap}>
                <Text style={styles.label}>Height (cm)</Text>
                <TextInput
                  style={styles.input}
                  value={height}
                  onChangeText={setHeight}
                  placeholder="e.g. 172"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.metricInputWrap}>
                <Text style={styles.label}>Weight (kg)</Text>
                <TextInput
                  style={styles.input}
                  value={weight}
                  onChangeText={setWeight}
                  placeholder="e.g. 68"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numeric"
                />
              </View>
            </View>

            {/* Fitness Goal */}
            <Text style={styles.label}>Primary Fitness Goal</Text>
            <View style={styles.chipWrap}>
              {GOAL_OPTIONS.map((opt) => {
                const selected = fitnessGoal === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setFitnessGoal(opt.value)}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Activity Level */}
            <Text style={styles.label}>Activity Level</Text>
            <View style={styles.chipWrap}>
              {ACTIVITY_OPTIONS.map((opt) => {
                const selected = activityLevel === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setActivityLevel(opt.value)}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}
          </ScrollView>

          <View style={styles.footer}>
            <PrimaryButton
              label={saving ? 'Saving...' : 'Save Profile'}
              onPress={handleSave}
              disabled={saving}
            />
            <Pressable style={styles.skipBtn} onPress={onSkip} disabled={saving}>
              <Text style={styles.skipText}>Skip for now</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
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
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 4,
  },
  scrollContent: {
    padding: 20,
    gap: 14,
    paddingBottom: 32,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 6,
  },
  metricInputWrap: {
    flex: 1,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: 10,
    padding: 12,
    marginTop: 4,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 10,
  },
  skipBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },
});
