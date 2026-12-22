// # Actor: System Admin (Update User Account)
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { UpdateAccountController } from '../control/UpdateAccountController';
import { toAccountGender, type Account } from '../entity/Account';
import { useProfileOptions } from '../hooks/useProfileOptions';

interface AdminUpdateAccountScreenProps {
  navigation?: any;
  route?: {
    params?: {
      account?: Account; // passed from the View Account screen
    };
  };
}

type GenderValue = 'M' | 'F' | 'O';

const GENDER_OPTIONS: { label: string; value: GenderValue }[] = [
  { label: 'M', value: 'M' },
  { label: 'F', value: 'F' },
  { label: 'O', value: 'O' },
];

const updateAccountController = new UpdateAccountController();

// Zero-pads a number to 2 digits for the DD / MM boxes
const pad2 = (n: number) => String(n).padStart(2, '0');

export default function AdminUpdateAccountScreen({
  navigation,
  route,
}: AdminUpdateAccountScreenProps) {
  const existing = route?.params?.account;
  const existingDob = existing?.dob ? new Date(existing.dob) : null;

  // Boundary form state, pre-filled with the account being updated
  const [username, setUsername] = useState(existing?.username ?? '');
  const [email, setEmail] = useState(existing?.email ?? '');
  const [dd, setDd] = useState(existingDob ? pad2(existingDob.getDate()) : '');
  const [mm, setMm] = useState(
    existingDob ? pad2(existingDob.getMonth() + 1) : '',
  );
  const [yyyy, setYyyy] = useState(
    existingDob ? String(existingDob.getFullYear()) : '',
  );
  const [gender, setGender] = useState<GenderValue>(
    existing?.gender ? toAccountGender(existing.gender) : 'M',
  );
  const [genderOpen, setGenderOpen] = useState(false);
  const [height, setHeight] = useState(
    existing?.height !== undefined ? String(existing.height) : '',
  );
  const [weight, setWeight] = useState(
    existing?.weight !== undefined ? String(existing.weight) : '',
  );
  const { options: profileOptions, error: profilesError } = useProfileOptions();
  const [profileId, setProfileId] = useState<string>(existing?.profileId ?? '');

  // Pick the first profile if none is selected yet
  useEffect(() => {
    if (!profileId && profileOptions.length > 0) {
      setProfileId(profileOptions[0].id);
    }
  }, [profileId, profileOptions]);
  const [profileOpen, setProfileOpen] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedProfileLabel =
    profileOptions.find((p) => p.id === profileId)?.label ??
    (profileId || 'Select profile');

  const handleBack = () => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else if (navigation?.navigate) {
      navigation.navigate('AdminDashboard');
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out of the Admin Dashboard?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: () => {
            if (navigation?.reset) {
              navigation.reset({
                index: 0,
                routes: [{ name: 'Welcome' }],
              });
            } else if (navigation?.navigate) {
              navigation.navigate('Welcome');
            }
          },
        },
      ],
    );
  };

  const submitUpdatedDetails = async () => {
    setErrorMessage(null);

    if (!existing?.accountId) {
      setErrorMessage('No account selected to update.');
      return;
    }

    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();
    const dayNum = Number(dd);
    const monthNum = Number(mm);
    const yearNum = Number(yyyy);
    const heightNum = Number(height);
    const weightNum = Number(weight);

    const dob = new Date(yearNum, monthNum - 1, dayNum);

    // Format check, plus a real-calendar check so 31/02/2000 is rejected
    // instead of silently rolling over to 02/03/2000
    const isValidDate =
      /^\d{1,2}$/.test(dd.trim()) &&
      /^\d{1,2}$/.test(mm.trim()) &&
      /^\d{4}$/.test(yyyy.trim()) &&
      yearNum >= 1900 &&
      yearNum <= 2100 &&
      dob.getFullYear() === yearNum &&
      dob.getMonth() === monthNum - 1 &&
      dob.getDate() === dayNum;

    // alt [if missing or invalid fields] -> Display error
    if (
      !trimmedUsername ||
      !trimmedEmail ||
      !isValidDate ||
      !profileId ||
      !height.trim() ||
      Number.isNaN(heightNum) ||
      heightNum <= 0 ||
      !weight.trim() ||
      Number.isNaN(weightNum) ||
      weightNum <= 0
    ) {
      setErrorMessage(
        'Please fill in all fields with valid values (Username, Email, D.O.B, Height, Weight, and Profile).',
      );
      return;
    }

    setSubmitting(true);
    try {
      // updateAccount(...) -> returns boolean
      const updated: boolean = await updateAccountController.updateAccount(
        existing.accountId,
        trimmedUsername,
        trimmedEmail,
        dob,
        gender,
        heightNum,
        weightNum,
        profileId,
      );

      // false -> username / email belongs to another account (or account not found)
      if (!updated) {
        setErrorMessage(
          'An account with this username or email already exists.',
        );
        return;
      }

      Alert.alert(
        'Success',
        `Account for "${trimmedUsername}" has been updated successfully.`,
        [{ text: 'OK', onPress: handleBack }],
      );
    } catch {
      setErrorMessage('Unable to update account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" />

      {/* Royal Blue Top Header */}
      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          hitSlop={10}
          style={styles.backBtn}
          accessibilityLabel="Back"
        >
          <Ionicons name="play-skip-back-outline" size={22} color="#FFFFFF" />
        </Pressable>

        <Text style={styles.headerTitle}>Update account</Text>

        <Pressable
          onPress={handleLogout}
          hitSlop={10}
          style={styles.logoutBtn}
          accessibilityLabel="Log out"
        >
          <Ionicons name="log-out-outline" size={16} color="#FFFFFF" />
          <Text style={styles.logoutBtnText}>Log out</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {errorMessage || profilesError ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color="#B91C1C" />
              <Text style={styles.errorBannerText}>
                {errorMessage ?? profilesError}
              </Text>
            </View>
          ) : null}

          {/* Username */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Username</Text>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={(val) => {
                setUsername(val);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Value"
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
            />
          </View>

          {/* Email */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={(val) => {
                setEmail(val);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Value"
              placeholderTextColor="#94A3B8"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          {/* D.O.B (DD / MM / YYYY) */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>D.O.B</Text>
            <View style={styles.dobRow}>
              <TextInput
                style={[styles.input, styles.dobInput]}
                value={dd}
                onChangeText={(val) => {
                  setDd(val.replace(/[^0-9]/g, '').slice(0, 2));
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="DD"
                placeholderTextColor="#64748B"
                keyboardType="number-pad"
                maxLength={2}
              />
              <TextInput
                style={[styles.input, styles.dobInput]}
                value={mm}
                onChangeText={(val) => {
                  setMm(val.replace(/[^0-9]/g, '').slice(0, 2));
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="MM"
                placeholderTextColor="#64748B"
                keyboardType="number-pad"
                maxLength={2}
              />
              <TextInput
                style={[styles.input, styles.dobInput]}
                value={yyyy}
                onChangeText={(val) => {
                  setYyyy(val.replace(/[^0-9]/g, '').slice(0, 4));
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="YYYY"
                placeholderTextColor="#64748B"
                keyboardType="number-pad"
                maxLength={4}
              />
            </View>
          </View>

          {/* Gender Dropdown */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Gender</Text>
            <Pressable
              style={styles.dropdownTriggerCompact}
              onPress={() => {
                setGenderOpen((prev) => !prev);
                setProfileOpen(false);
              }}
            >
              <Text style={styles.dropdownValue}>{gender}</Text>
              <Ionicons
                name={genderOpen ? 'chevron-up' : 'chevron-down'}
                size={18}
                color="#1E3A8A"
              />
            </Pressable>

            {genderOpen ? (
              <View style={styles.dropdownMenuCompact}>
                {GENDER_OPTIONS.map((opt) => (
                  <Pressable
                    key={opt.value}
                    style={[
                      styles.dropdownItem,
                      gender === opt.value && styles.dropdownItemActive,
                    ]}
                    onPress={() => {
                      setGender(opt.value);
                      setGenderOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownItemText,
                        gender === opt.value && styles.dropdownItemTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>

          {/* Height */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Height</Text>
            <TextInput
              style={styles.input}
              value={height}
              onChangeText={(val) => {
                setHeight(val);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Value"
              placeholderTextColor="#94A3B8"
              keyboardType="decimal-pad"
            />
          </View>

          {/* Weight */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>weight</Text>
            <TextInput
              style={styles.input}
              value={weight}
              onChangeText={(val) => {
                setWeight(val);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Value"
              placeholderTextColor="#94A3B8"
              keyboardType="decimal-pad"
            />
          </View>

          {/* Profile Dropdown */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Profile</Text>
            <Pressable
              style={styles.dropdownTriggerFull}
              onPress={() => {
                setProfileOpen((prev) => !prev);
                setGenderOpen(false);
              }}
            >
              <Text style={styles.dropdownValue}>{selectedProfileLabel}</Text>
              <Ionicons
                name={profileOpen ? 'chevron-up' : 'chevron-down'}
                size={18}
                color="#1E3A8A"
              />
            </Pressable>

            {profileOpen ? (
              <View style={styles.dropdownMenuFull}>
                {profileOptions.map((opt) => (
                  <Pressable
                    key={opt.id}
                    style={[
                      styles.dropdownItem,
                      profileId === opt.id && styles.dropdownItemActive,
                    ]}
                    onPress={() => {
                      setProfileId(opt.id);
                      setProfileOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownItemText,
                        profileId === opt.id && styles.dropdownItemTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>

          {/* Submit Button */}
          <Pressable
            style={({ pressed }) => [
              styles.submitBtn,
              pressed && styles.submitBtnPressed,
              submitting && styles.submitBtnDisabled,
            ]}
            onPress={submitUpdatedDetails}
            disabled={submitting}
          >
            <Text style={styles.submitBtnText}>
              {submitting ? 'Submitting...' : 'Submit'}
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
    backgroundColor: '#1E3A8A',
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 36,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#93C5FD',
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  logoutBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#EFF6FF',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 36,
    gap: 14,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 12,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    color: '#B91C1C',
    fontWeight: '500',
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#0F172A',
  },
  dobRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dobInput: {
    flex: 1,
  },
  dropdownTriggerCompact: {
    width: 110,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  dropdownTriggerFull: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  dropdownValue: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '500',
  },
  dropdownMenuCompact: {
    width: 110,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    marginTop: 4,
    overflow: 'hidden',
  },
  dropdownMenuFull: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    marginTop: 4,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EFF6FF',
  },
  dropdownItemActive: {
    backgroundColor: '#DBEAFE',
  },
  dropdownItemText: {
    fontSize: 14,
    color: '#1E293B',
  },
  dropdownItemTextActive: {
    color: '#1E3A8A',
    fontWeight: '700',
  },
  submitBtn: {
    marginTop: 10,
    backgroundColor: '#2563EB',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnPressed: {
    backgroundColor: '#1D4ED8',
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});