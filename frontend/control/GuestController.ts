// # Actor: Guest (Use Cases #49 Guest Home & #52 Locked Feature Teasers)
// Controller for Guest User Mode & Feature Gating (Teaser experience for unregistered users)
// Called by: HomeScreen, ClubScreen, ClubDetailScreen, ClubMembersScreen, MemberProfileScreen,
//            RecordScreen, ScheduleScreen, ActivityScreen, ProfileScreen, GuestSignUpModal
// Entity used: Account.ts
import { Ionicons } from '@expo/vector-icons';
import { Account } from '../entity/Account';

export type GuestRestrictedFeature =
  | 'create_club'
  | 'join_club'
  | 'challenge_club'
  | 'club_community'
  | 'member_social'
  | 'save_workout'
  | 'activity_analytics'
  | 'export_stats'
  | 'schedule'
  | 'edit_profile'
  | 'personal_plan'
  | 'notifications';

export interface GuestFeaturePrompt {
  title: string;
  message: string;
  highlights: string[];
  icon: keyof typeof Ionicons.glyphMap;
}

export interface GuestTeaserFeature {
  id: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  accessible: boolean;
  badgeText: string;
  targetTab?: 'Club' | 'Record' | 'Schedule' | 'Activity';
  gatedFeature?: GuestRestrictedFeature;
}

const FEATURE_PROMPTS: Record<GuestRestrictedFeature, GuestFeaturePrompt> = {
  create_club: {
    title: 'Create Your Own Club',
    message:
      'Build a fitness community, set club rules, and challenge rival clubs on equal footing.',
    highlights: [
      'Host unlimited members & weekly schedules',
      'Launch fair 1v1 Club Wars with the Equalizer',
      'Manage club community posts & members',
    ],
    icon: 'people',
  },
  join_club: {
    title: 'Join Fitness Clubs',
    message:
      'Become a member to join clubs, contribute to club leaderboards, and train together.',
    highlights: [
      'Join local running, cycling, and gym clubs',
      'Access members-only community discussions',
      'Earn club challenge points for every workout',
    ],
    icon: 'person-add',
  },
  challenge_club: {
    title: 'Challenge Competitor Clubs',
    message:
      'Compete head-to-head against other clubs using our per-member Balancing Equalizer.',
    highlights: [
      'Start custom distance, time, or workout clashes',
      'Track live team leaderboards in real time',
      'Fair per-member scoring for any club size',
    ],
    icon: 'trophy',
  },
  club_community: {
    title: 'Post in Club Community',
    message:
      'Sign up for a free ClubFit account to share updates and cheer on your clubmates.',
    highlights: [
      'Share workout recaps and meetup updates',
      'Stay synced with your club schedule',
      'Connect directly with club admins & peers',
    ],
    icon: 'chatbubbles',
  },
  member_social: {
    title: 'Connect with Club Members',
    message:
      'Create an account to follow other athletes and chat directly with club members.',
    highlights: [
      'Follow teammates to see their latest workouts',
      'Message members to coordinate group sessions',
      'Build your personal athlete profile',
    ],
    icon: 'chatbubble-ellipses',
  },
  save_workout: {
    title: 'Save Your Workout Session',
    message:
      'You can try the live tracker as a guest, but an account is needed to save sessions and build streaks.',
    highlights: [
      'Save GPS routes, duration, and calories burned',
      'Automatically sync progress to Activity analytics',
      'Count every workout toward club challenges',
    ],
    icon: 'bookmark',
  },
  activity_analytics: {
    title: 'Unlock Activity & Analytics',
    message:
      'Track your 7-day performance trends, daily goal completion, and full workout history.',
    highlights: [
      'Weekly activity charts & daily streaks',
      'Filterable workout history by category',
      'Personal records & calorie summaries',
    ],
    icon: 'stats-chart',
  },
  export_stats: {
    title: 'Export Workout Logs',
    message:
      'Create an account to record your sessions and export your stats in PDF or CSV format.',
    highlights: [
      'Download complete workout summaries',
      'Track long-term fitness milestones',
      'PDPA-protected personal health records',
    ],
    icon: 'share-outline',
  },
  schedule: {
    title: 'Plan Your Workout Schedule',
    message:
      'Registered members can organize weekly training plans and receive smart workout reminders.',
    highlights: [
      'Build custom weekly workout routines',
      'Stay consistent with scheduled reminders',
      'Sync club sessions straight to your calendar',
    ],
    icon: 'calendar',
  },
  edit_profile: {
    title: 'Personalize Your Profile',
    message:
      'Create an account to save your height, weight, BMI, fitness goal, and activity level.',
    highlights: [
      'Automatic BMI & daily calorie target calculation',
      'Tailored workout recommendations',
      'Singapore PDPA-compliant data protection',
    ],
    icon: 'person-circle',
  },
  personal_plan: {
    title: 'Unlock Your Fitness Plan',
    message:
      'Sign up to personalize daily calorie, step, and hydration targets based on your body metrics.',
    highlights: [
      'Custom goals for weight loss, strength, or endurance',
      'Automatic daily progress rings & BMI tracking',
      'Saved securely to your ClubFit account',
    ],
    icon: 'fitness',
  },
  notifications: {
    title: 'Smart Workout Reminders',
    message:
      'Create an account to enable workout reminders, club updates, and challenge alerts.',
    highlights: [
      'Never miss a club meetup or challenge deadline',
      'Custom reminder preferences anytime',
      'Sync across all your devices',
    ],
    icon: 'notifications',
  },
};

