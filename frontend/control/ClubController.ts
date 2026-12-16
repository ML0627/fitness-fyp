export interface MemberActivity {
  id: string;
  title: string;
  date: string;
  duration: string;
  metric: string;
}

export interface ClubMember {
  id: string;
  name: string;
  role: 'Admin' | 'Member';
  avatarText: string;
  weeklyRuns: string;
  bio: string;
  location: string;
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
  recentActivities: MemberActivity[];
}

export interface ClubPost {
  id: string;
  author: string;
  avatarText: string;
  text: string;
  timeAgo: string;
}

export interface Message {
  messageId: string;
  senderId: string;
  receiverId: string;
  content: string;
  sentAt: string;
}

export interface Club {
  id: string;
  name: string;
  category: string;
  location: string;
  schedule: string;
  membersCount: number;
  description: string;
  rules?: string;
  isJoined: boolean;
  tag: string;
  members: ClubMember[];
  posts?: ClubPost[];
}

export interface ChallengeParticipant {
  rank: number;
  name: string;
  clubName: string;
  score: string;
  avatarText: string;
  isCurrentUser?: boolean;
}

export interface ClubChallengeMatch {
  id: string;
  title: string;
  metric: string;
  target: string;
  challengerClubName: string;
  opponentClubName: string;
  challengerMembersCount: number;
  opponentMembersCount: number;
  challengerRawScore: string;
  opponentRawScore: string;
  challengerScore: string;
  opponentScore: string;
  challengerProgress: number;
  opponentProgress: number;
  endsIn: string;
  leaderboard: ChallengeParticipant[];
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
      location: 'Main Campus Gym',
      schedule: 'Mon, Wed, Fri · 6:00 PM',
      membersCount: 348,
      description: 'Official student & faculty fitness club for group workouts and gym buddies.',
      rules: '1. Be respectful and supportive to all members.\n2. Re-rack weights and wipe down gym equipment after use.\n3. RSVP at least 2 hours before group sessions.\n4. Log honest workout metrics for Club Wars.',
      isJoined: true,
      tag: 'Official',
      members: [
        {
          id: 'm1',
          name: 'Sarah Tan',
          role: 'Admin',
          avatarText: 'ST',
          weeklyRuns: '4 sessions',
          bio: 'Hybrid athlete & club captain. Always down for morning 5Ks.',
          location: 'Sengkang, SG',
          followersCount: 142,
          followingCount: 98,
          isFollowing: false,
          recentActivities: [
            { id: 'a1', title: 'Morning 5K Tempo Run', date: 'Today · 7:00 AM', duration: '26 min', metric: '5.1 km' },
            { id: 'a2', title: 'Upper Body Strength', date: 'Yesterday · 6:30 PM', duration: '45 min', metric: '320 kcal' },
          ],
        },
        {
          id: 'm2',
          name: 'Marcus Lim',
          role: 'Admin',
          avatarText: 'ML',
          weeklyRuns: '5 sessions',
          bio: 'Strength coach & weekend trail runner.',
          location: 'Bishan, SG',
          followersCount: 118,
          followingCount: 84,
          isFollowing: true,
          recentActivities: [
            { id: 'a3', title: 'Track Intervals (8x400m)', date: 'Today · 6:45 AM', duration: '38 min', metric: '6.4 km' },
            { id: 'a4', title: 'Compound Lift Session', date: '2d ago', duration: '55 min', metric: '410 kcal' },
          ],
        },
        {
          id: 'm3',
          name: 'David Chen',
          role: 'Member',
          avatarText: 'DC',
          weeklyRuns: '3 sessions',
          bio: 'Training for my first half marathon.',
          location: 'Ang Mo Kio, SG',
          followersCount: 64,
          followingCount: 71,
          isFollowing: false,
          recentActivities: [
            { id: 'a5', title: 'Easy Recovery Jog', date: 'Yesterday', duration: '32 min', metric: '4.5 km' },
          ],
        },
        {
          id: 'm4',
          name: 'Elena Gomez',
          role: 'Member',
          avatarText: 'EG',
          weeklyRuns: '3 sessions',
          bio: 'Mobility, yoga, and steady-state cardio.',
          location: 'Toa Payoh, SG',
          followersCount: 89,
          followingCount: 92,
          isFollowing: false,
          recentActivities: [
            { id: 'a6', title: 'Mobility & Core Flow', date: 'Today · 8:00 AM', duration: '30 min', metric: '180 kcal' },
          ],
        },
      ],
    },
    {
      id: 'c2',
      name: 'Early Birds Running Club',
      category: 'Running & Cardio',
      location: 'Bishan Park, SG',
      schedule: 'Tue, Thu · 6:30 AM',
      membersCount: 192,
      description: 'Morning 5km–10km runs every Tuesday and Thursday at 6:30 AM.',
      rules: '1. Arrive 10 minutes early for warm-up at Bishan Park.\n2. Keep to the left on shared park connectors.\n3. Wear reflective gear or light colours for early morning runs.',
      isJoined: false,
      tag: 'Cardio',
      members: [
        {
          id: 'm5',
          name: 'Ryan Koh',
          role: 'Admin',
          avatarText: 'RK',
          weeklyRuns: '6 sessions',
          bio: '6:30 AM pacer at Bishan Park.',
          location: 'Bishan, SG',
          followersCount: 210,
          followingCount: 115,
          isFollowing: false,
          recentActivities: [
            { id: 'a7', title: '10K Sunrise Run', date: 'Today · 6:30 AM', duration: '49 min', metric: '10.1 km' },
          ],
        },
        {
          id: 'm6',
          name: 'Cheryl Ng',
          role: 'Member',
          avatarText: 'CN',
          weeklyRuns: '4 sessions',
          bio: 'Chasing a sub-25 5K.',
          location: 'Hougang, SG',
          followersCount: 76,
          followingCount: 68,
          isFollowing: false,
          recentActivities: [
            { id: 'a8', title: '5K Threshold Run', date: 'Yesterday', duration: '25 min', metric: '5.0 km' },
          ],
        },
        {
          id: 'm7',
          name: 'Jason Yeo',
          role: 'Member',
          avatarText: 'JY',
          weeklyRuns: '3 sessions',
          bio: 'Weekend social runner.',
          location: 'Serangoon, SG',
          followersCount: 41,
          followingCount: 53,
          isFollowing: false,
          recentActivities: [
            { id: 'a9', title: 'Park Loop 4K', date: '2d ago', duration: '24 min', metric: '4.0 km' },
          ],
        },
      ],
    },
    {
      id: 'c3',
      name: 'Powerlifters & Strength Guild',
      category: 'Strength Training',
      location: 'West Barbell Studio',
      schedule: 'Tue, Thu, Sat · 7:00 PM',
      membersCount: 145,
      description: 'Focused on compound lifts: squat, bench, deadlift form & progressive overload.',
      rules: '1. Always use safety pins or a spotter on heavy sets.\n2. Chalk must be cleaned off bars and benches.\n3. No ego lifting — prioritize safe technique.',
      isJoined: false,
      tag: 'Strength',
      members: [
        {
          id: 'm8',
          name: 'Daniel Ho',
          role: 'Admin',
          avatarText: 'DH',
          weeklyRuns: '5 sessions',
          bio: 'Powerlifting & SBD technique.',
          location: 'Jurong, SG',
          followersCount: 134,
          followingCount: 60,
          isFollowing: false,
          recentActivities: [
            { id: 'a10', title: 'Squat & Deadlift Day', date: 'Yesterday', duration: '70 min', metric: '480 kcal' },
          ],
        },
        {
          id: 'm9',
          name: 'Priya Nair',
          role: 'Member',
          avatarText: 'PN',
          weeklyRuns: '4 sessions',
          bio: 'Building strength and conditioning.',
          location: 'Clementi, SG',
          followersCount: 52,
          followingCount: 49,
          isFollowing: false,
          recentActivities: [
            { id: 'a11', title: 'Bench & Accessories', date: '2d ago', duration: '50 min', metric: '310 kcal' },
          ],
        },
      ],
    },
    {
      id: 'c4',
      name: 'Mindful Yoga & Mobility',
      category: 'Recovery & Flexibility',
      location: 'Studio B, Wellness Hub',
      schedule: 'Sun · 9:00 AM',
      membersCount: 88,
      description: 'Weekly stretching, injury prevention, core strength, and breathwork.',
      rules: '1. Bring your own yoga mat and towel.\n2. Keep phones on silent during sessions.\n3. Inform the instructor of any injuries beforehand.',
      isJoined: false,
      tag: 'Wellness',
      members: [
        {
          id: 'm10',
          name: 'Mei Lin',
          role: 'Admin',
          avatarText: 'ML',
          weeklyRuns: '3 sessions',
          bio: 'Mobility & breathwork instructor.',
          location: 'Bugis, SG',
          followersCount: 95,
          followingCount: 77,
          isFollowing: false,
          recentActivities: [
            { id: 'a12', title: 'Morning Vinyasa Flow', date: 'Today · 8:30 AM', duration: '40 min', metric: '190 kcal' },
          ],
        },
        {
          id: 'm11',
          name: 'Hannah Lee',
          role: 'Member',
          avatarText: 'HL',
          weeklyRuns: '2 sessions',
          bio: 'Active recovery & stretching.',
          location: 'Tanjong Pagar, SG',
          followersCount: 38,
          followingCount: 44,
          isFollowing: false,
          recentActivities: [
            { id: 'a13', title: 'Hip & Back Mobility', date: '3d ago', duration: '25 min', metric: '110 kcal' },
          ],
        },
      ],
    },
  ];

  private clubChallenges: ClubChallengeMatch[] = [
    {
      id: 'cm1',
      title: 'Northeast 50K Club Clash',
      metric: 'Total Distance (km)',
      target: '0.50 km / member',
      challengerClubName: 'UOW Fitness Community',
      opponentClubName: 'Early Birds Running Club',
      challengerMembersCount: 348,
      opponentMembersCount: 192,
      challengerRawScore: '146.2 km',
      opponentRawScore: '73.0 km',
      challengerScore: '0.42 km/member',
      opponentScore: '0.38 km/member',
      challengerProgress: 84,
      opponentProgress: 76,
      endsIn: '3 days left',
      leaderboard: [
        { rank: 1, name: 'Sarah Tan', clubName: 'UOW Fitness Community', score: '14.2 km', avatarText: 'ST' },
        { rank: 2, name: 'Ryan Koh', clubName: 'Early Birds Running Club', score: '12.8 km', avatarText: 'RK' },
        { rank: 3, name: 'Marcus Lim', clubName: 'UOW Fitness Community', score: '11.5 km', avatarText: 'ML' },
        { rank: 4, name: 'You (Athlete)', clubName: 'UOW Fitness Community', score: '8.7 km', avatarText: 'ME', isCurrentUser: true },
        { rank: 5, name: 'Cheryl Ng', clubName: 'Early Birds Running Club', score: '7.9 km', avatarText: 'CN' },
      ],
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

  // Check if another club already uses the same name (used by CreateClubController)
  hasClubName(name: string): boolean {
    const cleanName = name.trim().toLowerCase();
    for (let i = 0; i < this.clubs.length; i++) {
      if (this.clubs[i].name.trim().toLowerCase() === cleanName) {
        return true;
      }
    }
    return false;
  }

  createClub(
    name: string,
    category: string,
    location: string,
    schedule: string,
    description: string,
    rules?: string,
  ): Club {
    const newClub: Club = {
      id: `club_${Date.now()}`,
      name: name.trim(),
      category: category.trim() || 'Running',
      location: location.trim() || 'Singapore',
      schedule: schedule.trim() || 'Weekly',
      membersCount: 1,
      description: description.trim() || 'Community fitness club.',
      rules: rules?.trim() || undefined,
      isJoined: true,
      tag: category.trim() || 'Fitness',
      members: [
        {
          id: `m_${Date.now()}`,
          name: 'You (Admin)',
          role: 'Admin',
          avatarText: 'ME',
          weeklyRuns: '0 km',
          bio: 'Club founder',
          location: location.trim() || 'Singapore',
          followersCount: 0,
          followingCount: 0,
          isFollowing: false,
          recentActivities: [],
        },
      ],
    };
    this.clubs = [newClub, ...this.clubs];
    return newClub;
  }

  getClubById(clubId: string): Club | undefined {
    return this.clubs.find((c) => c.id === clubId);
  }

  toggleJoinClub(clubId: string): Club[] {
    this.clubs = this.clubs.map((c) =>
      c.id === clubId
        ? {
            ...c,
            isJoined: !c.isJoined,
            membersCount: c.isJoined ? c.membersCount - 1 : c.membersCount + 1,
          }
        : c,
    );
    return [...this.clubs];
  }

  toggleFollowMember(clubId: string, memberId: string): ClubMember | undefined {
    let updatedMember: ClubMember | undefined;
    this.clubs = this.clubs.map((c) => {
      if (c.id !== clubId) return c;
      return {
        ...c,
        members: c.members.map((m) => {
          if (m.id !== memberId) return m;
          updatedMember = {
            ...m,
            isFollowing: !m.isFollowing,
            followersCount: m.isFollowing ? m.followersCount - 1 : m.followersCount + 1,
          };
          return updatedMember;
        }),
      };
    });
    return updatedMember;
  }

  getChallenges(): ClubChallenge[] {
    return [...this.challenges];
  }

  getClubChallenges(): ClubChallengeMatch[] {
    return [...this.clubChallenges];
  }

  createClubChallenge(
    challengerClubName: string,
    opponentClubName: string,
    challengerMembersCount: number,
    opponentMembersCount: number,
    title: string,
    metric: string,
    target: string,
  ): ClubChallengeMatch {
    const unit = metric.includes('Minutes')
      ? 'min'
      : metric.includes('Workouts')
      ? 'sessions'
      : 'km';
    const newChallenge: ClubChallengeMatch = {
      id: `cm_${Date.now()}`,
      title: title.trim() || `${challengerClubName} vs ${opponentClubName}`,
      metric,
      target: target.trim() || `0.50 ${unit} / member`,
      challengerClubName,
      opponentClubName,
      challengerMembersCount,
      opponentMembersCount,
      challengerRawScore: `0 ${unit}`,
      opponentRawScore: `0 ${unit}`,
      challengerScore: `0.00 ${unit}/member`,
      opponentScore: `0.00 ${unit}/member`,
      challengerProgress: 5,
      opponentProgress: 5,
      endsIn: '7 days left',
      leaderboard: [
        { rank: 1, name: 'You (Athlete)', clubName: challengerClubName, score: '0', avatarText: 'ME', isCurrentUser: true },
        { rank: 2, name: 'Sarah Tan', clubName: challengerClubName, score: '0', avatarText: 'ST' },
        { rank: 3, name: 'Ryan Koh', clubName: opponentClubName, score: '0', avatarText: 'RK' },
      ],
    };
    this.clubChallenges = [newChallenge, ...this.clubChallenges];
    return newChallenge;
  }

  getLeaderboard(): LeaderboardMember[] {
    return [...this.leaderboard];
  }

  getClubPosts(clubId: string): ClubPost[] {
    const club = this.clubs.find((c) => c.id === clubId);
    return club?.posts ? [...club.posts] : [];
  }

  // Get the rules for one club (used by ViewClubRulesController)
  viewClubRules(clubId: string): string {
    const club = this.getClubById(clubId);
    if (club && club.rules && club.rules.trim() !== '') {
      return club.rules.trim();
    }
    return 'No rules defined yet';
  }

  // Search clubs that the user has NOT joined yet (used by SearchCompetitorClubsController)
  searchCompetitorClubs(query: string): Club[] {
    const keyword = query.trim().toLowerCase();
    const results: Club[] = [];

    for (let i = 0; i < this.clubs.length; i++) {
      const club = this.clubs[i];
      if (club.isJoined) {
        continue;
      }

      if (keyword === '') {
        results.push(club);
        continue;
      }

      const matchName = club.name.toLowerCase().includes(keyword);
      const matchCategory = club.category.toLowerCase().includes(keyword);
      const matchLocation = club.location.toLowerCase().includes(keyword);

      let matchMember = false;
      for (let j = 0; j < club.members.length; j++) {
        if (club.members[j].name.toLowerCase().includes(keyword)) {
          matchMember = true;
          break;
        }
      }

      if (matchName || matchCategory || matchLocation || matchMember) {
        results.push(club);
      }
    }

    return results;
  }

  // Check if two clubs already have an active challenge (used by ViewCompetitorClubController)
  hasActiveChallenge(clubAName: string, clubBName: string): boolean {
    const a = clubAName.trim().toLowerCase();
    const b = clubBName.trim().toLowerCase();

    for (let i = 0; i < this.clubChallenges.length; i++) {
      const challenge = this.clubChallenges[i];
      const c1 = challenge.challengerClubName.trim().toLowerCase();
      const c2 = challenge.opponentClubName.trim().toLowerCase();
      if ((c1 === a && c2 === b) || (c1 === b && c2 === a)) {
        return true;
      }
    }
    return false;
  }

  // Return both the competitor club and the user's club (used by ViewCompetitorClubController)
  viewCompetitorClub(clubId: string, myClubId: string): { club: Club | undefined; myClub: Club | undefined } {
    return {
      club: this.getClubById(clubId),
      myClub: this.getClubById(myClubId),
    };
  }

  private messages: Message[] = [];

  // Get saved chat messages with a member (used by ChatClubMemberController)
  getMessages(memberId: string): Message[] {
    const list: Message[] = [];
    for (let i = 0; i < this.messages.length; i++) {
      const msg = this.messages[i];
      if (msg.senderId === memberId || msg.receiverId === memberId) {
        list.push(msg);
      }
    }
    return list;
  }

  // Save a new chat message (used by ChatClubMemberController)
  chatClubMember(senderId: string, receiverId: string, content: string): boolean {
    if (content.trim() === '') {
      return false;
    }
    this.messages.push({
      messageId: 'msg_' + String(Date.now()),
      senderId,
      receiverId,
      content: content.trim(),
      sentAt: new Date().toISOString(),
    });
    return true;
  }

  addClubPost(clubId: string, author: string, text: string): ClubPost[] {
    const post: ClubPost = {
      id: `post_${Date.now()}`,
      author,
      avatarText: author.slice(0, 2).toUpperCase(),
      text: text.trim(),
      timeAgo: 'Just now',
    };
    this.clubs = this.clubs.map((c) =>
      c.id === clubId ? { ...c, posts: [post, ...(c.posts ?? [])] } : c,
    );
    return this.getClubPosts(clubId);
  }
}

export const sharedClubController = new ClubController();
