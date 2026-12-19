# Smart Reminders — Backend Developer Handoff Guide (Use Case #26)

This document specifies everything the backend team needs to wire **Smart Reminders & Workout Schedules** to **Flask (`backend/app.py`)** and **Firebase Firestore** without changing any frontend screen code.

---

## 1. Architecture & How the Frontend Is Wired

The frontend strictly follows the project's **UML BCE diagram**:

| UML Layer | File | Exact Signature |
| :--- | :--- | :--- |
| **`<<Boundary>> ReceiveNotification`** | `frontend/boundary/ReceiveNotification.ts`<br>`frontend/boundary/ScheduleScreen.tsx` | `+viewReminders(accountId: string) : Promise<ReminderNotification[]>` |
| **`<<Controller>> ReceiveNotificationController`** | `frontend/control/ReceiveNotificationController.ts` | `+getDueReminders(accountId: string) : Promise<ReminderNotification[]>` |
| **`<<Entity>> ReminderNotification`** | `frontend/entity/ReminderNotification.ts` | `-notificationId`, `-accountId`, `-message`, `-scheduledTime`, `-isRead`<br>`+fetchDueReminders(accountId: string) : Promise<ReminderNotification[]>` |
| **API / Storage Adapter** | `services/reminderService.ts` | Switches between local `AsyncStorage` and REST API via `USE_REMOTE_REMINDER_API` |

### How to Enable the Real Backend (1-Line Switch)
Right now, `services/reminderService.ts` runs locally using `AsyncStorage` so the UI and smart rules can be verified offline.

Once the backend endpoints below are implemented, set in `.env`:
```env
EXPO_PUBLIC_USE_REMOTE_REMINDERS=true
EXPO_PUBLIC_API_URL=http://<your-server-host>:5001
```
All frontend requests automatically attach the Firebase ID token in `Authorization: Bearer <token>`, matching the existing `@require_auth` decorator in `backend/app.py`.

---

## 2. Firestore Data Model

Store all reminder data scoped under each authenticated user's UID (`g.uid` / `accountId`):

### A. `users/{accountId}/reminders/{notificationId}`
```json
{
  "notificationId": "rem_overworked_2026-12-19",
  "accountId": "firebase_uid_123",
  "title": "Overworked — Rest Recommended",
  "message": "You have 3 high-intensity sessions (110 mins hard load; safe HR ceiling 172 bpm). Convert your next hard workout into a rest day to avoid fatigue.",
  "scheduledTime": "06:00 PM",
  "isRead": false,
  "isDismissed": false,
  "category": "overworked",
  "severity": "danger",
  "triggerReason": "Overtraining rule: >=3 hard sessions or >1.5x weekly load",
  "actionLabel": "Convert to Rest Day",
  "actionType": "schedule_rest",
  "relatedScheduleId": "sch_3",
  "createdAt": "2026-12-19T10:00:00.000Z"
}
```

**Enum Values**:
- `category`: `"upcoming_workout"` | `"goal_achieved"` | `"missed_session"` | `"skipping_workout"` | `"underperforming"` | `"overworked"` | `"recovery"`
- `severity`: `"success"` | `"info"` | `"warning"` | `"danger"`
- `actionType`: `"start_workout"` | `"schedule_rest"` | `"reschedule_workout"` | `"view_schedule"`

### B. `users/{accountId}/schedules/{scheduleId}`
```json
{
  "id": "sch_1734589200000",
  "accountId": "firebase_uid_123",
  "title": "HIIT Conditioning",
  "day": "Sat",
  "time": "06:00 PM",
  "category": "Cardio",
  "intensity": "High",
  "durationMinutes": 30,
  "targetCalories": 330,
  "status": "planned",
  "notes": ""
}
```

**Enum Values**:
- `day`: `"Mon"` | `"Tue"` | `"Wed"` | `"Thu"` | `"Fri"` | `"Sat"` | `"Sun"`
- `category`: `"Cardio"` | `"Strength"` | `"Mobility"` | `"Rest"`
- `intensity`: `"Light"` | `"Moderate"` | `"High"`
- `status`: `"planned"` | `"completed"` | `"skipped"`

### C. `users/{accountId}/reminderSettings/default`
```json
{
  "accountId": "firebase_uid_123",
  "dailyCalorieTarget": 600,
  "maxConsecutiveHardDays": 3,
  "upcomingLeadMinutes": 30,
  "missedGraceMinutes": 60,
  "quietHoursStart": "22:00",
  "quietHoursEnd": "06:30",
  "overworkedAlertEnabled": true,
  "underperformingAlertEnabled": true,
  "skipGuardEnabled": true,
  "positivePraiseEnabled": true
}
```

---

## 3. REST API Contract (`backend/app.py`)

Every route must use `@require_auth` and enforce **`g.uid == accountId`** (return `403 Forbidden` otherwise).

