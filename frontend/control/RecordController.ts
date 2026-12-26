// # Actor: Registered User / Guest (US #23 Track Workouts, US #50 Guest Preview)
// Controller for Use Case #23: Fixed Points + Conditional Proof Workout Verification System
//
// Scientific Basis (2024 Adult Compendium of Physical Activities — https://pacompendium.com/):
//   - MET (Metabolic Equivalent of Task) represents an activity's energy intensity vs resting (1.0 MET).
//   - Personal Calories use: Calories = MET * weight(kg) * hours.
//   - Competitive Club Points remove body-weight bias and use fixed activity point rates backed by
//     Compendium MET ranges, gated by verification conditions so leaving a timer idle earns 0 points:
//       * GPS Activities (Running 8, Cycling 6, Walking 4 pts/min): require real GPS movement inside
//         realistic human speed bounds (+20% pace bonus, optional +15% peak watch HR bonus, 0 km = 0 pts).
//       * Milestone Activities: HIIT (60 pts/preset, max 2/day), Gym (15 pts/set w/ 60s cooldown, max 12/day),
//         Swimming (10 pts/50m or 5 pts/25m lap w/ pace cooldown + >=10 min, max 200 pts/day).
//       * Low-Motion / Non-Physical: Yoga & Flow (50 pts flat, >=15 min + 2 attention checkpoints, max 1/day).
//       * Global Daily Points Limit: 500 pts / 90 min per day across all activities.
//
// Called by: RecordScreen.tsx, ActivityScreen.tsx, ClubController.ts, HomeController.ts
import { Ionicons } from '@expo/vector-icons';

export type TrackingMode = 'gps' | 'interval' | 'timed' | 'strength' | 'swimming';
export type WorkoutIntensity = 'light' | 'moderate' | 'vigorous';
export type VerificationTier = 'sensor_verified' | 'live_timed' | 'manual';
export type ActivityPointCategory = 'outdoor_gps' | 'indoor_milestone' | 'non_physical';

export interface PaceThresholds {
  minValidKmh: number;
  moderateMinKmh: number;
  vigorousMinKmh: number; // Triggers +20% speed bonus
}

export interface HeartRateThresholds {
  minActiveBpm: number; // Required when HR sensor/watch is connected
  bonusBpm: number; // Triggers +15% HR effort bonus
}

export interface WorkoutTypeOption {
  id: string;
  name: string;
  category: 'Running' | 'Cardio' | 'Strength' | 'Mobility';
  pointCategory: ActivityPointCategory;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  trackingMode: TrackingMode;
  baseMet: number; // Used for personal calorie estimation (MET x kg x hours)
  fixedPointsLabel: string; // User-facing summary e.g. "8 pts/min (GPS)" or "50 pts flat"
  fixedPointsRate: number; // Base pts/min (GPS), pts/set (Gym), pts/preset (HIIT), pts/50m lap (Swim), or flat pts (Yoga)
  dailyActivityCapPoints: number; // Per-activity daily points cap
  dailyActivityCapLabel: string;
  defaultCaloriesPerHour: number;
  maxRealisticSpeedKmh?: number;
  paceThresholds?: PaceThresholds;
  hrThresholds?: HeartRateThresholds;
  howToEarnRules: string[];
}

export interface ActivityProofInput {
  typeId: string;
  durationMinutes: number;
  durationSeconds?: number;
  distanceKm?: number;
  avgHeartRateBpm?: number | null; // Optional connected wearable / HR sensor reading
  verificationTier: VerificationTier;
  // Milestone proofs (prevent passive timer accumulation)
  confirmedSets?: number; // Gym / Strength (15 pts/set, 60s cooldown)
  hiitPresetCompleted?: boolean; // HIIT (60 pts when preset finished)
  hiitCheckInPassed?: boolean; // HIIT mid-session check-in
  swimLaps?: number; // Swimming (10 pts / 50m lap, 5 pts / 25m lap)
  poolLengthM?: 25 | 50;
  yogaCheckpointsConfirmed?: number; // Yoga (requires >= 2 checkpoints + >= 15 min)
}

export interface PointEvaluationResult {
  points: number;
  intensity: WorkoutIntensity;
  avgSpeedKmh: number;
  speedValid: boolean;
  speedBonusApplied: boolean;
  hrBonusApplied: boolean;
  hrFailed: boolean;
  conditionsMet: boolean;
  blockingReasons: string[];
  breakdownLabel: string;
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
  avgHeartRateBpm?: number;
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
  durationSeconds?: number;
  distanceKm?: number;
  avgHeartRateBpm?: number | null;
  intensity?: WorkoutIntensity;
  verificationTier: VerificationTier;
  userWeightKg?: number;
  notes?: string;
  checkInNote?: string;
  accountId?: string;
  // Milestone proof fields
  confirmedSets?: number;
  hiitPresetCompleted?: boolean;
  hiitCheckInPassed?: boolean;
  swimLaps?: number;
  poolLengthM?: 25 | 50;
  yogaCheckpointsConfirmed?: number;
}

