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
  private clubs: Club[] = [];

  private clubChallenges: ClubChallengeMatch[] = [];

  private challenges: ClubChallenge[] = [];

  private leaderboard: LeaderboardMember[] = [];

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
