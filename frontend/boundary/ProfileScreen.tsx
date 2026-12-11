import { Ionicons } from '@expo/vector-icons';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProfileController } from '../control/ProfileController';
import { User } from '../entity/User';
import { colors } from '../theme/colors';

interface ProfileScreenProps {
  navigation?: any;
  route?: {
    params?: {
      user?: User;
    };
  };
}

const profileController = new ProfileController();

export default function ProfileScreen({ navigation, route }: ProfileScreenProps) {
  const user = route?.params?.user;
  const profile = profileController.getProfileData(user);

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out of ClubFit?',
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

  const handleEditNotice = (settingName: string) => {
    Alert.alert(settingName, `${settingName} settings are up to date.`);
  };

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
            <Text style={styles.headerTitle}>Profile & Settings</Text>
            <Text style={styles.headerSubtitle}>Manage your account and preferences</Text>
          </View>
        </View>
        <Pressable style={styles.headerIconBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={24} color={colors.danger} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* User Card */}
        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {profile.name.slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{profile.name}</Text>
            <Text style={styles.userEmail}>{profile.email}</Text>
            <View style={styles.tierBadge}>
              <Ionicons name="shield-checkmark" size={13} color={colors.primary} />
              <Text style={styles.tierText}>{profile.membershipTier}</Text>
            </View>
          </View>
        </View>

        {/* Physical Metrics Grid */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Body & Fitness Profile</Text>
          <Pressable onPress={() => handleEditNotice('Edit Profile')}>
            <Text style={styles.sectionAction}>Edit</Text>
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
              {profile.bmi} <Text style={styles.bmiCategoryText}>({profile.bmiCategory})</Text>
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

        {/* App Preferences */}
        <View style={styles.settingsGroup}>
          <Text style={styles.groupTitle}>App & Account</Text>

          <Pressable style={styles.settingItem} onPress={() => handleEditNotice('Notifications')}>
            <View style={styles.settingIcon}>
              <Ionicons name="notifications-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.settingContent}>
              <Text style={styles.settingLabel}>Notifications</Text>
              <Text style={styles.settingSub}>Workout reminders & club challenges</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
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

        {/* Log Out Button */}
        <Pressable style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={colors.danger} />
          <Text style={styles.logoutBtnText}>Log Out</Text>
        </Pressable>
      </ScrollView>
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
});
