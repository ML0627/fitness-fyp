// # Actor: Registered User
// Controller for Use Case #24: Generate Personalised Fitness Plan & Advice
// Computes a tailored weekly schedule, progressive overload by week, safe HR zones,
// and low-impact adaptations from the user's Account profile + customisable length & targets.
import { Account, ActivityLevel, FitnessGoal } from '../entity/Account';
import {
  ScheduleCategory,
  WeekDay,
  WorkoutIntensity,
  WorkoutScheduleItem,
} from './ReceiveNotificationController';

export type PlanLengthWeeks = 2 | 4 | 8 | 12;

export interface PlanGenerationInput {
  goal: FitnessGoal;
  activityLevel: ActivityLevel;
  lengthWeeks: PlanLengthWeeks;
  currentWeek: number; // 1 .. lengthWeeks
  age?: number;
  bmi?: number | null;
  customDailyCalories?: number;
}

export interface ActivePlanMetadata {
  goal: FitnessGoal;
  activityLevel: ActivityLevel;
  lengthWeeks: PlanLengthWeeks;
  currentWeek: number;
  phaseLabel: 'Adaptation' | 'Progression' | 'Deload Recovery';
  estimatedMaxHr: number;
  recommendedDailyCalories: number;
  lowImpactApplied: boolean;
  adviceSummary: string;
  tips: string[];
  generatedAt: string;
}

export interface GeneratedFitnessPlan {
  meta: ActivePlanMetadata;
  schedules: Omit<WorkoutScheduleItem, 'id' | 'accountId' | 'status'>[];
}

interface DayTemplate {
  title: string;
  lowImpactTitle?: string;
  category: ScheduleCategory;
  intensity: WorkoutIntensity;
  baseDuration: number;
  calPerMin: number;
  defaultTime: string;
}

const FREQUENCY_BY_ACTIVITY: Record<
  ActivityLevel,
  { days: WeekDay[]; durationScale: number; allowHigh: boolean; baseCalTarget: number }
> = {
  sedentary: {
    days: ['Mon', 'Wed', 'Fri'],
    durationScale: 0.75,
    allowHigh: false,
    baseCalTarget: 400,
  },
  lightly_active: {
    days: ['Mon', 'Tue', 'Thu', 'Sat'],
    durationScale: 0.9,
    allowHigh: false,
    baseCalTarget: 550,
  },
  moderately_active: {
    days: ['Mon', 'Tue', 'Thu', 'Fri', 'Sat'],
    durationScale: 1.0,
    allowHigh: true,
    baseCalTarget: 680,
  },
  very_active: {
    days: ['Mon', 'Tue', 'Wed', 'Fri', 'Sat'],
    durationScale: 1.15,
    allowHigh: true,
    baseCalTarget: 850,
  },
};

