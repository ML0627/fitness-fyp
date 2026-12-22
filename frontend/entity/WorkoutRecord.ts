// # Actor: Registered User / Guest
// Entity matching BCE Diagrams #23 (Track Workouts), #27 (Workout History), #50 (Guest Preview)
import type {
  TrackingMode,
  VerificationTier,
  WorkoutIntensity,
} from '../control/RecordController';

export interface WorkoutRecordParams {
  // # Registered User (US #23, #27)
  recordId: string;
  accountId: string;
  // # Shared: Registered User / Guest (US #23, #27, #50)
  activityType: string;
  trackingMode?: TrackingMode;
  durationMinutes: number;
  caloriesBurned: number;
  effortPoints: number;
  intensity: WorkoutIntensity;
  verificationTier: VerificationTier;
  distanceKm?: number;
}

export class WorkoutRecord {
  // # Registered User (US #23, #27)
  recordId: string;
  accountId: string;

  // # Shared: Registered User / Guest (US #23, #27, #50)
  activityType: string;
  trackingMode: TrackingMode;
  durationMinutes: number;
  caloriesBurned: number;
  effortPoints: number;
  intensity: WorkoutIntensity;
  verificationTier: VerificationTier;
  distanceKm: number;

  constructor(params: WorkoutRecordParams) {
    this.recordId = params.recordId;
    this.accountId = params.accountId;
    this.activityType = params.activityType;
    this.trackingMode = params.trackingMode ?? 'timed';
    this.durationMinutes = params.durationMinutes;
    this.caloriesBurned = params.caloriesBurned;
    this.effortPoints = params.effortPoints;
    this.intensity = params.intensity;
    this.verificationTier = params.verificationTier;
    this.distanceKm = params.distanceKm ?? 0;
  }
}
