// # Actor: Registered User (Home Dashboard Stats)
// Controller for Home Dashboard
// Called by: HomeScreen.tsx
// Entity used: Account.ts
import { Account } from '../entity/Account';

export interface DailyActivityStats {
  caloriesBurned: number;
  caloriesTarget: number;
  activeMinutes: number;
  activeMinutesTarget: number;
  steps: number;
  stepsTarget: number;
  waterLiters: number;
  waterTarget: number;
}

export interface RecommendedWorkout {
  id: string;
  title: string;
  durationMinutes: number;
  intensity: 'Beginner' | 'Intermediate' | 'Advanced';
  caloriesEstimate: number;
  category: 'Strength' | 'Cardio' | 'Mobility';
}

export class HomeController {
  // Get daily activity numbers for HomeScreen
  getDailyStats(user?: Account): DailyActivityStats {
    const caloriesTarget = user && user.activityLevel === 'very_active' ? 900 : 800;

    return {
      caloriesBurned: 0,
      caloriesTarget: caloriesTarget,
      activeMinutes: 0,
      activeMinutesTarget: 45,
      steps: 0,
      stepsTarget: 10000,
      waterLiters: 0,
      waterTarget: 3.0,
    };
  }

  // Generates workout recommendations customized to user's fitness goal
  getRecommendedWorkouts(_user?: Account): RecommendedWorkout[] {
    return [];
  }
}
