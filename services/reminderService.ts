// Service Layer & Backend API Contract for Smart Reminders & Workout Schedules (Use Case #26)
//
// PURPOSE FOR BACKEND DEVELOPERS:
//   1. Currently runs 100% locally via AsyncStorage (USE_REMOTE_REMINDER_API = false).
//   2. Once the Flask/Firestore endpoints documented in docs/SMART_REMINDERS_BACKEND_HANDOFF.md
//      are deployed, flip USE_REMOTE_REMINDER_API = true (or set EXPO_PUBLIC_USE_REMOTE_REMINDERS=true).
//   3. All screens, ReceiveNotification, ReceiveNotificationController, and ReminderNotification
//      already consume these exact DTOs — zero frontend refactoring required!
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { auth } from './firebaseConfig';

// Flip to `true` (or set EXPO_PUBLIC_USE_REMOTE_REMINDERS=true in .env) once backend routes are live.
export const USE_REMOTE_REMINDER_API =
  process.env.EXPO_PUBLIC_USE_REMOTE_REMINDERS === 'true';

const DEFAULT_API_BASE =
  Platform.OS === 'android' ? 'http://10.0.2.2:5001' : 'http://127.0.0.1:5001';
const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_BASE
).replace(/\/api\/?$/, '');

// ============================================================================
// Shared DTO Contracts (Frontend <-> Backend JSON shapes)
// ============================================================================

export type ReminderCategoryDTO =
  | 'upcoming_workout' // Good: proactive reminder before scheduled workout time
  | 'goal_achieved' // Good: praise when daily goal or scheduled workout is hit
  | 'missed_session' // Bad: scheduled workout time passed with no workout logged
  | 'skipping_workout' // Bad: user tapped Skip on a planned session
  | 'underperforming' // Bad: daily calories or weekly completion behind target
  | 'overworked' // Bad: too many consecutive intense sessions / elevated HR load
  | 'recovery'; // Info/Success: Smart Rest Day active

export type ReminderSeverityDTO = 'success' | 'info' | 'warning' | 'danger';

export type ReminderActionTypeDTO =
  | 'start_workout'
  | 'schedule_rest'
  | 'reschedule_workout'
  | 'view_schedule';

/** Matches UML <<Entity>> ReminderNotification + UI metadata */
export interface ReminderNotificationDTO {
  notificationId: string; // UML: -notificationId : string (deterministic per day/event to avoid duplicates)
  accountId: string; // UML: -accountId : string (Firebase UID)
  message: string; // UML: -message : string
  scheduledTime: string; // UML: -scheduledTime : string (ISO-8601 or HH:mm display label)
  isRead: boolean; // UML: -isRead : bool
  // Extended fields for Smart Reminder UI
  title: string;
  category: ReminderCategoryDTO;
  severity: ReminderSeverityDTO;
  triggerReason: string;
  actionLabel: string;
  actionType: ReminderActionTypeDTO;
  relatedScheduleId?: string;
  isDismissed: boolean;
  createdAt?: string; // ISO-8601 timestamp
}

export type WeekDayDTO = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
export type WorkoutIntensityDTO = 'Light' | 'Moderate' | 'High';
export type ScheduleStatusDTO = 'planned' | 'completed' | 'skipped';
export type ScheduleCategoryDTO = 'Cardio' | 'Strength' | 'Mobility' | 'Rest';

export interface WorkoutScheduleDTO {
  id: string;
  accountId: string;
  title: string;
  day: WeekDayDTO;
  time: string; // e.g. "07:30 AM" or "18:00"
  category: ScheduleCategoryDTO;
  intensity: WorkoutIntensityDTO;
  durationMinutes: number;
  targetCalories: number;
  status: ScheduleStatusDTO;
  notes?: string;
}

export interface SmartReminderSettingsDTO {
  accountId: string;
  dailyCalorieTarget: number; // default 600 kcal
  maxConsecutiveHardDays: number; // default 3 high-intensity sessions before Overworked alert
  upcomingLeadMinutes: number; // default 30 mins before scheduledTime
  missedGraceMinutes: number; // default 60 mins after scheduledTime before Missed Session alert
  quietHoursStart: string; // default "22:00" (24h HH:mm)
  quietHoursEnd: string; // default "06:30" (24h HH:mm)
  overworkedAlertEnabled: boolean;
  underperformingAlertEnabled: boolean;
  skipGuardEnabled: boolean;
  positivePraiseEnabled: boolean;
}

export interface ActivePlanMetaDTO {
  goal: string;
  activityLevel: string;
  lengthWeeks: 2 | 4 | 8 | 12;
  currentWeek: number;
  phaseLabel: 'Adaptation' | 'Progression' | 'Deload Recovery';
  estimatedMaxHr: number;
  recommendedDailyCalories: number;
  lowImpactApplied: boolean;
  adviceSummary: string;
  tips: string[];
  generatedAt: string;
}

export interface LocalReminderBundleDTO {
  schedules: WorkoutScheduleDTO[];
  settings: SmartReminderSettingsDTO;
  reminders: ReminderNotificationDTO[];
  activePlanMeta?: ActivePlanMetaDTO;
  todayCaloriesLogged: number;
  todayMinutesLogged: number;
  recentPeakHeartRate: number;
  weeklyBaselineMinutes: number; // 4-week rolling average for acute:chronic spike detection
  simulatedScenario:
    | 'auto'
    | 'upcoming'
    | 'goal_hit'
    | 'missed_session'
    | 'overworked'
    | 'underperforming'
    | 'skipping';
  restDayActive: boolean;
  expoPushToken?: string;
}

