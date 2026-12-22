// # Actor: System Admin (Update User Profile Template)
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { UpdateProfileController } from '../control/UpdateProfileController';

// Shape of the profile passed in from the previous screen (e.g. profile list)
interface ProfileData {
  profileId?: string;
  profileName?: string;
  profileDescription?: string;
  running?: boolean;
  cycling?: boolean;
  walking?: boolean;
  swimming?: boolean;
  others?: boolean;
  createClub?: boolean;
  joinClub?: boolean;
}

interface AdminUpdateProfileScreenProps {
  navigation?: any;
  route?: {
    params?: {
      profile?: ProfileData;
      user?: any;
    };
  };
}

type ToggleKey =
  | 'running'
  | 'cycling'
  | 'walking'
  | 'swimming'
  | 'others'
  | 'createClub'
  | 'joinClub';

const TOGGLE_OPTIONS: { key: ToggleKey; label: string }[] = [
  { key: 'running', label: 'Running' },
  { key: 'cycling', label: 'Cycling' },
  { key: 'walking', label: 'Walking' },
  { key: 'swimming', label: 'Swimming' },
  { key: 'others', label: 'Others' },
  { key: 'createClub', label: 'Create club' },
  { key: 'joinClub', label: 'Join club' },
];

const updateProfileController = new UpdateProfileController();

export default function AdminUpdateProfileScreen({
  navigation,
  route,
}: AdminUpdateProfileScreenProps) {
  const existing = route?.params?.profile;

  // Boundary form state, pre-filled with the profile being updated
  const [profileName, setProfileName] = useState(existing?.profileName ?? '');
  const [profileDescription, setProfileDescription] = useState(
    existing?.profileDescription ?? '',
  );
  const [toggles, setToggles] = useState<Record<ToggleKey, boolean>>({
    running: existing?.running ?? false,
    cycling: existing?.cycling ?? false,
    walking: existing?.walking ?? false,
    swimming: existing?.swimming ?? false,
    others: existing?.others ?? false,
    createClub: existing?.createClub ?? false,
    joinClub: existing?.joinClub ?? false,
  });

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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

  const setToggle = (key: ToggleKey, value: boolean) => {
    setToggles((prev) => ({ ...prev, [key]: value }));
    if (errorMessage) setErrorMessage(null);
  };

  const submitUpdatedDetails = async () => {
    setErrorMessage(null);

    const trimmedName = profileName.trim();
    const trimmedDescription = profileDescription.trim();

    // alt [if missing or invalid fields] -> Display error
    if (!trimmedName || !trimmedDescription) {
      setErrorMessage(
        'Please fill in all fields (Profile name and Description).',
      );
      return;
    }

    if (!existing?.profileId) {
      setErrorMessage('No profile selected to update.');
      return;
    }

    setSubmitting(true);
    try {
      // Calls controller updateProfile(...) -> returns boolean
      const updated: boolean = await updateProfileController.updateProfile(
        existing?.profileId ?? '',
        trimmedName,
        trimmedDescription,
        toggles.running,
        toggles.cycling,
        toggles.walking,
        toggles.swimming,
        toggles.others,
        toggles.createClub,
        toggles.joinClub,
      );

      // alt [if duplicate profile name] -> return false -> Display error
      if (!updated) {
        setErrorMessage('A profile with this name already exists.');
        return;
      }

      // return true -> display success message
      Alert.alert(
        'Success',
        `Profile "${trimmedName}" has been updated successfully.`,
        [{ text: 'OK', onPress: handleBack }],
      );
    } catch {
      setErrorMessage('Unable to update profile. Please try again.');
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

        <Text style={styles.headerTitle}>Update profile</Text>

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
          {errorMessage ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color="#B91C1C" />
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Profile name */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Profile name</Text>
            <TextInput
              style={styles.input}
              value={profileName}
              onChangeText={(val) => {
                setProfileName(val);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Value"
              placeholderTextColor="#94A3B8"
            />
          </View>

          {/* Description */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={profileDescription}
              onChangeText={(val) => {
                setProfileDescription(val);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Value"
              placeholderTextColor="#94A3B8"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          {/* Activity & club permission toggles */}
          <View style={styles.toggleList}>
            {TOGGLE_OPTIONS.map((opt) => (
              <View key={opt.key} style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>{opt.label}</Text>
                <Switch
                  value={toggles[opt.key]}
                  onValueChange={(val) => setToggle(opt.key, val)}
                  trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
                  thumbColor={toggles[opt.key] ? '#2563EB' : '#64748B'}
                  accessibilityLabel={opt.label}
                />
              </View>
            ))}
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
  textArea: {
    minHeight: 96,
    paddingTop: 11,
  },
  toggleList: {
    gap: 4,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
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