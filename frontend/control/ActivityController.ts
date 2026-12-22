// # Actor: Registered User
// Controller for Use Case #27: Activity Analytics & Workout History
// Called by: ActivityScreen.tsx
// Links to: sharedRecordController (RecordController.ts)
import { Ionicons } from '@expo/vector-icons';
import {
  VERIFICATION_LABELS,
  VerificationTier,
  sharedRecordController,
} from './RecordController';

export interface ActivityHistoryItem {
  id: string;
  title: string;
  category: string;
  date: string;
  duration: string;
  calories: number;
  effortPoints: number;
  verificationTier: VerificationTier;
  verificationLabel: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  tag?: string;
}

export interface WeeklyActivitySummary {
  totalCalories: number;
  totalDurationMinutes: number;
  totalWorkouts: number;
  totalEffortPoints: number;
  dailyGoalAchievementPercent: number;
  dailyBars: { day: string; heightPercent: number; active: boolean }[];
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export class ActivityController {
  getWeeklySummary(): WeeklyActivitySummary {
    const records = sharedRecordController.getRecentRecords();
    const minutesByDay = [0, 0, 0, 0, 0, 0, 0];
    let totalCalories = 0;
    let totalDurationMinutes = 0;
    let totalEffortPoints = 0;

    for (const rec of records) {
      totalCalories += rec.caloriesBurned;
      totalDurationMinutes += rec.durationMinutes;
      totalEffortPoints += rec.effortPoints;
      const jsDay = rec.timestamp.getDay(); // 0=Sun..6=Sat
      const monIdx = jsDay === 0 ? 6 : jsDay - 1;
      minutesByDay[monIdx] += rec.durationMinutes;
    }

    const todayJsDay = new Date().getDay();
    const todayIdx = todayJsDay === 0 ? 6 : todayJsDay - 1;
    const maxMins = Math.max(60, ...minutesByDay);

    const dailyBars = DAY_LABELS.map((day, idx) => ({
      day,
      heightPercent:
        minutesByDay[idx] > 0
          ? Math.min(100, Math.max(12, Math.round((minutesByDay[idx] / maxMins) * 100)))
          : 0,
      active: idx === todayIdx && minutesByDay[idx] > 0,
    }));

    const dailyGoalAchievementPercent = Math.min(
      100,
      Math.round((minutesByDay[todayIdx] / 45) * 100),
    );

    return {
      totalCalories,
      totalDurationMinutes,
      totalWorkouts: records.length,
      totalEffortPoints,
      dailyGoalAchievementPercent,
      dailyBars,
    };
  }

  getActivityHistory(): ActivityHistoryItem[] {
    const records = sharedRecordController.getRecentRecords();
    return records.map((rec) => {
      const workoutType = sharedRecordController.getWorkoutTypeById(rec.typeId);
      const iconBg =
        rec.category === 'Running'
          ? '#EFF8FF'
          : rec.category === 'Strength'
          ? '#FEF0C7'
          : rec.category === 'Mobility'
          ? '#F4F3FF'
          : '#FEF3F2';

      const tagParts: string[] = [
        `${rec.effortPoints} pts`,
        VERIFICATION_LABELS[rec.verificationTier],
      ];
      if (rec.distanceKm > 0) {
        tagParts.push(`${rec.distanceKm.toFixed(2)} km`);
      }
      if (rec.wasCapped) {
        tagParts.push('Daily Cap Applied');
      }

      return {
        id: rec.id,
        title: rec.type,
        category: rec.category,
        date: rec.timestamp.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        }),
        duration: `${rec.durationMinutes} min`,
        calories: rec.caloriesBurned,
        effortPoints: rec.effortPoints,
        verificationTier: rec.verificationTier,
        verificationLabel: VERIFICATION_LABELS[rec.verificationTier],
        icon: workoutType.icon,
        iconBg,
        tag: tagParts.join(' · '),
      };
    });
  }

  // BCE alias (#27): +getWorkoutHistory(string accountId, string category) : List<WorkoutRecord>
  getWorkoutHistory(_accountId?: string, category = 'All'): ActivityHistoryItem[] {
    const items = this.getActivityHistory();
    return category === 'All' ? items : items.filter((item) => item.category === category);
  }
}
