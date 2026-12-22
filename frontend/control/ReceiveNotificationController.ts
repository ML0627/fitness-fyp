// # Actor: Registered User (US #26 Receive Workout Reminder Notifications)
// Controller for Use Case #26: ReceiveNotification / Smart Reminders & Workout Schedules
// Matches UML BCE diagram:
//   <<Controller>> ReceiveNotificationController
//   + getDueReminders(accountId: string) : Promise<ReminderNotification[]>
//
// Smart Computation Rules (documented in docs/SMART_REMINDERS_BACKEND_HANDOFF.md):
//   GOOD REMINDERS:
//     1. Upcoming Workout Timing  -> scheduledTime within next `upcomingLeadMinutes` (30m)
//     2. Goal Achieved / Praise   -> todayCalories >= dailyCalorieTarget OR all sessions completed
//   BAD / CORRECTIVE REMINDERS:
//     3. Overworked / Overtraining -> >= maxConsecutiveHardDays high sessions OR peakHR >= 88% MaxHR OR weekly load > 1.5x baseline
//        (PRIORITY OVERRIDE: suppresses exercise-more nudges when Overworked or Rest Day is active!)
//     4. Trying to Skip Workout   -> user marked a scheduled workout as 'skipped'
//     5. Auto Missed Session      -> current clock > scheduledTime + missedGraceMinutes (60m) with status still 'planned'
//     6. Underperforming          -> todayCalories < 50% of dailyCalorieTarget or weekly completion < 50%
//   GUARDRAILS:
//     - Deterministic daily notificationIds (YYYY-MM-DD) for deduplication
//     - Quiet hours check (default 22:00 - 06:30)
import {
  ActivePlanMetaDTO,
  LocalReminderBundleDTO,
  ScheduleCategoryDTO,
  ScheduleStatusDTO,
  SmartReminderSettingsDTO,
  USE_REMOTE_REMINDER_API,
  WeekDayDTO,
  WorkoutIntensityDTO,
  WorkoutScheduleDTO,
  dismissReminderRemote,
  loadLocalReminderBundle,
  markReminderReadRemote,
  saveLocalReminderBundle,
  syncReminderSettingsRemote,
  syncScheduleCreateRemote,
  syncScheduleDeleteRemote,
  syncScheduleUpdateRemote,
  triggerRemoteReminderEvaluation,
} from '../../services/reminderService';
import { ReminderNotification } from '../entity/ReminderNotification';

export type WeekDay = WeekDayDTO;
export type WorkoutIntensity = WorkoutIntensityDTO;
export type ScheduleStatus = ScheduleStatusDTO;
export type ScheduleCategory = ScheduleCategoryDTO;
export type WorkoutScheduleItem = WorkoutScheduleDTO;
export type SmartReminderSettings = SmartReminderSettingsDTO;
export type LocalAccountReminderState = LocalReminderBundleDTO;
export type SmartReminderScenario = LocalReminderBundleDTO['simulatedScenario'];

