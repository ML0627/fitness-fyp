// Boundary Screen: Schedule & Smart Reminders (Use Case #26 ReceiveNotification + Workout Scheduler)
// Opened from: MainTabNavigator ("Schedule" tab) or HomeScreen smart reminder banner
// Uses UML BCE chain: ReceiveNotification -> ReceiveNotificationController -> ReminderNotification
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivePlanMetaDTO } from '../../services/reminderService';
import {
  ACTIVITY_DISPLAY_LABELS,
  GOAL_DISPLAY_LABELS,
  PlanLengthWeeks,
  sharedFitnessPlanGenerator,
} from '../control/GenerateFitnessPlanController';
import {
  GuestRestrictedFeature,
  guestController,
} from '../control/GuestController';
import {
  ScheduleCategory,
  SmartReminderSettings,
  WEEK_DAYS,
  WeekDay,
  WorkoutIntensity,
  WorkoutScheduleItem,
  sharedReceiveNotificationController,
} from '../control/ReceiveNotificationController';
import { Account, ActivityLevel, FitnessGoal } from '../entity/Account';
import { ReminderNotification } from '../entity/ReminderNotification';
import { colors } from '../theme/colors';
import { sharedReceiveNotificationBoundary } from './ReceiveNotification';
import GuestSignUpModal from './components/GuestSignUpModal';
import PrimaryButton from './components/PrimaryButton';

interface ScheduleScreenProps {
  navigation?: any;
  route?: {
    params?: {
      user?: Account;
      isGuest?: boolean;
    };
  };
}

const TIME_PRESETS = ['06:30 AM', '07:30 AM', '12:30 PM', '06:00 PM', '08:00 PM'];
const CATEGORIES: ScheduleCategory[] = ['Cardio', 'Strength', 'Mobility', 'Rest'];
const INTENSITIES: WorkoutIntensity[] = ['Light', 'Moderate', 'High'];
const PLAN_LENGTH_OPTIONS: PlanLengthWeeks[] = [2, 4, 8, 12];
const GOAL_OPTIONS: FitnessGoal[] = [
  'weight_loss',
  'build_muscle',
  'stay_fit',
  'improve_endurance',
  'increase_strength',
];
const ACTIVITY_OPTIONS: ActivityLevel[] = [
  'sedentary',
  'lightly_active',
  'moderately_active',
  'very_active',
];

