// # Actor: Registered User / Guest (US #25 Set Fitness Goals, US #49 Guest Home)
// Boundary Screen: Home tab (Today's Scoreboard, Club Pulse, and Up Next & Reminders)
// Controllers used: HomeController.ts, GuestController.ts, LogoutController.ts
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
  ClubHomeSnapshot,
  ClubPulseFeedItem,
  DailyActivityStats,
  HomeController,
  HomeNextSession,
  HomeReminderCue,
} from '../control/HomeController';
import { LogoutController } from '../control/LogoutController';
import { MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY } from '../control/RecordController';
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

const INK = '#111113';
const LIVE_GREEN = '#12B76A';
const WARN_AMBER = '#D97706';
const ALERT_RED = '#DC2626';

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
  const [clubSnapshot, setClubSnapshot] = useState<ClubHomeSnapshot>(() =>
    homeController.getClubSnapshot(),
  );
  const [pulseFeed, setPulseFeed] = useState<ClubPulseFeedItem[]>(() =>
    homeController.getClubPulseFeed(isGuest ? undefined : route?.params?.user),
  );
  const [reminderCue, setReminderCue] = useState<HomeReminderCue | undefined>(undefined);
  const [nextSession, setNextSession] = useState<HomeNextSession | undefined>(undefined);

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

  // Refresh today's scoreboard stats, club pulse feed, and reminders whenever Home comes into focus
  useFocusEffect(
    useCallback(() => {
      setDailyStats(homeController.getDailyStats(user));
      setFeaturedCompetition(homeController.getFeaturedCompetition());
      setClubSnapshot(homeController.getClubSnapshot());
      setPulseFeed(homeController.getClubPulseFeed(user));

      if (!isGuest) {
        let active = true;
        homeController
          .getTodaysReminder(user?.accountId, user?.age)
          .then(({ reminder, nextSession: next }) => {
            if (!active) return;
            setReminderCue(reminder);
            setNextSession(next);
          })
          .catch(() => {});
        return () => {
          active = false;
        };
      }
      return undefined;
    }, [isGuest, user]),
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

  // Save updated fitness profile metrics (height, weight, goal, activity level) and refresh Home stats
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

  // Log out via LogoutController (US #21) and reset navigation back to Welcome screen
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

  // Confirm log-out dialog before ending session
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

  const userName = user?.username || 'Athlete';
  const displayGoal = user?.fitnessGoal
    ? GOAL_LABELS[user.fitnessGoal] || user.fitnessGoal
    : null;

  // Daily goal progress (%) and Daily Points Limit progress (0 to 500 pts from RecordController)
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
  const capPct = Math.min(
    100,
    Math.round((capPointsUsed / MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY) * 100),
  );
  const filledSegments = Math.max(0, Math.min(10, Math.round(capPct / 10)));
  const todayDateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  // Club Pulse scoreline split
  const isInternalComp = featuredCompetition?.competitionType === 'internal';
  const challengerProg = Math.max(featuredCompetition?.challengerProgress ?? 50, 8);
  const opponentProg = Math.max(featuredCompetition?.opponentProgress ?? 50, 8);
  const splitLeftPct = Math.round(
    (challengerProg / Math.max(1, challengerProg + opponentProg)) * 100,
  );

  const pulseDotColor =
    featuredCompetition?.status === 'active'
      ? LIVE_GREEN
      : clubSnapshot.actionableAdminInvitesCount > 0 ||
        featuredCompetition?.status === 'pending'
      ? WARN_AMBER
      : clubSnapshot.primaryClub
      ? INK
      : '#9CA3AF';

  const pulseRightBadge = featuredCompetition
    ? featuredCompetition.status === 'active'
      ? 'LIVE CLASH'
      : 'PENDING'
    : clubSnapshot.primaryClub
    ? `${clubSnapshot.primaryClub.membersCount} MEMBERS`
    : 'NO CLUB YET';

  const reminderDotColor =
    reminderCue?.severity === 'danger'
      ? ALERT_RED
      : reminderCue?.severity === 'warning'
      ? WARN_AMBER
      : reminderCue?.severity === 'success'
      ? LIVE_GREEN
      : INK;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* Top Header */}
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
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting} numberOfLines={1}>
              {isGuest
                ? 'GUEST PREVIEW'
                : clubSnapshot.primaryClub
                ? `${todayDateLabel.toUpperCase()} · ${clubSnapshot.primaryClub.name.toUpperCase()}`
                : todayDateLabel.toUpperCase()}
            </Text>
            <Text style={styles.userName} numberOfLines={1}>
              {isGuest ? 'ClubFit' : userName}
            </Text>
          </View>
        </Pressable>

        {isGuest ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign In"
            hitSlop={8}
            android_ripple={{ color: '#3F3F46' }}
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
              android_ripple={{ color: '#E5E7EB', borderless: true }}
              onPress={() => openParentScreen('Profile', { user, isGuest })}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            >
              <Ionicons name="person-outline" size={19} color={colors.text} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Log Out"
              hitSlop={6}
              android_ripple={{ color: '#E5E7EB', borderless: true }}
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
        {/* Incomplete Profile Nudge (compact 1-row hairline bar) */}
        {!isGuest && isProfileIncomplete && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Complete your fitness profile"
            android_ripple={{ color: '#E5E7EB' }}
            style={({ pressed }) => [styles.compactNoticeBar, pressed && styles.pressed]}
            onPress={() => setSetupVisible(true)}
          >
            <Ionicons name="person-add-outline" size={16} color={INK} />
            <Text style={styles.compactNoticeText} numberOfLines={1}>
              Complete height, weight & goal for accurate calories
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </Pressable>
        )}

        {/* ================================================================
            1. TODAY'S SCOREBOARD (Effort Points, Active Time, Daily Points Limit)
           ================================================================ */}
        <View style={styles.editorialCard}>
          <View style={styles.editorialTopBar}>
            <View style={styles.dotLabelRow}>
              <View style={[styles.statusDot, { backgroundColor: LIVE_GREEN }]} />
              <Text style={styles.editorialEyebrow}>
                {isGuest ? 'CLUBFIT · PREVIEW' : "TODAY'S SCOREBOARD"}
              </Text>
            </View>
            {isGuest ? (
              <Text style={styles.editorialMeta}>FAIR EQUALIZER</Text>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit fitness goal"
                hitSlop={8}
                onPress={() => setSetupVisible(true)}
              >
                <Text style={styles.editorialMetaLink}>
                  {displayGoal
                    ? `${displayGoal}${user?.bmi ? ` · BMI ${user.bmi}` : ''}`
                    : 'Set Goal'}
                </Text>
              </Pressable>
            )}
          </View>

          {isGuest ? (
            <View style={styles.guestBody}>
              <Text style={styles.editorialHeadline}>
                Fair Effort Points.{'\n'}Equalized Club Competition.
              </Text>
              <Text style={styles.mutedBody}>
                Track workouts live with the Record tab below, or create a free account to save stats and join club clashes.
              </Text>
              <View style={styles.twoBtnRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Create Account"
                  android_ripple={{ color: '#3F3F46' }}
                  style={({ pressed }) => [styles.inkBtn, pressed && styles.pressed]}
                  onPress={() => navigateToAuth('SignUp')}
                >
                  <Text style={styles.inkBtnText}>Create Account</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Log In"
                  android_ripple={{ color: '#E5E7EB' }}
                  style={({ pressed }) => [styles.outlineBtn, pressed && styles.pressed]}
                  onPress={() => navigateToAuth('Login')}
                >
                  <Text style={styles.outlineBtnText}>Log In</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <>
              <View style={styles.ledgerGrid}>
                <View style={styles.ledgerCell}>
                  <Text style={styles.ledgerNum}>{dailyStats.effortPoints}</Text>
                  <Text style={styles.ledgerLbl}>EFFORT PTS</Text>
                </View>
                <View style={styles.hairlineV} />
                <View style={styles.ledgerCell}>
                  <Text style={styles.ledgerNum}>{dailyStats.activeMinutes}m</Text>
                  <Text style={styles.ledgerLbl}>ACTIVE</Text>
                </View>
                <View style={styles.hairlineV} />
                <View style={styles.ledgerCell}>
                  <Text style={styles.ledgerNum}>{minutesPct}%</Text>
                  <Text style={styles.ledgerLbl}>DAILY GOAL</Text>
                </View>
              </View>

              {/* Segmented 10-Block Daily Points Progress */}
              <View style={styles.segmentWrap}>
                <View style={styles.rowBetween}>
                  <Text style={styles.editorialMeta}>DAILY POINTS LIMIT</Text>
                  <Text style={styles.editorialMetaStrong}>
                    {capPointsUsed} / {MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY} PTS
                  </Text>
                </View>
                <View style={styles.segmentRow}>
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <View
                      key={idx}
                      style={[
                        styles.segmentBlock,
                        idx < filledSegments && styles.segmentBlockActive,
                      ]}
                    />
                  ))}
                </View>
                <View style={styles.rowBetween}>
                  <Text style={styles.microMeta}>
                    {dailyStats.caloriesBurned} kcal burned · {dailyStats.workoutsToday}{' '}
                    session{dailyStats.workoutsToday === 1 ? '' : 's'} today
                  </Text>
                  <Text style={styles.microMeta}>
                    Target {dailyStats.activeMinutesTarget}m
                  </Text>
                </View>
              </View>
            </>
          )}
        </View>

        {/* ================================================================
            2. CLUB PULSE (Live Scoreline + Invites + Teammate Activity Feed)
           ================================================================ */}
        <View style={styles.editorialCard}>
          <View style={styles.editorialTopBar}>
            <View style={styles.dotLabelRow}>
              <View style={[styles.statusDot, { backgroundColor: pulseDotColor }]} />
              <Text style={styles.editorialEyebrow}>CLUB PULSE</Text>
            </View>
            <Text style={styles.editorialMeta}>{pulseRightBadge}</Text>
          </View>

          {/* A. Actionable Pending Club Admin Invite Alert */}
          {!isGuest && clubSnapshot.actionableAdminInvitesCount > 0 && featuredCompetition && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Respond to pending club challenge invite"
              android_ripple={{ color: '#FEF3C7' }}
              style={({ pressed }) => [styles.inviteStrip, pressed && styles.pressed]}
              onPress={() =>
                openParentScreen('ClubChallengeDetail', {
                  challenge: featuredCompetition,
                  isGuest: false,
                })
              }
            >
              <Ionicons name="mail-unread-outline" size={16} color={WARN_AMBER} />
              <Text style={styles.inviteStripText} numberOfLines={1}>
                {clubSnapshot.actionableAdminInvitesCount} pending challenge invite
                {clubSnapshot.actionableAdminInvitesCount === 1 ? '' : 's'} awaiting response
              </Text>
              <Ionicons name="chevron-forward" size={15} color={WARN_AMBER} />
            </Pressable>
          )}

          {/* B. Tight Live Clash Scoreline (when an active or pending clash exists) */}
          {featuredCompetition && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open live scoreline for ${featuredCompetition.title}`}
              android_ripple={{ color: '#F3F4F6' }}
              style={({ pressed }) => [styles.scorelineBlock, pressed && styles.pressed]}
              onPress={() =>
                openParentScreen('ClubChallengeDetail', {
                  challenge: featuredCompetition,
                  isGuest,
                })
              }
            >
              <View style={styles.rowBetween}>
                <Text style={styles.scorelineTitle} numberOfLines={1}>
                  {featuredCompetition.title}
                </Text>
                <Text style={styles.microMeta}>{featuredCompetition.endsIn}</Text>
              </View>

              {isInternalComp ? (
                <View style={{ gap: 8 }}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.vsName}>{featuredCompetition.hostClubName}</Text>
                    <Text style={styles.vsScore}>{featuredCompetition.challengerScore}</Text>
                  </View>
                  <View style={styles.dualTrack}>
                    <View
                      style={[styles.dualTrackLeft, { width: `${challengerProg}%` }]}
                    />
                  </View>
                </View>
              ) : (
                <View style={{ gap: 8 }}>
                  <View style={styles.vsRow}>
                    <View style={styles.vsCol}>
                      <Text style={styles.vsName} numberOfLines={1}>
                        {featuredCompetition.challengerClubName}
                      </Text>
                      <Text style={styles.vsScore}>
                        {featuredCompetition.challengerScore}
                      </Text>
                    </View>
                    <View style={styles.vsBadge}>
                      <Text style={styles.vsBadgeText}>VS</Text>
                    </View>
                    <View style={[styles.vsCol, { alignItems: 'flex-end' }]}>
                      <Text style={styles.vsName} numberOfLines={1}>
                        {featuredCompetition.opponentClubName || 'Rival Club'}
                      </Text>
                      <Text style={styles.vsScore}>
                        {featuredCompetition.opponentScore}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.dualTrack}>
                    <View
                      style={[styles.dualTrackLeft, { width: `${splitLeftPct}%` }]}
                    />
                    <View style={styles.dualTrackGap} />
                    <View
                      style={[
                        styles.dualTrackRight,
                        { width: `${100 - splitLeftPct}%` },
                      ]}
                    />
                  </View>
                </View>
              )}
            </Pressable>
          )}

          {/* C. Live Feed Items (Clubmates' workouts, posts & today's sessions) OR Compact Status Row */}
          {pulseFeed.length > 0 ? (
            <View>
              {pulseFeed.map((item, idx) => (
                <View
                  key={item.id}
                  style={[
                    styles.feedRow,
                    (idx > 0 || Boolean(featuredCompetition)) && styles.rowDividerTop,
                  ]}
                >
                  <View
                    style={[
                      styles.feedAvatar,
                      item.kind === 'self' && styles.feedAvatarSelf,
                    ]}
                  >
                    <Text
                      style={[
                        styles.feedAvatarText,
                        item.kind === 'self' && { color: '#FFFFFF' },
                      ]}
                    >
                      {item.avatarText}
                    </Text>
                  </View>
                  <View style={styles.feedBody}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.feedActor} numberOfLines={1}>
                        {item.actorName}{' '}
                        <Text style={styles.feedClub}>· {item.clubName}</Text>
                      </Text>
                      <Text style={styles.microMeta}>{item.timeLabel}</Text>
                    </View>
                    <Text style={styles.feedSummary} numberOfLines={2}>
                      {item.summary}
                    </Text>
                  </View>
                  {item.metricBadge ? (
                    <View style={styles.metricChip}>
                      <Text style={styles.metricChipText}>{item.metricBadge}</Text>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          ) : clubSnapshot.primaryClub && !isGuest ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open ${clubSnapshot.primaryClub.name}`}
              android_ripple={{ color: '#F3F4F6' }}
              style={({ pressed }) => [
                styles.quietStatusRow,
                Boolean(featuredCompetition) && styles.rowDividerTop,
                pressed && styles.pressed,
              ]}
              onPress={() =>
                openParentScreen('ClubDetail', {
                  club: clubSnapshot.primaryClub,
                  mode: 'details',
                  isGuest: false,
                })
              }
            >
              <View style={styles.quietIconBox}>
                <Ionicons name="people-outline" size={17} color={INK} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.feedActor} numberOfLines={1}>
                  {clubSnapshot.primaryClub.name} ·{' '}
                  {clubSnapshot.isClubAdmin ? 'Admin' : 'Member'}
                </Text>
                <Text style={styles.microMeta}>
                  No teammate workouts yet today — live sessions appear here automatically.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Join or explore a club"
              android_ripple={{ color: '#F3F4F6' }}
              style={({ pressed }) => [
                styles.quietStatusRow,
                Boolean(featuredCompetition) && styles.rowDividerTop,
                pressed && styles.pressed,
              ]}
              onPress={() => navigation?.navigate?.('Club')}
            >
              <View style={styles.quietIconBox}>
                <Ionicons name="scale-outline" size={17} color={INK} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.feedActor}>
                  {isGuest ? 'Club Pulse & Equalizer Wars' : 'Not in a club yet'}
                </Text>
                <Text style={styles.microMeta}>
                  {isGuest
                    ? 'Sign in or browse Clubs below to see live clashes & teammate updates.'
                    : 'Join or create a club in the Clubs tab to see live clashes & teammate activity here.'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </Pressable>
          )}
        </View>

        {/* ================================================================
            3. UP NEXT & SMART REMINDER (Registered) OR Guest Access Guide
           ================================================================ */}
        {isGuest ? (
          <View style={styles.editorialCard}>
            <View style={styles.editorialTopBar}>
              <Text style={styles.editorialEyebrow}>GUEST ACCESS</Text>
              <Text style={styles.editorialMeta}>PREVIEW MODE</Text>
            </View>
            {guestTeaserFeatures.map((feat, idx) => (
              <Pressable
                key={feat.id}
                accessibilityRole="button"
                accessibilityLabel={feat.title}
                android_ripple={{ color: '#F3F4F6' }}
                style={({ pressed }) => [
                  styles.guestRow,
                  idx > 0 && styles.rowDividerTop,
                  !feat.accessible && styles.rowLocked,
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
                <Ionicons
                  name={feat.icon}
                  size={18}
                  color={feat.accessible ? INK : colors.textMuted}
                />
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={styles.feedActor}>{feat.title}</Text>
                  <Text style={styles.microMeta}>{feat.subtitle}</Text>
                </View>
                <View
                  style={[
                    styles.pill,
                    feat.accessible ? styles.pillDark : styles.pillMuted,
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
        ) : (
          (reminderCue || nextSession) && (
            <View style={styles.editorialCard}>
              <View style={styles.editorialTopBar}>
                <View style={styles.dotLabelRow}>
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: reminderCue ? reminderDotColor : INK },
                    ]}
                  />
                  <Text style={styles.editorialEyebrow}>UP NEXT & REMINDERS</Text>
                </View>
                <Text style={styles.editorialMeta}>
                  {nextSession?.isToday ? 'TODAY' : nextSession?.day.toUpperCase() || 'SMART CUE'}
                </Text>
              </View>

              {nextSession && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Start scheduled ${nextSession.title}`}
                  android_ripple={{ color: '#F3F4F6' }}
                  style={({ pressed }) => [styles.cueRow, pressed && styles.pressed]}
                  onPress={() =>
                    navigation?.navigate?.('Record', { routine: nextSession.title })
                  }
                >
                  <View style={styles.quietIconBox}>
                    <Ionicons name="time-outline" size={17} color={INK} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.feedActor}>{nextSession.title}</Text>
                    <Text style={styles.microMeta}>
                      {nextSession.isToday ? 'Today' : nextSession.day} · {nextSession.time} ·{' '}
                      {nextSession.durationMinutes} min · {nextSession.intensity}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </Pressable>
              )}

              {reminderCue && (
                <View
                  style={[
                    styles.reminderBox,
                    Boolean(nextSession) && styles.rowDividerTop,
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <View style={styles.dotLabelRow}>
                      <View
                        style={[
                          styles.statusDot,
                          { backgroundColor: reminderDotColor },
                        ]}
                      />
                      <Text style={styles.reminderTitle} numberOfLines={1}>
                        {reminderCue.title}
                      </Text>
                    </View>
                    <Text style={styles.microMeta}>{reminderCue.timeLabel}</Text>
                  </View>
                  <Text style={styles.reminderMsg} numberOfLines={2}>
                    {reminderCue.message}
                  </Text>
                </View>
              )}
            </View>
          )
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
    backgroundColor: '#FAFAFA',
  },
  pressed: {
    opacity: 0.82,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dotLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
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
    flex: 1,
    paddingRight: 8,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  greeting: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  userName: {
    fontSize: 19,
    fontWeight: '800',
    color: INK,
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
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInPillText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  content: {
    padding: 18,
    gap: 16,
    paddingBottom: 36,
  },
  // Compact Profile Setup Bar
  compactNoticeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    minHeight: 46,
  },
  compactNoticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: INK,
  },
  // Editorial Scoreboard Card
  editorialCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  editorialTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FAFAFA',
  },
  editorialEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: INK,
    letterSpacing: 0.9,
  },
  editorialMeta: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.6,
  },
  editorialMetaStrong: {
    fontSize: 11,
    fontWeight: '800',
    color: INK,
    fontVariant: ['tabular-nums'],
  },
  editorialMetaLink: {
    fontSize: 11,
    fontWeight: '800',
    color: INK,
  },
  microMeta: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '500',
  },
  // Today's Scoreboard Grid
  ledgerGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  ledgerCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 18,
    gap: 4,
  },
  hairlineV: {
    width: 1,
    backgroundColor: '#E5E7EB',
  },
  ledgerNum: {
    fontSize: 27,
    fontWeight: '900',
    color: INK,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.7,
  },
  ledgerLbl: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.7,
  },
  segmentWrap: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 4,
  },
  segmentBlock: {
    flex: 1,
    height: 7,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
  },
  segmentBlockActive: {
    backgroundColor: INK,
  },
  // Guest Header Block
  guestBody: {
    padding: 18,
    gap: 12,
  },
  editorialHeadline: {
    fontSize: 23,
    fontWeight: '900',
    color: INK,
    lineHeight: 29,
    letterSpacing: -0.6,
  },
  mutedBody: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
  },
  twoBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  inkBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inkBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  outlineBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: INK,
  },
  // Club Pulse Block
  inviteStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
    backgroundColor: '#FFFBEB',
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
  },
  inviteStripText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
  scorelineBlock: {
    padding: 16,
    gap: 10,
  },
  scorelineTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: INK,
  },
  vsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  vsCol: {
    flex: 1,
    gap: 2,
  },
  vsName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  vsScore: {
    fontSize: 18,
    fontWeight: '900',
    color: INK,
    fontVariant: ['tabular-nums'],
  },
  vsBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FAFAFA',
  },
  vsBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: INK,
  },
  dualTrack: {
    height: 6,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    flexDirection: 'row',
    overflow: 'hidden',
  },
  dualTrackLeft: {
    height: '100%',
    backgroundColor: INK,
  },
  dualTrackGap: {
    width: 2,
    backgroundColor: '#FFFFFF',
  },
  dualTrackRight: {
    height: '100%',
    backgroundColor: '#9CA3AF',
  },
  rowDividerTop: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  feedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 11,
  },
  feedAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedAvatarSelf: {
    backgroundColor: INK,
    borderColor: INK,
  },
  feedAvatarText: {
    fontSize: 11,
    fontWeight: '800',
    color: INK,
  },
  feedBody: {
    flex: 1,
    gap: 2,
  },
  feedActor: {
    fontSize: 13,
    fontWeight: '800',
    color: INK,
  },
  feedClub: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  feedSummary: {
    fontSize: 12,
    color: '#374151',
    lineHeight: 17,
  },
  metricChip: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  metricChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: INK,
    fontVariant: ['tabular-nums'],
  },
  quietStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
    minHeight: 60,
  },
  quietIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Up Next & Reminders
  cueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
    minHeight: 62,
  },
  reminderBox: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 5,
    backgroundColor: '#FAFAFA',
  },
  reminderTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: INK,
  },
  reminderMsg: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textMuted,
  },
  // Guest Rows
  guestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
    minHeight: 58,
  },
  rowLocked: {
    backgroundColor: '#FAFAFA',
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
    backgroundColor: INK,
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
