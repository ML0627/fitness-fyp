// Use case: Club & Community
// BCE Pattern - Controller
export interface Club {
  id: string;
  name: string;
  category: string;
  membersCount: number;
  description: string;
  isJoined: boolean;
  tag: string;
}

export interface ClubChallenge {
  id: string;
  title: string;
  participantsCount: number;
  daysLeft: number;
  progressPercent: number;
  rewardBadge: string;
}

export interface LeaderboardMember {
  rank: number;
  name: string;
  score: string;
  avatarText: string;
  isCurrentUser?: boolean;
}

export class ClubController {
  private clubs: Club[] = [
    {
      id: 'c1',
      name: 'UOW Fitness Community',
      category: 'Campus & Gym',
      membersCount: 348,
      description: 'Official student & faculty fitness club for group workouts and gym buddies.',
      isJoined: true,
      tag: 'Official',
    },
    {
      id: 'c2',
      name: 'Early Birds Running Club',
      category: 'Running & Cardio',
      membersCount: 192,
      description: 'Morning 5km–10km runs every Tuesday and Thursday at 6:30 AM.',
      isJoined: false,
      tag: 'Cardio',
    },
    {
      id: 'c3',
      name: 'Powerlifters & Strength Guild',
      category: 'Strength Training',
      membersCount: 145,
      description: 'Focused on compound lifts: squat, bench, deadlift form & progressive overload.',
      isJoined: false,
      tag: 'Strength',
    },
    {
      id: 'c4',
      name: 'Mindful Yoga & Mobility',
      category: 'Recovery & Flexibility',
      membersCount: 88,
      description: 'Weekly stretching, injury prevention, core strength, and breathwork.',
      isJoined: false,
      tag: 'Wellness',
    },
  ];

  private challenges: ClubChallenge[] = [
    {
      id: 'ch1',
      title: '50km Monthly Distance Challenge',
      participantsCount: 420,
      daysLeft: 8,
      progressPercent: 74,
      rewardBadge: 'Gold Runner',
    },
    {
      id: 'ch2',
      title: '7-Day Core & Mobility Streak',
      participantsCount: 185,
      daysLeft: 3,
      progressPercent: 85,
      rewardBadge: 'Core Master',
    },
  ];

  private leaderboard: LeaderboardMember[] = [
    { rank: 1, name: 'Sarah Tan', score: '12,450 pts', avatarText: 'ST' },
    { rank: 2, name: 'Marcus Lim', score: '10,820 pts', avatarText: 'ML' },
    { rank: 3, name: 'You (Athlete)', score: '8,420 pts', avatarText: 'ME', isCurrentUser: true },
    { rank: 4, name: 'David Chen', score: '7,910 pts', avatarText: 'DC' },
    { rank: 5, name: 'Elena Gomez', score: '6,340 pts', avatarText: 'EG' },
  ];

  getClubs(): Club[] {
    return [...this.clubs];
  }

  toggleJoinClub(clubId: string): Club[] {
    this.clubs = this.clubs.map((c) =>
      c.id === clubId ? { ...c, isJoined: !c.isJoined, membersCount: c.isJoined ? c.membersCount - 1 : c.membersCount + 1 } : c,
    );
    return [...this.clubs];
  }

  getChallenges(): ClubChallenge[] {
    return [...this.challenges];
  }

  getLeaderboard(): LeaderboardMember[] {
    return [...this.leaderboard];
  }
}
