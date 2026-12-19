// Boundary Screen for Profile & Settings (Use Case #21 Log Out, links to Use Case #22 Update Account)
// Opened from: HomeScreen.tsx (top-left user avatar)
// Controller used: ProfileController.ts
// Navigates to: UpdateAccountScreen.tsx ("Edit" button), WelcomeScreen.tsx (on Log Out)
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  Alert,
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
import {
  GuestRestrictedFeature,
  guestController,
} from '../control/GuestController';
import { LogoutController } from '../control/LogoutController';
import { ProfileController } from '../control/ProfileController';
import { sharedReceiveNotificationController } from '../control/ReceiveNotificationController';
import { Account } from '../entity/Account';
import { colors } from '../theme/colors';
import GuestSignUpModal from './components/GuestSignUpModal';
import PrimaryButton from './components/PrimaryButton';

interface ProfileScreenProps {
  navigation?: any;
  route?: {
    params?: {
      user?: Account;
      isGuest?: boolean;
    };
  };
}

const profileController = new ProfileController();
const logoutController = new LogoutController();

export default function ProfileScreen(props: ProfileScreenProps) {
  const navigation = props.navigation;
  const route = props.route;
  const user = route?.params?.user;
  const isGuest = guestController.isGuest(user, route?.params?.isGuest);
  const [guestModalFeature, setGuestModalFeature] =
    useState<GuestRestrictedFeature | null>(null);

  const initialProfile = profileController.getProfileData(user);
  const [profile, setProfile] = useState(initialProfile);

  function navigateToAuth(screen: 'SignUp' | 'Login') {
    setGuestModalFeature(null);
    navigation?.navigate?.(screen);
  }

  function handleExitGuestMode() {
    if (navigation?.reset) {
      navigation.reset({
        index: 0,
        routes: [{ name: 'Welcome' }],
      });
    } else if (navigation?.navigate) {
      navigation.navigate('Welcome');
    }
  }

  // Refresh displayed profile whenever UpdateAccountScreen sends back an updated user
  useEffect(() => {
    setProfile(profileController.getProfileData(user));
  }, [user]);

  const [editVisible, setEditVisible] = useState(false);
  const [draftName, setDraftName] = useState(initialProfile.name);
  const [draftHeight, setDraftHeight] = useState(initialProfile.height.replace(/\D/g, ''));
  const [draftWeight, setDraftWeight] = useState(initialProfile.weight.replace(/\D/g, ''));
  const [draftAge, setDraftAge] = useState(String(initialProfile.age).replace(/\D/g, ''));
  const [draftGoal, setDraftGoal] = useState(initialProfile.fitnessGoal);
  const [draftActivity, setDraftActivity] = useState(initialProfile.activityLevel);

  function openEditModal() {
    setDraftName(profile.name);
    setDraftHeight(profile.height.replace(/\D/g, ''));
    setDraftWeight(profile.weight.replace(/\D/g, ''));
    setDraftAge(String(profile.age).replace(/\D/g, ''));
    setDraftGoal(profile.fitnessGoal);
    setDraftActivity(profile.activityLevel);
    setEditVisible(true);
  }

  function handleSaveProfile() {
    const trimmedName = draftName.trim();
    if (trimmedName === '' || trimmedName.length < 2) {
      Alert.alert('Invalid Name', 'Name must be at least 2 characters.');
      return;
    }

    const ageNum = Number(draftAge);
    if (draftAge.trim() === '' || isNaN(ageNum) || ageNum < 13 || ageNum > 100) {
      Alert.alert('Invalid Age', 'Enter a valid age between 13 and 100.');
      return;
    }

    const h = Number(draftHeight);
    if (draftHeight.trim() === '' || isNaN(h) || h < 80 || h > 260) {
      Alert.alert('Invalid Height', 'Height must be between 80cm and 260cm.');
      return;
    }

    const w = Number(draftWeight);
    if (draftWeight.trim() === '' || isNaN(w) || w < 25 || w > 350) {
      Alert.alert('Invalid Weight', 'Weight must be between 25kg and 350kg.');
      return;
    }

    const bmiNum = w / Math.pow(h / 100, 2);
    const bmi = bmiNum.toFixed(1);
    let bmiCategory = 'Obese';
    if (bmiNum < 18.5) {
      bmiCategory = 'Underweight';
    } else if (bmiNum < 25) {
      bmiCategory = 'Normal';
    } else if (bmiNum < 30) {
      bmiCategory = 'Overweight';
    }

    setProfile({
      ...profile,
      name: trimmedName,
      height: h + ' cm',
      weight: w + ' kg',
      age: ageNum + ' yrs',
      fitnessGoal: draftGoal.trim() || profile.fitnessGoal,
      activityLevel: draftActivity.trim() || profile.activityLevel,
      bmi: bmi,
      bmiCategory: bmiCategory,
    });
    setEditVisible(false);
  }

  // Use Case #21: Confirm log out and go back to WelcomeScreen
  async function performLogout() {
    const ok = await logoutController.logout(user?.accountId);
    if (!ok) {
      if (Platform.OS === 'web') {
        window.alert('Log Out Failed. Please try again.');
      } else {
        Alert.alert('Log Out Failed', 'Please try again.');
      }
      return;
    }

    const rootNav = navigation?.getParent?.() ?? navigation;
    if (rootNav?.reset) {
      rootNav.reset({
        index: 0,
        routes: [{ name: 'Welcome' }],
      });
    } else if (rootNav?.navigate) {
      rootNav.navigate('Welcome');
    }
  }

  function handleLogout() {
    if (Platform.OS === 'web') {
      if (
        typeof window === 'undefined' ||
        window.confirm('Are you sure you want to log out of ClubFit?')
      ) {
        void performLogout();
      }
      return;
    }

    Alert.alert(
      'Log Out',
      'Are you sure you want to log out of ClubFit?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: () => {
            void performLogout();
          },
        },
      ],
    );
  }

  function handleEditNotice(settingName: string) {
    Alert.alert(settingName, settingName + ' settings are up to date.');
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            onPress={() => navigation?.goBack?.()}
            hitSlop={10}
            style={styles.backBtn}
            accessibilityLabel="Back"
          >
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <View>
            <Text style={styles.headerTitle}>
              {isGuest ? 'Guest Profile' : 'Profile & Settings'}
            </Text>
            <Text style={styles.headerSubtitle}>
              {isGuest
                ? 'Sign up to personalize your fitness profile'
                : 'Manage your account and preferences'}
            </Text>
          </View>
        </View>
        {!isGuest && (
          <Pressable style={styles.headerIconBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={24} color={colors.danger} />
          </Pressable>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* User Card */}
        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {isGuest ? 'G' : profile.name.slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>
              {isGuest ? 'Guest User' : profile.name}
            </Text>
            <Text style={styles.userEmail}>
              {isGuest ? 'Not signed in' : profile.email}
            </Text>
            <View style={styles.tierBadge}>
              <Ionicons
                name={isGuest ? 'sparkles-outline' : 'shield-checkmark'}
                size={13}
                color={colors.primary}
              />
              <Text style={styles.tierText}>
                {isGuest ? 'Guest Preview' : profile.membershipTier}
              </Text>
            </View>
          </View>
        </View>

        {isGuest && (
          <View style={styles.guestCtaCard}>
            <Text style={styles.guestCtaTitle}>Create Your Free Account</Text>
            <Text style={styles.guestCtaDesc}>
              Save your body metrics, calculate BMI automatically, join clubs, and sync workouts across sessions.
            </Text>
            <View style={styles.guestCtaBtns}>
              <PrimaryButton
                label="Create Account"
                onPress={() => navigateToAuth('SignUp')}
                style={styles.guestCtaBtn}
              />
              <PrimaryButton
                label="Log In"
                variant="outline"
                onPress={() => navigateToAuth('Login')}
                style={styles.guestCtaBtn}
              />
            </View>
          </View>
        )}

        {/* Physical Metrics Grid */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Body & Fitness Profile</Text>
          <Pressable
            onPress={() => {
              if (isGuest) {
                setGuestModalFeature('edit_profile');
              } else {
                navigation?.navigate?.('UpdateAccount', { user });
              }
            }}
          >
            <Text style={styles.sectionAction}>
              {isGuest ? 'Sign up to edit' : 'Edit'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.metricsGrid}>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Height</Text>
            <Text style={styles.metricValue}>{profile.height}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Weight</Text>
            <Text style={styles.metricValue}>{profile.weight}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Age / Gender</Text>
            <Text style={styles.metricValue}>{profile.age} • {profile.gender}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Body Mass Index</Text>
            <Text style={styles.metricValue}>
              {profile.bmi}
              {profile.bmiCategory ? (
                <Text style={styles.bmiCategoryText}> ({profile.bmiCategory})</Text>
              ) : null}
            </Text>
          </View>
        </View>

        {/* Current Plan & Goal */}
        <View style={styles.settingsGroup}>
          <Text style={styles.groupTitle}>Goals & Lifestyle</Text>
          <View style={styles.settingItem}>
            <View style={styles.settingIcon}>
              <Ionicons name="flag-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingLabel}>Target Goal</Text>
              <Text style={styles.settingSub}>{profile.fitnessGoal}</Text>
            </View>
          </View>

          <View style={styles.settingDivider} />

          <View style={styles.settingItem}>
            <View style={styles.settingIcon}>
              <Ionicons name="pulse-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingLabel}>Activity Level</Text>
              <Text style={styles.settingSub}>{profile.activityLevel}</Text>
            </View>
          </View>
        </View>

        {/* PDPA & Data Privacy Notice Card */}
        {!isGuest && (
          <View style={styles.privacyCard}>
            <View style={styles.privacyHeader}>
              <View style={styles.privacyIconWrap}>
                <Ionicons name="lock-closed" size={18} color={colors.primary} />
              </View>
              <View style={styles.privacyTitleWrap}>
                <Text style={styles.privacyTitle}>Singapore PDPA Compliant</Text>
                <Text style={styles.privacySub}>Status: Consent Recorded ({profile.pdpaDate})</Text>
              </View>
            </View>
            <Text style={styles.privacyDesc}>
              Your personal data, health metrics, and workout logs are collected solely for personalized fitness plan generation in accordance with the Personal Data Protection Act 2012.
            </Text>
          </View>
        )}

        {/* App Preferences */}
        <View style={styles.settingsGroup}>
          <Text style={styles.groupTitle}>App & Account</Text>

          <Pressable
            style={styles.settingItem}
            onPress={() => {
              if (isGuest) {
                setGuestModalFeature('notifications');
              } else {
                navigation?.navigate?.('Home', {
                  user,
                  isGuest: false,
                  initialTab: 'Schedule',
                });
              }
            }}
          >
            <View style={styles.settingIcon}>
              <Ionicons name="notifications-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingLabel}>Smart Reminders</Text>
              <Text style={styles.settingSub}>
                {sharedReceiveNotificationController.getUnreadCount(user?.accountId) > 0
                  ? `${sharedReceiveNotificationController.getUnreadCount(user?.accountId)} due reminders · Tap to view`
                  : 'Overworked, underperforming & skip alerts'}
              </Text>
            </View>
            <Ionicons
              name={isGuest ? 'lock-closed-outline' : 'chevron-forward'}
              size={18}
              color={colors.textMuted}
            />
          </Pressable>

          <View style={styles.settingDivider} />

          <Pressable style={styles.settingItem} onPress={() => handleEditNotice('Units & Measurement')}>
            <View style={styles.settingIcon}>
              <Ionicons name="options-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingLabel}>Units of Measure</Text>
              <Text style={styles.settingSub}>Metric (kg, cm, km)</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        </View>

        {/* Log Out / Exit Guest Mode Button */}
        {isGuest ? (
          <Pressable style={styles.exitGuestBtn} onPress={handleExitGuestMode}>
            <Ionicons name="exit-outline" size={20} color={colors.text} />
            <Text style={styles.exitGuestBtnText}>Exit Guest Mode</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.logoutBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color={colors.danger} />
            <Text style={styles.logoutBtnText}>Log Out</Text>
          </Pressable>
        )}
      </ScrollView>

      <GuestSignUpModal
        visible={guestModalFeature !== null}
        feature={guestModalFeature}
        onClose={() => setGuestModalFeature(null)}
        onSignUp={() => navigateToAuth('SignUp')}
        onLogIn={() => navigateToAuth('Login')}
      />

      <Modal visible={editVisible} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <Text style={styles.inputLabel}>Name</Text>
            <TextInput style={styles.input} value={draftName} onChangeText={setDraftName} />
            <Text style={styles.inputLabel}>Height (cm)</Text>
            <TextInput
              style={styles.input}
              value={draftHeight}
              onChangeText={setDraftHeight}
              keyboardType="numeric"
            />
            <Text style={styles.inputLabel}>Weight (kg)</Text>
            <TextInput
              style={styles.input}
              value={draftWeight}
              onChangeText={setDraftWeight}
              keyboardType="numeric"
            />
            <Text style={styles.inputLabel}>Age</Text>
            <TextInput
              style={styles.input}
              value={draftAge}
              onChangeText={setDraftAge}
              keyboardType="numeric"
            />
            <Text style={styles.inputLabel}>Target Goal</Text>
            <TextInput style={styles.input} value={draftGoal} onChangeText={setDraftGoal} />
            <Text style={styles.inputLabel}>Activity Level</Text>
            <TextInput style={styles.input} value={draftActivity} onChangeText={setDraftActivity} />
            <View style={styles.modalActions}>
              <Pressable style={styles.cancelBtn} onPress={() => setEditVisible(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.saveBtn} onPress={handleSaveProfile}>
                <Text style={styles.saveBtnText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  headerSubtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  headerIconBtn: {
    padding: 6,
  },
  content: {
    padding: 20,
    gap: 18,
    paddingBottom: 40,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 16,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#123628',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 22,
  },
  userInfo: {
    flex: 1,
    gap: 4,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  userEmail: {
    fontSize: 13,
    color: colors.textMuted,
  },
  tierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  tierText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  sectionAction: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '700',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  bmiCategoryText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  settingsGroup: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingContent: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  settingSub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  settingDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  privacyCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  privacyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  privacyIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyTitleWrap: {
    flex: 1,
  },
  privacyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  privacySub: {
    fontSize: 11,
    color: colors.textMuted,
  },
  privacyDesc: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 18,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.dangerSoft,
    paddingVertical: 14,
    borderRadius: 16,
    marginTop: 4,
  },
  logoutBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.danger,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: 8,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: colors.text,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 18,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  saveBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  guestCtaCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  guestCtaTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  guestCtaDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
  },
  guestCtaBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  guestCtaBtn: {
    flex: 1,
  },
  exitGuestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primarySoft,
    paddingVertical: 14,
    borderRadius: 16,
    marginTop: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  exitGuestBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
});
