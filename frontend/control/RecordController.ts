// Controller for Use Case #23: Record Workout & Health Metrics
// Supports Outdoor GPS, Indoor Interval/HIIT, Indoor Timed (Yoga/Mobility), Strength, & Swimming
// Computes MET-based Effort Points (cross-sport equalizer), profile-weighted calories,
// verification tiers, and anti-cheat daily competitive caps.
// Called by: RecordScreen.tsx, ActivityScreen.tsx, ClubController.ts
import { Ionicons } from '@expo/vector-icons';

export type TrackingMode = 'gps' | 'interval' | 'timed' | 'strength' | 'swimming';
export type WorkoutIntensity = 'light' | 'moderate' | 'vigorous';
export type VerificationTier = 'sensor_verified' | 'live_timed' | 'manual';

export interface WorkoutTypeOption {
  id: string;
  name: string;
  category: 'Running' | 'Cardio' | 'Strength' | 'Mobility';
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  trackingMode: TrackingMode;
  baseMet: number;
  defaultCaloriesPerHour: number;
  maxRealisticSpeedKmh?: number; // For GPS speed sanity check
}

export interface WorkoutRecordEntry {
  id: string;
  typeId: string;
  type: string;
  category: 'Running' | 'Cardio' | 'Strength' | 'Mobility';
  durationMinutes: number;
  caloriesBurned: number;
  effortPoints: number;
  distanceKm: number;
  intensity: WorkoutIntensity;
  verificationTier: VerificationTier;
  competitiveMinutesAwarded: number;
  competitivePointsAwarded: number;
  wasCapped: boolean;
  speedFlagged?: boolean;
  checkInNote?: string;
  notes?: string;
  timestamp: Date;
}

export interface SaveRecordInput {
  typeId: string;
  type: string;
  durationMinutes: number;
  distanceKm?: number;
  intensity?: WorkoutIntensity;
  verificationTier: VerificationTier;
  userWeightKg?: number;
  notes?: string;
  checkInNote?: string;
  accountId?: string;
}

export interface SaveRecordResult {
  ok: boolean;
  message: string;
  record?: WorkoutRecordEntry;
  antiCheatNotice?: string;
}

// Anti-cheat daily competitive caps (personal Activity still saves 100% of the workout)
export const MAX_COMPETITIVE_MINUTES_PER_DAY = 120;
export const MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY = 1000;
export const CHECK_IN_RECOMMENDED_MINUTES = 60;

const INTENSITY_MULTIPLIERS: Record<WorkoutIntensity, number> = {
  light: 0.8,
  moderate: 1.0,
  vigorous: 1.25,
};

export const VERIFICATION_LABELS: Record<VerificationTier, string> = {
  sensor_verified: 'Sensor-Verified',
  live_timed: 'Live-Timed',
  manual: 'Manual Log',
};

export class RecordController {
  private workoutTypes: WorkoutTypeOption[] = [
    {
      id: 'running',
      name: 'Outdoor Run',
      category: 'Running',
      icon: 'walk-outline',
      color: '#175CD3',
      trackingMode: 'gps',
      baseMet: 9.0,
      defaultCaloriesPerHour: 600,
      maxRealisticSpeedKmh: 35,
    },
    {
      id: 'walking',
      name: 'Brisk Walk',
      category: 'Running',
      icon: 'footsteps-outline',
      color: '#0E9384',
      trackingMode: 'gps',
      baseMet: 4.0,
      defaultCaloriesPerHour: 280,
      maxRealisticSpeedKmh: 16,
    },
    {
      id: 'cycling',
      name: 'Cycling',
      category: 'Cardio',
      icon: 'bicycle-outline',
      color: '#027A48',
      trackingMode: 'gps',
      baseMet: 7.5,
      defaultCaloriesPerHour: 500,
      maxRealisticSpeedKmh: 75,
    },
    {
      id: 'hiit',
      name: 'HIIT Cardio',
      category: 'Cardio',
      icon: 'flame-outline',
      color: '#D92D20',
      trackingMode: 'interval',
      baseMet: 9.5,
      defaultCaloriesPerHour: 650,
    },
    {
      id: 'strength',
      name: 'Gym / Strength',
      category: 'Strength',
      icon: 'barbell-outline',
      color: '#B54708',
      trackingMode: 'strength',
      baseMet: 5.0,
      defaultCaloriesPerHour: 420,
    },
    {
      id: 'yoga',
      name: 'Yoga & Flow',
      category: 'Mobility',
      icon: 'body-outline',
      color: '#6941C6',
      trackingMode: 'timed',
      baseMet: 3.0,
      defaultCaloriesPerHour: 220,
    },
    {
      id: 'swimming',
      name: 'Swimming',
      category: 'Cardio',
      icon: 'water-outline',
      color: '#0086C9',
      trackingMode: 'swimming',
      baseMet: 7.0,
      defaultCaloriesPerHour: 550,
    },
  ];

