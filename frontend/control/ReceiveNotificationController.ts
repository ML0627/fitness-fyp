// Controller for Use Case #26: ReceiveNotification / Smart Reminders & Workout Schedules
// Matches UML BCE diagram:
//   <<Controller>> ReceiveNotificationController
//   + getDueReminders(accountId: string) : Promise<ReminderNotification[]>
//
// Evaluates workout schedules & logged activity locally (AsyncStorage per accountId) to detect:
//   1. Overworked / Overtraining -> recommends rest day & converts next hard session to recovery
//   2. Underperforming / Missed Goals -> nudges user with a quick catch-up session
//   3. Trying to Skip a Workout -> motivates with a light option or 1-tap reschedule to tomorrow
//   4. Upcoming Scheduled Workouts -> reminds user when a planned session is due
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ReminderNotification } from '../entity/ReminderNotification';

export type WeekDay = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
export type WorkoutIntensity = 'Light' | 'Moderate' | 'High';
export type ScheduleStatus = 'planned' | 'completed' | 'skipped';
export type ScheduleCategory = 'Cardio' | 'Strength' | 'Mobility' | 'Rest';

export interface WorkoutScheduleItem {
  id: string;
  title: string;
  day: WeekDay;
  time: string; // e.g. '07:30 AM'
  category: ScheduleCategory;
  intensity: WorkoutIntensity;
  durationMinutes: number;
  targetCalories: number;
  status: ScheduleStatus;
  notes?: string;
}

export interface SmartReminderSettings {
  dailyCalorieTarget: number;
  maxConsecutiveHardDays: number;
  overworkedAlertEnabled: boolean;
  underperformingAlertEnabled: boolean;
  skipGuardEnabled: boolean;
}

export interface LocalAccountReminderState {
  schedules: WorkoutScheduleItem[];
  settings: SmartReminderSettings;
  todayCaloriesLogged: number;
  todayMinutesLogged: number;
  simulatedScenario: 'auto' | 'overworked' | 'underperforming' | 'skipping';
  restDayActive: boolean;
}

