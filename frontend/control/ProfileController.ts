// Use case: User Profile & Settings
// BCE Pattern - Controller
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
  getProfileData(user?: User): ProfileViewData {
    const bmiVal = user?.bmi ? user.bmi : (user?.height && user?.weight) ? Number((user.weight / Math.pow(user.height / 100, 2)).toFixed(1)) : 22.5;

    let bmiCategory = 'Normal Weight';
    if (bmiVal < 18.5) bmiCategory = 'Underweight';
    else if (bmiVal >= 25 && bmiVal < 30) bmiCategory = 'Overweight';
    else if (bmiVal >= 30) bmiCategory = 'Obese';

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

    return {
      name: user?.name || 'Athlete',
      email: user?.email || 'athlete@clubfit.com',
      gender: user?.gender ? user.gender.charAt(0).toUpperCase() + user.gender.slice(1) : 'Male',
      age: user?.age ? `${user.age} yrs` : '22 yrs',
      height: user?.height ? `${user.height} cm` : '175 cm',
      weight: user?.weight ? `${user.weight} kg` : '68 kg',
      bmi: `${bmiVal}`,
      bmiCategory,
      fitnessGoal: user?.fitnessGoal ? goalLabels[user.fitnessGoal] || user.fitnessGoal : 'Build Muscle',
      activityLevel: user?.activityLevel ? activityLabels[user.activityLevel] || user.activityLevel : 'Moderately Active',
      pdpaAccepted: user?.pdpaAccepted ?? true,
      pdpaDate: user?.pdpaAcceptedAt ? new Date(user.pdpaAcceptedAt).toLocaleDateString() : 'Consent on record',
      membershipTier: 'Standard Member',
    };
  }
}