  private records: WorkoutRecordEntry[] = [];

  // Track daily competitive totals per accountId::YYYY-MM-DD for anti-cheat caps
  private dailyCompetitiveUsage: Record<string, { minutes: number; points: number }> = {};

  getWorkoutTypes(): WorkoutTypeOption[] {
    return this.workoutTypes.slice();
  }

  getWorkoutTypeById(typeId: string): WorkoutTypeOption {
    return (
      this.workoutTypes.find((w) => w.id === typeId) ?? this.workoutTypes[0]
    );
  }

  getEffectiveMet(typeId: string, intensity: WorkoutIntensity = 'moderate'): number {
    const workout = this.getWorkoutTypeById(typeId);
    const mult = INTENSITY_MULTIPLIERS[intensity] ?? 1.0;
    return Number((workout.baseMet * mult).toFixed(1));
  }

  // Universal cross-sport metric: Effort Points = Duration (mins) x Effective MET
  calculateEffortPoints(
    typeId: string,
    durationMinutes: number,
    intensity: WorkoutIntensity = 'moderate',
  ): number {
    if (durationMinutes <= 0) return 0;
    const effectiveMet = this.getEffectiveMet(typeId, intensity);
    return Math.round(durationMinutes * effectiveMet);
  }

  // Standard MET calorie formula: Calories = MET x weight(kg) x hours (falls back to 68 kg if weight not set)
  calculateCalories(
    typeId: string,
    durationMinutes: number,
    intensity: WorkoutIntensity = 'moderate',
    userWeightKg?: number,
  ): number {
    if (durationMinutes <= 0) return 0;
    const weight = userWeightKg && userWeightKg >= 25 && userWeightKg <= 350 ? userWeightKg : 68;
    const effectiveMet = this.getEffectiveMet(typeId, intensity);
    return Math.round(effectiveMet * weight * (durationMinutes / 60));
  }

  private getDailyKey(accountId = 'current_user', date = new Date()): string {
    const dayStr = date.toISOString().slice(0, 10);
    return `${accountId}::${dayStr}`;
  }

  getRemainingDailyCompetitiveBudget(accountId = 'current_user'): {
    minutesRemaining: number;
    pointsRemaining: number;
    minutesUsed: number;
    pointsUsed: number;
  } {
    const used = this.dailyCompetitiveUsage[this.getDailyKey(accountId)] ?? {
      minutes: 0,
      points: 0,
    };
    return {
      minutesUsed: used.minutes,
      pointsUsed: used.points,
      minutesRemaining: Math.max(0, MAX_COMPETITIVE_MINUTES_PER_DAY - used.minutes),
      pointsRemaining: Math.max(0, MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY - used.points),
    };
  }

  // Validate GPS average speed so driving in a car cannot count as a verified run/walk
  checkGpsSpeedSanity(
    typeId: string,
    distanceKm: number,
    durationMinutes: number,
  ): { ok: boolean; avgSpeedKmh: number; maxAllowedKmh?: number } {
    const workout = this.getWorkoutTypeById(typeId);
    if (!workout.maxRealisticSpeedKmh || distanceKm <= 0 || durationMinutes <= 0) {
      return { ok: true, avgSpeedKmh: 0, maxAllowedKmh: workout.maxRealisticSpeedKmh };
    }
    const avgSpeedKmh = distanceKm / (durationMinutes / 60);
    return {
      ok: avgSpeedKmh <= workout.maxRealisticSpeedKmh,
      avgSpeedKmh: Number(avgSpeedKmh.toFixed(1)),
      maxAllowedKmh: workout.maxRealisticSpeedKmh,
    };
  }

