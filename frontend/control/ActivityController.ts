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
      totalCalories: 3420,
      totalDurationMinutes: 285,
      totalWorkouts: 6,
      dailyGoalAchievementPercent: 88,
      dailyBars: [
        { day: 'Mon', heightPercent: 75, active: false },
        { day: 'Tue', heightPercent: 90, active: false },
        { day: 'Wed', heightPercent: 60, active: false },
        { day: 'Thu', heightPercent: 100, active: false },
        { day: 'Fri', heightPercent: 80, active: false },
        { day: 'Sat', heightPercent: 95, active: false },
        { day: 'Sun', heightPercent: 85, active: true },
      ],
    };
  }

  getActivityHistory(): ActivityHistoryItem[] {
    return [
      {
        id: 'a1',
        title: 'Morning 5.4km Outdoor Run',
        category: 'Running',
        date: 'Today, 7:15 AM',
        duration: '28 mins',
        calories: 340,
        icon: 'walk',
        iconBg: '#EFF8FF',
        tag: 'Pace: 5:12/km',
      },
      {
        id: 'a2',
        title: 'Upper Body Hypertrophy',
        category: 'Strength',
        date: 'Yesterday, 5:30 PM',
        duration: '45 mins',
        calories: 320,
        icon: 'barbell',
        iconBg: '#FEF3F2',
        tag: 'Bench PR: 85kg',
      },
      {
        id: 'a3',
        title: 'HIIT Fat Burn Circuit',
        category: 'Cardio',
        date: 'Fri, 27 Nov',
        duration: '35 mins',
        calories: 410,
        icon: 'flame',
        iconBg: '#FEF0C7',
      },
      {
        id: 'a4',
        title: 'Recovery & Hip Mobility Flow',
        category: 'Mobility',
        date: 'Thu, 26 Nov',
        duration: '20 mins',
        calories: 95,
        icon: 'body',
        iconBg: '#ECFDF3',
      },
      {
        id: 'a5',
        title: 'Evening Sunset Cycling',
        category: 'Cycling',
        date: 'Wed, 25 Nov',
        duration: '40 mins',
        calories: 290,
        icon: 'bicycle',
        iconBg: '#F0F9FF',
      },
    ];
  }
}