export class GuestController {
  // Determine whether the current session is browsing in Guest mode
  isGuest(user?: Account, isGuestFlag?: boolean): boolean {
    if (isGuestFlag === true) {
      return true;
    }
    return !user || !user.accountId;
  }

  // Return tailored copy for the Sign Up / Log In modal when a guest taps a gated action
  getFeaturePrompt(feature: GuestRestrictedFeature): GuestFeaturePrompt {
    return FEATURE_PROMPTS[feature];
  }

  // BCE alias (#52): +SignUpPrompt(string featureName) : SignUpPrompt
  SignUpPrompt(feature: GuestRestrictedFeature): GuestFeaturePrompt {
    return this.getFeaturePrompt(feature);
  }

  // BCE alias (#49): +GuestFeatures() : List<Feature>
  GuestFeatures(): GuestTeaserFeature[] {
    return this.getHomeTeaserFeatures();
  }

  // Features shown on the Guest Home teaser dashboard (mix of try-now and member-only teasers)
  getHomeTeaserFeatures(): GuestTeaserFeature[] {
    return [
      {
        id: 'try_record',
        title: 'Try Live Workout Tracker',
        subtitle: 'Test the stopwatch, GPS map & calorie estimator',
        icon: 'radio-button-on-outline',
        accessible: true,
        badgeText: 'Try Now',
        targetTab: 'Record',
      },
      {
        id: 'browse_clubs',
        title: 'Browse Fitness Clubs',
        subtitle: 'Search clubs, view rules & see club details',
        icon: 'people-outline',
        accessible: true,
        badgeText: 'Browse',
        targetTab: 'Club',
      },
      {
        id: 'club_wars',
        title: 'Club Wars & Challenges',
        subtitle: 'Join clubs and compete with fair Equalizer scoring',
        icon: 'trophy-outline',
        accessible: false,
        badgeText: 'Members Only',
        gatedFeature: 'challenge_club',
      },
      {
        id: 'analytics',
        title: 'Weekly Analytics & History',
        subtitle: 'Save sessions, track streaks & export your logs',
        icon: 'stats-chart-outline',
        accessible: false,
        badgeText: 'Members Only',
        gatedFeature: 'activity_analytics',
      },
      {
        id: 'schedule',
        title: 'Workout Schedule & Reminders',
        subtitle: 'Plan weekly routines and never miss a session',
        icon: 'calendar-outline',
        accessible: false,
        badgeText: 'Members Only',
        gatedFeature: 'schedule',
      },
    ];
  }
}

export const guestController = new GuestController();