  saveRecord(input: SaveRecordInput): SaveRecordResult {
    if (input.durationMinutes <= 0 || input.durationMinutes > 1440) {
      return {
        ok: false,
        message: 'Please enter a valid workout duration between 1 and 1440 minutes.',
      };
    }

    const workoutType = this.getWorkoutTypeById(input.typeId);
    const intensity: WorkoutIntensity = input.intensity ?? 'moderate';
    const rawDistanceKm = Math.max(0, Number((input.distanceKm ?? 0).toFixed(2)));

    // Anti-cheat check #1: GPS speed sanity check for outdoor distance workouts
    let verifiedDistanceKm = rawDistanceKm;
    let verificationTier: VerificationTier = input.verificationTier;
    let speedFlagged = false;
    const notices: string[] = [];

    if (verificationTier === 'sensor_verified' && rawDistanceKm > 0) {
      const sanity = this.checkGpsSpeedSanity(
        workoutType.id,
        rawDistanceKm,
        input.durationMinutes,
      );
      if (!sanity.ok) {
        speedFlagged = true;
        verifiedDistanceKm = 0;
        verificationTier = 'manual';
        notices.push(
          `GPS speed (${sanity.avgSpeedKmh} km/h) exceeded realistic ${workoutType.name} limit (${sanity.maxAllowedKmh} km/h). Downgraded to Manual Log and distance excluded from competitions.`,
        );
      }
    }

    const caloriesBurned = this.calculateCalories(
      workoutType.id,
      input.durationMinutes,
      intensity,
      input.userWeightKg,
    );
    const effortPoints = this.calculateEffortPoints(
      workoutType.id,
      input.durationMinutes,
      intensity,
    );

    // Anti-cheat check #2: Daily competitive cap per member (120 mins / 1,000 Effort Points per day)
    const key = this.getDailyKey(input.accountId || 'current_user');
    const prevUsage = this.dailyCompetitiveUsage[key] ?? { minutes: 0, points: 0 };
    const remainingMins = Math.max(0, MAX_COMPETITIVE_MINUTES_PER_DAY - prevUsage.minutes);
    const remainingPts = Math.max(0, MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY - prevUsage.points);

    const competitiveMinutesAwarded = Math.min(input.durationMinutes, remainingMins);
    const competitivePointsAwarded = Math.min(effortPoints, remainingPts);
    const wasCapped =
      competitiveMinutesAwarded < input.durationMinutes ||
      competitivePointsAwarded < effortPoints;

    this.dailyCompetitiveUsage[key] = {
      minutes: prevUsage.minutes + competitiveMinutesAwarded,
      points: prevUsage.points + competitivePointsAwarded,
    };

    if (wasCapped) {
      notices.push(
        `Daily anti-cheat cap reached (${MAX_COMPETITIVE_MINUTES_PER_DAY} min / ${MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY} pts per day). Full workout saved to your personal Activity, with ${competitiveMinutesAwarded} min / ${competitivePointsAwarded} pts counted toward club competitions.`,
      );
    }

    const newRecord: WorkoutRecordEntry = {
      id: `rec_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      typeId: workoutType.id,
      type: input.type || workoutType.name,
      category: workoutType.category,
      durationMinutes: input.durationMinutes,
      caloriesBurned,
      effortPoints,
      distanceKm: verifiedDistanceKm,
      intensity,
      verificationTier,
      competitiveMinutesAwarded,
      competitivePointsAwarded,
      wasCapped,
      speedFlagged,
      checkInNote: input.checkInNote?.trim() || undefined,
      notes: input.notes?.trim() || undefined,
      timestamp: new Date(),
    };

    this.records.unshift(newRecord);
    return {
      ok: true,
      message: `Successfully recorded ${newRecord.type} session!`,
      record: newRecord,
      antiCheatNotice: notices.length > 0 ? notices.join('\n') : undefined,
    };
  }

  getRecentRecords(): WorkoutRecordEntry[] {
    return this.records.slice();
  }
}

export const sharedRecordController = new RecordController();