export const WEEK_DAYS: WeekDay[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getTodayDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayWeekDay(): WeekDay {
  const map: WeekDay[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return map[new Date().getDay()];
}

function getNextWeekDay(day: WeekDay): WeekDay {
  const idx = WEEK_DAYS.indexOf(day);
  return WEEK_DAYS[(idx + 1) % WEEK_DAYS.length];
}

function formatCurrentTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Parse either "07:30 AM", "06:00 PM", or "18:30" into minutes since midnight (0..1439)
export function parseTimeToMinutes(timeStr: string): number | null {
  const clean = timeStr.trim().toUpperCase();
  const ampmMatch = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (ampmMatch) {
    let hour = parseInt(ampmMatch[1], 10);
    const min = parseInt(ampmMatch[2], 10);
    const period = ampmMatch[3];
    if (hour === 12) hour = period === 'AM' ? 0 : 12;
    else if (period === 'PM') hour += 12;
    return hour * 60 + min;
  }
  const h24Match = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (h24Match) {
    const hour = parseInt(h24Match[1], 10);
    const min = parseInt(h24Match[2], 10);
    if (hour >= 0 && hour <= 23 && min >= 0 && min <= 59) {
      return hour * 60 + min;
    }
  }
  return null;
}

function getCurrentMinutesOfDay(): number {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

function isWithinQuietHours(settings: SmartReminderSettings): boolean {
  const start = parseTimeToMinutes(settings.quietHoursStart);
  const end = parseTimeToMinutes(settings.quietHoursEnd);
  if (start === null || end === null) return false;
  const now = getCurrentMinutesOfDay();
  if (start > end) {
    // Overnight window, e.g. 22:00 -> 06:30
    return now >= start || now < end;
  }
  return now >= start && now < end;
}

function createDefaultSchedules(accountId: string): WorkoutScheduleItem[] {
  const today = getTodayWeekDay();
  const tomorrow = getNextWeekDay(today);
  return [
    {
      id: 'sch_1',
      accountId,
      title: 'Morning 5K Tempo Run',
      day: 'Mon',
      time: '07:00 AM',
      category: 'Cardio',
      intensity: 'High',
      durationMinutes: 35,
      targetCalories: 360,
      status: 'completed',
    },
    {
      id: 'sch_2',
      accountId,
      title: 'Upper Body Strength',
      day: 'Tue',
      time: '06:30 PM',
      category: 'Strength',
      intensity: 'High',
      durationMinutes: 45,
      targetCalories: 340,
      status: 'completed',
    },
    {
      id: 'sch_3',
      accountId,
      title: 'HIIT Conditioning',
      day: today,
      time: '06:00 PM',
      category: 'Cardio',
      intensity: 'High',
      durationMinutes: 30,
      targetCalories: 330,
      status: 'planned',
    },
    {
      id: 'sch_4',
      accountId,
      title: 'Core & Mobility Flow',
      day: tomorrow,
      time: '08:00 AM',
      category: 'Mobility',
      intensity: 'Light',
      durationMinutes: 25,
      targetCalories: 120,
      status: 'planned',
    },
    {
      id: 'sch_5',
      accountId,
      title: 'Weekend Endurance Cycle',
      day: 'Sat',
      time: '07:30 AM',
      category: 'Cardio',
      intensity: 'Moderate',
      durationMinutes: 45,
      targetCalories: 410,
      status: 'planned',
    },
  ];
}

function createDefaultBundle(accountId: string): LocalAccountReminderState {
  return {
    schedules: createDefaultSchedules(accountId),
    settings: {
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
    },
    reminders: [],
    todayCaloriesLogged: 0,
    todayMinutesLogged: 0,
    recentPeakHeartRate: 0,
    weeklyBaselineMinutes: 120,
    simulatedScenario: 'auto',
    restDayActive: false,
  };
}

export class ReceiveNotificationController {
  private states: Record<string, LocalAccountReminderState> = {};
  private listeners: (() => void)[] = [];

  subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((fn) => fn !== listener);
    };
  }

  private notify() {
    for (let i = 0; i < this.listeners.length; i++) {
      this.listeners[i]();
    }
  }

  private normalizeAccountId(accountId?: string): string {
    return accountId && accountId.trim() !== '' ? accountId.trim() : 'guest';
  }

  async loadAccountState(accountId?: string): Promise<LocalAccountReminderState> {
    const id = this.normalizeAccountId(accountId);
    if (this.states[id]) {
      return this.states[id];
    }

    const stored = await loadLocalReminderBundle(id);
    if (stored) {
      const defaults = createDefaultBundle(id);
      this.states[id] = {
        ...defaults,
        ...stored,
        settings: { ...defaults.settings, ...(stored.settings ?? {}), accountId: id },
        schedules: Array.isArray(stored.schedules) ? stored.schedules : defaults.schedules,
      };
      return this.states[id];
    }

    this.states[id] = createDefaultBundle(id);
    await saveLocalReminderBundle(id, this.states[id]);
    return this.states[id];
  }

  private async saveState(accountId: string): Promise<void> {
    const state = this.states[accountId];
    if (!state) return;
    await saveLocalReminderBundle(accountId, state);
  }

  // Exact UML Controller Method: +getDueReminders(string accountId) : List<ReminderNotification>
  async getDueReminders(
    accountId: string,
    userAge?: number,
  ): Promise<ReminderNotification[]> {
    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);

    if (USE_REMOTE_REMINDER_API) {
      await triggerRemoteReminderEvaluation(id, {
        userAge,
        todayCaloriesLogged: state.todayCaloriesLogged,
        todayMinutesLogged: state.todayMinutesLogged,
        recentPeakHeartRate: state.recentPeakHeartRate,
      }).catch(() => {});
      return ReminderNotification.fetchDueReminders(id);
    }

    const existing = await ReminderNotification.fetchDueReminders(id);
    const existingMap = new Map<string, ReminderNotification>();
    for (let i = 0; i < existing.length; i++) {
      existingMap.set(existing[i].getNotificationId(), existing[i]);
    }

    const generated = this.evaluateSmartNotifications(id, state, existingMap, userAge);
    await ReminderNotification.saveReminders(id, generated);
    return ReminderNotification.fetchDueReminders(id);
  }

  getUnreadCount(accountId?: string): number {
    const id = this.normalizeAccountId(accountId);
    return ReminderNotification.getCachedReminders(id).filter(
      (r) => !r.getIsRead() && !r.isDismissed,
    ).length;
  }

  // Core Smart Computation Engine (Exact Reference Logic for Backend Developers)
  private evaluateSmartNotifications(
    accountId: string,
    state: LocalAccountReminderState,
    existingMap: Map<string, ReminderNotification>,
    userAge?: number,
  ): ReminderNotification[] {
    const results: ReminderNotification[] = [];
    const dateStamp = getTodayDateStamp();
    const nowTime = formatCurrentTimeLabel();
    const nowMins = getCurrentMinutesOfDay();
    const today = getTodayWeekDay();
    const inQuietHours =
      state.simulatedScenario === 'auto' && isWithinQuietHours(state.settings);

    const makeOrPreserve = (
      notificationId: string,
      build: () => ReminderNotification,
    ) => {
      const prev = existingMap.get(notificationId);
      const next = build();
      if (prev) {
        next.setIsRead(prev.getIsRead());
        next.isDismissed = prev.isDismissed;
      }
      if (!next.isDismissed) {
        results.push(next);
      }
    };

    const nonRest = state.schedules.filter((s) => s.category !== 'Rest');
    const highItems = nonRest.filter(
      (s) => s.intensity === 'High' && s.status !== 'skipped',
    );
    const highMinutes = highItems.reduce((sum, s) => sum + s.durationMinutes, 0);
    const totalWeeklyMinutes = nonRest
      .filter((s) => s.status !== 'skipped')
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    const skippedItems = nonRest.filter((s) => s.status === 'skipped');
    const completedItems = nonRest.filter((s) => s.status === 'completed');
    const todayPlanned = nonRest.filter(
      (s) => s.day === today && s.status === 'planned',
    );

    // Age-adjusted Max HR (220 - age, default 25 -> 195 bpm)
    const estimatedMaxHr = 220 - (userAge && userAge >= 13 && userAge <= 95 ? userAge : 25);
    const hrOverloadThreshold = Math.round(estimatedMaxHr * 0.88);
    const workloadRatio =
      state.weeklyBaselineMinutes > 0
        ? totalWeeklyMinutes / state.weeklyBaselineMinutes
        : 1;

    // ------------------------------------------------------------------------
    // PRIORITY 0: Active Smart Rest Day
    // ------------------------------------------------------------------------
    if (state.restDayActive) {
      makeOrPreserve(`rem_rest_${dateStamp}`, () =>
        new ReminderNotification({
          notificationId: `rem_rest_${dateStamp}`,
          accountId,
          title: 'Smart Rest Day Active',
          message:
            'Exercise nudges are paused today so your body can recover. Focus on hydration, sleep, and gentle stretching.',
          scheduledTime: nowTime,
          isRead: false,
          category: 'recovery',
          severity: 'success',
          triggerReason: 'Recovery mode active · Exercise nudges suppressed',
          actionLabel: 'View Schedule',
          actionType: 'view_schedule',
        }),
      );
      return results;
    }

    // ------------------------------------------------------------------------
    // PRIORITY 1 (BAD): Overworked / Overtraining Detection
    // Overrides all "exercise more" reminders to protect user safety!
    // ------------------------------------------------------------------------
    const autoOverworked =
      highItems.length >= state.settings.maxConsecutiveHardDays ||
      (state.recentPeakHeartRate > 0 && state.recentPeakHeartRate >= hrOverloadThreshold) ||
      workloadRatio > 1.5 ||
      state.todayMinutesLogged >= 120;

    const isOverworked =
      state.settings.overworkedAlertEnabled &&
      (state.simulatedScenario === 'overworked' ||
        (state.simulatedScenario === 'auto' && autoOverworked));

    if (isOverworked) {
      const hardCount = Math.max(highItems.length, state.settings.maxConsecutiveHardDays);
      makeOrPreserve(`rem_overworked_${dateStamp}`, () =>
        new ReminderNotification({
          notificationId: `rem_overworked_${dateStamp}`,
          accountId,
          title: 'Overworked — Rest Recommended',
          message: `You have ${hardCount} high-intensity sessions (${Math.max(
            highMinutes,
            110,
          )} mins hard load; safe HR ceiling ${hrOverloadThreshold} bpm). Convert your next hard workout into a rest day to avoid fatigue.`,
          scheduledTime: nowTime,
          isRead: false,
          category: 'overworked',
          severity: 'danger',
          triggerReason: `Overtraining rule: ≥${state.settings.maxConsecutiveHardDays} hard sessions or >1.5x weekly load`,
          actionLabel: 'Convert to Rest Day',
          actionType: 'schedule_rest',
        }),
      );
    }

    // ------------------------------------------------------------------------
    // PRIORITY 2 (GOOD): Goal Achieved / Positive Reinforcement
    // ------------------------------------------------------------------------
    const autoGoalHit =
      state.todayCaloriesLogged >= state.settings.dailyCalorieTarget ||
      (nonRest.length > 0 && completedItems.length === nonRest.length);

    if (
      state.settings.positivePraiseEnabled &&
      (state.simulatedScenario === 'goal_hit' ||
        (state.simulatedScenario === 'auto' && autoGoalHit))
    ) {
      const displayCals = Math.max(
        state.todayCaloriesLogged,
        state.settings.dailyCalorieTarget,
      );
      makeOrPreserve(`rem_goal_hit_${dateStamp}`, () =>
        new ReminderNotification({
          notificationId: `rem_goal_hit_${dateStamp}`,
          accountId,
          title: 'Daily Goal Achieved! 🏆',
          message: `Awesome work — you hit ${displayCals}/${state.settings.dailyCalorieTarget} kcal today (${completedItems.length}/${nonRest.length} weekly sessions done). Keep the momentum going!`,
          scheduledTime: nowTime,
          isRead: false,
          category: 'goal_achieved',
          severity: 'success',
          triggerReason: 'Positive reinforcement: 100% daily goal reached',
          actionLabel: 'View Schedule',
          actionType: 'view_schedule',
        }),
      );
    }

    // ------------------------------------------------------------------------
    // PRIORITY 3 (BAD): Trying to Skip Workout (Skip Guard)
    // ------------------------------------------------------------------------
    if (
      !isOverworked &&
      state.settings.skipGuardEnabled &&
      (state.simulatedScenario === 'skipping' || skippedItems.length > 0)
    ) {
      const target = skippedItems[0] || todayPlanned[0] || state.schedules[0];
      const name = target ? target.title : 'your scheduled workout';
      makeOrPreserve(`rem_skip_${dateStamp}_${target?.id || 'general'}`, () =>
        new ReminderNotification({
          notificationId: `rem_skip_${dateStamp}_${target?.id || 'general'}`,
          accountId,
          title: 'Trying to Skip Your Workout?',
          message: `You marked "${name}" as skipped. Even a 10-min light session preserves your streak — or tap below to move it to tomorrow instead of dropping it.`,
          scheduledTime: target?.time || nowTime,
          isRead: false,
          category: 'skipping_workout',
          severity: 'warning',
          triggerReason: 'Skip Guard: planned workout marked skipped',
          actionLabel: 'Reschedule Tomorrow',
          actionType: 'reschedule_workout',
          relatedScheduleId: target?.id,
        }),
      );
    }

    // ------------------------------------------------------------------------
    // PRIORITY 4 (BAD): Auto Time-Based Missed Scheduled Session
    // Fires when current clock > scheduledTime + missedGraceMinutes (60m)
    // ------------------------------------------------------------------------
    const autoMissedSession = todayPlanned.find((s) => {
      const schMins = parseTimeToMinutes(s.time);
      return schMins !== null && nowMins > schMins + state.settings.missedGraceMinutes;
    });

    if (
      !isOverworked &&
      !inQuietHours &&
      (state.simulatedScenario === 'missed_session' ||
        (state.simulatedScenario === 'auto' && Boolean(autoMissedSession)))
    ) {
      const missed = autoMissedSession || todayPlanned[0] || state.schedules[0];
      const missedName = missed ? missed.title : 'Scheduled Workout';
      const missedTime = missed ? missed.time : '07:00 AM';
      makeOrPreserve(`rem_missed_${dateStamp}_${missed?.id || 'today'}`, () =>
        new ReminderNotification({
          notificationId: `rem_missed_${dateStamp}_${missed?.id || 'today'}`,
          accountId,
          title: `Missed Session: ${missedName}`,
          message: `Your ${missedTime} workout wasn't logged within ${state.settings.missedGraceMinutes} mins of its scheduled time. Start a quick catch-up now or reschedule it to tomorrow.`,
          scheduledTime: missedTime,
          isRead: false,
          category: 'missed_session',
          severity: 'warning',
          triggerReason: `Clock rule: now > ${missedTime} + ${state.settings.missedGraceMinutes}m grace window`,
          actionLabel: 'Reschedule Tomorrow',
          actionType: 'reschedule_workout',
          relatedScheduleId: missed?.id,
        }),
      );
    }

    // ------------------------------------------------------------------------
    // PRIORITY 5 (GOOD): Upcoming Workout Timing Reminder
    // Fires when 0 <= scheduledTime - now <= upcomingLeadMinutes (30m)
    // ------------------------------------------------------------------------
    const autoUpcoming = todayPlanned.find((s) => {
      const schMins = parseTimeToMinutes(s.time);
      if (schMins === null) return false;
      const diff = schMins - nowMins;
      return diff >= 0 && diff <= state.settings.upcomingLeadMinutes;
    });

    if (
      !isOverworked &&
      (state.simulatedScenario === 'upcoming' ||
        (state.simulatedScenario === 'auto' && Boolean(autoUpcoming)))
    ) {
      const nextUp = autoUpcoming || todayPlanned[0] || state.schedules[0];
      if (nextUp) {
        makeOrPreserve(`rem_upcoming_${dateStamp}_${nextUp.id}`, () =>
          new ReminderNotification({
            notificationId: `rem_upcoming_${dateStamp}_${nextUp.id}`,
            accountId,
            title: `Starting Soon: ${nextUp.title}`,
            message: `Scheduled at ${nextUp.time} (${nextUp.durationMinutes} min · ~${nextUp.targetCalories} kcal · ${nextUp.intensity}). Hydrate and get ready to train!`,
            scheduledTime: nextUp.time,
            isRead: false,
            category: 'upcoming_workout',
            severity: 'info',
            triggerReason: `Timing rule: within ${state.settings.upcomingLeadMinutes} mins of ${nextUp.time}`,
            actionLabel: 'Start Workout',
            actionType: 'start_workout',
            relatedScheduleId: nextUp.id,
          }),
        );
      }
    }

    // ------------------------------------------------------------------------
    // PRIORITY 6 (BAD): Underperforming / Daily Calorie Deficit
    // Suppressed if Overworked or Goal Already Hit or Quiet Hours!
    // ------------------------------------------------------------------------
    const calDeficit = Math.max(
      0,
      state.settings.dailyCalorieTarget - state.todayCaloriesLogged,
    );
    const completionRatio =
      nonRest.length > 0 ? completedItems.length / nonRest.length : 1;
    const autoUnderperforming =
      !autoGoalHit &&
      (calDeficit >= Math.round(state.settings.dailyCalorieTarget * 0.5) ||
        completionRatio < 0.5);

    if (
      !isOverworked &&
      !inQuietHours &&
      state.settings.underperformingAlertEnabled &&
      (state.simulatedScenario === 'underperforming' ||
        (state.simulatedScenario === 'auto' && autoUnderperforming))
    ) {
      const displayDeficit = calDeficit > 0 ? calDeficit : 320;
      const quickMins = Math.max(15, Math.min(35, Math.round(displayDeficit / 11)));
      makeOrPreserve(`rem_underperforming_${dateStamp}`, () =>
        new ReminderNotification({
          notificationId: `rem_underperforming_${dateStamp}`,
          accountId,
          title: 'Underperforming — Goal Behind Target',
          message: `You're ${displayDeficit} kcal short of your ${state.settings.dailyCalorieTarget} kcal daily goal (${completedItems.length}/${nonRest.length} sessions done). A quick ${quickMins}-min workout will close the gap!`,
          scheduledTime: nowTime,
          isRead: false,
          category: 'underperforming',
          severity: 'warning',
          triggerReason: `Daily progress: ${state.todayCaloriesLogged}/${state.settings.dailyCalorieTarget} kcal`,
          actionLabel: 'Start Quick Workout',
          actionType: 'start_workout',
        }),
      );
    }

    return results;
  }

  // ---------- Notification State Actions ----------

  async markAsRead(accountId: string, notificationId: string): Promise<ReminderNotification[]> {
    const id = this.normalizeAccountId(accountId);
    const list = await ReminderNotification.fetchDueReminders(id);
    for (let i = 0; i < list.length; i++) {
      if (list[i].getNotificationId() === notificationId) {
        list[i].setIsRead(true);
      }
    }
    await ReminderNotification.saveReminders(id, list);
    await markReminderReadRemote(id, notificationId).catch(() => {});
    this.notify();
    return list;
  }

  async markAllAsRead(accountId: string): Promise<ReminderNotification[]> {
    const id = this.normalizeAccountId(accountId);
    const list = await ReminderNotification.fetchDueReminders(id);
    for (let i = 0; i < list.length; i++) {
      if (!list[i].getIsRead()) {
        list[i].setIsRead(true);
        markReminderReadRemote(id, list[i].getNotificationId()).catch(() => {});
      }
    }
    await ReminderNotification.saveReminders(id, list);
    this.notify();
    return list;
  }

  async dismissReminder(accountId: string, notificationId: string): Promise<ReminderNotification[]> {
    const id = this.normalizeAccountId(accountId);
    const all = ReminderNotification.getCachedReminders(id);
    const updated = all.map((r) => {
      if (r.getNotificationId() === notificationId) {
        r.isDismissed = true;
        r.setIsRead(true);
      }
      return r;
    });
    await ReminderNotification.saveReminders(id, updated);
    await dismissReminderRemote(id, notificationId).catch(() => {});
    this.notify();
    return updated.filter((r) => !r.isDismissed);
  }

  // ---------- Schedule CRUD ----------

  async getSchedules(accountId: string): Promise<WorkoutScheduleItem[]> {
    const state = await this.loadAccountState(accountId);
    return state.schedules.map((s) => ({ ...s }));
  }

  async addSchedule(
    accountId: string,
    input: Omit<WorkoutScheduleItem, 'id' | 'accountId' | 'status'>,
  ): Promise<{ ok: boolean; error?: string; item?: WorkoutScheduleItem }> {
    const cleanTitle = input.title.trim();
    if (cleanTitle.length < 2) {
      return { ok: false, error: 'Please enter a workout title (at least 2 characters).' };
    }

    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);
    const created: WorkoutScheduleItem = {
      ...input,
      id: `sch_${Date.now()}`,
      accountId: id,
      title: cleanTitle,
      status: 'planned',
    };

    state.schedules = [created, ...state.schedules];
    state.restDayActive = false;
    await this.saveState(id);
    await syncScheduleCreateRemote(created).catch(() => {});
    await this.getDueReminders(id);
    this.notify();
    return { ok: true, item: created };
  }

  async updateSchedule(
    accountId: string,
    scheduleId: string,
    updates: Partial<Omit<WorkoutScheduleItem, 'id' | 'accountId'>>,
  ): Promise<boolean> {
    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);
    let found = false;
    state.schedules = state.schedules.map((item) => {
      if (item.id !== scheduleId) return item;
      found = true;
      return { ...item, ...updates };
    });
    if (!found) return false;
    await this.saveState(id);
    await syncScheduleUpdateRemote(scheduleId, updates).catch(() => {});
    await this.getDueReminders(id);
    this.notify();
    return true;
  }

  async deleteSchedule(accountId: string, scheduleId: string): Promise<void> {
    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);
    state.schedules = state.schedules.filter((s) => s.id !== scheduleId);
    await this.saveState(id);
    await syncScheduleDeleteRemote(scheduleId).catch(() => {});
    await this.getDueReminders(id);
    this.notify();
  }

  async setScheduleStatus(
    accountId: string,
    scheduleId: string,
    status: ScheduleStatus,
  ): Promise<void> {
    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);
    const target = state.schedules.find((s) => s.id === scheduleId);
    if (!target) return;

    const prevStatus = target.status;
    target.status = status;

    if (status === 'completed' && prevStatus !== 'completed') {
      state.todayCaloriesLogged += target.targetCalories;
      state.todayMinutesLogged += target.durationMinutes;
      state.restDayActive = false;
    } else if (prevStatus === 'completed' && status !== 'completed') {
      state.todayCaloriesLogged = Math.max(
        0,
        state.todayCaloriesLogged - target.targetCalories,
      );
      state.todayMinutesLogged = Math.max(
        0,
        state.todayMinutesLogged - target.durationMinutes,
      );
    }

    if (status === 'skipped') {
      const dateStamp = getTodayDateStamp();
      const cached = ReminderNotification.getCachedReminders(id);
      await ReminderNotification.saveReminders(
        id,
        cached.filter((r) => r.getNotificationId() !== `rem_skip_${dateStamp}_${scheduleId}`),
      );
    }

    await this.saveState(id);
    await syncScheduleUpdateRemote(scheduleId, { status }).catch(() => {});
    await this.getDueReminders(id);
    this.notify();
  }

  async rescheduleToTomorrow(accountId: string, scheduleId?: string): Promise<string | null> {
    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);
    const target = scheduleId
      ? state.schedules.find((s) => s.id === scheduleId)
      : state.schedules.find((s) => s.status === 'skipped' || s.status === 'planned');
    if (!target) return null;

    const nextDay = getNextWeekDay(target.day);
    target.day = nextDay;
    target.status = 'planned';
    state.simulatedScenario = 'auto';

    await this.saveState(id);
    await syncScheduleUpdateRemote(target.id, { day: nextDay, status: 'planned' }).catch(
      () => {},
    );
    await this.getDueReminders(id);
    this.notify();
    return `"${target.title}" moved to ${nextDay} at ${target.time}.`;
  }

  async convertNextHardSessionToRest(accountId: string): Promise<string> {
    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);
    state.restDayActive = true;
    state.simulatedScenario = 'auto';

    const hardPlanned = state.schedules.find(
      (s) => s.status === 'planned' && s.intensity === 'High' && s.category !== 'Rest',
    );
    let msg = 'Smart Rest Day activated — intense nudges paused for today.';
    if (hardPlanned) {
      hardPlanned.title = 'Smart Recovery & Rest Day';
      hardPlanned.category = 'Rest';
      hardPlanned.intensity = 'Light';
      hardPlanned.durationMinutes = 15;
      hardPlanned.targetCalories = 50;
      await syncScheduleUpdateRemote(hardPlanned.id, hardPlanned).catch(() => {});
      msg = `Converted ${hardPlanned.day}'s high-intensity workout into a Smart Recovery & Rest Day.`;
    }

    await this.saveState(id);
    await this.getDueReminders(id);
    this.notify();
    return msg;
  }

  async recordCompletedWorkout(
    accountId: string,
    workout: {
      type: string;
      durationMinutes: number;
      caloriesBurned: number;
      peakHeartRate?: number;
    },
  ): Promise<void> {
    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);
    state.todayCaloriesLogged += workout.caloriesBurned;
    state.todayMinutesLogged += workout.durationMinutes;
    if (workout.peakHeartRate && workout.peakHeartRate > state.recentPeakHeartRate) {
      state.recentPeakHeartRate = workout.peakHeartRate;
    }
    state.restDayActive = false;
    state.simulatedScenario = 'auto';

    await this.saveState(id);
    await this.getDueReminders(id);
    this.notify();
  }

  // ---------- Settings & Interactive Test Scenarios ----------

  async getActivePlanMeta(accountId: string): Promise<ActivePlanMetaDTO | undefined> {
    const state = await this.loadAccountState(accountId);
    return state.activePlanMeta ? { ...state.activePlanMeta } : undefined;
  }

  async applyGeneratedPlan(
    accountId: string,
    planMeta: ActivePlanMetaDTO,
    generatedSchedules: Omit<WorkoutScheduleItem, 'id' | 'accountId' | 'status'>[],
    userAge?: number,
  ): Promise<void> {
    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);
    const now = Date.now();

    state.schedules = generatedSchedules.map((s, idx) => ({
      ...s,
      id: `sch_plan_${now}_${idx}`,
      accountId: id,
      status: 'planned',
    }));
    state.activePlanMeta = { ...planMeta };
    state.settings.dailyCalorieTarget = planMeta.recommendedDailyCalories;
    state.restDayActive = false;
    state.simulatedScenario = 'auto';

    // Reset dismissed reminders so Smart Reminders re-evaluate cleanly for the new plan
    await ReminderNotification.saveReminders(id, []);
    await this.saveState(id);
    await syncReminderSettingsRemote(state.settings).catch(() => {});
    await this.getDueReminders(id, userAge);
    this.notify();
  }

  async getSettings(accountId: string): Promise<SmartReminderSettings> {
    const state = await this.loadAccountState(accountId);
    return { ...state.settings };
  }

  async updateSettings(
    accountId: string,
    updates: Partial<Omit<SmartReminderSettings, 'accountId'>>,
  ): Promise<SmartReminderSettings> {
    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);
    state.settings = { ...state.settings, ...updates, accountId: id };
    await this.saveState(id);
    await syncReminderSettingsRemote(state.settings).catch(() => {});
    await this.getDueReminders(id);
    this.notify();
    return { ...state.settings };
  }

  async setTestScenario(
    accountId: string,
    scenario: SmartReminderScenario,
  ): Promise<ReminderNotification[]> {
    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);
    state.simulatedScenario = scenario;
    if (scenario !== 'auto') {
      state.restDayActive = false;
    }
    await ReminderNotification.saveReminders(id, []);
    await this.saveState(id);
    const due = await this.getDueReminders(id);
    this.notify();
    return due;
  }

  async getSummaryMetrics(accountId: string): Promise<{
    completedCount: number;
    totalPlannedCount: number;
    skippedCount: number;
    highIntensityCount: number;
    todayCaloriesLogged: number;
    dailyCalorieTarget: number;
    loadStatus: 'Overworked' | 'Behind Goal' | 'Goal Hit' | 'Balanced' | 'Recovery';
  }> {
    const state = await this.loadAccountState(accountId);
    const nonRest = state.schedules.filter((s) => s.category !== 'Rest');
    const completedCount = nonRest.filter((s) => s.status === 'completed').length;
    const skippedCount = nonRest.filter((s) => s.status === 'skipped').length;
    const highIntensityCount = nonRest.filter(
      (s) => s.intensity === 'High' && s.status !== 'skipped',
    ).length;

    let loadStatus:
      | 'Overworked'
      | 'Behind Goal'
      | 'Goal Hit'
      | 'Balanced'
      | 'Recovery' = 'Balanced';
    if (state.restDayActive) {
      loadStatus = 'Recovery';
    } else if (
      state.simulatedScenario === 'overworked' ||
      highIntensityCount >= state.settings.maxConsecutiveHardDays ||
      state.todayMinutesLogged >= 120
    ) {
      loadStatus = 'Overworked';
    } else if (
      state.simulatedScenario === 'goal_hit' ||
      state.todayCaloriesLogged >= state.settings.dailyCalorieTarget
    ) {
      loadStatus = 'Goal Hit';
    } else if (
      state.simulatedScenario === 'underperforming' ||
      state.simulatedScenario === 'skipping' ||
      state.simulatedScenario === 'missed_session' ||
      skippedCount > 0 ||
      state.todayCaloriesLogged < state.settings.dailyCalorieTarget * 0.5
    ) {
      loadStatus = 'Behind Goal';
    }

    return {
      completedCount,
      totalPlannedCount: nonRest.length,
      skippedCount,
      highIntensityCount,
      todayCaloriesLogged: state.todayCaloriesLogged,
      dailyCalorieTarget: state.settings.dailyCalorieTarget,
      loadStatus,
    };
  }
}

export const sharedReceiveNotificationController =
  new ReceiveNotificationController();
