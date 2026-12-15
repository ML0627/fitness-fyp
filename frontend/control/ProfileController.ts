// Controller for User Profile & Settings
// Called by: ProfileScreen.tsx
// Entity used: User.ts
import { User } from '../entity/User';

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
  getProfileData(user?: User): ProfileViewData {
    let bmiVal = 22.5;
    if (user && user.bmi) {
      bmiVal = user.bmi;
    } else if (user && user.height && user.weight) {
      const meters = user.height / 100;
      bmiVal = Number((user.weight / (meters * meters)).toFixed(1));
    }

    let bmiCategory = 'Normal Weight';
    if (bmiVal < 18.5) {
      bmiCategory = 'Underweight';
    } else if (bmiVal >= 25 && bmiVal < 30) {
      bmiCategory = 'Overweight';
    } else if (bmiVal >= 30) {
      bmiCategory = 'Obese';
    }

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

    let genderText = 'Male';
    if (user && user.gender) {
      genderText = user.gender.charAt(0).toUpperCase() + user.gender.slice(1);
    }

    let ageText = '22 yrs';
    if (user && user.age) {
      ageText = user.age + ' yrs';
    }

    let heightText = '175 cm';
    if (user && user.height) {
      heightText = user.height + ' cm';
    }

    let weightText = '68 kg';
    if (user && user.weight) {
      weightText = user.weight + ' kg';
    }

    let goalText = 'Build Muscle';
    if (user && user.fitnessGoal) {
      goalText = goalLabels[user.fitnessGoal] || user.fitnessGoal;
    }

    let activityText = 'Moderately Active';
    if (user && user.activityLevel) {
      activityText = activityLabels[user.activityLevel] || user.activityLevel;
    }

    let pdpaDateText = 'Consent on record';
    if (user && user.pdpaAcceptedAt) {
      pdpaDateText = new Date(user.pdpaAcceptedAt).toLocaleDateString();
    }

    return {
      name: user?.name || 'Athlete',
      email: user?.email || 'athlete@clubfit.com',
      gender: genderText,
      age: ageText,
      height: heightText,
      weight: weightText,
      bmi: String(bmiVal),
      bmiCategory: bmiCategory,
      fitnessGoal: goalText,
      activityLevel: activityText,
      pdpaAccepted: user ? user.pdpaAccepted : true,
      pdpaDate: pdpaDateText,
      membershipTier: 'Standard Member',
    };
  }
}
