// Controller for Home Dashboard
// Called by: HomeScreen.tsx
// Entity used: User.ts
import { User } from '../entity/User';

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
  getDailyStats(user?: User): DailyActivityStats {
    let caloriesBurned = 640;
    let caloriesTarget = 800;

    if (user && user.activityLevel === 'very_active') {
      caloriesBurned = 750;
      caloriesTarget = 900;
    }

    return {
      caloriesBurned: caloriesBurned,
      caloriesTarget: caloriesTarget,
      activeMinutes: 42,
      activeMinutesTarget: 45,
      steps: 8420,
      stepsTarget: 10000,
      waterLiters: 2.1,
      waterTarget: 3.0,
    };
  }

  // Generates workout recommendations customized to user's fitness goal
  getRecommendedWorkouts(user?: User): RecommendedWorkout[] {
    const goal = user?.fitnessGoal;

    if (goal === 'weight_loss') {
      return [
        {
          id: 'w1',
          title: 'HIIT Full Body Fat Burn',
          durationMinutes: 30,
          intensity: 'Intermediate',
          caloriesEstimate: 350,
          category: 'Cardio',
        },
        {
          id: 'w2',
          title: 'Low-Impact Core & Recovery',
          durationMinutes: 15,
          intensity: 'Beginner',
          caloriesEstimate: 110,
          category: 'Mobility',
        },
      ];
    }

    if (goal === 'improve_endurance') {
      return [
        {
          id: 'w1',
          title: 'Aerobic Intervals & Tempo Run',
          durationMinutes: 40,
          intensity: 'Intermediate',
          caloriesEstimate: 420,
          category: 'Cardio',
        },
        {
          id: 'w2',
          title: 'Leg Stamina & Core Stability',
          durationMinutes: 20,
          intensity: 'Intermediate',
          caloriesEstimate: 180,
          category: 'Strength',
        },
      ];
    }

    // Default: Muscle building / staying fit
    return [
      {
        id: 'w1',
        title: 'Upper Body Hypertrophy & Core',
        durationMinutes: 45,
        intensity: 'Intermediate',
        caloriesEstimate: 320,
        category: 'Strength',
      },
      {
        id: 'w2',
        title: 'Post-Workout Mobility & Stretch',
        durationMinutes: 15,
        intensity: 'Beginner',
        caloriesEstimate: 90,
        category: 'Mobility',
      },
    ];
  }
}
