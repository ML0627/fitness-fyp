// # Actor: Registered User (Use Case #25 Set Personal Fitness Goals & Profile View)
// Controller for User Profile & Settings
// Called by: HomeScreen.tsx, ProfileScreen.tsx
// Entity used: Account.ts
import { Account, ActivityLevel, FitnessGoal } from '../entity/Account';

export interface ProfileViewData {
  name: string;
  email: string;
  gender: string;
  age: string;
  height: string;
  weight: string;
  bmi: string;
  bmiCategory: string;
  fitnessGoal: string;
  activityLevel: string;
  pdpaAccepted: boolean;
  pdpaDate?: string;
  membershipTier: string;
}

export class ProfileController {
  // Format User data into labels ready to display on ProfileScreen
  getProfileData(user?: Account): ProfileViewData {
    let bmiVal: number | null = null;
    if (user && user.bmi) {
      bmiVal = user.bmi;
    } else if (user && user.height && user.weight) {
      const meters = user.height / 100;
      bmiVal = Number((user.weight / (meters * meters)).toFixed(1));
    }

    let bmiCategory = '';
    if (bmiVal !== null) {
      if (bmiVal < 18.5) {
        bmiCategory = 'Underweight';
      } else if (bmiVal < 25) {
        bmiCategory = 'Normal Weight';
      } else if (bmiVal < 30) {
        bmiCategory = 'Overweight';
      } else {
        bmiCategory = 'Obese';
      }
    }

    const genderLabels: Record<string, string> = {
      male: 'Male',
      female: 'Female',
      other: 'Other',
      prefer_not_to_say: 'Prefer not to say',
      M: 'Male',
      F: 'Female',
      O: 'Other',
    };

    const goalLabels: Record<string, string> = {
      weight_loss: 'Lose Weight',
      build_muscle: 'Build Muscle',
      stay_fit: 'Stay Fit & Healthy',
      improve_endurance: 'Improve Endurance',
      increase_strength: 'Strength Training',
    };

    const activityLabels: Record<string, string> = {
      sedentary: 'Sedentary',
      lightly_active: 'Lightly Active',
      moderately_active: 'Moderately Active',
      very_active: 'Very Active',
    };

    const genderText = user?.gender ? genderLabels[user.gender] || user.gender : 'Not set';
    const ageText = user?.age ? user.age + ' yrs' : '—';
    const heightText = user?.height ? user.height + ' cm' : '—';
    const weightText = user?.weight ? user.weight + ' kg' : '—';
    const goalText = user?.fitnessGoal ? goalLabels[user.fitnessGoal] || user.fitnessGoal : 'Not set';
    const activityText = user?.activityLevel
      ? activityLabels[user.activityLevel] || user.activityLevel
      : 'Not set';

    const pdpaDateText = user?.pdpaAcceptedAt
      ? new Date(user.pdpaAcceptedAt).toLocaleDateString()
      : 'Not recorded';

    return {
      name: user?.username || '—',
      email: user?.email || '—',
      gender: genderText,
      age: ageText,
      height: heightText,
      weight: weightText,
      bmi: bmiVal !== null ? String(bmiVal) : '—',
      bmiCategory: bmiCategory,
      fitnessGoal: goalText,
      activityLevel: activityText,
      pdpaAccepted: user ? user.pdpaAccepted : false,
      pdpaDate: pdpaDateText,
      membershipTier: 'Standard Member',
    };
  }

  // # Registered User (BCE #25): +saveFitnessProfile(accountId, height, weight, goal) : Account
  saveFitnessProfile(
    user: Account,
    height?: number,
    weight?: number,
    fitnessGoal?: FitnessGoal,
    activityLevel?: ActivityLevel,
  ): Account {
    return user.updateFitnessProfile(height, weight, fitnessGoal, activityLevel);
  }
}