// ============================================================================
// HTTP Helper (Matches services/api.ts & backend/app.py @require_auth)
// ============================================================================

async function authHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  const token = await auth.currentUser?.getIdToken().catch(() => null);
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function remoteRequest<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<T> {
  const headers = await authHeaders();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Reminder API ${method} ${path} failed (${res.status}): ${errText}`);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

// ============================================================================
// Storage Keys (Local Mode)
// ============================================================================

const LOCAL_BUNDLE_PREFIX = 'clubfit_reminder_bundle_v2_';
const LOCAL_REMINDERS_PREFIX = 'clubfit_reminders_v2_';

// ============================================================================
// Backend-Ready Service Methods
// ============================================================================

/**
 * GET /api/reminders/<accountId>
 * Returns all due, non-dismissed ReminderNotifications for the authenticated account.
 */
export async function fetchDueRemindersFromSource(
  accountId: string,
): Promise<ReminderNotificationDTO[]> {
  if (USE_REMOTE_REMINDER_API) {
    return remoteRequest<ReminderNotificationDTO[]>(
      'GET',
      `/api/reminders/${encodeURIComponent(accountId)}`,
    );
  }
  try {
    const raw = await AsyncStorage.getItem(LOCAL_REMINDERS_PREFIX + accountId);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ReminderNotificationDTO[];
    return Array.isArray(parsed) ? parsed.filter((r) => !r.isDismissed) : [];
  } catch {
    return [];
  }
}

/**
 * Local write helper (in remote mode, backend POST /api/reminders/evaluate persists to Firestore).
 */
export async function saveRemindersToLocalSource(
  accountId: string,
  reminders: ReminderNotificationDTO[],
): Promise<void> {
  if (USE_REMOTE_REMINDER_API) return;
  try {
    await AsyncStorage.setItem(
      LOCAL_REMINDERS_PREFIX + accountId,
      JSON.stringify(reminders),
    );
  } catch {
    // Non-fatal in local prototype mode
  }
}

/**
 * PATCH /api/reminders/<notificationId>/read
 * Marks a single ReminderNotification as read (isRead = true).
 */
export async function markReminderReadRemote(
  accountId: string,
  notificationId: string,
): Promise<void> {
  if (!USE_REMOTE_REMINDER_API) return;
  await remoteRequest<void>(
    'PATCH',
    `/api/reminders/${encodeURIComponent(notificationId)}/read`,
    { accountId, isRead: true },
  );
}

/**
 * DELETE /api/reminders/<notificationId>
 * Dismisses a ReminderNotification so it will not reappear today.
 */
export async function dismissReminderRemote(
  accountId: string,
  notificationId: string,
): Promise<void> {
  if (!USE_REMOTE_REMINDER_API) return;
  await remoteRequest<void>(
    'DELETE',
    `/api/reminders/${encodeURIComponent(notificationId)}`,
    { accountId },
  );
}

/**
 * POST /api/reminders/evaluate
 * Triggers backend smart-reminder computation after a workout log, schedule edit, or skip.
 */
export async function triggerRemoteReminderEvaluation(
  accountId: string,
  payload: {
    userAge?: number;
    todayCaloriesLogged: number;
    todayMinutesLogged: number;
    recentPeakHeartRate: number;
  },
): Promise<ReminderNotificationDTO[]> {
  if (!USE_REMOTE_REMINDER_API) return [];
  return remoteRequest<ReminderNotificationDTO[]>('POST', '/api/reminders/evaluate', {
    accountId,
    ...payload,
  });
}

/**
 * GET /api/schedules/<accountId>  &  Local bundle load/save helpers
 */
export async function loadLocalReminderBundle(
  accountId: string,
): Promise<LocalReminderBundleDTO | null> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_BUNDLE_PREFIX + accountId);
    return raw ? (JSON.parse(raw) as LocalReminderBundleDTO) : null;
  } catch {
    return null;
  }
}

export async function saveLocalReminderBundle(
  accountId: string,
  bundle: LocalReminderBundleDTO,
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      LOCAL_BUNDLE_PREFIX + accountId,
      JSON.stringify(bundle),
    );
  } catch {
    // Non-fatal in local mode
  }
}

/**
 * POST /api/schedules  |  PUT /api/schedules/<scheduleId>  |  DELETE /api/schedules/<scheduleId>
 * Remote hooks ready for backend developers to wire up.
 */
export async function syncScheduleCreateRemote(
  schedule: WorkoutScheduleDTO,
): Promise<void> {
  if (!USE_REMOTE_REMINDER_API) return;
  await remoteRequest('POST', '/api/schedules', schedule);
}

export async function syncScheduleUpdateRemote(
  scheduleId: string,
  updates: Partial<WorkoutScheduleDTO>,
): Promise<void> {
  if (!USE_REMOTE_REMINDER_API) return;
  await remoteRequest(
    'PUT',
    `/api/schedules/${encodeURIComponent(scheduleId)}`,
    updates,
  );
}

export async function syncScheduleDeleteRemote(scheduleId: string): Promise<void> {
  if (!USE_REMOTE_REMINDER_API) return;
  await remoteRequest('DELETE', `/api/schedules/${encodeURIComponent(scheduleId)}`);
}

/**
 * PUT /api/reminders/settings/<accountId>
 */
export async function syncReminderSettingsRemote(
  settings: SmartReminderSettingsDTO,
): Promise<void> {
  if (!USE_REMOTE_REMINDER_API) return;
  await remoteRequest(
    'PUT',
    `/api/reminders/settings/${encodeURIComponent(settings.accountId)}`,
    settings,
  );
}