export interface SaveRecordResult {
  ok: boolean;
  message: string;
  record?: WorkoutRecordEntry;
  antiCheatNotice?: string;
}

// Global Daily Points Limit & Activity Proof Constants
export const MAX_COMPETITIVE_MINUTES_PER_DAY = 90; // Max 90 competitive minutes/day across all sports
export const MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY = 500; // Max 500 club points/day across all sports
export const GPS_IDLE_AUTO_PAUSE_SECONDS = 120; // Auto-pause GPS tracking if stationary for 2 min
export const INDOOR_CHECKIN_INTERVAL_SECONDS = 600; // 10-min active check-in interval for Gym/Swim
export const INDOOR_CHECKIN_TIMEOUT_SECONDS = 20; // 20s tap window before check-in auto-pauses timer
export const STRENGTH_SET_COOLDOWN_SECONDS = 60; // Min 60s between confirmed Gym sets (anti-spam)
export const STRENGTH_POINTS_PER_SET = 15; // Fixed 15 pts per confirmed Gym set (~5.0 MET)
export const STRENGTH_MAX_SETS_PER_DAY = 12; // Max 12 sets/day = 180 pts/day
export const HIIT_POINTS_PER_PRESET = 60; // Fixed 60 pts per completed HIIT preset (~6.5-9.5 MET)
export const HIIT_MAX_SESSIONS_PER_DAY = 2; // Max 2 HIIT presets/day = 120 pts/day
export const SWIM_POINTS_PER_50M_LAP = 10; // Fixed 10 pts per 50m lap (~7.0 MET)
export const SWIM_POINTS_PER_25M_LAP = 5; // Fixed 5 pts per 25m lap
export const SWIM_MIN_SECONDS_PER_50M_LAP = 25; // Min 25s per 50m lap (blocks rapid tapping)
export const SWIM_MIN_SECONDS_PER_25M_LAP = 12; // Min 12s per 25m lap
export const SWIM_MIN_DURATION_MINUTES = 10; // Must swim at least 10 min to unlock lap points
export const SWIM_MAX_POINTS_PER_DAY = 200; // Max 200 swimming pts/day
export const YOGA_FLAT_SESSION_POINTS = 50; // Flat 50 pts per completed Yoga session (~3.0 MET)
export const YOGA_MIN_DURATION_MINUTES = 15; // Must complete >= 15 min active Yoga duration
export const YOGA_REQUIRED_CHECKPOINTS = 2; // Must confirm 2 attention checkpoints (at 5m & 10m)
export const YOGA_MAX_SESSIONS_PER_DAY = 1; // Max 1 Yoga reward/day = 50 pts/day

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
      name: 'Running',
      category: 'Running',
      pointCategory: 'outdoor_gps',
      icon: 'walk-outline',
      color: '#175CD3',
      trackingMode: 'gps',
      baseMet: 9.0,
      fixedPointsLabel: '8 pts/min',
      fixedPointsRate: 8,
      dailyActivityCapPoints: 500,
      dailyActivityCapLabel: 'Daily limit: up to 500 pts/day',
      defaultCaloriesPerHour: 600,
      maxRealisticSpeedKmh: 30,
      paceThresholds: { minValidKmh: 6.0, moderateMinKmh: 6.0, vigorousMinKmh: 10.0 },
      hrThresholds: { minActiveBpm: 110, bonusBpm: 145 },
      howToEarnRules: [
        'Fixed 8 pts/min while moving via GPS (0 km = 0 pts).',
        'Speed condition: 6–30 km/h (+20% pace bonus at ≥10 km/h; >30 km/h flagged 0 pts).',
        'Heart Rate condition (if watch connected): ≥110 bpm required (+15% bonus at ≥145 bpm).',
        'Auto-pauses if stationary for 2 minutes.',
      ],
    },
    {
      id: 'cycling',
      name: 'Cycling',
      category: 'Cardio',
      pointCategory: 'outdoor_gps',
      icon: 'bicycle-outline',
      color: '#027A48',
      trackingMode: 'gps',
      baseMet: 7.5,
      fixedPointsLabel: '6 pts/min',
      fixedPointsRate: 6,
      dailyActivityCapPoints: 500,
      dailyActivityCapLabel: 'Daily limit: up to 500 pts/day',
      defaultCaloriesPerHour: 500,
      maxRealisticSpeedKmh: 55,
      paceThresholds: { minValidKmh: 12.0, moderateMinKmh: 12.0, vigorousMinKmh: 22.0 },
      hrThresholds: { minActiveBpm: 105, bonusBpm: 140 },
      howToEarnRules: [
        'Fixed 6 pts/min while moving via GPS (0 km = 0 pts).',
        'Speed condition: 12–55 km/h (+20% pace bonus at ≥22 km/h; >55 km/h flagged 0 pts).',
        'Heart Rate condition (if watch connected): ≥105 bpm required (+15% bonus at ≥140 bpm).',
        'Auto-pauses if stationary for 2 minutes.',
      ],
    },
    {
      id: 'walking',
      name: 'Walking',
      category: 'Running',
      pointCategory: 'outdoor_gps',
      icon: 'footsteps-outline',
      color: '#0E9384',
      trackingMode: 'gps',
      baseMet: 4.0,
      fixedPointsLabel: '4 pts/min',
      fixedPointsRate: 4,
      dailyActivityCapPoints: 500,
      dailyActivityCapLabel: 'Daily limit: up to 500 pts/day',
      defaultCaloriesPerHour: 280,
      maxRealisticSpeedKmh: 10,
      paceThresholds: { minValidKmh: 3.0, moderateMinKmh: 3.0, vigorousMinKmh: 6.0 },
      hrThresholds: { minActiveBpm: 95, bonusBpm: 125 },
      howToEarnRules: [
        'Fixed 4 pts/min while moving via GPS (0 km = 0 pts).',
        'Speed condition: 3–10 km/h (+20% brisk bonus at ≥6 km/h; >10 km/h flagged 0 pts).',
        'Heart Rate condition (if watch connected): ≥95 bpm required (+15% bonus at ≥125 bpm).',
        'Auto-pauses if stationary for 2 minutes.',
      ],
    },
    {
      id: 'hiit',
      name: 'HIIT Cardio',
      category: 'Cardio',
      pointCategory: 'indoor_milestone',
      icon: 'flame-outline',
      color: '#D92D20',
      trackingMode: 'interval',
      baseMet: 9.5,
      fixedPointsLabel: `${HIIT_POINTS_PER_PRESET} pts / preset`,
      fixedPointsRate: HIIT_POINTS_PER_PRESET,
      dailyActivityCapPoints: HIIT_POINTS_PER_PRESET * HIIT_MAX_SESSIONS_PER_DAY,
      dailyActivityCapLabel: `Max ${HIIT_MAX_SESSIONS_PER_DAY} presets/day (${HIIT_POINTS_PER_PRESET * HIIT_MAX_SESSIONS_PER_DAY} pts)`,
      defaultCaloriesPerHour: 650,
      howToEarnRules: [
        `Fixed ${HIIT_POINTS_PER_PRESET} pts unlocked ONLY when a full HIIT preset finishes (no passive ticking).`,
        'Must confirm the randomized mid-session check-in within 20s.',
        'Foreground Lock: switching to another app/game pauses the timer.',
        `Daily limit: max ${HIIT_MAX_SESSIONS_PER_DAY} completed presets per day (${HIIT_POINTS_PER_PRESET * HIIT_MAX_SESSIONS_PER_DAY} pts).`,
      ],
    },
    {
      id: 'strength',
      name: 'Gym / Strength',
      category: 'Strength',
      pointCategory: 'indoor_milestone',
      icon: 'barbell-outline',
      color: '#B54708',
      trackingMode: 'strength',
      baseMet: 5.0,
      fixedPointsLabel: `${STRENGTH_POINTS_PER_SET} pts / set`,
      fixedPointsRate: STRENGTH_POINTS_PER_SET,
      dailyActivityCapPoints: STRENGTH_POINTS_PER_SET * STRENGTH_MAX_SETS_PER_DAY,
      dailyActivityCapLabel: `Max ${STRENGTH_MAX_SETS_PER_DAY} sets/day (${STRENGTH_POINTS_PER_SET * STRENGTH_MAX_SETS_PER_DAY} pts)`,
      defaultCaloriesPerHour: 420,
      howToEarnRules: [
        `Fixed ${STRENGTH_POINTS_PER_SET} pts per logged set — timer alone earns 0 pts.`,
        `60-second cooldown required between sets to prevent tap-spamming.`,
        'Foreground Lock: switching to another app/game pauses the timer + 10-min check-ins.',
        `Daily limit: max ${STRENGTH_MAX_SETS_PER_DAY} sets per day (${STRENGTH_POINTS_PER_SET * STRENGTH_MAX_SETS_PER_DAY} pts).`,
      ],
    },
    {
      id: 'swimming',
      name: 'Swimming',
      category: 'Cardio',
      pointCategory: 'indoor_milestone',
      icon: 'water-outline',
      color: '#0086C9',
      trackingMode: 'swimming',
      baseMet: 7.0,
      fixedPointsLabel: `${SWIM_POINTS_PER_50M_LAP} pts / 50m lap`,
      fixedPointsRate: SWIM_POINTS_PER_50M_LAP,
      dailyActivityCapPoints: SWIM_MAX_POINTS_PER_DAY,
      dailyActivityCapLabel: `Max ${SWIM_MAX_POINTS_PER_DAY} pts/day`,
      defaultCaloriesPerHour: 550,
      howToEarnRules: [
        `Fixed ${SWIM_POINTS_PER_50M_LAP} pts per 50m lap (${SWIM_POINTS_PER_25M_LAP} pts per 25m lap) — timer alone earns 0 pts.`,
        `Minimum ${SWIM_MIN_DURATION_MINUTES} min session required to unlock lap points.`,
        `Realistic pace cooldown: min ${SWIM_MIN_SECONDS_PER_50M_LAP}s per 50m lap (${SWIM_MIN_SECONDS_PER_25M_LAP}s per 25m).`,
        `Daily limit: max ${SWIM_MAX_POINTS_PER_DAY} swimming pts per day.`,
      ],
    },
    {
      id: 'yoga',
      name: 'Yoga & Flow',
      category: 'Mobility',
      pointCategory: 'non_physical',
      icon: 'body-outline',
      color: '#6941C6',
      trackingMode: 'timed',
      baseMet: 3.0,
      fixedPointsLabel: `${YOGA_FLAT_SESSION_POINTS} pts flat / day`,
      fixedPointsRate: YOGA_FLAT_SESSION_POINTS,
      dailyActivityCapPoints: YOGA_FLAT_SESSION_POINTS * YOGA_MAX_SESSIONS_PER_DAY,
      dailyActivityCapLabel: `Max ${YOGA_MAX_SESSIONS_PER_DAY} session/day (${YOGA_FLAT_SESSION_POINTS} pts)`,
      defaultCaloriesPerHour: 220,
      howToEarnRules: [
        `Fixed flat ${YOGA_FLAT_SESSION_POINTS} pts per completed session (running 2 hrs still gives ${YOGA_FLAT_SESSION_POINTS} pts).`,
        `Minimum ${YOGA_MIN_DURATION_MINUTES} minutes active duration required.`,
        `Must confirm ${YOGA_REQUIRED_CHECKPOINTS} attention checkpoints within 20s each.`,
        `Foreground Lock: leaving the app pauses timer. Strictly ${YOGA_MAX_SESSIONS_PER_DAY} session/day.`,
      ],
    },
  ];

  private records: WorkoutRecordEntry[] = [];

  // Global daily competitive usage per accountId::YYYY-MM-DD
  private dailyCompetitiveUsage: Record<string, { minutes: number; points: number }> = {};

  // Per-activity daily usage per accountId::YYYY-MM-DD::typeId
  private dailyActivityUsage: Record<string, { sessions: number; points: number; sets: number }> = {};

  getWorkoutTypes(): WorkoutTypeOption[] {
    return this.workoutTypes.slice();
  }

  getWorkoutTypeById(typeId: string): WorkoutTypeOption {
    return (
      this.workoutTypes.find((w) => w.id === typeId) ?? this.workoutTypes[0]
    );
  }

  private getDailyKey(accountId = 'current_user', date = new Date()): string {
    const dayStr = date.toISOString().slice(0, 10);
    return `${accountId}::${dayStr}`;
  }

  private getActivityDailyKey(
    accountId = 'current_user',
    typeId: string,
    date = new Date(),
  ): string {
    return `${this.getDailyKey(accountId, date)}::${typeId}`;
  }

  getDailyActivityUsage(
    accountId = 'current_user',
    typeId: string,
  ): { sessions: number; points: number; sets: number } {
    return (
      this.dailyActivityUsage[this.getActivityDailyKey(accountId, typeId)] ?? {
        sessions: 0,
        points: 0,
        sets: 0,
      }
    );
  }

  // Core Fixed-Points + Conditional Proof Evaluator (used for BOTH live preview and saveRecord)
  evaluateActivityPoints(input: ActivityProofInput): PointEvaluationResult {
    const workout = this.getWorkoutTypeById(input.typeId);
    const durationMin = Math.max(0, input.durationMinutes);
    const blockingReasons: string[] = [];

    // -----------------------------------------------------------------------
    // 1. GPS ACTIVITIES (Running 8, Cycling 6, Walking 4 pts/min)
    //    Points require real GPS movement inside human speed limits (+ optional HR)
    // -----------------------------------------------------------------------
    if (workout.trackingMode === 'gps' && workout.paceThresholds) {
      // Compute average speed in km/h from live GPS distance and elapsed time
      const distKm = Math.max(0, input.distanceKm ?? 0);
      const exactHours =
        input.durationSeconds !== undefined && input.durationSeconds > 0
          ? input.durationSeconds / 3600
          : durationMin / 60;
      const avgSpeedKmh =
        distKm > 0 && exactHours > 0
          ? Number((distKm / exactHours).toFixed(1))
          : 0;

      // Condition A: Must have actual GPS movement (sitting still = 0 pts)
      if (distKm <= 0) {
        blockingReasons.push('No GPS distance moved yet (0 km = 0 pts)');
        return {
          points: 0,
          intensity: 'light',
          avgSpeedKmh: 0,
          speedValid: false,
          speedBonusApplied: false,
          hrBonusApplied: false,
          hrFailed: false,
          conditionsMet: false,
          blockingReasons,
          breakdownLabel: '0 pts — move with GPS to unlock',
        };
      }

      // Condition B: Speed ceiling check (blocks vehicles such as cars/buses)
      if (workout.maxRealisticSpeedKmh && avgSpeedKmh > workout.maxRealisticSpeedKmh) {
        blockingReasons.push(
          `Speed (${avgSpeedKmh} km/h) exceeded human ${workout.name} limit (${workout.maxRealisticSpeedKmh} km/h)`,
        );
        return {
          points: 0,
          intensity: 'vigorous',
          avgSpeedKmh,
          speedValid: false,
          speedBonusApplied: false,
          hrBonusApplied: false,
          hrFailed: false,
          conditionsMet: false,
          blockingReasons,
          breakdownLabel: '0 pts — unrealistic speed flagged',
        };
      }

      // Condition C: Minimum active pace check (must meet activity minimum speed)
      if (avgSpeedKmh < workout.paceThresholds.minValidKmh) {
        blockingReasons.push(
          `Speed (${avgSpeedKmh} km/h) below ${workout.name} minimum (${workout.paceThresholds.minValidKmh} km/h)`,
        );
        return {
          points: 0,
          intensity: 'light',
          avgSpeedKmh,
          speedValid: false,
          speedBonusApplied: false,
          hrBonusApplied: false,
          hrFailed: false,
          conditionsMet: false,
          blockingReasons,
          breakdownLabel: `0 pts — maintain ≥ ${workout.paceThresholds.minValidKmh} km/h`,
        };
      }

      // Condition D: Optional Wearable Heart Rate Check (applies when watch HR is synced)
      // - Below minActiveBpm = 0 pts (catches passive movement such as e-scooters)
      // - At/above bonusBpm = +15% peak effort bonus
      let hrBonusApplied = false;
      let hrFailed = false;
      if (
        input.avgHeartRateBpm !== undefined &&
        input.avgHeartRateBpm !== null &&
        input.avgHeartRateBpm > 0 &&
        workout.hrThresholds
      ) {
        if (input.avgHeartRateBpm < workout.hrThresholds.minActiveBpm) {
          hrFailed = true;
          blockingReasons.push(
            `Heart rate (${input.avgHeartRateBpm} bpm) below active zone (≥${workout.hrThresholds.minActiveBpm} bpm)`,
          );
          return {
            points: 0,
            intensity: 'light',
            avgSpeedKmh,
            speedValid: true,
            speedBonusApplied: false,
            hrBonusApplied: false,
            hrFailed: true,
            conditionsMet: false,
            blockingReasons,
            breakdownLabel: `0 pts — HR below ${workout.hrThresholds.minActiveBpm} bpm`,
          };
        }
        if (input.avgHeartRateBpm >= workout.hrThresholds.bonusBpm) {
          hrBonusApplied = true;
        }
      }

      // Final GPS Points: fixedPointsRate * durationMin * (1.0 + optional pace/HR bonuses)
      const speedBonusApplied = avgSpeedKmh >= workout.paceThresholds.vigorousMinKmh;
      const intensity: WorkoutIntensity = speedBonusApplied ? 'vigorous' : 'moderate';
      let multiplier = 1.0;
      if (speedBonusApplied) multiplier += 0.2; // +20% fast pace bonus
      if (hrBonusApplied) multiplier += 0.15; // +15% verified peak HR bonus

      const rawPts = Math.round(durationMin * workout.fixedPointsRate * multiplier);
      const bonusNotes: string[] = [];
      if (speedBonusApplied) bonusNotes.push('+20% pace');
      if (hrBonusApplied) bonusNotes.push('+15% HR');

      return {
        points: rawPts,
        intensity,
        avgSpeedKmh,
        speedValid: true,
        speedBonusApplied,
        hrBonusApplied,
        hrFailed: false,
        conditionsMet: true,
        blockingReasons: [],
        breakdownLabel:
          bonusNotes.length > 0
            ? `${workout.fixedPointsRate} pts/min (${bonusNotes.join(' · ')})`
            : `${workout.fixedPointsRate} pts/min verified GPS`,
      };
    }

    // -----------------------------------------------------------------------
    // 2. HIIT CARDIO (Fixed 60 pts per completed preset + Mid-Session Check-In)
    // -----------------------------------------------------------------------
    if (workout.trackingMode === 'interval') {
      if (!input.hiitPresetCompleted) {
        blockingReasons.push('Finish all rounds of the HIIT preset to unlock 60 pts');
      }
      if (!input.hiitCheckInPassed) {
        blockingReasons.push('Confirm mid-session active check-in');
      }
      const met = Boolean(input.hiitPresetCompleted && input.hiitCheckInPassed);
      return {
        points: met ? HIIT_POINTS_PER_PRESET : 0,
        intensity: 'vigorous',
        avgSpeedKmh: 0,
        speedValid: true,
        speedBonusApplied: false,
        hrBonusApplied: false,
        hrFailed: false,
        conditionsMet: met,
        blockingReasons,
        breakdownLabel: met
          ? `Fixed ${HIIT_POINTS_PER_PRESET} pts unlocked (preset + check-in verified)`
          : `0 pts until full preset + check-in completed`,
      };
    }

    // -----------------------------------------------------------------------
    // 3. GYM / STRENGTH (Fixed 15 pts per confirmed set, 60s cooldown)
    // -----------------------------------------------------------------------
    if (workout.trackingMode === 'strength') {
      const sets = Math.max(0, Math.min(STRENGTH_MAX_SETS_PER_DAY, input.confirmedSets ?? 0));
      if (sets <= 0) {
        blockingReasons.push('Log at least 1 completed set (60s cooldown per set)');
      }
      const pts = sets * STRENGTH_POINTS_PER_SET;
      return {
        points: pts,
        intensity: 'moderate',
        avgSpeedKmh: 0,
        speedValid: true,
        speedBonusApplied: false,
        hrBonusApplied: false,
        hrFailed: false,
        conditionsMet: sets > 0,
        blockingReasons,
        breakdownLabel:
          sets > 0
            ? `${sets} set${sets === 1 ? '' : 's'} × ${STRENGTH_POINTS_PER_SET} pts = ${pts} pts`
            : '0 pts — tap "Log Completed Set" after each set',
      };
    }

    // -----------------------------------------------------------------------
    // 4. SWIMMING (Fixed 10 pts / 50m lap or 5 pts / 25m lap + Min 10 min)
    // -----------------------------------------------------------------------
    if (workout.trackingMode === 'swimming') {
      const laps = Math.max(0, input.swimLaps ?? 0);
      const poolM = input.poolLengthM ?? 50;
      const ptsPerLap = poolM === 25 ? SWIM_POINTS_PER_25M_LAP : SWIM_POINTS_PER_50M_LAP;
      if (laps <= 0) {
        blockingReasons.push('Log completed pool laps (realistic pace cooldown enforced)');
      }
      if (durationMin < SWIM_MIN_DURATION_MINUTES) {
        blockingReasons.push(`Reach at least ${SWIM_MIN_DURATION_MINUTES} min session duration`);
      }
      const met = laps > 0 && durationMin >= SWIM_MIN_DURATION_MINUTES;
      const pts = met ? Math.min(SWIM_MAX_POINTS_PER_DAY, laps * ptsPerLap) : 0;
      return {
        points: pts,
        intensity: 'moderate',
        avgSpeedKmh: 0,
        speedValid: true,
        speedBonusApplied: false,
        hrBonusApplied: false,
        hrFailed: false,
        conditionsMet: met,
        blockingReasons,
        breakdownLabel: met
          ? `${laps} laps × ${ptsPerLap} pts (${poolM}m pool)`
          : `${laps} laps logged — needs ≥${SWIM_MIN_DURATION_MINUTES}m to unlock`,
      };
    }

    // -----------------------------------------------------------------------
    // 5. LOW-MOTION / NON-PHYSICAL (Yoga & Flow: Flat 50 pts + >=15m + 2 Checkpoints)
    // -----------------------------------------------------------------------
    const checkpoints = Math.max(0, input.yogaCheckpointsConfirmed ?? 0);
    if (durationMin < YOGA_MIN_DURATION_MINUTES) {
      blockingReasons.push(`Complete at least ${YOGA_MIN_DURATION_MINUTES} active minutes`);
    }
    if (checkpoints < YOGA_REQUIRED_CHECKPOINTS) {
      blockingReasons.push(
        `Confirm ${YOGA_REQUIRED_CHECKPOINTS} attention checkpoints (${checkpoints}/${YOGA_REQUIRED_CHECKPOINTS})`,
      );
    }
    const met =
      durationMin >= YOGA_MIN_DURATION_MINUTES &&
      checkpoints >= YOGA_REQUIRED_CHECKPOINTS;
    return {
      points: met ? YOGA_FLAT_SESSION_POINTS : 0,
      intensity: 'light',
      avgSpeedKmh: 0,
      speedValid: true,
      speedBonusApplied: false,
      hrBonusApplied: false,
      hrFailed: false,
      conditionsMet: met,
      blockingReasons,
      breakdownLabel: met
        ? `Flat ${YOGA_FLAT_SESSION_POINTS} pts unlocked (max 1/day)`
        : `0 pts — needs ≥${YOGA_MIN_DURATION_MINUTES}m & ${YOGA_REQUIRED_CHECKPOINTS} checkpoints`,
    };
  }

  // BCE / compatibility helper: returns detected workout intensity & average GPS speed
  determineIntensity(
    typeId: string,
    durationMinutes: number,
    distanceKm = 0,
    verificationTier: VerificationTier = 'manual',
  ): { intensity: WorkoutIntensity; avgSpeedKmh: number; isAutoDetected: boolean } {
    const evalRes = this.evaluateActivityPoints({
      typeId,
      durationMinutes,
      distanceKm,
      verificationTier,
    });
    const workout = this.getWorkoutTypeById(typeId);
    return {
      intensity: evalRes.intensity,
      avgSpeedKmh: evalRes.avgSpeedKmh,
      isAutoDetected: Boolean(workout.paceThresholds && distanceKm > 0),
    };
  }

  // Returns points/min preview rate for GPS sports (8 / 6 / 4) or 5.0 reference rate for milestone sports
  getPointsPerMinute(typeId: string, _intensity: WorkoutIntensity = 'moderate'): number {
    const workout = this.getWorkoutTypeById(typeId);
    return workout.trackingMode === 'gps' ? workout.fixedPointsRate : 5.0;
  }

  // Computes effective Compendium MET scaled by intensity (used for personal calorie calculation)
  getEffectiveMet(typeId: string, intensity: WorkoutIntensity = 'moderate'): number {
    const workout = this.getWorkoutTypeById(typeId);
    const mult = INTENSITY_MULTIPLIERS[intensity] ?? 1.0;
    return Number((workout.baseMet * mult).toFixed(1));
  }

  // BCE / compatibility helper: estimates Effort Points = durationMinutes * pointsPerMinute
  calculateEffortPoints(
    typeId: string,
    durationMinutes: number,
    intensity: WorkoutIntensity = 'moderate',
  ): number {
    if (durationMinutes <= 0) return 0;
    return Math.round(durationMinutes * this.getPointsPerMinute(typeId, intensity));
  }

  // Personal calorie formula from 2024 Compendium: Calories = MET * weight(kg) * (minutes / 60)
  // Defaults to 68 kg if user has not set their body weight yet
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

  // Returns how many minutes (out of 90) and club points (out of 500) the user has left today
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

  // Validates GPS average speed against each activity's max human speed limit (anti-vehicle check)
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

  // Validates, evaluates fixed points & proof conditions, applies daily limits, and saves WorkoutRecord
  saveRecord(input: SaveRecordInput): SaveRecordResult {
    if (input.durationMinutes <= 0 || input.durationMinutes > 1440) {
      return {
        ok: false,
        message: 'Please enter a valid workout duration between 1 and 1440 minutes.',
      };
    }

    const workoutType = this.getWorkoutTypeById(input.typeId);
    const rawDistanceKm = Math.max(0, Number((input.distanceKm ?? 0).toFixed(2)));
    const accountId = input.accountId || 'current_user';
    const notices: string[] = [];

    let verifiedDistanceKm = rawDistanceKm;
    let verificationTier: VerificationTier = input.verificationTier;
    let speedFlagged = false;

    if (workoutType.trackingMode === 'gps' && rawDistanceKm > 0) {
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
          `GPS speed (${sanity.avgSpeedKmh} km/h) exceeded realistic ${workoutType.name} limit (${sanity.maxAllowedKmh} km/h). Awarded 0 club points.`,
        );
      }
    }

    // Evaluate fixed points + mandatory proof conditions
    const evaluation = this.evaluateActivityPoints({
      typeId: workoutType.id,
      durationMinutes: input.durationMinutes,
      durationSeconds: input.durationSeconds,
      distanceKm: verifiedDistanceKm,
      avgHeartRateBpm: input.avgHeartRateBpm,
      verificationTier,
      confirmedSets: input.confirmedSets,
      hiitPresetCompleted: input.hiitPresetCompleted,
      hiitCheckInPassed: input.hiitCheckInPassed,
      swimLaps: input.swimLaps,
      poolLengthM: input.poolLengthM,
      yogaCheckpointsConfirmed: input.yogaCheckpointsConfirmed,
    });

    if (!evaluation.conditionsMet && evaluation.blockingReasons.length > 0 && !speedFlagged) {
      notices.push(
        `Point conditions not met (${evaluation.blockingReasons.join('; ')}). Session saved to personal history with 0 club points.`,
      );
    }

    const caloriesBurned = this.calculateCalories(
      workoutType.id,
      input.durationMinutes,
      evaluation.intensity,
      input.userWeightKg,
    );

    // Per-activity daily limit check (e.g. Yoga max 1/day, HIIT max 2/day, Gym max 12 sets/day, Swim max 200 pts/day)
    const actKey = this.getActivityDailyKey(accountId, workoutType.id);
    const prevAct = this.dailyActivityUsage[actKey] ?? { sessions: 0, points: 0, sets: 0 };
    const remainingActPts = Math.max(0, workoutType.dailyActivityCapPoints - prevAct.points);

    let activityAllowedPoints = Math.min(evaluation.points, remainingActPts);
    if (workoutType.id === 'yoga' && prevAct.sessions >= YOGA_MAX_SESSIONS_PER_DAY) {
      activityAllowedPoints = 0;
      notices.push(
        `Daily Yoga/Mobility reward limit reached (${YOGA_MAX_SESSIONS_PER_DAY} session / ${YOGA_FLAT_SESSION_POINTS} pts per day).`,
      );
    } else if (workoutType.id === 'hiit' && prevAct.sessions >= HIIT_MAX_SESSIONS_PER_DAY) {
      activityAllowedPoints = 0;
      notices.push(
        `Daily HIIT preset reward limit reached (${HIIT_MAX_SESSIONS_PER_DAY} presets / ${workoutType.dailyActivityCapPoints} pts per day).`,
      );
    } else if (activityAllowedPoints < evaluation.points) {
      notices.push(
        `Daily ${workoutType.name} limit reached (${workoutType.dailyActivityCapPoints} pts/day). Awarded ${activityAllowedPoints} remaining pts.`,
      );
    }

    // Global daily competitive cap (90 mins / 500 Effort Points per day across all sports)
    const key = this.getDailyKey(accountId);
    const prevUsage = this.dailyCompetitiveUsage[key] ?? { minutes: 0, points: 0 };
    const remainingMins = Math.max(0, MAX_COMPETITIVE_MINUTES_PER_DAY - prevUsage.minutes);
    const remainingPts = Math.max(0, MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY - prevUsage.points);

    const eligibleForCompetition =
      verificationTier !== 'manual' && !speedFlagged && activityAllowedPoints > 0;
    const competitiveMinutesAwarded = eligibleForCompetition
      ? Math.min(input.durationMinutes, remainingMins)
      : 0;
    const competitivePointsAwarded = eligibleForCompetition
      ? Math.min(activityAllowedPoints, remainingPts)
      : 0;
    const wasCapped =
      eligibleForCompetition &&
      (competitiveMinutesAwarded < input.durationMinutes ||
        competitivePointsAwarded < evaluation.points);

    if (eligibleForCompetition) {
      this.dailyCompetitiveUsage[key] = {
        minutes: prevUsage.minutes + competitiveMinutesAwarded,
        points: prevUsage.points + competitivePointsAwarded,
      };
      this.dailyActivityUsage[actKey] = {
        sessions: prevAct.sessions + 1,
        points: prevAct.points + competitivePointsAwarded,
        sets: prevAct.sets + (input.confirmedSets ?? 0),
      };
    }

    if (wasCapped && competitivePointsAwarded < activityAllowedPoints) {
      notices.push(
        `Daily points limit reached (${MAX_COMPETITIVE_MINUTES_PER_DAY} min / ${MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY} pts). Credited ${competitivePointsAwarded} pts to club competitions.`,
      );
    }

    const newRecord: WorkoutRecordEntry = {
      id: `rec_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      typeId: workoutType.id,
      type: input.type || workoutType.name,
      category: workoutType.category,
      durationMinutes: input.durationMinutes,
      caloriesBurned,
      effortPoints: competitivePointsAwarded,
      distanceKm: verifiedDistanceKm,
      avgHeartRateBpm:
        input.avgHeartRateBpm && input.avgHeartRateBpm > 0
          ? input.avgHeartRateBpm
          : undefined,
      intensity: evaluation.intensity,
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
