// Entity for the Log In and Create Account use cases.
// Holds account and fitness profile details conforming to BCE principles.

export type Gender = 'male' | 'female' | 'other' | 'prefer_not_to_say';

export type FitnessGoal =
  | 'weight_loss'
  | 'build_muscle'
  | 'stay_fit'
  | 'improve_endurance'
  | 'increase_strength';

export type ActivityLevel =
  | 'sedentary'
  | 'lightly_active'
  | 'moderately_active'
  | 'very_active';

export interface UserProfileParams {
  id?: string;
  email: string;
  name?: string;
  gender?: Gender;
  age?: number;
  height?: number; // in cm
  weight?: number; // in kg
  fitnessGoal?: FitnessGoal;
  activityLevel?: ActivityLevel;
  pdpaAccepted?: boolean;
  pdpaAcceptedAt?: string;
  authProvider?: 'email' | 'google';
}

export class User {
  id: string;
  email: string;
  name: string;
  gender?: Gender;
  age?: number;
  height?: number;
  weight?: number;
  fitnessGoal?: FitnessGoal;
  activityLevel?: ActivityLevel;
  pdpaAccepted: boolean;
  pdpaAcceptedAt?: string;
  authProvider: 'email' | 'google';

  constructor(emailOrParams: string | UserProfileParams, name?: string) {
    if (typeof emailOrParams === 'string') {
      // Create a simple ID from the email if no backend ID was provided
      this.id = 'usr_' + emailOrParams.toLowerCase().replace(/[^a-z0-9]/g, '');
      this.email = emailOrParams;
      this.name = name || emailOrParams.split('@')[0];
      this.pdpaAccepted = false;
      this.authProvider = 'email';
    } else {
      if (emailOrParams.id) {
        this.id = emailOrParams.id;
      } else {
        this.id = 'usr_' + emailOrParams.email.toLowerCase().replace(/[^a-z0-9]/g, '');
      }
      this.email = emailOrParams.email;
      this.name = emailOrParams.name || emailOrParams.email.split('@')[0];
      this.gender = emailOrParams.gender;
      this.age = emailOrParams.age;
      this.height = emailOrParams.height;
      this.weight = emailOrParams.weight;
      this.fitnessGoal = emailOrParams.fitnessGoal;
      this.activityLevel = emailOrParams.activityLevel;
      this.pdpaAccepted = Boolean(emailOrParams.pdpaAccepted);
      this.pdpaAcceptedAt = emailOrParams.pdpaAcceptedAt;
      this.authProvider = emailOrParams.authProvider || 'email';
    }
  }

  // Calculate Body Mass Index (BMI) if height & weight exist
  get bmi(): number | null {
    if (!this.height || !this.weight || this.height <= 0) return null;
    const heightInMeters = this.height / 100;
    const value = this.weight / (heightInMeters * heightInMeters);
    return Math.round(value * 10) / 10;
  }
}