const TEMPLATES_BY_GOAL: Record<FitnessGoal, DayTemplate[]> = {
  weight_loss: [
    {
      title: 'Fat-Burn Cardio Run',
      lowImpactTitle: 'Brisk Incline Walk / Cycling',
      category: 'Cardio',
      intensity: 'Moderate',
      baseDuration: 35,
      calPerMin: 9.5,
      defaultTime: '07:00 AM',
    },
    {
      title: 'Full-Body Metabolic Circuit',
      lowImpactTitle: 'Low-Impact Bodyweight Circuit',
      category: 'Strength',
      intensity: 'High',
      baseDuration: 35,
      calPerMin: 9.0,
      defaultTime: '06:00 PM',
    },
    {
      title: 'Zone-2 Endurance Cycling',
      category: 'Cardio',
      intensity: 'Moderate',
      baseDuration: 40,
      calPerMin: 8.5,
      defaultTime: '06:30 PM',
    },
    {
      title: 'HIIT Interval Burn',
      lowImpactTitle: 'Low-Impact Swim / Elliptical Intervals',
      category: 'Cardio',
      intensity: 'High',
      baseDuration: 25,
      calPerMin: 11.0,
      defaultTime: '06:00 PM',
    },
    {
      title: 'Active Mobility & Core',
      category: 'Mobility',
      intensity: 'Light',
      baseDuration: 30,
      calPerMin: 4.5,
      defaultTime: '08:30 AM',
    },
  ],
  build_muscle: [
    {
      title: 'Upper Body Hypertrophy',
      category: 'Strength',
      intensity: 'High',
      baseDuration: 45,
      calPerMin: 7.5,
      defaultTime: '06:00 PM',
    },
    {
      title: 'Lower Body Strength',
      lowImpactTitle: 'Controlled Lower Body Strength',
      category: 'Strength',
      intensity: 'High',
      baseDuration: 45,
      calPerMin: 8.0,
      defaultTime: '06:00 PM',
    },
    {
      title: 'Zone-2 Recovery Cardio',
      category: 'Cardio',
      intensity: 'Light',
      baseDuration: 30,
      calPerMin: 7.5,
      defaultTime: '07:30 AM',
    },
    {
      title: 'Push & Core Volume',
      category: 'Strength',
      intensity: 'Moderate',
      baseDuration: 45,
      calPerMin: 7.2,
      defaultTime: '06:00 PM',
    },
    {
      title: 'Pull & Posterior Chain',
      category: 'Strength',
      intensity: 'Moderate',
      baseDuration: 45,
      calPerMin: 7.4,
      defaultTime: '09:00 AM',
    },
  ],
  increase_strength: [
    {
      title: 'Compound Upper Strength',
      category: 'Strength',
      intensity: 'High',
      baseDuration: 45,
      calPerMin: 7.5,
      defaultTime: '06:00 PM',
    },
    {
      title: 'Squat & Hinge Strength',
      category: 'Strength',
      intensity: 'High',
      baseDuration: 45,
      calPerMin: 8.0,
      defaultTime: '06:00 PM',
    },
    {
      title: 'Mobility & Joint Stability',
      category: 'Mobility',
      intensity: 'Light',
      baseDuration: 25,
      calPerMin: 4.2,
      defaultTime: '07:30 AM',
    },
    {
      title: 'Full-Body Power & Core',
      lowImpactTitle: 'Controlled Full-Body Strength',
      category: 'Strength',
      intensity: 'Moderate',
      baseDuration: 40,
      calPerMin: 7.6,
      defaultTime: '06:00 PM',
    },
    {
      title: 'Conditioning Sled / Bike',
      category: 'Cardio',
      intensity: 'Moderate',
      baseDuration: 30,
      calPerMin: 8.8,
      defaultTime: '09:00 AM',
    },
  ],
  improve_endurance: [
    {
      title: 'Zone-2 Steady Run',
      lowImpactTitle: 'Zone-2 Endurance Ride',
      category: 'Cardio',
      intensity: 'Moderate',
      baseDuration: 35,
      calPerMin: 9.8,
      defaultTime: '07:00 AM',
    },
    {
      title: 'Tempo Pace Intervals',
      lowImpactTitle: 'Tempo Cycling Intervals',
      category: 'Cardio',
      intensity: 'High',
      baseDuration: 35,
      calPerMin: 10.8,
      defaultTime: '06:30 PM',
    },
    {
      title: 'Runner Strength & Core',
      category: 'Strength',
      intensity: 'Moderate',
      baseDuration: 30,
      calPerMin: 7.0,
      defaultTime: '06:00 PM',
    },
    {
      title: 'Recovery Mobility & Stretch',
      category: 'Mobility',
      intensity: 'Light',
      baseDuration: 25,
      calPerMin: 4.2,
      defaultTime: '07:30 AM',
    },
    {
      title: 'Long Aerobic Endurance',
      lowImpactTitle: 'Long Low-Impact Cycling / Swim',
      category: 'Cardio',
      intensity: 'Moderate',
      baseDuration: 50,
      calPerMin: 9.5,
      defaultTime: '07:30 AM',
    },
  ],
  stay_fit: [
    {
      title: 'Morning Aerobic Run',
      lowImpactTitle: 'Morning Brisk Walk / Bike',
      category: 'Cardio',
      intensity: 'Moderate',
      baseDuration: 30,
      calPerMin: 9.2,
      defaultTime: '07:30 AM',
    },
    {
      title: 'Full-Body Strength Flow',
      category: 'Strength',
      intensity: 'Moderate',
      baseDuration: 35,
      calPerMin: 7.4,
      defaultTime: '06:00 PM',
    },
    {
      title: 'Yoga & Mobility Reset',
      category: 'Mobility',
      intensity: 'Light',
      baseDuration: 25,
      calPerMin: 4.2,
      defaultTime: '08:00 AM',
    },
    {
      title: 'Cardio Conditioning Mix',
      lowImpactTitle: 'Low-Impact Cardio Mix',
      category: 'Cardio',
      intensity: 'High',
      baseDuration: 30,
      calPerMin: 10.0,
      defaultTime: '06:00 PM',
    },
    {
      title: 'Weekend Outdoor Active',
      category: 'Cardio',
      intensity: 'Moderate',
      baseDuration: 40,
      calPerMin: 8.6,
      defaultTime: '08:30 AM',
    },
  ],
};

