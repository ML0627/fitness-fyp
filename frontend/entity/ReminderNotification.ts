// # Actor: Registered User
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
// Delegates persistence/fetching to services/reminderService.ts so switching from local
// AsyncStorage to the Flask/Firestore backend requires changing only USE_REMOTE_REMINDER_API.
import {
  ReminderActionTypeDTO,
  ReminderCategoryDTO,
  ReminderNotificationDTO,
  ReminderSeverityDTO,
  fetchDueRemindersFromSource,
  saveRemindersToLocalSource,
} from '../../services/reminderService';

export type SmartReminderCategory = ReminderCategoryDTO;
export type SmartReminderSeverity = ReminderSeverityDTO;
export type SmartReminderActionType = ReminderActionTypeDTO;

export interface ReminderNotificationParams {
  notificationId: string;
  accountId: string;
  message: string;
  scheduledTime: string;
  isRead?: boolean;
  title?: string;
  category?: SmartReminderCategory;
  severity?: SmartReminderSeverity;
  triggerReason?: string;
  actionLabel?: string;
  actionType?: SmartReminderActionType;
  relatedScheduleId?: string;
  isDismissed?: boolean;
  createdAt?: string;
}

export class ReminderNotification {
  // Exact UML attributes
  private notificationId: string;
  private accountId: string;
  private message: string;
  private scheduledTime: string;
  private isRead: boolean;

  // Extended Smart Reminder metadata (matches ReminderNotificationDTO)
  title: string;
  category: SmartReminderCategory;
  severity: SmartReminderSeverity;
  triggerReason: string;
  actionLabel: string;
  actionType: SmartReminderActionType;
  relatedScheduleId?: string;
  isDismissed: boolean;
  createdAt: string;

  // In-memory cache per accountId for synchronous tab/badge reads
  private static cache: Record<string, ReminderNotification[]> = {};

  constructor(params: ReminderNotificationParams) {
    this.notificationId = params.notificationId;
    this.accountId = params.accountId;
    this.message = params.message;
    this.scheduledTime = params.scheduledTime;
    this.isRead = Boolean(params.isRead);

    this.title = params.title ?? 'Smart Reminder';
    this.category = params.category ?? 'upcoming_workout';
    this.severity = params.severity ?? 'info';
    this.triggerReason = params.triggerReason ?? '';
    this.actionLabel = params.actionLabel ?? 'View Schedule';
    this.actionType = params.actionType ?? 'view_schedule';
    this.relatedScheduleId = params.relatedScheduleId;
    this.isDismissed = Boolean(params.isDismissed);
    this.createdAt = params.createdAt ?? new Date().toISOString();
  }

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

  toDto(): ReminderNotificationDTO {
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
      createdAt: this.createdAt,
    };
  }

  static fromDto(dto: ReminderNotificationDTO): ReminderNotification {
    return new ReminderNotification(dto);
  }

  // Exact UML Entity method: +getDueReminders(string accountId) : List<ReminderNotification>
  static async getDueReminders(accountId: string): Promise<ReminderNotification[]> {
    return ReminderNotification.fetchDueReminders(accountId);
  }

  // Legacy alias used by ReceiveNotificationController
  static async fetchDueReminders(accountId: string): Promise<ReminderNotification[]> {
    const key = accountId || 'guest';
    if (ReminderNotification.cache[key]) {
      return ReminderNotification.cache[key].filter((r) => !r.isDismissed);
    }

    const dtos = await fetchDueRemindersFromSource(key);
    const list = dtos.map((d) => ReminderNotification.fromDto(d));
    ReminderNotification.cache[key] = list;
    return list.filter((r) => !r.isDismissed);
  }

  static async saveReminders(
    accountId: string,
    reminders: ReminderNotification[],
  ): Promise<void> {
    const key = accountId || 'guest';
    ReminderNotification.cache[key] = reminders;
    await saveRemindersToLocalSource(
      key,
      reminders.map((r) => r.toDto()),
    );
  }

  static getCachedReminders(accountId: string): ReminderNotification[] {
    const key = accountId || 'guest';
    return (ReminderNotification.cache[key] ?? []).filter((r) => !r.isDismissed);
  }
}
