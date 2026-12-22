// # Actor: Registered User / Guest (US #25 Set Fitness Goals, US #49 Guest Home)
// Boundary Screen: Home tab (Main dashboard)
// Controllers used: HomeController.ts, GuestController.ts, LogoutController.ts
// Navigates to: ProfileScreen (avatar), Record tab (Start Workout / Quick Start), Club tab, Activity tab, WelcomeScreen (logout)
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
import {
  DailyActivityStats,
  HomeController,
  RecommendedWorkout,
} from '../control/HomeController';
import { LogoutController } from '../control/LogoutController';
import {
  MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY,
  MAX_COMPETITIVE_MINUTES_PER_DAY,
} from '../control/RecordController';
import { Account } from '../entity/Account';
import { colors } from '../theme/colors';
import GuestSignUpModal from './components/GuestSignUpModal';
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

const GOAL_LABELS: Record<string, string> = {
  weight_loss: 'Weight Loss',
  build_muscle: 'Build Muscle',
  stay_fit: 'Stay Fit',
  improve_endurance: 'Endurance',
  increase_strength: 'Strength',
};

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
  const [dailyStats, setDailyStats] = useState<DailyActivityStats>(() =>
    homeController.getDailyStats(isGuest ? undefined : route?.params?.user),
  );
  const [featuredCompetition, setFeaturedCompetition] = useState(() =>
    homeController.getFeaturedCompetition(),
  );

  const shouldAutoPromptSetup = !isGuest && Boolean(route?.params?.showProfileSetup);
  const guestTeaserFeatures = guestController.GuestFeatures();

  function navigateToAuth(screen: 'SignUp' | 'Login') {
    setGuestModalFeature(null);
    const parentNav = navigation?.getParent?.();
    if (parentNav?.navigate) {
      parentNav.navigate(screen);
    } else if (navigation?.navigate) {
      navigation.navigate(screen);
    }
  }

  function openParentScreen(screen: string, params?: Record<string, unknown>) {
    const parentNav = navigation?.getParent?.();
    if (parentNav?.navigate) {
      parentNav.navigate(screen, params);
    } else if (navigation?.navigate) {
      navigation.navigate(screen, params);
    }
  }

  useEffect(() => {
    setUser(isGuest ? undefined : route?.params?.user);
    if (isGuest) {
      setSetupVisible(false);
    }
  }, [isGuest, route?.params?.user]);

  useFocusEffect(
    useCallback(() => {
      setDailyStats(homeController.getDailyStats(user));
      setFeaturedCompetition(homeController.getFeaturedCompetition());
    }, [user]),
  );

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
      const updated = new Account({
        accountId: user.accountId,
        email: user.email,
        username: user.username,
        role: user.role,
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
      });
      setUser(updated);
      setDailyStats(homeController.getDailyStats(updated));
    }
    setSetupVisible(false);
  }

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

    Alert.alert('Log Out', 'Are you sure you want to log out of ClubFit?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: () => {
          void performLogout();
        },
      },
    ]);
  }

  function handleQuickStart(workout: RecommendedWorkout) {
    navigation?.navigate?.('Record', { routine: workout.title });
  }

  const userName = user?.username || 'Athlete';
  const displayGoal = user?.fitnessGoal
    ? GOAL_LABELS[user.fitnessGoal] || user.fitnessGoal
    : null;
  const recommendedWorkouts = homeController.getRecommendedWorkouts(user);

  const minutesPct = Math.min(
    100,
    Math.round(
      (dailyStats.activeMinutes / Math.max(1, dailyStats.activeMinutesTarget)) * 100,
    ),
  );
  const capPointsUsed = Math.max(
    0,
    MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY - dailyStats.dailyPointsRemaining,
  );
  const todayDateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  // Shared incomplete-profile nudge (US #25)
  const renderSetupBanner = () =>
    isProfileIncomplete ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Complete your fitness profile"
        style={({ pressed }) => [styles.setupBanner, pressed && styles.pressed]}
        onPress={() => setSetupVisible(true)}
      >
        <View style={styles.setupBannerIcon}>
          <Ionicons name="person-add-outline" size={18} color="#FFFFFF" />
        </View>
        <View style={styles.setupBannerBody}>
          <Text style={styles.setupBannerTitle}>Complete your fitness profile</Text>
          <Text style={styles.setupBannerSub}>
            Add height, weight & goal for personalized calories
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.text} />
      </Pressable>
    ) : null;

  // Mini Mon-Sun bar chart pulled from ActivityController (ClubFit monochrome)
  const renderMiniWeekChart = () => (
    <View style={styles.weekBarsRow}>
      {dailyStats.dailyBars.map((bar) => (
        <View key={bar.day} style={styles.weekBarCol}>
          <View style={styles.weekBarTrack}>
            <View
              style={[
                styles.weekBarFill,
                {
                  height: `${Math.max(bar.heightPercent, 14)}%`,
                  backgroundColor:
                    bar.heightPercent > 0
                      ? bar.active
                        ? '#000000'
                        : '#52525B'
                      : '#E5E7EB',
                },
              ]}
            />
          </View>
          <Text style={[styles.weekBarDay, bar.active && styles.weekBarDayActive]}>
            {bar.day.slice(0, 1)}
          </Text>
        </View>
      ))}
    </View>
  );

  // Clean monochrome 2x2 Quick Start cards
  const renderSportGrid = () => (
    <View style={styles.quickGrid}>
      {recommendedWorkouts.map((w) => (
        <Pressable
          key={w.id}
          accessibilityRole="button"
          accessibilityLabel={`Start ${w.title}, ${w.pointsPerMin} points per minute`}
          style={({ pressed }) => [styles.sportGridCard, pressed && styles.pressed]}
          onPress={() => handleQuickStart(w)}
        >
          <View style={styles.quickTop}>
            <View style={styles.sportIconBox}>
              <Ionicons name={w.icon} size={19} color={colors.text} />
            </View>
            <View style={styles.rateBadge}>
              <Text style={styles.rateBadgeText}>{w.pointsPerMin} pts/m</Text>
            </View>
          </View>
          <Text style={styles.quickTitle} numberOfLines={1}>
            {w.title}
          </Text>
          <Text style={styles.quickMeta}>
            {w.durationMinutes} min · ~{w.caloriesEstimate} kcal
          </Text>
          <View style={styles.quickFooterRow}>
            <Text style={styles.quickTag}>{w.intensity}</Text>
            <Ionicons name="play-circle" size={18} color={colors.primary} />
          </View>
        </Pressable>
      ))}
    </View>
  );

  const renderGuestExplore = () => (
    <View style={styles.cardList}>
      {guestTeaserFeatures.map((feat) => (
        <Pressable
          key={feat.id}
          accessibilityRole="button"
          accessibilityLabel={feat.title}
          style={({ pressed }) => [
            styles.sportRowCard,
            !feat.accessible && styles.listCardLocked,
            pressed && styles.pressed,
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
              styles.sportIconBox,
              { backgroundColor: feat.accessible ? '#18181B' : '#F3F4F6' },
            ]}
          >
            <Ionicons
              name={feat.icon}
              size={19}
              color={feat.accessible ? '#FFFFFF' : colors.textMuted}
            />
          </View>
          <View style={styles.listInfo}>
            <Text style={styles.listTitle}>{feat.title}</Text>
            <Text style={styles.listSub}>{feat.subtitle}</Text>
          </View>
          <View
            style={[
              styles.pill,
              feat.accessible ? styles.pillDark : styles.pillMuted,
            ]}
          >
            {!feat.accessible && (
              <Ionicons name="lock-closed" size={10} color={colors.textMuted} />
            )}
            <Text
              style={[
                styles.pillText,
                feat.accessible ? styles.pillTextDark : styles.pillTextMuted,
              ]}
            >
              {feat.badgeText}
            </Text>
          </View>
        </Pressable>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* Top Header (>=44pt touch targets) */}
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open Profile"
          hitSlop={6}
          onPress={() => openParentScreen('Profile', { user, isGuest })}
          style={({ pressed }) => [styles.userSection, pressed && styles.pressed]}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {isGuest ? 'G' : userName.slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={styles.greeting}>
              {isGuest ? 'GUEST PREVIEW' : todayDateLabel.toUpperCase()}
            </Text>
            <Text style={styles.userName}>
              {isGuest ? 'ClubFit' : userName}
            </Text>
          </View>
        </Pressable>

        {isGuest ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign In"
            hitSlop={8}
            onPress={() => navigateToAuth('Login')}
            style={({ pressed }) => [styles.signInPill, pressed && styles.pressed]}
          >
            <Text style={styles.signInPillText}>Sign In</Text>
          </Pressable>
        ) : (
          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Profile Settings"
              hitSlop={6}
              onPress={() => openParentScreen('Profile', { user, isGuest })}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            >
              <Ionicons name="person-outline" size={19} color={colors.text} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Log Out"
              hitSlop={6}
              onPress={handleLogout}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            >
              <Ionicons name="log-out-outline" size={19} color={colors.textMuted} />
            </Pressable>
          </View>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {isGuest ? (
          <>
            <View style={styles.obsidianCard}>
              <View style={styles.heroTopRow}>
                <View style={styles.emeraldLivePill}>
                  <View style={styles.emeraldDot} />
                  <Text style={styles.emeraldLiveText}>LIVE PREVIEW</Text>
                </View>
                <Text style={styles.heroMetaText}>No Sign-Up Needed</Text>
              </View>

              <Text style={styles.heroHeadline}>
                Fair Effort Points.{'\n'}Real Club Competition.
              </Text>
              <Text style={styles.heroSubLight}>
                Test the live GPS & indoor workout tracker right now, or explore Singapore fitness clubs with Equalizer scoring.
              </Text>

              <View style={styles.heroBtnRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Create Free Account"
                  style={({ pressed }) => [
                    styles.whiteCtaBtn,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => navigateToAuth('SignUp')}
                >
                  <Text style={styles.whiteCtaText}>Create Account</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Try Live Tracker"
                  style={({ pressed }) => [
                    styles.glassSecondaryBtn,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => navigation?.navigate?.('Record')}
                >
                  <Ionicons name="play" size={14} color="#FFFFFF" />
                  <Text style={styles.glassSecondaryText}>Try Tracker</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Explore ClubFit</Text>
              <Text style={styles.sectionSub}>5 core modules</Text>
            </View>
            {renderGuestExplore()}
          </>
        ) : (
          <>
            {renderSetupBanner()}

            <View style={styles.obsidianCard}>
              <View style={styles.heroTopRow}>
                <View style={styles.emeraldLivePill}>
                  <View style={styles.emeraldDot} />
                  <Text style={styles.emeraldLiveText}>TODAY&apos;S PERFORMANCE</Text>
                </View>
                {displayGoal ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Edit fitness goal"
                    hitSlop={6}
                    onPress={() => setSetupVisible(true)}
                    style={styles.heroGoalChip}
                  >
                    <Text style={styles.heroGoalChipText}>
                      {displayGoal}
                      {user?.bmi ? ` · BMI ${user.bmi}` : ''}
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              <View style={styles.heroKpiRow}>
                <View>
                  <Text style={styles.heroGiantScore}>
                    {dailyStats.effortPoints}
                    <Text style={styles.heroGiantUnit}> PTS</Text>
                  </Text>
                  <Text style={styles.heroSubLight}>
                    Fair Effort Points earned today
                  </Text>
                </View>
                <View style={styles.goalPercentPill}>
                  <Text style={styles.goalPercentNum}>{minutesPct}%</Text>
                  <Text style={styles.goalPercentLbl}>DAILY GOAL</Text>
                </View>
              </View>

              <View style={styles.emeraldTrack}>
                <View
                  style={[
                    styles.emeraldTrackFill,
                    { width: `${Math.max(minutesPct, 4)}%` },
                  ]}
                />
              </View>

              <View style={styles.darkMetricsStrip}>
                <View style={styles.darkMetricCell}>
                  <Ionicons name="time-outline" size={15} color="#FFFFFF" />
                  <Text style={styles.darkMetricVal}>
                    {dailyStats.activeMinutes}/{dailyStats.activeMinutesTarget}m
                  </Text>
                  <Text style={styles.darkMetricLbl}>Active</Text>
                </View>
                <View style={styles.darkMetricDivider} />
                <View style={styles.darkMetricCell}>
                  <Ionicons name="flame-outline" size={15} color="#FFFFFF" />
                  <Text style={styles.darkMetricVal}>
                    {dailyStats.caloriesBurned}
                  </Text>
                  <Text style={styles.darkMetricLbl}>kcal</Text>
                </View>
                <View style={styles.darkMetricDivider} />
                <View style={styles.darkMetricCell}>
                  <Ionicons name="shield-checkmark-outline" size={15} color="#FFFFFF" />
                  <Text style={styles.darkMetricVal}>
                    {dailyStats.dailyPointsRemaining}
                  </Text>
                  <Text style={styles.darkMetricLbl}>Cap Left</Text>
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Start Live Workout"
                style={({ pressed }) => [
                  styles.whiteCtaBtnFull,
                  pressed && styles.pressed,
                ]}
                onPress={() => navigation?.navigate?.('Record')}
              >
                <View style={styles.playCircleDark}>
                  <Ionicons name="play" size={13} color="#FFFFFF" />
                </View>
                <Text style={styles.whiteCtaText}>Start Live Workout</Text>
              </Pressable>
            </View>

            {/* 7-Day Momentum Card (live from ActivityController) */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open Weekly Activity Analytics"
              style={({ pressed }) => [styles.elevatedCard, pressed && styles.pressed]}
              onPress={() => navigation?.navigate?.('Activity')}
            >
              <View style={styles.cardSplitRow}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.eyebrowMuted}>THIS WEEK</Text>
                  <Text style={styles.cardBigStat}>
                    {dailyStats.weeklyWorkouts}{' '}
                    <Text style={styles.cardBigStatUnit}>
                      workout{dailyStats.weeklyWorkouts === 1 ? '' : 's'}
                    </Text>
                  </Text>
                  <Text style={styles.listSub}>
                    {dailyStats.weeklyEffortPoints} total pts · Tap for analytics
                  </Text>
                </View>
                {renderMiniWeekChart()}
              </View>
            </Pressable>

            {/* Club Competition Card */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Club Competition</Text>
              <Pressable
                hitSlop={8}
                onPress={() => navigation?.navigate?.('Club')}
              >
                <Text style={styles.sectionLink}>All Clubs →</Text>
              </Pressable>
            </View>

            {featuredCompetition ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open competition ${featuredCompetition.title}`}
                style={({ pressed }) => [styles.elevatedCard, pressed && styles.pressed]}
                onPress={() =>
                  openParentScreen('ClubChallengeDetail', {
                    challenge: featuredCompetition,
                    isGuest: false,
                  })
                }
              >
                <View style={styles.compTopRow}>
                  <View
                    style={[
                      styles.compStatusPill,
                      featuredCompetition.status === 'active'
                        ? styles.compStatusLive
                        : styles.compStatusPending,
                    ]}
                  >
                    <Text style={styles.compStatusText}>
                      {featuredCompetition.status === 'active' ? 'LIVE MATCH' : 'PENDING'}
                    </Text>
                  </View>
                  <Text style={styles.compMeta}>{featuredCompetition.endsIn}</Text>
                </View>
                <Text style={styles.compTitle}>{featuredCompetition.title}</Text>
                <View style={styles.vsMiniTrack}>
                  <View
                    style={[
                      styles.vsMiniFill,
                      { width: `${Math.max(featuredCompetition.challengerProgress, 12)}%` },
                    ]}
                  />
                </View>
                <View style={styles.compBottomRow}>
                  <Text style={styles.compScore}>
                    {featuredCompetition.challengerClubName} · {featuredCompetition.challengerScore}
                  </Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </View>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Join or Challenge a Club"
                style={({ pressed }) => [styles.sportRowCard, pressed && styles.pressed]}
                onPress={() => navigation?.navigate?.('Club')}
              >
                <View style={[styles.sportIconBox, { backgroundColor: '#1C1C1E' }]}>
                  <Ionicons name="trophy-outline" size={19} color="#FFFFFF" />
                </View>
                <View style={styles.listInfo}>
                  <Text style={styles.listTitle}>
                    {dailyStats.joinedClubsCount > 0
                      ? `${dailyStats.joinedClubsCount} Club Joined — Start a Clash`
                      : 'Join a Fitness Club'}
                  </Text>
                  <Text style={styles.listSub}>
                    Compete fairly with Balancing Equalizer scoring
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </Pressable>
            )}

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Quick Start</Text>
              <Text style={styles.sectionSub}>
                {displayGoal ? `Tailored for ${displayGoal}` : 'Verified rates'}
              </Text>
            </View>
            {renderSportGrid()}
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
  pressed: {
    opacity: 0.82,
  },
  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  greeting: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  userName: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.text,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInPill: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInPillText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  content: {
    padding: 20,
    gap: 18,
    paddingBottom: 42,
  },
  setupBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  setupBannerIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  setupBannerBody: {
    flex: 1,
    gap: 2,
  },
  setupBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  setupBannerSub: {
    fontSize: 12,
    color: colors.textMuted,
  },
  // Design 1: ClubFit Black Hero (matches ClubChallengeDetailScreen)
  obsidianCard: {
    backgroundColor: '#09090B',
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: '#27272A',
    shadowColor: '#000000',
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
    gap: 16,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  emeraldLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#27272A',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  emeraldDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#12B76A',
  },
  emeraldLiveText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  heroMetaText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  heroGoalChip: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroGoalChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E5E7EB',
  },
  heroHeadline: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 30,
    letterSpacing: -0.5,
  },
  heroSubLight: {
    fontSize: 13,
    lineHeight: 19,
    color: '#A1A1AA',
  },
  heroKpiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroGiantScore: {
    fontSize: 44,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 48,
    letterSpacing: -1.2,
    fontVariant: ['tabular-nums'],
  },
  heroGiantUnit: {
    fontSize: 15,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  goalPercentPill: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
  },
  goalPercentNum: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  goalPercentLbl: {
    fontSize: 9,
    fontWeight: '800',
    color: '#9CA3AF',
    letterSpacing: 0.5,
  },
  emeraldTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: '#27272A',
    overflow: 'hidden',
  },
  emeraldTrackFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  darkMetricsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#18181B',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  darkMetricCell: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  darkMetricVal: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  darkMetricLbl: {
    fontSize: 11,
    fontWeight: '600',
    color: '#A1A1AA',
  },
  darkMetricDivider: {
    width: 1,
    height: 26,
    backgroundColor: '#27272A',
  },
  heroBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  whiteCtaBtn: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  whiteCtaBtnFull: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  playCircleDark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whiteCtaText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#000000',
  },
  glassSecondaryBtn: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 14,
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#3F3F46',
  },
  glassSecondaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  // Elevated White Cards & Mini Chart
  elevatedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
    gap: 12,
  },
  cardSplitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  eyebrowMuted: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.6,
  },
  cardBigStat: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
  },
  cardBigStatUnit: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },
  weekBarsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 7,
  },
  weekBarsRowCompact: {
    gap: 5,
    marginTop: 6,
  },
  weekBarCol: {
    alignItems: 'center',
    gap: 4,
  },
  weekBarTrack: {
    width: 10,
    height: 46,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  weekBarTrackCompact: {
    width: 8,
    height: 30,
  },
  weekBarFill: {
    width: '100%',
    borderRadius: 999,
  },
  weekBarDay: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  weekBarDayActive: {
    color: colors.text,
    fontWeight: '800',
  },
  // Competition Card
  compTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  compStatusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  compStatusLive: {
    backgroundColor: '#12B76A',
  },
  compStatusPending: {
    backgroundColor: '#D97706',
  },
  compStatusText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  compMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  compTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  vsMiniTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
    overflow: 'hidden',
  },
  vsMiniFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#09090B',
  },
  compBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  compScore: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  // Section Headers
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  sectionSub: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  // Sport Quick Start Cards & Rows
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  sportGridCard: {
    width: '48.2%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000000',
    shadowOpacity: 0.035,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
    gap: 6,
  },
  quickTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  sportIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  rateBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  quickTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  quickMeta: {
    fontSize: 12,
    color: colors.textMuted,
  },
  quickFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  quickTag: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B5563',
  },
  cardList: {
    gap: 10,
  },
  sportRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000000',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
    gap: 12,
  },
  listCardLocked: {
    backgroundColor: '#FAFAFA',
    opacity: 0.88,
  },
  listInfo: {
    flex: 1,
    gap: 2,
  },
  listTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  listSub: {
    fontSize: 12,
    color: colors.textMuted,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillDark: {
    backgroundColor: '#1C1C1E',
  },
  pillMuted: {
    backgroundColor: '#F3F4F6',
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  pillTextDark: {
    color: '#FFFFFF',
  },
  pillTextMuted: {
    color: colors.textMuted,
  },
});