export const GOAL_DISPLAY_LABELS: Record<FitnessGoal, string> = {
  weight_loss: 'Weight Loss',
  build_muscle: 'Build Muscle',
  stay_fit: 'Stay Fit',
  improve_endurance: 'Endurance',
  increase_strength: 'Strength',
};

export const ACTIVITY_DISPLAY_LABELS: Record<ActivityLevel, string> = {
  sedentary: 'Sedentary',
  lightly_active: 'Lightly Active',
  moderately_active: 'Moderately Active',
  very_active: 'Very Active',
};

export class GenerateFitnessPlanController {
  // BCE alias (#24): +getWorkoutPlans(string fitnessGoal, string activityLevel) : GeneratedFitnessPlan
  getWorkoutPlans(
    fitnessGoal: FitnessGoal = 'stay_fit',
    activityLevel: ActivityLevel = 'moderately_active',
  ): GeneratedFitnessPlan {
    return this.generatePlan({
      goal: fitnessGoal,
      activityLevel,
      lengthWeeks: 4,
      currentWeek: 1,
    });
  }

  // Derive default generation inputs directly from the logged-in Account
  getDefaultsFromAccount(account?: Account): PlanGenerationInput {
    return {
      goal: account?.fitnessGoal || 'stay_fit',
      activityLevel: account?.activityLevel || 'moderately_active',
      lengthWeeks: 4,
      currentWeek: 1,
      age: account?.age,
      bmi: account?.bmi ?? null,
    };
  }

  // Compute recommended daily active calorie burn target from goal + activity + BMI
  recommendDailyCalories(
    goal: FitnessGoal,
    activityLevel: ActivityLevel,
    bmi?: number | null,
  ): number {
    const base = FREQUENCY_BY_ACTIVITY[activityLevel].baseCalTarget;
    const goalBonus =
      goal === 'weight_loss'
        ? 100
        : goal === 'improve_endurance'
        ? 80
        : goal === 'build_muscle' || goal === 'increase_strength'
        ? 40
        : 0;
    const bmiAdj = bmi && bmi >= 30 ? -50 : 0;
    return Math.max(300, Math.round((base + goalBonus + bmiAdj) / 10) * 10);
  }

