// Boundary Screen: Home tab (Main dashboard)
// Controller used: HomeController.ts
// Navigates to: ProfileScreen (top-left avatar), Record tab (recommended workout), WelcomeScreen (logout)
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FitnessProfileUpdate } from '../../services/authServices';
import {
  GuestRestrictedFeature,
  guestController,
} from '../control/GuestController';
import { HomeController } from '../control/HomeController';
import { LogoutController } from '../control/LogoutController';
import { sharedReceiveNotificationController } from '../control/ReceiveNotificationController';
import { Account } from '../entity/Account';
import { ReminderNotification } from '../entity/ReminderNotification';
import { colors } from '../theme/colors';
import { sharedReceiveNotificationBoundary } from './ReceiveNotification';
import GuestSignUpModal from './components/GuestSignUpModal';
import PrimaryButton from './components/PrimaryButton';
import ProfileSetupModal from './components/ProfileSetupModal';

interface HomeScreenProps {
  navigation?: any;
  route?: {
    params?: {
      user?: Account;
      isGuest?: boolean;
      showProfileSetup?: boolean;
    };
  };
}

const homeController = new HomeController();
const logoutController = new LogoutController();

export default function HomeScreen(props: HomeScreenProps) {
  const navigation = props.navigation;
  const route = props.route;
  const isGuest = guestController.isGuest(route?.params?.user, route?.params?.isGuest);
  const [user, setUser] = useState<Account | undefined>(
    isGuest ? undefined : route?.params?.user,
  );
  const [setupVisible, setSetupVisible] = useState(false);
  const [promptedUserId, setPromptedUserId] = useState<string | null>(null);
  const [guestModalFeature, setGuestModalFeature] =
    useState<GuestRestrictedFeature | null>(null);
  const [dueReminders, setDueReminders] = useState<ReminderNotification[]>([]);

  const shouldAutoPromptSetup = !isGuest && Boolean(route?.params?.showProfileSetup);
  const guestTeaserFeatures = guestController.getHomeTeaserFeatures();
  const accountId = user?.accountId || 'guest';

  const loadDueReminders = useCallback(async () => {
    const list = await sharedReceiveNotificationBoundary.viewReminders(accountId);
    setDueReminders(list);
  }, [accountId]);

  useEffect(() => {
    loadDueReminders();
    const unsub = sharedReceiveNotificationController.subscribe(() => {
      loadDueReminders();
    });
    return unsub;
  }, [loadDueReminders]);

  useFocusEffect(
    useCallback(() => {
      loadDueReminders();
    }, [loadDueReminders]),
  );

  const topReminder = dueReminders[0];
  const unreadReminderCount = dueReminders.filter((r) => !r.getIsRead()).length;

  function navigateToAuth(screen: 'SignUp' | 'Login') {
    setGuestModalFeature(null);
    const parentNav = navigation?.getParent?.();
    if (parentNav?.navigate) {
      parentNav.navigate(screen);
    } else if (navigation?.navigate) {
      navigation.navigate(screen);
    }
  }

  useEffect(() => {
    setUser(isGuest ? undefined : route?.params?.user);
    if (isGuest) {
      setSetupVisible(false);
    }
  }, [isGuest, route?.params?.user]);

  const isProfileIncomplete = Boolean(
    !isGuest &&
      user?.accountId &&
      (!user.gender ||
        !user.age ||
        !user.height ||
        !user.weight ||
        !user.fitnessGoal ||
        !user.activityLevel),
  );

  // Automatically prompt only newly registered users (first-time account creation) to fill in their fitness profile
  useEffect(() => {
    if (
      shouldAutoPromptSetup &&
      isProfileIncomplete &&
      user?.accountId &&
      promptedUserId !== user.accountId
    ) {
      setPromptedUserId(user.accountId);
      setSetupVisible(true);
    }
  }, [shouldAutoPromptSetup, isProfileIncomplete, user?.accountId, promptedUserId]);

  function handleProfileSaved(profile: FitnessProfileUpdate) {
    if (user) {
      setUser(
        new Account({
          accountId: user.accountId,
          email: user.email,
          username: user.username,
          gender: profile.gender,
          age: profile.age,
          height: profile.height,
          weight: profile.weight,
          fitnessGoal: profile.fitnessGoal,
          activityLevel: profile.activityLevel,
          pdpaAccepted: user.pdpaAccepted,
          pdpaAcceptedAt: user.pdpaAcceptedAt,
          authProvider: user.authProvider,
          isLoggedIn: user.isLoggedIn,
          isSuspended: user.isSuspended,
          isProfilePrivate: user.isProfilePrivate,
          profileId: user.profileId,
          dob: user.dob,
          createdOn: user.createdOn,
        }),
      );
    }
    setSetupVisible(false);
  }

  const userName = user?.username || '—';
  const userEmail = user?.email || '—';

  // Load daily stats and recommended workouts from HomeController.ts
  const dailyStats = homeController.getDailyStats(user);
  const recommendedWorkouts = homeController.getRecommendedWorkouts(user);

  const goalLabels: Record<string, string> = {
    weight_loss: 'Weight Loss',
    build_muscle: 'Build Muscle',
    stay_fit: 'Stay Fit & Healthy',
    improve_endurance: 'Improve Endurance',
    increase_strength: 'Strength Training',
  };

  const activityLabels: Record<string, string> = {
    sedentary: 'Sedentary',
    lightly_active: 'Lightly Active',
    moderately_active: 'Moderately Active',
    very_active: 'Very Active',
  };

  let displayGoal = 'Not set';
  if (user && user.fitnessGoal) {
    displayGoal = goalLabels[user.fitnessGoal] || user.fitnessGoal;
  }

  let displayActivity = 'Not set';
  if (user && user.activityLevel) {
    displayActivity = activityLabels[user.activityLevel] || user.activityLevel;
  }

  // Confirm log out and go back to WelcomeScreen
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

  // Ask the user if they want to start the tapped workout in RecordScreen
  function handleRoutinePress(title: string, duration: number, cal: number) {
    Alert.alert(
      title,
      'Duration: ' + duration + ' mins\nEstimated Burn: ' + cal + ' kcal\n\nWould you like to start this workout now?',
      [
        { text: 'Close', style: 'cancel' },
        {
          text: 'Start Workout',
          onPress: () => {
            if (navigation?.navigate) {
              navigation.navigate('Record', { routine: title });
            }
          },
        },
      ],
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.userSection}>
          <Pressable
            onPress={() => {
              const parentNav = navigation?.getParent?.();
              if (parentNav?.navigate) {
                parentNav.navigate('Profile', { user, isGuest });
              } else if (navigation?.navigate) {
                navigation.navigate('Profile', { user, isGuest });
              }
            }}
            hitSlop={8}
            style={styles.avatar}
            accessibilityLabel="Open Profile"
          >
            <Text style={styles.avatarText}>
              {isGuest ? 'G' : userName.slice(0, 2).toUpperCase()}
            </Text>
          </Pressable>
          <View>
            <Text style={styles.greeting}>
              {isGuest ? 'Browsing as Guest' : 'Welcome back 👋'}
            </Text>
            <Text style={styles.userName}>
              {isGuest ? 'Guest Mode' : userName}
            </Text>
          </View>
        </View>

        {isGuest ? (
          <Pressable
            onPress={() => navigateToAuth('Login')}
            hitSlop={8}
            style={styles.guestSignInPill}
            accessibilityLabel="Sign In"
          >
            <Text style={styles.guestSignInPillText}>Sign In</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={handleLogout}
            hitSlop={10}
            style={styles.logoutBtn}
            accessibilityLabel="Log Out"
          >
            <Ionicons name="log-out-outline" size={22} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {isGuest ? (
          /* Guest Teaser Hero Card */
          <View style={styles.guestHeroCard}>
            <View style={styles.guestBadgeRow}>
              <View style={styles.guestPill}>
                <Ionicons name="sparkles-outline" size={13} color="#FFFFFF" />
                <Text style={styles.guestPillText}>Guest Preview</Text>
              </View>
            </View>
            <Text style={styles.guestHeroTitle}>
              Unlock Your Personal Fitness Plan
            </Text>
            <Text style={styles.guestHeroDesc}>
              Try the live workout tracker and browse clubs right now. Create a free account to save sessions, join clubs, track BMI & goals, and compete in Club Wars.
            </Text>
            <View style={styles.guestHeroActions}>
              <PrimaryButton
                label="Create Account"
                onPress={() => navigateToAuth('SignUp')}
                style={styles.guestHeroBtn}
              />
              <PrimaryButton
                label="Log In"
                variant="outline"
                onPress={() => navigateToAuth('Login')}
                style={styles.guestHeroBtn}
              />
            </View>
          </View>
        ) : (
          /* User Profile Summary Card */
          <View style={styles.profileCard}>
            <View style={styles.profileHeader}>
              <View>
                <Text style={styles.profileCardTitle}>Your Fitness Plan</Text>
                <Text style={styles.profileCardSubtitle}>{userEmail}</Text>
              </View>
              <View style={styles.badgePdpa}>
                <Ionicons name="shield-checkmark" size={14} color={colors.primary} />
                <Text style={styles.badgePdpaText}>PDPA Protected</Text>
              </View>
            </View>

            <View style={styles.metricsRow}>
              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Goal</Text>
                <Text style={styles.metricValue}>{displayGoal}</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Activity</Text>
                <Text style={styles.metricValue}>{displayActivity}</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metricItem}>
                <Text style={styles.metricLabel}>Height / Weight</Text>
                <Text style={styles.metricValue}>
                  {user?.height ? `${user.height} cm` : '—'} / {user?.weight ? `${user.weight} kg` : '—'}
                </Text>
              </View>
            </View>

            {user?.bmi ? (
              <View style={styles.bmiBadge}>
                <Text style={styles.bmiText}>
                  BMI: <Text style={styles.bmiHighlight}>{user.bmi}</Text>
                  {user.bmi < 18.5 ? ' (Underweight)' : user.bmi < 25 ? ' (Normal Weight)' : ' (Overweight)'}
                </Text>
              </View>
            ) : null}

            {isProfileIncomplete ? (
              <Pressable
                style={styles.completeProfileBtn}
                onPress={() => setSetupVisible(true)}
              >
                <Ionicons name="person-add-outline" size={16} color="#FFFFFF" />
                <Text style={styles.completeProfileBtnText}>Complete Your Profile</Text>
              </Pressable>
            ) : null}
          </View>
        )}

        {/* Smart Reminder Alert Banner (from ReceiveNotification.viewReminders) */}
        {topReminder && (
          <Pressable
            style={[
              styles.smartBanner,
              topReminder.severity === 'danger'
                ? styles.smartBannerDanger
                : topReminder.severity === 'warning'
                ? styles.smartBannerWarn
                : topReminder.severity === 'success'
                ? styles.smartBannerOk
                : styles.smartBannerInfo,
            ]}
            onPress={() => navigation?.navigate?.('Schedule')}
          >
            <View style={styles.smartBannerIconWrap}>
              <Ionicons
                name={
                  topReminder.category === 'overworked'
                    ? 'bed-outline'
                    : topReminder.category === 'missed_session'
                    ? 'time-outline'
                    : topReminder.category === 'skipping_workout'
                    ? 'alert-circle-outline'
                    : topReminder.category === 'underperforming'
                    ? 'trending-down-outline'
                    : topReminder.category === 'goal_achieved'
                    ? 'trophy-outline'
                    : 'notifications-outline'
                }
                size={19}
                color={
                  topReminder.severity === 'danger'
                    ? '#B42318'
                    : topReminder.severity === 'warning'
                    ? '#B54708'
                    : topReminder.severity === 'success'
                    ? '#027A48'
                    : colors.primary
                }
              />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.smartBannerTopRow}>
                <Text style={styles.smartBannerTitle} numberOfLines={1}>
                  {topReminder.title}
                </Text>
                {unreadReminderCount > 0 && (
                  <View style={styles.smartBannerCount}>
                    <Text style={styles.smartBannerCountText}>
                      {unreadReminderCount}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={styles.smartBannerMsg} numberOfLines={2}>
                {topReminder.getMessage()}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        )}

        {/* Daily Stats Overview */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today's Activity</Text>
          <Text style={styles.sectionDate}>
            {isGuest
              ? 'Preview'
              : new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </Text>
        </View>

        <View style={styles.statsGrid}>
          {/* Calories */}
          <Pressable
            style={styles.statCard}
            onPress={isGuest ? () => setGuestModalFeature('personal_plan') : undefined}
          >
            <View style={[styles.statIconBg, { backgroundColor: '#FEF3F2' }]}>
              <Ionicons name="flame" size={20} color="#F04438" />
            </View>
            <Text style={styles.statValue}>
              {dailyStats.caloriesBurned} <Text style={styles.statUnit}>kcal</Text>
            </Text>
            <Text style={styles.statLabel}>Target: {dailyStats.caloriesTarget} kcal</Text>
            <View style={styles.progressBarBg}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${Math.min(100, Math.round((dailyStats.caloriesBurned / dailyStats.caloriesTarget) * 100))}%`,
                    backgroundColor: '#F04438',
                  },
                ]}
              />
            </View>
          </Pressable>

          {/* Active Minutes */}
          <Pressable
            style={styles.statCard}
            onPress={isGuest ? () => setGuestModalFeature('personal_plan') : undefined}
          >
            <View style={[styles.statIconBg, { backgroundColor: '#ECFDF3' }]}>
              <Ionicons name="time" size={20} color={colors.primary} />
            </View>
            <Text style={styles.statValue}>
              {dailyStats.activeMinutes} <Text style={styles.statUnit}>min</Text>
            </Text>
            <Text style={styles.statLabel}>Target: {dailyStats.activeMinutesTarget} min</Text>
            <View style={styles.progressBarBg}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${Math.min(100, Math.round((dailyStats.activeMinutes / dailyStats.activeMinutesTarget) * 100))}%`,
                    backgroundColor: colors.primary,
                  },
                ]}
              />
            </View>
          </Pressable>

          {/* Steps */}
          <Pressable
            style={styles.statCard}
            onPress={isGuest ? () => setGuestModalFeature('personal_plan') : undefined}
          >
            <View style={[styles.statIconBg, { backgroundColor: '#EFF8FF' }]}>
              <Ionicons name="footsteps" size={20} color="#175CD3" />
            </View>
            <Text style={styles.statValue}>
              {dailyStats.steps.toLocaleString()} <Text style={styles.statUnit}>steps</Text>
            </Text>
            <Text style={styles.statLabel}>Daily Goal: {dailyStats.stepsTarget.toLocaleString()}</Text>
            <View style={styles.progressBarBg}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${Math.min(100, Math.round((dailyStats.steps / dailyStats.stepsTarget) * 100))}%`,
                    backgroundColor: '#175CD3',
                  },
                ]}
              />
            </View>
          </Pressable>

          {/* Water */}
          <Pressable
            style={styles.statCard}
            onPress={isGuest ? () => setGuestModalFeature('personal_plan') : undefined}
          >
            <View style={[styles.statIconBg, { backgroundColor: '#F0F9FF' }]}>
              <Ionicons name="water" size={20} color="#026AA2" />
            </View>
            <Text style={styles.statValue}>
              {dailyStats.waterLiters} <Text style={styles.statUnit}>L</Text>
            </Text>
            <Text style={styles.statLabel}>Target: {dailyStats.waterTarget} L</Text>
            <View style={styles.progressBarBg}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${Math.min(100, Math.round((dailyStats.waterLiters / dailyStats.waterTarget) * 100))}%`,
                    backgroundColor: '#026AA2',
                  },
                ]}
              />
            </View>
          </Pressable>
        </View>

        {isGuest ? (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Explore ClubFit</Text>
              <Text style={styles.sectionDate}>Guest Access</Text>
            </View>

            <View style={styles.routinesList}>
              {guestTeaserFeatures.map((feat) => (
                <Pressable
                  key={feat.id}
                  style={[
                    styles.routineCard,
                    !feat.accessible && styles.lockedTeaserCard,
                  ]}
                  onPress={() => {
                    if (feat.accessible && feat.targetTab) {
                      navigation?.navigate?.(feat.targetTab);
                    } else if (feat.gatedFeature) {
                      setGuestModalFeature(feat.gatedFeature);
                    }
                  }}
                >
                  <View
                    style={[
                      styles.routineIcon,
                      {
                        backgroundColor: feat.accessible
                          ? colors.primarySoft
                          : '#F3F4F6',
                      },
                    ]}
                  >
                    <Ionicons
                      name={feat.icon}
                      size={22}
                      color={feat.accessible ? colors.primary : colors.textMuted}
                    />
                  </View>
                  <View style={styles.routineInfo}>
                    <View style={styles.teaserTitleRow}>
                      <Text style={styles.routineTitle}>{feat.title}</Text>
                    </View>
                    <Text style={styles.routineSub}>{feat.subtitle}</Text>
                  </View>
                  <View
                    style={[
                      styles.teaserPill,
                      feat.accessible
                        ? styles.teaserPillOpen
                        : styles.teaserPillLocked,
                    ]}
                  >
                    {!feat.accessible && (
                      <Ionicons
                        name="lock-closed"
                        size={10}
                        color={colors.textMuted}
                      />
                    )}
                    <Text
                      style={[
                        styles.teaserPillText,
                        feat.accessible
                          ? styles.teaserPillTextOpen
                          : styles.teaserPillTextLocked,
                      ]}
                    >
                      {feat.badgeText}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </>
        ) : (
          <>
            {/* Today's Suggested Routines */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Today's Recommended Routines</Text>
              <Text style={styles.sectionDate}>Personalized</Text>
            </View>

            <View style={styles.routinesList}>
              {recommendedWorkouts.map((workout) => {
                const isCardio = workout.category === 'Cardio';
                const isMobility = workout.category === 'Mobility';
                const iconName = isCardio ? 'fitness' : isMobility ? 'body' : 'barbell';
                const iconBg = isCardio ? '#FEF3F2' : isMobility ? '#FEF0C7' : colors.primarySoft;
                const iconColor = isCardio ? '#F04438' : isMobility ? '#B54708' : colors.primary;

                return (
                  <Pressable
                    key={workout.id}
                    style={styles.routineCard}
                    onPress={() => handleRoutinePress(workout.title, workout.durationMinutes, workout.caloriesEstimate)}
                  >
                    <View style={[styles.routineIcon, { backgroundColor: iconBg }]}>
                      <Ionicons name={iconName} size={24} color={iconColor} />
                    </View>
                    <View style={styles.routineInfo}>
                      <Text style={styles.routineTitle}>{workout.title}</Text>
                      <Text style={styles.routineSub}>
                        {workout.durationMinutes} mins • {workout.intensity} • ~{workout.caloriesEstimate} kcal
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      <ProfileSetupModal
        visible={!isGuest && setupVisible}
        user={user}
        onSaved={handleProfileSaved}
        onSkip={() => setSetupVisible(false)}
      />

      <GuestSignUpModal
        visible={guestModalFeature !== null}
        feature={guestModalFeature}
        onClose={() => setGuestModalFeature(null)}
        onSignUp={() => navigateToAuth('SignUp')}
        onLogIn={() => navigateToAuth('Login')}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  completeProfileBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  completeProfileBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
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
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#123628',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
  },
  greeting: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '500',
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  logoutBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 20,
    gap: 20,
    paddingBottom: 40,
  },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  profileCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  profileCardSubtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  badgePdpa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgePdpaText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    padding: 12,
    borderRadius: 14,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  metricValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginTop: 4,
    textAlign: 'center',
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.border,
  },
  bmiBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  bmiText: {
    fontSize: 12,
    color: colors.primaryPressed,
    fontWeight: '600',
  },
  bmiHighlight: {
    fontWeight: '800',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  sectionDate: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  statIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    marginTop: 4,
  },
  statUnit: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
  },
  progressBarBg: {
    height: 6,
    backgroundColor: colors.background,
    borderRadius: 3,
    marginTop: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  routinesList: {
    gap: 12,
  },
  routineCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
  },
  routineIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  routineInfo: {
    flex: 1,
    gap: 4,
  },
  routineTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  routineSub: {
    fontSize: 12,
    color: colors.textMuted,
  },
  guestSignInPill: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  guestSignInPillText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  guestHeroCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  guestBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  guestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  guestPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  guestHeroTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  guestHeroDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
  },
  guestHeroActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  guestHeroBtn: {
    flex: 1,
  },
  lockedTeaserCard: {
    backgroundColor: '#FAFAFA',
  },
  teaserTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  teaserPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  teaserPillOpen: {
    backgroundColor: colors.primary,
  },
  teaserPillLocked: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: colors.border,
  },
  teaserPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  teaserPillTextOpen: {
    color: '#FFFFFF',
  },
  teaserPillTextLocked: {
    color: colors.textMuted,
  },
  smartBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
  },
  smartBannerDanger: {
    backgroundColor: '#FEF3F2',
    borderColor: '#FECDCA',
  },
  smartBannerWarn: {
    backgroundColor: '#FFFAEB',
    borderColor: '#FEDF89',
  },
  smartBannerOk: {
    backgroundColor: '#ECFDF3',
    borderColor: '#A6F4C5',
  },
  smartBannerInfo: {
    backgroundColor: '#F9FAFB',
    borderColor: colors.border,
  },
  smartBannerIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smartBannerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  smartBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
    flex: 1,
  },
  smartBannerCount: {
    backgroundColor: '#D92D20',
    borderRadius: 999,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smartBannerCountText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  smartBannerMsg: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
    lineHeight: 16,
  },
});