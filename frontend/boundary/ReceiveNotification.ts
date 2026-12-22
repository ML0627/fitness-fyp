// # Actor: Registered User (US #26 Receive Workout Reminder Notifications)
// Boundary Class for Use Case #26: ReceiveNotification
// Matches UML BCE diagram:
//   <<Boundary>> ReceiveNotification
//   + viewReminders(accountId: string) : Promise<ReminderNotification[]>
//
// Used by ScheduleScreen.tsx (and HomeScreen.tsx) to retrieve due smart reminders
// through ReceiveNotificationController.getDueReminders(accountId).
import {
  ReceiveNotificationController,
  sharedReceiveNotificationController,
} from '../control/ReceiveNotificationController';
import { ReminderNotification } from '../entity/ReminderNotification';

export class ReceiveNotification {
  private controller: ReceiveNotificationController;

  constructor(
    controller: ReceiveNotificationController = sharedReceiveNotificationController,
  ) {
    this.controller = controller;
  }

  // Exact UML Boundary method: +viewReminders(string accountId) : List<ReminderNotification>
  async viewReminders(
    accountId: string,
    userAge?: number,
  ): Promise<ReminderNotification[]> {
    return this.controller.getDueReminders(accountId, userAge);
  }
}

export const sharedReceiveNotificationBoundary = new ReceiveNotification();