  generatePlan(input: PlanGenerationInput): GeneratedFitnessPlan {
    const safeAge = input.age && input.age >= 13 && input.age <= 95 ? input.age : 25;
    const estimatedMaxHr = 220 - safeAge;
    const lowImpactApplied = Boolean(
      (input.bmi && input.bmi >= 30) || safeAge >= 55,
    );

    const week = Math.max(1, Math.min(input.lengthWeeks, input.currentWeek));
    const isDeload = week % 4 === 0;
    const phaseLabel: ActivePlanMetadata['phaseLabel'] = isDeload
      ? 'Deload Recovery'
      : week === 1
      ? 'Adaptation'
      : 'Progression';

    // Progressive overload multiplier: +5 min every 2 weeks, -20% on every 4th week deload
    const progressionStep = Math.floor((week - 1) / 2);
    const weekDurationDelta = isDeload ? -5 : progressionStep * 5;
    const deloadScale = isDeload ? 0.8 : 1.0;

    const activityConfig = FREQUENCY_BY_ACTIVITY[input.activityLevel];
    const templates = TEMPLATES_BY_GOAL[input.goal];

    const schedules: Omit<WorkoutScheduleItem, 'id' | 'accountId' | 'status'>[] = [];
    let consecutiveHigh = 0;

    for (let i = 0; i < activityConfig.days.length; i++) {
      const day = activityConfig.days[i];
      const tpl = templates[i % templates.length];

      // Enforce Overtraining Guard: cap at 2 High days, never 3 High back-to-back, no High on deload/sedentary/low-impact
      let intensity: WorkoutIntensity = tpl.intensity;
      if (isDeload || !activityConfig.allowHigh || lowImpactApplied) {
        if (intensity === 'High') intensity = 'Moderate';
      }
      if (intensity === 'High') {
        if (consecutiveHigh >= 2) {
          intensity = 'Moderate';
          consecutiveHigh = 0;
        } else {
          consecutiveHigh += 1;
        }
      } else {
        consecutiveHigh = 0;
      }

      const rawDuration =
        (tpl.baseDuration * activityConfig.durationScale + weekDurationDelta) *
        deloadScale;
      const durationMinutes = Math.max(15, Math.round(rawDuration / 5) * 5);
      const targetCalories = Math.max(
        70,
        Math.round((durationMinutes * tpl.calPerMin) / 10) * 10,
      );

      const title =
        lowImpactApplied && tpl.lowImpactTitle ? tpl.lowImpactTitle : tpl.title;

      schedules.push({
        title,
        day,
        time: tpl.defaultTime,
        category: tpl.category,
        intensity,
        durationMinutes,
        targetCalories,
        notes: isDeload ? 'Deload recovery week (-20% volume)' : undefined,
      });
    }

    // Add an explicit Sunday Scheduled Rest Day so the user sees recovery built into the plan
    schedules.push({
      title: 'Scheduled Rest & Recovery',
      day: 'Sun',
      time: '09:00 AM',
      category: 'Rest',
      intensity: 'Light',
      durationMinutes: 15,
      targetCalories: 50,
      notes: 'Mandatory weekly recovery day to prevent overtraining',
    });

    const recommendedDailyCalories =
      input.customDailyCalories && input.customDailyCalories >= 200
        ? input.customDailyCalories
        : this.recommendDailyCalories(input.goal, input.activityLevel, input.bmi);

    const fatBurnLow = Math.round(estimatedMaxHr * 0.6);
    const fatBurnHigh = Math.round(estimatedMaxHr * 0.72);
    const cardioHigh = Math.round(estimatedMaxHr * 0.85);

    const bmiText =
      input.bmi != null ? `BMI ${input.bmi}` : 'your selected profile';
    const adviceSummary = isDeload
      ? `Week ${week} is a scheduled Deload Recovery week (-20% volume) to let muscles and joints recover before your next progression cycle.`
      : `Tailored for ${GOAL_DISPLAY_LABELS[input.goal]} (${ACTIVITY_DISPLAY_LABELS[input.activityLevel]}, ${bmiText}): ${activityConfig.days.length} workouts/week with safe spacing and ${recommendedDailyCalories} kcal/day target.`;

    const tips: string[] = [
      `Target aerobic HR zone: ${fatBurnLow}–${fatBurnHigh} bpm (Fat Burn) up to ${cardioHigh} bpm (Cardio; est. Max HR ${estimatedMaxHr} bpm).`,
      lowImpactApplied
        ? 'Low-impact exercises were automatically selected to protect your joints.'
        : 'Every 4th week automatically deloads by 20% to prevent overtraining.',
      'You can still edit any session time, swap days, or add your own workouts — Smart Reminders adapt automatically.',
    ];

    return {
      meta: {
        goal: input.goal,
        activityLevel: input.activityLevel,
        lengthWeeks: input.lengthWeeks,
        currentWeek: week,
        phaseLabel,
        estimatedMaxHr,
        recommendedDailyCalories,
        lowImpactApplied,
        adviceSummary,
        tips,
        generatedAt: new Date().toISOString(),
      },
      schedules,
    };
  }
}

export const sharedFitnessPlanGenerator = new GenerateFitnessPlanController();