export default function ScheduleScreen(props: ScheduleScreenProps) {
  const navigation = props.navigation;
  const route = props.route;
  const user = route?.params?.user;
  const isGuest = guestController.isGuest(user, route?.params?.isGuest);
  const accountId = user?.accountId || 'guest';

  const [reminders, setReminders] = useState<ReminderNotification[]>([]);
  const [schedules, setSchedules] = useState<WorkoutScheduleItem[]>([]);
  const [settings, setSettings] = useState<SmartReminderSettings>({
    accountId,
    dailyCalorieTarget: 600,
    maxConsecutiveHardDays: 3,
    upcomingLeadMinutes: 30,
    missedGraceMinutes: 60,
    quietHoursStart: '22:00',
    quietHoursEnd: '06:30',
    overworkedAlertEnabled: true,
    underperformingAlertEnabled: true,
    skipGuardEnabled: true,
    positivePraiseEnabled: true,
  });
  const [summary, setSummary] = useState<{
    completedCount: number;
    totalPlannedCount: number;
    skippedCount: number;
    highIntensityCount: number;
    todayCaloriesLogged: number;
    dailyCalorieTarget: number;
    loadStatus: 'Overworked' | 'Behind Goal' | 'Goal Hit' | 'Balanced' | 'Recovery';
  }>({
    completedCount: 0,
    totalPlannedCount: 0,
    skippedCount: 0,
    highIntensityCount: 0,
    todayCaloriesLogged: 0,
    dailyCalorieTarget: 600,
    loadStatus: 'Balanced',
  });

  const [inboxFilter, setInboxFilter] = useState<'all' | 'unread'>('all');
  const [dayFilter, setDayFilter] = useState<'All' | WeekDay>('All');

  // Add / Edit Schedule Modal state
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDay, setDraftDay] = useState<WeekDay>('Mon');
  const [draftTime, setDraftTime] = useState('06:00 PM');
  const [draftCategory, setDraftCategory] = useState<ScheduleCategory>('Cardio');
  const [draftIntensity, setDraftIntensity] = useState<WorkoutIntensity>('Moderate');
  const [draftDuration, setDraftDuration] = useState('30');
  const [draftCalories, setDraftCalories] = useState('300');

  // Smart Rules Settings Modal state
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [draftCalTarget, setDraftCalTarget] = useState('600');
  const [draftHardDays, setDraftHardDays] = useState('3');

  // Personalised Fitness Plan Generator Modal state
  const [activePlanMeta, setActivePlanMeta] = useState<ActivePlanMetaDTO | undefined>(
    undefined,
  );
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [planGoal, setPlanGoal] = useState<FitnessGoal>(
    user?.fitnessGoal || 'stay_fit',
  );
  const [planActivity, setPlanActivity] = useState<ActivityLevel>(
    user?.activityLevel || 'moderately_active',
  );
  const [planWeeks, setPlanWeeks] = useState<PlanLengthWeeks>(4);
  const [planStartWeek, setPlanStartWeek] = useState<number>(1);
  const [planCustomCalories, setPlanCustomCalories] = useState<string>('');

  const [guestModalFeature, setGuestModalFeature] =
    useState<GuestRestrictedFeature | null>(null);

  const loadAll = useCallback(async () => {
    // Call UML Boundary method: ReceiveNotification.viewReminders(accountId)
    const due = await sharedReceiveNotificationBoundary.viewReminders(
      accountId,
      user?.age,
    );
    const [sch, cfg, sum, planMeta] = await Promise.all([
      sharedReceiveNotificationController.getSchedules(accountId),
      sharedReceiveNotificationController.getSettings(accountId),
      sharedReceiveNotificationController.getSummaryMetrics(accountId),
      sharedReceiveNotificationController.getActivePlanMeta(accountId),
    ]);
    setReminders(due);
    setSchedules(sch);
    setSettings(cfg);
    setSummary(sum);
    setActivePlanMeta(planMeta);
  }, [accountId, user?.age]);

  useEffect(() => {
    loadAll();
    const unsub = sharedReceiveNotificationController.subscribe(() => {
      loadAll();
    });
    return unsub;
  }, [loadAll]);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll]),
  );

  function navigateToAuth(screen: 'SignUp' | 'Login') {
    setGuestModalFeature(null);
    const parentNav = navigation?.getParent?.();
    if (parentNav?.navigate) {
      parentNav.navigate(screen);
    } else if (navigation?.navigate) {
      navigation.navigate(screen);
    }
  }

  // ---------- Reminder Notification Handlers ----------

  async function handleReminderPress(rem: ReminderNotification) {
    if (!rem.getIsRead()) {
      await sharedReceiveNotificationController.markAsRead(
        accountId,
        rem.getNotificationId(),
      );
    }
  }

  async function handleReminderAction(rem: ReminderNotification) {
    await sharedReceiveNotificationController.markAsRead(
      accountId,
      rem.getNotificationId(),
    );

    if (rem.actionType === 'start_workout') {
      navigation?.navigate?.('Record');
      return;
    }

    if (rem.actionType === 'view_schedule') {
      setDayFilter('All');
      return;
    }

    if (isGuest) {
      setGuestModalFeature('schedule');
      return;
    }

    if (rem.actionType === 'schedule_rest') {
      const msg = await sharedReceiveNotificationController.convertNextHardSessionToRest(
        accountId,
      );
      Alert.alert('Rest Day Activated', msg);
      return;
    }

    if (rem.actionType === 'reschedule_workout') {
      const msg = await sharedReceiveNotificationController.rescheduleToTomorrow(
        accountId,
        rem.relatedScheduleId,
      );
      if (msg) {
        Alert.alert('Workout Rescheduled', msg);
      } else {
        Alert.alert('Rescheduled', 'Your skipped session was moved to tomorrow.');
      }
    }
  }

  async function handleDismissReminder(rem: ReminderNotification) {
    if (isGuest) {
      setGuestModalFeature('notifications');
      return;
    }
    await sharedReceiveNotificationController.dismissReminder(
      accountId,
      rem.getNotificationId(),
    );
  }

  async function handleMarkAllRead() {
    if (isGuest) {
      setGuestModalFeature('notifications');
      return;
    }
    await sharedReceiveNotificationController.markAllAsRead(accountId);
  }

  // ---------- Schedule CRUD Handlers ----------

  function openAddScheduleModal() {
    if (isGuest) {
      setGuestModalFeature('schedule');
      return;
    }
    setEditingScheduleId(null);
    setDraftTitle('');
    setDraftDay('Mon');
    setDraftTime('06:00 PM');
    setDraftCategory('Cardio');
    setDraftIntensity('Moderate');
    setDraftDuration('30');
    setDraftCalories('300');
    setShowScheduleModal(true);
  }

  function openEditScheduleModal(item: WorkoutScheduleItem) {
    if (isGuest) {
      setGuestModalFeature('schedule');
      return;
    }
    setEditingScheduleId(item.id);
    setDraftTitle(item.title);
    setDraftDay(item.day);
    setDraftTime(item.time);
    setDraftCategory(item.category);
    setDraftIntensity(item.intensity);
    setDraftDuration(String(item.durationMinutes));
    setDraftCalories(String(item.targetCalories));
    setShowScheduleModal(true);
  }

  async function handleSaveSchedule() {
    const dur = parseInt(draftDuration, 10);
    const cal = parseInt(draftCalories, 10);
    if (draftTitle.trim().length < 2) {
      Alert.alert('Missing Title', 'Enter a workout title (at least 2 characters).');
      return;
    }
    if (isNaN(dur) || dur < 0 || dur > 300) {
      Alert.alert('Invalid Duration', 'Enter duration between 0 and 300 minutes.');
      return;
    }
    if (isNaN(cal) || cal < 0 || cal > 3000) {
      Alert.alert('Invalid Calories', 'Enter target calories between 0 and 3000 kcal.');
      return;
    }

    if (editingScheduleId) {
      await sharedReceiveNotificationController.updateSchedule(
        accountId,
        editingScheduleId,
        {
          title: draftTitle.trim(),
          day: draftDay,
          time: draftTime.trim() || '06:00 PM',
          category: draftCategory,
          intensity: draftCategory === 'Rest' ? 'Light' : draftIntensity,
          durationMinutes: dur,
          targetCalories: cal,
        },
      );
    } else {
      const res = await sharedReceiveNotificationController.addSchedule(accountId, {
        title: draftTitle.trim(),
        day: draftDay,
        time: draftTime.trim() || '06:00 PM',
        category: draftCategory,
        intensity: draftCategory === 'Rest' ? 'Light' : draftIntensity,
        durationMinutes: dur,
        targetCalories: cal,
      });
      if (!res.ok) {
        Alert.alert('Error', res.error || 'Could not add workout schedule.');
        return;
      }
    }
    setShowScheduleModal(false);
  }

  function handleDeleteSchedule(item: WorkoutScheduleItem) {
    if (isGuest) {
      setGuestModalFeature('schedule');
      return;
    }
    Alert.alert('Remove Schedule', `Delete "${item.title}" (${item.day})?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          sharedReceiveNotificationController.deleteSchedule(accountId, item.id),
      },
    ]);
  }

  async function handleToggleComplete(item: WorkoutScheduleItem) {
    if (isGuest) {
      setGuestModalFeature('schedule');
      return;
    }
    const nextStatus = item.status === 'completed' ? 'planned' : 'completed';
    await sharedReceiveNotificationController.setScheduleStatus(
      accountId,
      item.id,
      nextStatus,
    );
  }

  async function handleSkipWorkout(item: WorkoutScheduleItem) {
    if (isGuest) {
      setGuestModalFeature('schedule');
      return;
    }
    if (item.status === 'skipped') {
      await sharedReceiveNotificationController.setScheduleStatus(
        accountId,
        item.id,
        'planned',
      );
      return;
    }
    await sharedReceiveNotificationController.setScheduleStatus(
      accountId,
      item.id,
      'skipped',
    );
    Alert.alert(
      'Skip Guard Triggered',
      `Smart Reminder noticed you skipped "${item.title}". Check the Smart Reminders inbox above to do a light session or reschedule it to tomorrow!`,
    );
  }

  // ---------- Personalised Plan Generator Handlers ----------

  function openPlanGeneratorModal() {
    const defaults = sharedFitnessPlanGenerator.getDefaultsFromAccount(user);
    const goalToUse = (activePlanMeta?.goal as FitnessGoal) || defaults.goal;
    const actToUse =
      (activePlanMeta?.activityLevel as ActivityLevel) || defaults.activityLevel;
    setPlanGoal(goalToUse);
    setPlanActivity(actToUse);
    setPlanWeeks(activePlanMeta?.lengthWeeks || defaults.lengthWeeks);
    setPlanStartWeek(activePlanMeta?.currentWeek || 1);
    setPlanCustomCalories(
      String(
        activePlanMeta?.recommendedDailyCalories ||
          sharedFitnessPlanGenerator.recommendDailyCalories(
            goalToUse,
            actToUse,
            user?.bmi ?? null,
          ),
      ),
    );
    setShowPlanModal(true);
  }

  async function handleGenerateAndApplyPlan() {
    if (isGuest) {
      setShowPlanModal(false);
      setGuestModalFeature('personal_plan');
      return;
    }

    const customCal = parseInt(planCustomCalories, 10);
    const generated = sharedFitnessPlanGenerator.generatePlan({
      goal: planGoal,
      activityLevel: planActivity,
      lengthWeeks: planWeeks,
      currentWeek: Math.min(planWeeks, Math.max(1, planStartWeek)),
      age: user?.age,
      bmi: user?.bmi ?? null,
      customDailyCalories: !isNaN(customCal) && customCal >= 200 ? customCal : undefined,
    });

    await sharedReceiveNotificationController.applyGeneratedPlan(
      accountId,
      generated.meta,
      generated.schedules,
      user?.age,
    );
    setShowPlanModal(false);
    setDayFilter('All');
  }

  async function handleStepPlanWeek(delta: number) {
    if (!activePlanMeta) return;
    if (isGuest) {
      setGuestModalFeature('personal_plan');
      return;
    }
    const nextWeek = Math.max(
      1,
      Math.min(activePlanMeta.lengthWeeks, activePlanMeta.currentWeek + delta),
    );
    if (nextWeek === activePlanMeta.currentWeek) return;

    const generated = sharedFitnessPlanGenerator.generatePlan({
      goal: activePlanMeta.goal as FitnessGoal,
      activityLevel: activePlanMeta.activityLevel as ActivityLevel,
      lengthWeeks: activePlanMeta.lengthWeeks,
      currentWeek: nextWeek,
      age: user?.age,
      bmi: user?.bmi ?? null,
      customDailyCalories: activePlanMeta.recommendedDailyCalories,
    });

    await sharedReceiveNotificationController.applyGeneratedPlan(
      accountId,
      generated.meta,
      generated.schedules,
      user?.age,
    );
  }

  const livePlanPreview = sharedFitnessPlanGenerator.generatePlan({
    goal: planGoal,
    activityLevel: planActivity,
    lengthWeeks: planWeeks,
    currentWeek: Math.min(planWeeks, Math.max(1, planStartWeek)),
    age: user?.age,
    bmi: user?.bmi ?? null,
    customDailyCalories: parseInt(planCustomCalories, 10) || undefined,
  });

  // ---------- Settings Modal Handlers ----------

  function openSettingsModal() {
    if (isGuest) {
      setGuestModalFeature('notifications');
      return;
    }
    setDraftCalTarget(String(settings.dailyCalorieTarget));
    setDraftHardDays(String(settings.maxConsecutiveHardDays));
    setShowSettingsModal(true);
  }

  async function handleSaveSettings() {
    const cal = parseInt(draftCalTarget, 10);
    const days = parseInt(draftHardDays, 10);
    if (isNaN(cal) || cal < 200 || cal > 3000) {
      Alert.alert('Invalid Target', 'Daily calorie goal must be 200–3000 kcal.');
      return;
    }
    if (isNaN(days) || days < 2 || days > 7) {
      Alert.alert('Invalid Limit', 'Max hard sessions before rest alert must be 2–7.');
      return;
    }
    await sharedReceiveNotificationController.updateSettings(accountId, {
      dailyCalorieTarget: cal,
      maxConsecutiveHardDays: days,
    });
    setShowSettingsModal(false);
  }

  const unreadCount = reminders.filter((r) => !r.getIsRead()).length;
  const visibleReminders =
    inboxFilter === 'unread'
      ? reminders.filter((r) => !r.getIsRead())
      : reminders;

  const visibleSchedules =
    dayFilter === 'All'
      ? schedules
      : schedules.filter((s) => s.day === dayFilter);

  const loadColor =
    summary.loadStatus === 'Overworked'
      ? '#B42318'
      : summary.loadStatus === 'Behind Goal'
      ? '#B54708'
      : '#027A48';
  const loadBg =
    summary.loadStatus === 'Overworked'
      ? '#FEF3F2'
      : summary.loadStatus === 'Behind Goal'
      ? '#FFFAEB'
      : '#ECFDF3';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <View style={styles.titleBadgeRow}>
            <Text style={styles.headerTitle}>Schedule</Text>
            {unreadCount > 0 && (
              <View style={styles.unreadCountPill}>
                <Ionicons name="notifications" size={11} color="#FFFFFF" />
                <Text style={styles.unreadCountText}>{unreadCount} due</Text>
              </View>
            )}
          </View>
          <Text style={styles.headerSubtitle}>
            Workout planner & smart coaching reminders
          </Text>
        </View>

        <View style={styles.headerRight}>
          <Pressable
            style={styles.iconBtn}
            onPress={openSettingsModal}
            accessibilityLabel="Smart Reminder Settings"
          >
            <Ionicons name="options-outline" size={19} color={colors.text} />
          </Pressable>
          <Pressable style={styles.addBtn} onPress={openAddScheduleModal}>
            <Ionicons name="add" size={16} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Add</Text>
          </Pressable>
        </View>
      </View>

      {isGuest && (
        <View style={styles.guestBanner}>
          <Ionicons name="sparkles-outline" size={15} color={colors.primary} />
          <Text style={styles.guestBannerText}>
            Guest Preview: Preview smart reminders & schedules. Sign up to save yours.
          </Text>
          <Pressable
            onPress={() => navigateToAuth('SignUp')}
            style={styles.guestBannerBtn}
          >
            <Text style={styles.guestBannerBtnText}>Sign Up</Text>
          </Pressable>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Live Status Strip */}
        <View style={styles.statusRow}>
          <View style={styles.statusCard}>
            <Text style={styles.statusLabel}>WEEKLY PROGRESS</Text>
            <Text style={styles.statusValue}>
              {summary.completedCount}/{summary.totalPlannedCount}{' '}
              <Text style={styles.statusUnit}>done</Text>
            </Text>
            <Text style={styles.statusMeta}>
              {summary.todayCaloriesLogged}/{summary.dailyCalorieTarget} kcal today
            </Text>
          </View>

          <View style={[styles.statusCard, { backgroundColor: loadBg, borderColor: loadBg }]}>
            <Text style={styles.statusLabel}>TRAINING LOAD</Text>
            <Text style={[styles.statusValue, { color: loadColor }]}>
              {summary.loadStatus}
            </Text>
            <Text style={styles.statusMeta}>
              {summary.highIntensityCount} high-intensity · {summary.skippedCount} skipped
            </Text>
          </View>
        </View>

        {/* Smart Reminders Inbox (<<Boundary>> ReceiveNotification) */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleWrap}>
            <Ionicons name="notifications-outline" size={18} color={colors.text} />
            <Text style={styles.sectionTitle}>Smart Reminders</Text>
          </View>
          {unreadCount > 0 && (
            <Pressable onPress={handleMarkAllRead}>
              <Text style={styles.linkText}>Mark all read</Text>
            </Pressable>
          )}
        </View>

        {/* All / Unread Filter */}
        <View style={styles.filterTabsRow}>
          <Pressable
            style={[styles.filterTab, inboxFilter === 'all' && styles.filterTabActive]}
            onPress={() => setInboxFilter('all')}
          >
            <Text
              style={[
                styles.filterTabText,
                inboxFilter === 'all' && styles.filterTabTextActive,
              ]}
            >
              All ({reminders.length})
            </Text>
          </Pressable>
          <Pressable
            style={[styles.filterTab, inboxFilter === 'unread' && styles.filterTabActive]}
            onPress={() => setInboxFilter('unread')}
          >
            <Text
              style={[
                styles.filterTabText,
                inboxFilter === 'unread' && styles.filterTabTextActive,
              ]}
            >
              Unread ({unreadCount})
            </Text>
          </Pressable>
        </View>

        {/* Due Reminder Cards */}
        {visibleReminders.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="checkmark-done-circle-outline" size={26} color="#027A48" />
            <Text style={styles.emptyTitle}>
              {inboxFilter === 'unread' ? 'No unread reminders' : 'You are all caught up!'}
            </Text>
            <Text style={styles.emptySub}>
              Add, complete, or skip workouts below to see Smart Reminders update automatically.
            </Text>
          </View>
        ) : (
          <View style={styles.reminderList}>
            {visibleReminders.map((rem) => {
              const isRead = rem.getIsRead();
              const isDanger = rem.severity === 'danger';
              const isWarning = rem.severity === 'warning';
              const isSuccess = rem.severity === 'success';

              const bg = isDanger
                ? '#FEF3F2'
                : isWarning
                ? '#FFFAEB'
                : isSuccess
                ? '#ECFDF3'
                : '#F9FAFB';
              const border = isDanger
                ? '#FECDCA'
                : isWarning
                ? '#FEDF89'
                : isSuccess
                ? '#A6F4C5'
                : colors.border;
              const accent = isDanger
                ? '#B42318'
                : isWarning
                ? '#B54708'
                : isSuccess
                ? '#027A48'
                : colors.primary;

              const badgeText =
                rem.category === 'overworked'
                  ? 'OVERWORKED · REST'
                  : rem.category === 'missed_session'
                  ? 'MISSED SESSION'
                  : rem.category === 'skipping_workout'
                  ? 'SKIP GUARD'
                  : rem.category === 'underperforming'
                  ? 'UNDERPERFORMING'
                  : rem.category === 'goal_achieved'
                  ? 'GOAL ACHIEVED'
                  : rem.category === 'recovery'
                  ? 'RECOVERY'
                  : 'UPCOMING WORKOUT';

              const iconName: keyof typeof Ionicons.glyphMap =
                rem.category === 'overworked'
                  ? 'bed-outline'
                  : rem.category === 'missed_session'
                  ? 'time-outline'
                  : rem.category === 'skipping_workout'
                  ? 'alert-circle-outline'
                  : rem.category === 'underperforming'
                  ? 'trending-down-outline'
                  : rem.category === 'goal_achieved'
                  ? 'trophy-outline'
                  : rem.category === 'recovery'
                  ? 'leaf-outline'
                  : 'alarm-outline';

              return (
                <Pressable
                  key={rem.getNotificationId()}
                  onPress={() => handleReminderPress(rem)}
                  style={[
                    styles.reminderCard,
                    { backgroundColor: bg, borderColor: border },
                    !isRead && styles.reminderCardUnread,
                  ]}
                >
                  <View style={styles.remTopRow}>
                    <View style={styles.remBadgeRow}>
                      {!isRead && <View style={[styles.unreadDot, { backgroundColor: accent }]} />}
                      <Text style={[styles.remCategoryBadge, { color: accent }]}>
                        {badgeText}
                      </Text>
                    </View>
                    <View style={styles.remTimeRow}>
                      <Text style={styles.remTimeText}>{rem.getScheduledTime()}</Text>
                      <Pressable
                        onPress={() => handleDismissReminder(rem)}
                        hitSlop={8}
                        accessibilityLabel="Dismiss reminder"
                      >
                        <Ionicons name="close" size={16} color={colors.textMuted} />
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.remContentRow}>
                    <View style={styles.remIconWrap}>
                      <Ionicons name={iconName} size={19} color={accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.remTitle, { color: accent }]}>
                        {rem.title}
                      </Text>
                      <Text style={styles.remMessage}>{rem.getMessage()}</Text>
                      {rem.triggerReason ? (
                        <Text style={styles.remReason}>{rem.triggerReason}</Text>
                      ) : null}
                    </View>
                  </View>

                  <View style={styles.remFooterRow}>
                    <Pressable
                      style={[styles.remPrimaryBtn, { backgroundColor: accent }]}
                      onPress={() => handleReminderAction(rem)}
                    >
                      <Text style={styles.remPrimaryBtnText}>{rem.actionLabel}</Text>
                      <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                    </Pressable>

                    {!isRead && (
                      <Pressable
                        style={styles.remSecondaryBtn}
                        onPress={() => handleReminderPress(rem)}
                      >
                        <Text style={styles.remSecondaryBtnText}>Mark Read</Text>
                      </Pressable>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Personalised Fitness Plan Card (Auto-Generated + Editable) */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleWrap}>
            <Ionicons name="sparkles-outline" size={18} color={colors.text} />
            <Text style={styles.sectionTitle}>Personalised Plan</Text>
          </View>
          <Pressable onPress={openPlanGeneratorModal}>
            <Text style={styles.linkText}>
              {activePlanMeta ? 'Customise Plan' : 'Generate Plan'}
            </Text>
          </Pressable>
        </View>

        {activePlanMeta ? (
          <View style={styles.planCard}>
            <View style={styles.planTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.planTitle}>
                  {GOAL_DISPLAY_LABELS[activePlanMeta.goal as FitnessGoal] || activePlanMeta.goal} ·{' '}
                  {activePlanMeta.lengthWeeks}-Week Plan
                </Text>
                <Text style={styles.planSub}>
                  {ACTIVITY_DISPLAY_LABELS[activePlanMeta.activityLevel as ActivityLevel] ||
                    activePlanMeta.activityLevel}{' '}
                  · Target {activePlanMeta.recommendedDailyCalories} kcal/day · Max HR ~
                  {activePlanMeta.estimatedMaxHr} bpm
                </Text>
              </View>
              <View
                style={[
                  styles.phasePill,
                  activePlanMeta.phaseLabel === 'Deload Recovery' && styles.phasePillDeload,
                ]}
              >
                <Text
                  style={[
                    styles.phasePillText,
                    activePlanMeta.phaseLabel === 'Deload Recovery' &&
                      styles.phasePillTextDeload,
                  ]}
                >
                  {activePlanMeta.phaseLabel}
                </Text>
              </View>
            </View>

            {/* Week Stepper (lets user preview & advance across Adaptation -> Progression -> Deload) */}
            <View style={styles.weekStepperRow}>
              <Pressable
                style={[
                  styles.weekStepBtn,
                  activePlanMeta.currentWeek <= 1 && styles.weekStepBtnDisabled,
                ]}
                onPress={() => handleStepPlanWeek(-1)}
                disabled={activePlanMeta.currentWeek <= 1}
              >
                <Ionicons name="chevron-back" size={16} color={colors.text} />
              </Pressable>

              <Text style={styles.weekStepLabel}>
                Week {activePlanMeta.currentWeek} of {activePlanMeta.lengthWeeks}
              </Text>

              <Pressable
                style={[
                  styles.weekStepBtn,
                  activePlanMeta.currentWeek >= activePlanMeta.lengthWeeks &&
                    styles.weekStepBtnDisabled,
                ]}
                onPress={() => handleStepPlanWeek(1)}
                disabled={activePlanMeta.currentWeek >= activePlanMeta.lengthWeeks}
              >
                <Ionicons name="chevron-forward" size={16} color={colors.text} />
              </Pressable>
            </View>

            <Text style={styles.planAdvice}>{activePlanMeta.adviceSummary}</Text>

            <View style={styles.planTipsBox}>
              {activePlanMeta.tips.map((tip) => (
                <View key={tip} style={styles.planTipRow}>
                  <Ionicons name="checkmark-circle" size={14} color={colors.primary} />
                  <Text style={styles.planTipText}>{tip}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <View style={styles.planEmptyCard}>
            <View style={styles.planEmptyTop}>
              <View style={styles.planEmptyIcon}>
                <Ionicons name="fitness-outline" size={20} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.planEmptyTitle}>
                  Auto-Generate a Plan for Your Goal
                </Text>
                <Text style={styles.planEmptySub}>
                  Build a tailored 2–12 week schedule from your goal, activity level, age & BMI with automatic rest days — then edit any workout yourself.
                </Text>
              </View>
            </View>
            <Pressable style={styles.planGenerateBtn} onPress={openPlanGeneratorModal}>
              <Ionicons name="sparkles" size={15} color="#FFFFFF" />
              <Text style={styles.planGenerateBtnText}>Generate Personalised Plan</Text>
            </Pressable>
          </View>
        )}

        {/* My Workout Schedule Section (Put, Edit, Complete, or Skip Schedules) */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleWrap}>
            <Ionicons name="calendar-outline" size={18} color={colors.text} />
            <Text style={styles.sectionTitle}>My Workout Schedule</Text>
          </View>
          <Pressable onPress={openAddScheduleModal}>
            <Text style={styles.linkText}>+ Put Schedule</Text>
          </Pressable>
        </View>

        {/* Day Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.daysFilterRow}
        >
          {(['All', ...WEEK_DAYS] as const).map((day) => {
            const active = dayFilter === day;
            return (
              <Pressable
                key={day}
                style={[styles.dayFilterChip, active && styles.dayFilterChipActive]}
                onPress={() => setDayFilter(day)}
              >
                <Text
                  style={[
                    styles.dayFilterText,
                    active && styles.dayFilterTextActive,
                  ]}
                >
                  {day}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Schedule Cards */}
        {visibleSchedules.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="calendar-clear-outline" size={24} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>No workouts scheduled</Text>
            <Text style={styles.emptySub}>
              Tap + Add to put a workout schedule for {dayFilter === 'All' ? 'this week' : dayFilter}.
            </Text>
          </View>
        ) : (
          <View style={styles.scheduleList}>
            {visibleSchedules.map((item) => {
              const isCompleted = item.status === 'completed';
              const isSkipped = item.status === 'skipped';
              const isRest = item.category === 'Rest';
              const intensityColor =
                item.intensity === 'High'
                  ? '#B42318'
                  : item.intensity === 'Moderate'
                  ? '#B54708'
                  : '#027A48';
              const intensityBg =
                item.intensity === 'High'
                  ? '#FEF3F2'
                  : item.intensity === 'Moderate'
                  ? '#FFFAEB'
                  : '#ECFDF3';

              return (
                <View
                  key={item.id}
                  style={[
                    styles.scheduleCard,
                    isCompleted && styles.scheduleCardDone,
                    isSkipped && styles.scheduleCardSkipped,
                  ]}
                >
                  <View style={styles.scheduleTopRow}>
                    <View style={[styles.dayBadge, isRest && styles.dayBadgeRest]}>
                      <Text style={[styles.dayBadgeText, isRest && styles.dayBadgeTextRest]}>
                        {item.day}
                      </Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <View style={styles.scheduleTitleRow}>
                        <Text
                          style={[
                            styles.scheduleTitle,
                            isCompleted && styles.scheduleTitleDone,
                          ]}
                          numberOfLines={1}
                        >
                          {item.title}
                        </Text>
                        <View
                          style={[styles.intensityPill, { backgroundColor: intensityBg }]}
                        >
                          <Text
                            style={[styles.intensityText, { color: intensityColor }]}
                          >
                            {item.intensity}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.scheduleMeta}>
                        {item.time} · {item.category} · {item.durationMinutes} min · ~{item.targetCalories} kcal
                      </Text>
                    </View>
                  </View>

                  <View style={styles.scheduleActionsRow}>
                    <Pressable
                      style={[
                        styles.schActionBtn,
                        isCompleted && styles.schActionBtnDone,
                      ]}
                      onPress={() => handleToggleComplete(item)}
                    >
                      <Ionicons
                        name={isCompleted ? 'checkmark-circle' : 'checkmark-circle-outline'}
                        size={15}
                        color={isCompleted ? '#FFFFFF' : colors.text}
                      />
                      <Text
                        style={[
                          styles.schActionText,
                          isCompleted && styles.schActionTextActive,
                        ]}
                      >
                        {isCompleted ? 'Completed' : 'Done'}
                      </Text>
                    </Pressable>

                    {!isRest && (
                      <Pressable
                        style={[
                          styles.schActionBtn,
                          isSkipped && styles.schActionBtnSkipped,
                        ]}
                        onPress={() => handleSkipWorkout(item)}
                      >
                        <Ionicons
                          name="play-skip-forward-outline"
                          size={14}
                          color={isSkipped ? '#FFFFFF' : '#B54708'}
                        />
                        <Text
                          style={[
                            styles.schActionText,
                            { color: isSkipped ? '#FFFFFF' : '#B54708' },
                          ]}
                        >
                          {isSkipped ? 'Skipped' : 'Skip'}
                        </Text>
                      </Pressable>
                    )}

                    <Pressable
                      style={styles.schIconBtn}
                      onPress={() => openEditScheduleModal(item)}
                      accessibilityLabel="Edit schedule"
                    >
                      <Ionicons name="create-outline" size={16} color={colors.text} />
                    </Pressable>

                    <Pressable
                      style={styles.schIconBtn}
                      onPress={() => handleDeleteSchedule(item)}
                      accessibilityLabel="Delete schedule"
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.textMuted} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Non-Medical Safety Notice */}
        <View style={styles.safetyNote}>
          <Ionicons name="shield-checkmark-outline" size={15} color={colors.primary} />
          <Text style={styles.safetyNoteText}>
            Stored locally on this device per account. Smart recovery & exercise reminders provide general wellness guidance only, not medical advice.
          </Text>
        </View>
      </ScrollView>

      {/* Generate / Customise Personalised Fitness Plan Modal */}
      <Modal
        visible={showPlanModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowPlanModal(false)}
      >
        <SafeAreaView style={styles.modalRoot} edges={['top', 'left', 'right', 'bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Personalised Plan Generator</Text>
            <Pressable onPress={() => setShowPlanModal(false)} hitSlop={10}>
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={styles.fieldLabel}>Fitness Goal</Text>
            <View style={styles.chipWrap}>
              {GOAL_OPTIONS.map((g) => {
                const active = planGoal === g;
                return (
                  <Pressable
                    key={g}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => {
                      setPlanGoal(g);
                      setPlanCustomCalories(
                        String(
                          sharedFitnessPlanGenerator.recommendDailyCalories(
                            g,
                            planActivity,
                            user?.bmi ?? null,
                          ),
                        ),
                      );
                    }}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {GOAL_DISPLAY_LABELS[g]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Activity Level</Text>
            <View style={styles.chipWrap}>
              {ACTIVITY_OPTIONS.map((lvl) => {
                const active = planActivity === lvl;
                return (
                  <Pressable
                    key={lvl}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => {
                      setPlanActivity(lvl);
                      setPlanCustomCalories(
                        String(
                          sharedFitnessPlanGenerator.recommendDailyCalories(
                            planGoal,
                            lvl,
                            user?.bmi ?? null,
                          ),
                        ),
                      );
                    }}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {ACTIVITY_DISPLAY_LABELS[lvl]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Plan Length</Text>
            <View style={styles.chipWrap}>
              {PLAN_LENGTH_OPTIONS.map((wks) => {
                const active = planWeeks === wks;
                return (
                  <Pressable
                    key={wks}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => {
                      setPlanWeeks(wks);
                      if (planStartWeek > wks) setPlanStartWeek(1);
                    }}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {wks} Weeks
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Daily Active Calorie Target (kcal)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={planCustomCalories}
              onChangeText={setPlanCustomCalories}
              placeholder="e.g. 650"
            />

            {/* Live Generator Preview Box */}
            <View style={styles.previewBox}>
              <Text style={styles.previewBoxTitle}>
                Preview · {livePlanPreview.schedules.filter((s) => s.category !== 'Rest').length}{' '}
                workouts + Rest Day · {livePlanPreview.meta.phaseLabel}
              </Text>
              <Text style={styles.previewBoxSub}>
                {livePlanPreview.meta.adviceSummary}
              </Text>
              {livePlanPreview.schedules.map((s) => (
                <Text key={`${s.day}-${s.title}`} style={styles.previewLine}>
                  • {s.day} ({s.time}): {s.title} — {s.durationMinutes} min ({s.intensity})
                </Text>
              ))}
            </View>

            <View style={{ marginTop: 8 }}>
              <PrimaryButton
                label="Generate & Apply to Schedule"
                onPress={handleGenerateAndApplyPlan}
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Add / Edit Workout Schedule Modal */}
      <Modal
        visible={showScheduleModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowScheduleModal(false)}
      >
        <SafeAreaView style={styles.modalRoot} edges={['top', 'left', 'right', 'bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editingScheduleId ? 'Edit Workout Schedule' : 'Add Workout Schedule'}
            </Text>
            <Pressable onPress={() => setShowScheduleModal(false)} hitSlop={10}>
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={styles.fieldLabel}>Workout Title *</Text>
            <TextInput
              style={styles.input}
              value={draftTitle}
              onChangeText={setDraftTitle}
              placeholder="e.g. Evening 5K Run"
              placeholderTextColor="#9CA3AF"
            />

            <Text style={styles.fieldLabel}>Day of Week</Text>
            <View style={styles.chipWrap}>
              {WEEK_DAYS.map((day) => {
                const active = draftDay === day;
                return (
                  <Pressable
                    key={day}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setDraftDay(day)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Scheduled Time</Text>
            <View style={styles.chipWrap}>
              {TIME_PRESETS.map((t) => {
                const active = draftTime === t;
                return (
                  <Pressable
                    key={t}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setDraftTime(t)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {t}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              style={styles.input}
              value={draftTime}
              onChangeText={setDraftTime}
              placeholder="e.g. 07:30 AM"
              placeholderTextColor="#9CA3AF"
            />

            <Text style={styles.fieldLabel}>Category</Text>
            <View style={styles.chipWrap}>
              {CATEGORIES.map((cat) => {
                const active = draftCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setDraftCategory(cat)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {draftCategory !== 'Rest' && (
              <>
                <Text style={styles.fieldLabel}>
                  Intensity (High counts toward Overworked detection)
                </Text>
                <View style={styles.chipWrap}>
                  {INTENSITIES.map((lvl) => {
                    const active = draftIntensity === lvl;
                    return (
                      <Pressable
                        key={lvl}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setDraftIntensity(lvl)}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {lvl}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}

            <View style={styles.twoColRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Duration (min)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={draftDuration}
                  onChangeText={setDraftDuration}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Target Burn (kcal)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={draftCalories}
                  onChangeText={setDraftCalories}
                />
              </View>
            </View>

            <View style={{ marginTop: 8 }}>
              <PrimaryButton
                label={editingScheduleId ? 'Save Changes' : 'Add to Schedule'}
                onPress={handleSaveSchedule}
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Smart Reminder Detection Settings Modal */}
      <Modal
        visible={showSettingsModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowSettingsModal(false)}
      >
        <SafeAreaView style={styles.modalRoot} edges={['top', 'left', 'right', 'bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Smart Reminder Rules</Text>
            <Pressable onPress={() => setShowSettingsModal(false)} hitSlop={10}>
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody}>
            <View style={styles.switchCard}>
              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchTitle}>Overworked / Overtraining Alerts</Text>
                  <Text style={styles.switchSub}>
                    Recommend rest when too many high-intensity sessions stack up
                  </Text>
                </View>
                <Switch
                  value={settings.overworkedAlertEnabled}
                  onValueChange={(v) => {
                    void sharedReceiveNotificationController.updateSettings(accountId, {
                      overworkedAlertEnabled: v,
                    });
                  }}
                  trackColor={{ false: '#E5E7EB', true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={styles.divider} />

              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchTitle}>Underperforming / Missed Goal Alerts</Text>
                  <Text style={styles.switchSub}>
                    Nudge when daily calories or weekly completion falls behind
                  </Text>
                </View>
                <Switch
                  value={settings.underperformingAlertEnabled}
                  onValueChange={(v) => {
                    void sharedReceiveNotificationController.updateSettings(accountId, {
                      underperformingAlertEnabled: v,
                    });
                  }}
                  trackColor={{ false: '#E5E7EB', true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={styles.divider} />

              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchTitle}>Skip Guard Nudges</Text>
                  <Text style={styles.switchSub}>
                    Offer a quick light session or reschedule when skipping a workout
                  </Text>
                </View>
                <Switch
                  value={settings.skipGuardEnabled}
                  onValueChange={(v) => {
                    void sharedReceiveNotificationController.updateSettings(accountId, {
                      skipGuardEnabled: v,
                    });
                  }}
                  trackColor={{ false: '#E5E7EB', true: colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>

            <Text style={styles.fieldLabel}>Daily Active Calorie Target (kcal)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={draftCalTarget}
              onChangeText={setDraftCalTarget}
            />

            <Text style={styles.fieldLabel}>
              Overworked Trigger: High-Intensity Sessions Limit (2–7)
            </Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={draftHardDays}
              onChangeText={setDraftHardDays}
            />

            <View style={{ marginTop: 8 }}>
              <PrimaryButton label="Save Smart Rules" onPress={handleSaveSettings} />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
    gap: 10,
  },
  titleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  unreadCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#D92D20',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  unreadCountText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  guestBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F3F4F6',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  guestBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  guestBannerBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  guestBannerBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  content: {
    padding: 20,
    gap: 14,
    paddingBottom: 40,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statusCard: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 13,
    gap: 3,
  },
  statusLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  statusValue: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.text,
  },
  statusUnit: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  statusMeta: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '500',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  linkText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  testBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  testBarLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
  },
  playDemoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#12B76A',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  playDemoBtnActive: {
    backgroundColor: '#D92D20',
  },
  playDemoBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  demoStatusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  demoStatusText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  testPillsRow: {
    gap: 6,
  },
  simPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
  },
  simPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  simPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
  },
  simPillTextActive: {
    color: '#FFFFFF',
  },
  filterTabsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
  },
  filterTabActive: {
    backgroundColor: colors.primary,
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  filterTabTextActive: {
    color: '#FFFFFF',
  },
  reminderList: {
    gap: 10,
  },
  reminderCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  reminderCardUnread: {
    borderWidth: 1.5,
  },
  remTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  remBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  remCategoryBadge: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  remTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  remTimeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  remContentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  remIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  remTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  remMessage: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.text,
    marginTop: 3,
  },
  remReason: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 5,
    fontWeight: '600',
  },
  remFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  remPrimaryBtn: {
    flex: 1,
    height: 38,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  remPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  remSecondaryBtn: {
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remSecondaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  daysFilterRow: {
    gap: 6,
  },
  dayFilterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.primarySoft,
  },
  dayFilterChipActive: {
    backgroundColor: colors.primary,
  },
  dayFilterText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  dayFilterTextActive: {
    color: '#FFFFFF',
  },
  scheduleList: {
    gap: 10,
  },
  scheduleCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 13,
    gap: 10,
  },
  scheduleCardDone: {
    backgroundColor: '#F9FAFB',
    borderColor: '#D1FAE5',
  },
  scheduleCardSkipped: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  scheduleTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  dayBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBadgeRest: {
    backgroundColor: '#ECFDF3',
  },
  dayBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  dayBadgeTextRest: {
    color: '#027A48',
  },
  scheduleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  scheduleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
  },
  scheduleTitleDone: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  intensityPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  intensityText: {
    fontSize: 10,
    fontWeight: '800',
  },
  scheduleMeta: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  scheduleActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  schActionBtn: {
    flex: 1,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  schActionBtnDone: {
    backgroundColor: '#12B76A',
    borderColor: '#12B76A',
  },
  schActionBtnSkipped: {
    backgroundColor: '#D97706',
    borderColor: '#D97706',
  },
  schActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  schActionTextActive: {
    color: '#FFFFFF',
  },
  schIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  emptySub: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 17,
  },
  safetyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 11,
  },
  safetyNoteText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
    color: colors.textMuted,
  },
  modalRoot: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  modalBody: {
    padding: 20,
    gap: 12,
    paddingBottom: 36,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginTop: 4,
  },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.text,
    backgroundColor: '#FFFFFF',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#F9FAFB',
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  switchCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  switchSub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  planCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 10,
  },
  planTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  planTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  planSub: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  phasePill: {
    backgroundColor: colors.primary,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  phasePillDeload: {
    backgroundColor: '#ECFDF3',
    borderWidth: 1,
    borderColor: '#A6F4C5',
  },
  phasePillText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  phasePillTextDeload: {
    color: '#027A48',
  },
  weekStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  weekStepBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekStepBtnDisabled: {
    opacity: 0.35,
  },
  weekStepLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
  },
  planAdvice: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.text,
  },
  planTipsBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    gap: 6,
  },
  planTipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  planTipText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
    color: colors.textMuted,
  },
  planEmptyCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 12,
  },
  planEmptyTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  planEmptyIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planEmptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  planEmptySub: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textMuted,
    marginTop: 2,
  },
  planGenerateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    height: 40,
    borderRadius: 12,
  },
  planGenerateBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  previewBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 5,
    marginTop: 4,
  },
  previewBoxTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
  },
  previewBoxSub: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textMuted,
    marginBottom: 4,
  },
  previewLine: {
    fontSize: 12,
    color: colors.text,
    fontWeight: '500',
  },
});