export const WEEK_DAYS: WeekDay[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const STATE_STORAGE_PREFIX = 'clubfit_schedule_state_v1_';

function getTodayWeekDay(): WeekDay {
  const jsDay = new Date().getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const map: WeekDay[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return map[jsDay];
}

function getNextWeekDay(day: WeekDay): WeekDay {
  const idx = WEEK_DAYS.indexOf(day);
  return WEEK_DAYS[(idx + 1) % WEEK_DAYS.length];
}

function formatCurrentTimeLabel(): string {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function createDefaultSchedules(): WorkoutScheduleItem[] {
  const today = getTodayWeekDay();
  const tomorrow = getNextWeekDay(today);
  return [
    {
      id: 'sch_1',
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

function createDefaultState(): LocalAccountReminderState {
  return {
    schedules: createDefaultSchedules(),
    settings: {
      dailyCalorieTarget: 600,
      maxConsecutiveHardDays: 3,
      overworkedAlertEnabled: true,
      underperformingAlertEnabled: true,
      skipGuardEnabled: true,
    },
    todayCaloriesLogged: 0,
    todayMinutesLogged: 0,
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

    try {
      const raw = await AsyncStorage.getItem(STATE_STORAGE_PREFIX + id);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LocalAccountReminderState>;
        const defaults = createDefaultState();
        this.states[id] = {
          schedules: Array.isArray(parsed.schedules) ? parsed.schedules : defaults.schedules,
          settings: { ...defaults.settings, ...(parsed.settings ?? {}) },
          todayCaloriesLogged: parsed.todayCaloriesLogged ?? 0,
          todayMinutesLogged: parsed.todayMinutesLogged ?? 0,
          simulatedScenario: parsed.simulatedScenario ?? 'auto',
          restDayActive: Boolean(parsed.restDayActive),
        };
        return this.states[id];
      }
    } catch {
      // Fall back to default local state
    }

    this.states[id] = createDefaultState();
    await this.saveAccountState(id);
    return this.states[id];
  }

  private async saveAccountState(accountId: string): Promise<void> {
    const state = this.states[accountId];
    if (!state) return;
    try {
      await AsyncStorage.setItem(
        STATE_STORAGE_PREFIX + accountId,
        JSON.stringify(state),
      );
    } catch {
      // Ignore storage write errors
    }
  }

  // Exact UML Controller Method: +getDueReminders(string accountId) : List<ReminderNotification>
  // Evaluates current schedules & activity, synchronizes smart reminders into ReminderNotification,
  // and delegates fetching due reminders to ReminderNotification.fetchDueReminders(accountId).
  async getDueReminders(accountId: string): Promise<ReminderNotification[]> {
    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);
    const existing = await ReminderNotification.fetchDueReminders(id);

    const existingMap = new Map<string, ReminderNotification>();
    for (let i = 0; i < existing.length; i++) {
      existingMap.set(existing[i].getNotificationId(), existing[i]);
    }

    const generated = this.evaluateSmartNotifications(id, state, existingMap);
    await ReminderNotification.saveReminders(id, generated);
    return ReminderNotification.fetchDueReminders(id);
  }

  // Synchronous unread count helper for Tab Bar / Home badge
  getUnreadCount(accountId?: string): number {
    const id = this.normalizeAccountId(accountId);
    return ReminderNotification.getCachedReminders(id).filter(
      (r) => !r.getIsRead() && !r.isDismissed,
    ).length;
  }

  getCachedDueReminders(accountId?: string): ReminderNotification[] {
    const id = this.normalizeAccountId(accountId);
    return ReminderNotification.getCachedReminders(id);
  }

  // Computes Smart Reminders for Overworked, Underperforming, Skipping Workout, and Due Schedule
  private evaluateSmartNotifications(
    accountId: string,
    state: LocalAccountReminderState,
    existingMap: Map<string, ReminderNotification>,
  ): ReminderNotification[] {
    const results: ReminderNotification[] = [];
    const nowTime = formatCurrentTimeLabel();
    const today = getTodayWeekDay();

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

    // Analyze schedules
    const highIntensityItems = state.schedules.filter(
      (s) => s.intensity === 'High' && s.category !== 'Rest' && s.status !== 'skipped',
    );
    const highIntensityMinutes = highIntensityItems.reduce(
      (sum, s) => sum + s.durationMinutes,
      0,
    );
    const skippedItems = state.schedules.filter((s) => s.status === 'skipped');
    const completedItems = state.schedules.filter((s) => s.status === 'completed');
    const totalPlannedNonRest = state.schedules.filter((s) => s.category !== 'Rest').length;
    const todayPlanned = state.schedules.filter(
      (s) => s.day === today && s.status === 'planned' && s.category !== 'Rest',
    );

    // 0. If user already converted a session into a Smart Rest Day
    if (state.restDayActive) {
      makeOrPreserve(`rem_rest_${accountId}`, () =>
        new ReminderNotification({
          notificationId: `rem_rest_${accountId}`,
          accountId,
          title: 'Smart Rest Day Active',
          message:
            'Your training load was adjusted to give your body recovery time today. Stay hydrated and try gentle stretching if needed.',
          scheduledTime: nowTime,
          isRead: false,
          category: 'recovery',
          severity: 'success',
          triggerReason: 'Recovery mode enabled to prevent overtraining',
          actionLabel: 'View Schedule',
          actionType: 'view_schedule',
        }),
      );
    }

    // 1. OVERWORKED / OVERTRAINING DETECTION
    const autoOverworked =
      !state.restDayActive &&
      (highIntensityItems.length >= state.settings.maxConsecutiveHardDays ||
        highIntensityMinutes >= 150 ||
        state.todayMinutesLogged >= 120);

    if (
      state.settings.overworkedAlertEnabled &&
      (state.simulatedScenario === 'overworked' ||
        (state.simulatedScenario === 'auto' && autoOverworked))
    ) {
      const hardCount = Math.max(
        highIntensityItems.length,
        state.settings.maxConsecutiveHardDays,
      );
      makeOrPreserve(`rem_overworked_${accountId}`, () =>
        new ReminderNotification({
          notificationId: `rem_overworked_${accountId}`,
          accountId,
          title: 'Overworked — Rest Recommended',
          message: `You have ${hardCount} high-intensity sessions stacked (${Math.max(
            highIntensityMinutes,
            110,
          )} mins of hard load) with little recovery. Swap your next hard session for a rest day to avoid burnout or injury.`,
          scheduledTime: nowTime,
          isRead: false,
          category: 'overworked',
          severity: 'danger',
          triggerReason: `Overtraining rule: ≥${state.settings.maxConsecutiveHardDays} high-intensity sessions`,
          actionLabel: 'Convert to Rest Day',
          actionType: 'schedule_rest',
        }),
      );
    }

    // 2. TRYING TO SKIP WORKOUT (Skip Guard)
    if (
      state.settings.skipGuardEnabled &&
      (state.simulatedScenario === 'skipping' || skippedItems.length > 0)
    ) {
      const targetSkipped = skippedItems[0] || todayPlanned[0] || state.schedules[0];
      const workoutName = targetSkipped ? targetSkipped.title : 'your planned workout';
      const skipId = `rem_skip_${targetSkipped?.id || 'general'}`;

      makeOrPreserve(skipId, () =>
        new ReminderNotification({
          notificationId: skipId,
          accountId,
          title: 'Trying to Skip Your Workout?',
          message: `You marked "${workoutName}" as skipped. Even a quick 10-minute light session keeps your habit alive — or tap below to reschedule it to tomorrow instead of dropping it.`,
          scheduledTime: targetSkipped?.time || nowTime,
          isRead: false,
          category: 'skipping_workout',
          severity: 'warning',
          triggerReason:
            skippedItems.length > 0
              ? `${skippedItems.length} skipped session${skippedItems.length > 1 ? 's' : ''} detected`
              : 'Skip Guard simulation active',
          actionLabel: 'Reschedule Tomorrow',
          actionType: 'reschedule_workout',
          relatedScheduleId: targetSkipped?.id,
        }),
      );
    }

    // 3. UNDERPERFORMING / MISSED DAILY GOAL DETECTION
    const calDeficit = Math.max(
      0,
      state.settings.dailyCalorieTarget - state.todayCaloriesLogged,
    );
    const completionRatio =
      totalPlannedNonRest > 0 ? completedItems.length / totalPlannedNonRest : 1;
    const autoUnderperforming =
      !state.restDayActive &&
      (calDeficit >= Math.round(state.settings.dailyCalorieTarget * 0.5) ||
        completionRatio < 0.5);

    if (
      state.settings.underperformingAlertEnabled &&
      (state.simulatedScenario === 'underperforming' ||
        (state.simulatedScenario === 'auto' && autoUnderperforming))
    ) {
      const displayDeficit = calDeficit > 0 ? calDeficit : 320;
      const quickMins = Math.max(15, Math.min(35, Math.round(displayDeficit / 11)));
      makeOrPreserve(`rem_underperforming_${accountId}`, () =>
        new ReminderNotification({
          notificationId: `rem_underperforming_${accountId}`,
          accountId,
          title: 'Underperforming — Goal Behind Target',
          message: `You're ${displayDeficit} kcal short of your ${state.settings.dailyCalorieTarget} kcal daily goal (${completedItems.length}/${totalPlannedNonRest} weekly sessions done). A quick ${quickMins}-min workout will put you back on track!`,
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

    // 4. UPCOMING SCHEDULED WORKOUTS DUE TODAY
    if (!state.restDayActive && todayPlanned.length > 0) {
      const nextSession = todayPlanned[0];
      makeOrPreserve(`rem_due_${nextSession.id}`, () =>
        new ReminderNotification({
          notificationId: `rem_due_${nextSession.id}`,
          accountId,
          title: `Upcoming Today: ${nextSession.title}`,
          message: `Scheduled for ${nextSession.time} (${nextSession.durationMinutes} mins · ~${nextSession.targetCalories} kcal · ${nextSession.intensity} intensity). Ready to train?`,
          scheduledTime: nextSession.time,
          isRead: false,
          category: 'scheduled',
          severity: 'info',
          triggerReason: `Scheduled for ${nextSession.day} at ${nextSession.time}`,
          actionLabel: 'Start Workout',
          actionType: 'start_workout',
          relatedScheduleId: nextSession.id,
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
    this.notify();
    return list;
  }

  async markAllAsRead(accountId: string): Promise<ReminderNotification[]> {
    const id = this.normalizeAccountId(accountId);
    const list = await ReminderNotification.fetchDueReminders(id);
    for (let i = 0; i < list.length; i++) {
      list[i].setIsRead(true);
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
    this.notify();
    return updated.filter((r) => !r.isDismissed);
  }

  // ---------- Schedule CRUD (Users put & edit schedules on Schedule page) ----------

  async getSchedules(accountId: string): Promise<WorkoutScheduleItem[]> {
    const state = await this.loadAccountState(accountId);
    return state.schedules.map((s) => ({ ...s }));
  }

  async addSchedule(
    accountId: string,
    input: Omit<WorkoutScheduleItem, 'id' | 'status'>,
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
      title: cleanTitle,
      status: 'planned',
    };

    state.schedules = [created, ...state.schedules];
    state.restDayActive = false;
    await this.saveAccountState(id);
    await this.getDueReminders(id);
    this.notify();
    return { ok: true, item: created };
  }

  async updateSchedule(
    accountId: string,
    scheduleId: string,
    updates: Partial<Omit<WorkoutScheduleItem, 'id'>>,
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
    await this.saveAccountState(id);
    await this.getDueReminders(id);
    this.notify();
    return true;
  }

  async deleteSchedule(accountId: string, scheduleId: string): Promise<void> {
    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);
    state.schedules = state.schedules.filter((s) => s.id !== scheduleId);
    await this.saveAccountState(id);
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

    // Update today's logged calories & minutes when completing / uncompleting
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

    // If user explicitly clicks Skip, clear any prior dismissal on that skip reminder so it pops immediately
    if (status === 'skipped') {
      const cached = ReminderNotification.getCachedReminders(id);
      await ReminderNotification.saveReminders(
        id,
        cached.filter((r) => r.getNotificationId() !== `rem_skip_${scheduleId}`),
      );
    }

    await this.saveAccountState(id);
    await this.getDueReminders(id);
    this.notify();
  }

  async rescheduleToTomorrow(accountId: string, scheduleId?: string): Promise<string | null> {
    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);
    const target = scheduleId
      ? state.schedules.find((s) => s.id === scheduleId)
      : state.schedules.find((s) => s.status === 'skipped');
    if (!target) return null;

    const nextDay = getNextWeekDay(target.day);
    target.day = nextDay;
    target.status = 'planned';
    state.simulatedScenario = 'auto';

    await this.saveAccountState(id);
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
      msg = `Converted ${hardPlanned.day}'s high-intensity workout into a Smart Recovery & Rest Day.`;
    }

    await this.saveAccountState(id);
    await this.getDueReminders(id);
    this.notify();
    return msg;
  }

  // Called by RecordScreen when user logs a workout so Smart Reminders react in real time
  async recordCompletedWorkout(
    accountId: string,
    workout: { type: string; durationMinutes: number; caloriesBurned: number },
  ): Promise<void> {
    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);
    state.todayCaloriesLogged += workout.caloriesBurned;
    state.todayMinutesLogged += workout.durationMinutes;
    state.restDayActive = false;
    state.simulatedScenario = 'auto';

    await this.saveAccountState(id);
    await this.getDueReminders(id);
    this.notify();
  }

  // ---------- Settings & Interactive Test Scenarios ----------

  async getSettings(accountId: string): Promise<SmartReminderSettings> {
    const state = await this.loadAccountState(accountId);
    return { ...state.settings };
  }

  async updateSettings(
    accountId: string,
    updates: Partial<SmartReminderSettings>,
  ): Promise<SmartReminderSettings> {
    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);
    state.settings = { ...state.settings, ...updates };
    await this.saveAccountState(id);
    await this.getDueReminders(id);
    this.notify();
    return { ...state.settings };
  }

  async setTestScenario(
    accountId: string,
    scenario: 'auto' | 'overworked' | 'underperforming' | 'skipping',
  ): Promise<ReminderNotification[]> {
    const id = this.normalizeAccountId(accountId);
    const state = await this.loadAccountState(id);
    state.simulatedScenario = scenario;
    if (scenario !== 'auto') {
      state.restDayActive = false;
    }
    // Clear dismissed reminders so the test scenario always shows immediately
    await ReminderNotification.saveReminders(id, []);
    await this.saveAccountState(id);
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
    loadStatus: 'Overworked' | 'Behind Goal' | 'Balanced' | 'Recovery';
  }> {
    const state = await this.loadAccountState(accountId);
    const nonRest = state.schedules.filter((s) => s.category !== 'Rest');
    const completedCount = nonRest.filter((s) => s.status === 'completed').length;
    const skippedCount = nonRest.filter((s) => s.status === 'skipped').length;
    const highIntensityCount = nonRest.filter(
      (s) => s.intensity === 'High' && s.status !== 'skipped',
    ).length;

    let loadStatus: 'Overworked' | 'Behind Goal' | 'Balanced' | 'Recovery' = 'Balanced';
    if (state.restDayActive) {
      loadStatus = 'Recovery';
    } else if (
      state.simulatedScenario === 'overworked' ||
      highIntensityCount >= state.settings.maxConsecutiveHardDays ||
      state.todayMinutesLogged >= 120
    ) {
      loadStatus = 'Overworked';
    } else if (
      state.simulatedScenario === 'underperforming' ||
      state.simulatedScenario === 'skipping' ||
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
