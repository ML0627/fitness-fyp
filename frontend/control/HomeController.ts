// # Actor: Registered User (Home Dashboard Stats & Live Summary)
// Controller for Home Dashboard
// Called by: HomeScreen.tsx
// Entities / Controllers used: Account.ts, RecordController.ts, ClubController.ts, ActivityController.ts
import { Ionicons } from '@expo/vector-icons';
import { Account } from '../entity/Account';
import { ActivityController } from './ActivityController';
import {
  ClubChallengeMatch,
  sharedClubController,
} from './ClubController';
import {
  MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY,
  MAX_COMPETITIVE_MINUTES_PER_DAY,
  sharedRecordController,
} from './RecordController';

export interface DailyActivityStats {
  caloriesBurned: number;
  caloriesTarget: number;
  activeMinutes: number;
  activeMinutesTarget: number;
  effortPoints: number;
  effortPointsTarget: number;
  workoutsToday: number;
  dailyMinutesRemaining: number;
  dailyPointsRemaining: number;
  weeklyWorkouts: number;
  weeklyEffortPoints: number;
  dailyBars: { day: string; heightPercent: number; active: boolean }[];
  joinedClubsCount: number;
}

export interface RecommendedWorkout {
  id: string;
  typeId: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  tintBg: string;
  durationMinutes: number;
  intensity: 'Auto GPS Pace' | 'Fixed Fair Rate';
  pointsPerMin: number;
  caloriesEstimate: number;
  category: 'Running' | 'Strength' | 'Cardio' | 'Mobility';
}

const TINT_BY_SPORT: Record<string, string> = {
  running: '#EFF8FF',
  walking: '#F0FDF9',
  cycling: '#ECFDF3',
  hiit: '#FEF3F2',
  strength: '#FEF0C7',
  yoga: '#F4F3FF',
  swimming: '#F0F9FF',
};

const activityController = new ActivityController();

export class HomeController {
  // Compute real daily & weekly dashboard metrics from RecordController, ActivityController & ClubController
  getDailyStats(user?: Account): DailyActivityStats {
    const records = sharedRecordController.getRecentRecords();
    const weekly = activityController.getWeeklySummary();
    const todayKey = new Date().toISOString().slice(0, 10);

    let caloriesBurned = 0;
    let activeMinutes = 0;
    let effortPoints = 0;
    let workoutsToday = 0;

    for (const rec of records) {
      if (rec.timestamp.toISOString().slice(0, 10) === todayKey) {
        caloriesBurned += rec.caloriesBurned;
        activeMinutes += rec.durationMinutes;
        effortPoints += rec.effortPoints;
        workoutsToday += 1;
      }
    }

    const budget = sharedRecordController.getRemainingDailyCompetitiveBudget(
      user?.accountId || 'current_user',
    );
    const joinedClubsCount = sharedClubController
      .getClubs()
      .filter((c) => c.isJoined).length;

    const caloriesTarget =
      user?.activityLevel === 'very_active'
        ? 850
        : user?.activityLevel === 'sedentary'
        ? 450
        : 600;
    const activeMinutesTarget =
      user?.activityLevel === 'very_active'
        ? 60
        : user?.activityLevel === 'sedentary'
        ? 30
        : 45;

    return {
      caloriesBurned,
      caloriesTarget,
      activeMinutes,
      activeMinutesTarget,
      effortPoints,
      effortPointsTarget: MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY,
      workoutsToday,
      dailyMinutesRemaining: budget.minutesRemaining ?? MAX_COMPETITIVE_MINUTES_PER_DAY,
      dailyPointsRemaining: budget.pointsRemaining ?? MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY,
      weeklyWorkouts: weekly.totalWorkouts,
      weeklyEffortPoints: weekly.totalEffortPoints,
      dailyBars: weekly.dailyBars,
      joinedClubsCount,
    };
  }

  // Return the most relevant active or pending club competition for the Home snapshot
  getFeaturedCompetition(): ClubChallengeMatch | undefined {
    const all = sharedClubController.getClubChallenges();
    return (
      all.find((c) => c.status === 'active') ??
      all.find((c) => c.status === 'pending')
    );
  }

  // Generate personalized quick-start workouts backed by RecordController's real sport colors & pts/min rates
  getRecommendedWorkouts(user?: Account): RecommendedWorkout[] {
    const goal = user?.fitnessGoal;
    const weightKg = user?.weight;

    const orderByGoal: Record<string, string[]> = {
      weight_loss: ['hiit', 'running', 'cycling', 'walking'],
      build_muscle: ['strength', 'hiit', 'yoga', 'running'],
      increase_strength: ['strength', 'swimming', 'yoga', 'cycling'],
      improve_endurance: ['running', 'cycling', 'swimming', 'walking'],
      stay_fit: ['running', 'strength', 'hiit', 'yoga'],
    };

    const selectedIds = (goal && orderByGoal[goal]) || orderByGoal.stay_fit;
    const defaultDurations: Record<string, number> = {
      running: 30,
      walking: 35,
      cycling: 40,
      hiit: 20,
      strength: 45,
      yoga: 25,
      swimming: 30,
    };

    return selectedIds.map((typeId) => {
      const opt = sharedRecordController.getWorkoutTypeById(typeId);
      const mins = defaultDurations[typeId] ?? 30;
      const rate = sharedRecordController.getPointsPerMinute(typeId, 'moderate');
      const kcal = sharedRecordController.calculateCalories(
        typeId,
        mins,
        'moderate',
        weightKg,
      );
      return {
        id: `rec_quick_${typeId}`,
        typeId,
        title: opt.name,
        icon: opt.icon,
        color: opt.color,
        tintBg: TINT_BY_SPORT[typeId] ?? '#F3F4F6',
        durationMinutes: mins,
        intensity: opt.trackingMode === 'gps' ? 'Auto GPS Pace' : 'Fixed Fair Rate',
        pointsPerMin: rate,
        caloriesEstimate: kcal,
        category: opt.category,
      };
    });
  }
}
