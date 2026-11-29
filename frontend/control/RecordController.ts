// Use case: Record Workout & Health Metrics
// BCE Pattern - Controller
import { Ionicons } from '@expo/vector-icons';

export interface WorkoutTypeOption {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  defaultCaloriesPerHour: number;
}

export interface WorkoutRecordEntry {
  type: string;
  durationMinutes: number;
  caloriesBurned: number;
  notes?: string;
  timestamp: Date;
}

export class RecordController {
  private workoutTypes: WorkoutTypeOption[] = [
    { id: 'running', name: 'Outdoor Run', icon: 'walk-outline', color: '#175CD3', defaultCaloriesPerHour: 600 },
    { id: 'cycling', name: 'Cycling', icon: 'bicycle-outline', color: '#027A48', defaultCaloriesPerHour: 500 },
    { id: 'strength', name: 'Gym / Strength', icon: 'barbell-outline', color: '#B54708', defaultCaloriesPerHour: 420 },
    { id: 'hiit', name: 'HIIT Cardio', icon: 'flame-outline', color: '#D92D20', defaultCaloriesPerHour: 650 },
    { id: 'yoga', name: 'Yoga & Flow', icon: 'body-outline', color: '#6941C6', defaultCaloriesPerHour: 220 },
    { id: 'swimming', name: 'Swimming', icon: 'water-outline', color: '#0086C9', defaultCaloriesPerHour: 550 },
  ];

  private records: WorkoutRecordEntry[] = [];

  getWorkoutTypes(): WorkoutTypeOption[] {
    return [...this.workoutTypes];
  }

  calculateCalories(typeId: string, durationMinutes: number): number {
    const type = this.workoutTypes.find((t) => t.id === typeId);
    const rate = type ? type.defaultCaloriesPerHour : 400;
    return Math.round((rate / 60) * durationMinutes);
  }

  saveRecord(entry: Omit<WorkoutRecordEntry, 'timestamp'>): { ok: boolean; message: string; record?: WorkoutRecordEntry } {
    if (entry.durationMinutes <= 0) {
      return { ok: false, message: 'Please enter a valid workout duration greater than 0.' };
    }
    const newRecord: WorkoutRecordEntry = {
      ...entry,
      timestamp: new Date(),
    };
    this.records.unshift(newRecord);
    return { ok: true, message: `Successfully recorded ${entry.type} session!`, record: newRecord };
  }

  getRecentRecords(): WorkoutRecordEntry[] {
    return [...this.records];
  }
}