| Method | Path | Purpose | Request Body | Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/reminders/<accountId>` | Implements `ReminderNotification.fetchDueReminders(accountId)` — returns non-dismissed due reminders | — | `200` `ReminderNotificationDTO[]` |
| `POST` | `/api/reminders/evaluate` | Runs smart evaluation rules (Section 4), upserts reminders into Firestore, and returns due list | `{ accountId, userAge?, todayCaloriesLogged, todayMinutesLogged, recentPeakHeartRate }` | `200` `ReminderNotificationDTO[]` |
| `PATCH` | `/api/reminders/<notificationId>/read` | Marks reminder as read (`isRead: true`) | `{ accountId, isRead: true }` | `204` or `200` |
| `DELETE` | `/api/reminders/<notificationId>` | Marks reminder as dismissed (`isDismissed: true`) so it doesn't reappear today | `{ accountId }` | `204` or `200` |
| `GET` | `/api/schedules/<accountId>` | Lists all workout schedules for the user | — | `200` `WorkoutScheduleDTO[]` |
| `POST` | `/api/schedules` | Creates a workout schedule (and re-evaluates reminders) | `WorkoutScheduleDTO` | `201` `WorkoutScheduleDTO` |
| `PUT` | `/api/schedules/<scheduleId>` | Updates title, day, time, intensity, or `status` (`completed`/`skipped`) | `Partial<WorkoutScheduleDTO>` | `200` `WorkoutScheduleDTO` |
| `DELETE` | `/api/schedules/<scheduleId>` | Deletes a workout schedule | — | `204` |
| `PUT` | `/api/reminders/settings/<accountId>` | Saves user's Smart Reminder thresholds & toggles | `SmartReminderSettingsDTO` | `200` `SmartReminderSettingsDTO` |

---

## 4. Exact Smart Computation Rules (Copy from Frontend Reference)

The reference TypeScript implementation lives in `frontend/control/ReceiveNotificationController.ts` (`evaluateSmartNotifications`). Implement the exact same priority order on the backend:

### Priority & Conflict Resolution Order
1. **Priority 0 — Active Rest Day (`recovery`)**:
   - If `restDayActive == true`, emit `rem_rest_{YYYY-MM-DD}` and **stop** (suppress all exercise nudges).
2. **Priority 1 (Bad) — Overworked / Overtraining (`overworked`)**:
   - Compute `estimatedMaxHr = 220 - (user.age || 25)` and `hrOverloadThreshold = round(estimatedMaxHr * 0.88)`.
   - Trigger if `overworkedAlertEnabled` AND **any** of:
     - Active `High`-intensity sessions $\ge$ `maxConsecutiveHardDays` (default `3`)
     - `recentPeakHeartRate >= hrOverloadThreshold`
     - `totalWeeklyMinutes / weeklyBaselineMinutes > 1.5` (acute:chronic workload spike)
     - `todayMinutesLogged >= 120`
   - **Important Safety Rule**: When `isOverworked == true`, **suppress** `skipping_workout`, `missed_session`, `upcoming_workout`, and `underperforming` reminders so an overworked user is never told to exercise harder.
3. **Priority 2 (Good) — Goal Achieved (`goal_achieved`)**:
   - Trigger if `positivePraiseEnabled` AND (`todayCaloriesLogged >= dailyCalorieTarget` OR all non-rest weekly sessions are `completed`).
   - Deterministic ID: `rem_goal_hit_{YYYY-MM-DD}`.
4. **Priority 3 (Bad) — Trying to Skip Workout (`skipping_workout`)**:
   - Trigger if `!isOverworked` AND `skipGuardEnabled` AND any schedule has `status == "skipped"`.
   - Deterministic ID: `rem_skip_{YYYY-MM-DD}_{scheduleId}`.
5. **Priority 4 (Bad) — Auto Missed Scheduled Session (`missed_session`)**:
   - Trigger if `!isOverworked`, NOT in quiet hours, and any `planned` session for today satisfies:
     `nowMinutes > parseTime(schedule.time) + missedGraceMinutes` (default `+60 min`).
   - Deterministic ID: `rem_missed_{YYYY-MM-DD}_{scheduleId}`.
6. **Priority 5 (Good) — Upcoming Workout Timing (`upcoming_workout`)**:
   - Trigger if `!isOverworked` and any `planned` session for today satisfies:
     `0 <= parseTime(schedule.time) - nowMinutes <= upcomingLeadMinutes` (default `30 min`).
   - Deterministic ID: `rem_upcoming_{YYYY-MM-DD}_{scheduleId}`.
7. **Priority 6 (Bad) — Underperforming / Missed Daily Goal (`underperforming`)**:
   - Trigger if `!isOverworked`, `!autoGoalHit`, NOT in quiet hours, `underperformingAlertEnabled`, AND (`dailyCalorieTarget - todayCaloriesLogged >= 0.5 * dailyCalorieTarget` OR `completedCount / totalPlannedCount < 0.5`).
   - Suggested workout duration: `clamp(round(deficit / 11), 15, 35)` minutes.
   - Deterministic ID: `rem_underperforming_{YYYY-MM-DD}`.

### Guardrails
- **Deduplication**: Deterministic `notificationId`s (`rem_<type>_YYYY-MM-DD[_scheduleId]`) ensure upserting preserves `isRead` and `isDismissed` instead of creating duplicate alerts.
- **Quiet Hours**: Suppress non-urgent reminders between `quietHoursStart` (`22:00`) and `quietHoursEnd` (`06:30`).
- **Push Delivery (Optional Phase 2)**: Store each user's Expo push token on `users/{accountId}.expoPushToken` and POST new unread reminders to `https://exp.host/--/api/v2/push/send` from a scheduled cron job (every 30 mins) or on `POST /api/workouts`.

---

## 5. Quick Verification Examples (cURL)

```bash
# 1. Evaluate smart reminders after logging a workout
curl -X POST http://localhost:5001/api/reminders/evaluate \
  -H "Authorization: Bearer <FIREBASE_ID_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "accountId": "<UID>",
    "userAge": 23,
    "todayCaloriesLogged": 120,
    "todayMinutesLogged": 15,
    "recentPeakHeartRate": 148
  }'

# 2. Fetch due reminders (UML: ReminderNotification.fetchDueReminders)
curl http://localhost:5001/api/reminders/<UID> \
  -H "Authorization: Bearer <FIREBASE_ID_TOKEN>"

# 3. Mark a reminder as read
curl -X PATCH http://localhost:5001/api/reminders/rem_underperforming_2026-12-19/read \
  -H "Authorization: Bearer <FIREBASE_ID_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{ "accountId": "<UID>", "isRead": true }'
```
