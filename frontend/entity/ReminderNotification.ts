// Entity for Use Case #26: ReceiveNotification / Smart Reminders
// Matches UML BCE diagram:
//   <<Entity>> ReminderNotification
//   - notificationId : string
//   - accountId : string
//   - message : string
//   - scheduledTime : string
//   - isRead : boolean
//   + fetchDueReminders(accountId: string) : Promise<ReminderNotification[]>
//
// Currently uses local AsyncStorage (per accountId) so everything works offline and can be
// verified immediately; swapping to Firestore later only requires updating the storage helpers below.
import AsyncStorage from '@react-native-async-storage/async-storage';

export type SmartReminderCategory =
  | 'overworked'
  | 'underperforming'
  | 'skipping_workout'
  | 'scheduled'
  | 'recovery';

export type SmartReminderSeverity = 'danger' | 'warning' | 'info' | 'success';

export type SmartReminderActionType =
  | 'start_workout'
  | 'schedule_rest'
  | 'reschedule_workout'
  | 'view_schedule';

export interface ReminderNotificationParams {
  notificationId: string;
  accountId: string;
  message: string;
  scheduledTime: string;
  isRead?: boolean;
  // Extra metadata for richer Smart Reminder UI while preserving UML fields
  title?: string;
  category?: SmartReminderCategory;
  severity?: SmartReminderSeverity;
  triggerReason?: string;
  actionLabel?: string;
  actionType?: SmartReminderActionType;
  relatedScheduleId?: string;
  isDismissed?: boolean;
}

export interface ReminderNotificationJson {
  notificationId: string;
  accountId: string;
  message: string;
  scheduledTime: string;
  isRead: boolean;
  title?: string;
  category?: SmartReminderCategory;
  severity?: SmartReminderSeverity;
  triggerReason?: string;
  actionLabel?: string;
  actionType?: SmartReminderActionType;
  relatedScheduleId?: string;
  isDismissed?: boolean;
}

const STORAGE_PREFIX = 'clubfit_reminders_v1_';

function storageKeyFor(accountId: string): string {
  return STORAGE_PREFIX + (accountId || 'guest');
}

export class ReminderNotification {
  // Exact UML attributes
  private notificationId: string;
  private accountId: string;
  private message: string;
  private scheduledTime: string;
  private isRead: boolean;

  // Extended smart-reminder metadata
  title: string;
  category: SmartReminderCategory;
  severity: SmartReminderSeverity;
  triggerReason: string;
  actionLabel: string;
  actionType: SmartReminderActionType;
  relatedScheduleId?: string;
  isDismissed: boolean;

  // In-memory cache per accountId for instant reads
  private static cache: Record<string, ReminderNotification[]> = {};

  constructor(params: ReminderNotificationParams) {
    this.notificationId = params.notificationId;
    this.accountId = params.accountId;
    this.message = params.message;
    this.scheduledTime = params.scheduledTime;
    this.isRead = Boolean(params.isRead);

    this.title = params.title ?? 'Smart Reminder';
    this.category = params.category ?? 'scheduled';
    this.severity = params.severity ?? 'info';
    this.triggerReason = params.triggerReason ?? '';
    this.actionLabel = params.actionLabel ?? 'View Schedule';
    this.actionType = params.actionType ?? 'view_schedule';
    this.relatedScheduleId = params.relatedScheduleId;
    this.isDismissed = Boolean(params.isDismissed);
  }

  // Getters matching UML private attributes
  getNotificationId(): string {
    return this.notificationId;
  }

  getAccountId(): string {
    return this.accountId;
  }

  getMessage(): string {
    return this.message;
  }

  getScheduledTime(): string {
    return this.scheduledTime;
  }

  getIsRead(): boolean {
    return this.isRead;
  }

  setIsRead(read: boolean): void {
    this.isRead = read;
  }

  toJson(): ReminderNotificationJson {
    return {
      notificationId: this.notificationId,
      accountId: this.accountId,
      message: this.message,
      scheduledTime: this.scheduledTime,
      isRead: this.isRead,
      title: this.title,
      category: this.category,
      severity: this.severity,
      triggerReason: this.triggerReason,
      actionLabel: this.actionLabel,
      actionType: this.actionType,
      relatedScheduleId: this.relatedScheduleId,
      isDismissed: this.isDismissed,
    };
  }

  static fromJson(json: ReminderNotificationJson): ReminderNotification {
    return new ReminderNotification(json);
  }

  // Exact UML Entity method: +fetchDueReminders(string accountId) : List<ReminderNotification>
  // Fetches all non-dismissed due reminders for the given accountId from local storage.
  static async fetchDueReminders(accountId: string): Promise<ReminderNotification[]> {
    const key = storageKeyFor(accountId);

    if (ReminderNotification.cache[key]) {
      return ReminderNotification.cache[key].filter((r) => !r.isDismissed);
    }

    try {
      const raw = await AsyncStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as ReminderNotificationJson[];
        if (Array.isArray(parsed)) {
          const list = parsed.map((item) => ReminderNotification.fromJson(item));
          ReminderNotification.cache[key] = list;
          return list.filter((r) => !r.isDismissed);
        }
      }
    } catch {
      // Fall back to empty list on read failure
    }

    ReminderNotification.cache[key] = [];
    return [];
  }

  // Local persistence helper (replace with Firestore write when database is wired)
  static async saveReminders(
    accountId: string,
    reminders: ReminderNotification[],
  ): Promise<void> {
    const key = storageKeyFor(accountId);
    ReminderNotification.cache[key] = reminders;
    try {
      const serialized = reminders.map((r) => r.toJson());
      await AsyncStorage.setItem(key, JSON.stringify(serialized));
    } catch {
      // Keep in-memory cache even if storage fails
    }
  }

  static getCachedReminders(accountId: string): ReminderNotification[] {
    const key = storageKeyFor(accountId);
    return (ReminderNotification.cache[key] ?? []).filter((r) => !r.isDismissed);
  }
}
