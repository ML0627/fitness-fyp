// Controller for Use Case #27: Activity Analytics & Workout History
// Called by: ActivityScreen.tsx
import { Ionicons } from '@expo/vector-icons';

export interface ActivityHistoryItem {
  id: string;
  title: string;
  category: string;
  date: string;
  duration: string;
  calories: number;
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  tag?: string;
}

export interface WeeklyActivitySummary {
  totalCalories: number;
  totalDurationMinutes: number;
  totalWorkouts: number;
  dailyGoalAchievementPercent: number;
  dailyBars: { day: string; heightPercent: number; active: boolean }[];
}

export class ActivityController {
  getWeeklySummary(): WeeklyActivitySummary {
    return {
      totalCalories: 0,
      totalDurationMinutes: 0,
      totalWorkouts: 0,
      dailyGoalAchievementPercent: 0,
      dailyBars: [
        { day: 'Mon', heightPercent: 0, active: false },
        { day: 'Tue', heightPercent: 0, active: false },
        { day: 'Wed', heightPercent: 0, active: false },
        { day: 'Thu', heightPercent: 0, active: false },
        { day: 'Fri', heightPercent: 0, active: false },
        { day: 'Sat', heightPercent: 0, active: false },
        { day: 'Sun', heightPercent: 0, active: false },
      ],
    };
  }

  getActivityHistory(): ActivityHistoryItem[] {
    return [];
  }
}
