// # Actor: Registered User / Club Member / Club Admin / Guest
// Controller for Use Cases #28 Browse Clubs, #33 View Rankings, #38 Member Profile,
// #43 Create Competition, #44 Accept/Decline Invite, #45 Withdraw Invite,
// #46 External Challenge Opt-In, #47 Remove & Kick Suspicious Members, #51 Guest Browse Clubs
import type { VerificationTier, WorkoutRecordEntry } from './RecordController';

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
  openToChallenges?: boolean;
  tag: string;
  members: ClubMember[];
  posts?: ClubPost[];
}

export type CompetitionType = 'internal' | '1v1' | 'multi_club';

export type VerificationMode = 'standard' | 'strict';

export type ChallengeStatus =
  | 'pending'
  | 'active'
  | 'declined'
  | 'withdrawn'
  | 'expired'
  | 'completed';

export type ClubInviteStatus = 'accepted' | 'pending' | 'declined' | 'expired';

export interface CompetitionClubEntry {
  clubId: string;
  clubName: string;
  category: string;
  location: string;
  membersCountSnapshot: number;
  inviteStatus: ClubInviteStatus;
  declineReason?: string;
  rawValue: number;
  rawScore: string;
  equalizedScore: string;
  progressPercent: number;
  isHost?: boolean;
}

export interface ChallengeEligibility {
  canInvite: boolean;
  reason?: string;
}

export interface CreateCompetitionInput {
  hostClubId: string;
  competitionType: CompetitionType;
  opponentClubIds: string[];
  title: string;
  metric: string;
  target: string;
  durationDays?: number;
  verificationMode?: VerificationMode;
}

export interface CreateCompetitionResult {
  ok: boolean;
  challenge?: ClubChallengeMatch;
  error?: string;
}

export interface ChallengeParticipant {
  rank: number;
  name: string;
  clubName: string;
  numericScore: number;
  score: string;
  avatarText: string;
  lastVerificationTier?: VerificationTier;
  flagged?: boolean;
  isCurrentUser?: boolean;
}

export interface WorkoutCompetitionCreditResult {
  creditedTitles: string[];
  skippedStrictTitles: string[];
  skippedDistanceTitles: string[];
}

export interface ClubChallengeMatch {
  id: string;
  title: string;
  competitionType: CompetitionType;
  verificationMode: VerificationMode;
  status: ChallengeStatus;
  metric: string;
  target: string;
  durationDays: number;
  minClubsRequired: number;
  maxClubs: number;
  hostClubId: string;
  hostClubName: string;
  participants: CompetitionClubEntry[];
  createdAt: string;
  expiresAt?: string;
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

export const MAX_MULTI_CLUB_PARTICIPANTS = 6;
export const MAX_ACTIVE_INTER_CLUB_CHALLENGES = 3;
const DECLINE_COOLDOWN_MS = 48 * 60 * 60 * 1000; // 48 hours
const INVITE_EXPIRY_MS = 48 * 60 * 60 * 1000; // 48 hours

export class ClubController {
  private clubs: Club[] = [];

  private clubChallenges: ClubChallengeMatch[] = [];

  private challenges: ClubChallenge[] = [];

  private leaderboard: LeaderboardMember[] = [];

  // Cooldown timestamps keyed by `${hostClubId}::${opponentClubId}` after a declined invite
  private declineCooldowns: Record<string, number> = {};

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
      openToChallenges: true,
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
    this.expireStaleInvites();
    return [...this.clubChallenges];
  }

  getClubChallengeById(challengeId: string): ClubChallengeMatch | undefined {
    this.expireStaleInvites();
    return this.clubChallenges.find((c) => c.id === challengeId);
  }

  // # Club Admin (US #46, #47)
  isUserClubAdmin(club?: Club): boolean {
    if (!club || !club.isJoined) {
      return false;
    }
    return club.members.some((m) => m.name.includes('You') && m.role === 'Admin');
  }

  // BCE alias (#46, #47): +isClubAdmin(Club club) : bool
  isClubAdmin(club?: Club): boolean {
    return this.isUserClubAdmin(club);
  }

  // # Club Admin
  getAdminClubs(): Club[] {
    return this.clubs.filter((club) => this.isUserClubAdmin(club));
  }

  // # Club Admin (US #46 Manage External Challenge Opt-In Setting)
  toggleOpenToChallenges(clubId: string): Club | undefined {
    let updated: Club | undefined;
    this.clubs = this.clubs.map((c) => {
      if (c.id !== clubId) return c;
      updated = {
        ...c,
        openToChallenges: c.openToChallenges === false ? true : false,
      };
      return updated;
    });
    return updated;
  }

  // BCE alias (#46): +changeChallengeSetting(string clubId) : Club
  changeChallengeSetting(clubId: string): Club | undefined {
    return this.toggleOpenToChallenges(clubId);
  }

  // # Club Admin (US #47 Remove and Kick Suspicious Members)
  // Removes a non-Admin member from the club and deducts their points from active club competitions.
  kickMember(clubId: string, memberId: string): boolean {
    const club = this.getClubById(clubId);
    if (!club || !this.isUserClubAdmin(club)) {
      return false;
    }

    const target = club.members.find((m) => m.id === memberId);
    if (!target || target.role === 'Admin' || target.name.includes('You')) {
      return false;
    }

    this.clubs = this.clubs.map((c) => {
      if (c.id !== clubId) return c;
      const remaining = c.members.filter((m) => m.id !== memberId);
      return {
        ...c,
        members: remaining,
        membersCount: Math.max(remaining.length, c.membersCount - 1),
      };
    });

    // Deduct the kicked member's points from active competitions so club standings remain fair
    this.clubChallenges = this.clubChallenges.map((ch) => {
      if (ch.status !== 'active') return ch;
      const unit = this.getMetricUnit(ch.metric);
      const targetPerMember = this.parseTargetPerMember(ch.target, unit);
      let deductedAmount = 0;

      const nextLeaderboard = ch.leaderboard
        .filter((entry) => {
          if (entry.name === target.name && entry.clubName === club.name) {
            deductedAmount += entry.numericScore;
            return false;
          }
          return true;
        })
        .sort((a, b) => b.numericScore - a.numericScore)
        .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

      if (deductedAmount <= 0 && nextLeaderboard.length === ch.leaderboard.length) {
        return ch;
      }

      const nextParticipants = ch.participants.map((p) => {
        if (p.clubId !== clubId || deductedAmount <= 0) return p;
        const nextRaw = Math.max(0, Number((p.rawValue - deductedAmount).toFixed(2)));
        const equalized = nextRaw / Math.max(1, p.membersCountSnapshot);
        const progress = Math.min(
          100,
          Math.max(5, Math.round((equalized / targetPerMember) * 100)),
        );
        return {
          ...p,
          rawValue: nextRaw,
          rawScore: this.formatScoreValue(nextRaw, unit),
          equalizedScore: this.formatEqualizedValue(equalized, unit),
          progressPercent: progress,
        };
      });

      return this.syncLegacyScoreFields({
        ...ch,
        participants: nextParticipants,
        leaderboard: nextLeaderboard,
      });
    });

    return true;
  }

  // # Club Member (US #38 View Other Club Member's Profile)
  getMemberProfile(clubId: string, memberId: string): ClubMember | undefined {
    const club = this.getClubById(clubId);
    return club?.members.find((m) => m.id === memberId);
  }

  // BCE alias (#33): +getCompetition(string competitionId) : Competition
  getCompetition(competitionId: string): ClubChallengeMatch | undefined {
    return this.getClubChallengeById(competitionId);
  }

  // BCE alias (#43): +searchRivalClubs(string hostId, string keyword) : List<Club>
  searchRivalClubs(hostClubId: string, query = '', categoryFilter = 'All') {
    return this.searchChallengeableClubs(hostClubId, query, categoryFilter);
  }

  // BCE alias (#44): +acceptInvite(string competitionId, string clubId) : Competition
  acceptInvite(competitionId: string, clubId: string): ClubChallengeMatch | undefined {
    return this.acceptClubInvite(competitionId, clubId);
  }

  // BCE alias (#44): +declineInvite(string competitionId, string clubId, string reason) : Competition
  declineInvite(
    competitionId: string,
    clubId: string,
    reason: string,
  ): ClubChallengeMatch | undefined {
    return this.declineClubInvite(competitionId, clubId, reason);
  }

  // BCE alias (#45): +withdrawInvite(string competitionId) : Competition
  withdrawInvite(competitionId: string): ClubChallengeMatch | undefined {
    return this.withdrawCompetition(competitionId);
  }

  private getCooldownKey(hostClubId: string, opponentClubId: string): string {
    return `${hostClubId}::${opponentClubId}`;
  }

  private getRemainingCooldownHours(hostClubId: string, opponentClubId: string): number {
    const expiresAt = this.declineCooldowns[this.getCooldownKey(hostClubId, opponentClubId)];
    if (!expiresAt) return 0;
    const diff = expiresAt - Date.now();
    if (diff <= 0) {
      delete this.declineCooldowns[this.getCooldownKey(hostClubId, opponentClubId)];
      return 0;
    }
    return Math.ceil(diff / (60 * 60 * 1000));
  }

  private expireStaleInvites(): void {
    const now = Date.now();
    this.clubChallenges = this.clubChallenges.map((ch) => {
      if (ch.status !== 'pending' || !ch.expiresAt) return ch;
      if (new Date(ch.expiresAt).getTime() > now) return ch;

      const updatedParticipants = ch.participants.map((p) =>
        p.inviteStatus === 'pending' ? { ...p, inviteStatus: 'expired' as ClubInviteStatus } : p,
      );
      const acceptedCount = updatedParticipants.filter((p) => p.inviteStatus === 'accepted').length;
      if (acceptedCount >= ch.minClubsRequired) {
        return {
          ...ch,
          status: 'active',
          participants: updatedParticipants,
          endsIn: `${ch.durationDays} days left`,
        };
      }
      return {
        ...ch,
        status: 'expired',
        participants: updatedParticipants,
        endsIn: 'Invite expired',
      };
    });
  }

  private getActiveInterClubCount(clubId: string): number {
    this.expireStaleInvites();
    return this.clubChallenges.filter(
      (ch) =>
        ch.competitionType !== 'internal' &&
        (ch.status === 'active' || ch.status === 'pending') &&
        ch.participants.some(
          (p) =>
            p.clubId === clubId &&
            (p.inviteStatus === 'accepted' || p.inviteStatus === 'pending'),
        ),
    ).length;
  }

  getChallengeEligibility(hostClubId: string, targetClubId: string): ChallengeEligibility {
    this.expireStaleInvites();
    const hostClub = this.getClubById(hostClubId);
    const targetClub = this.getClubById(targetClubId);

    if (!hostClub || !targetClub) {
      return { canInvite: false, reason: 'Club not found' };
    }
    if (!this.isUserClubAdmin(hostClub)) {
      return { canInvite: false, reason: 'Only club admins can send challenges' };
    }
    if (hostClub.id === targetClub.id) {
      return { canInvite: false, reason: 'Cannot challenge your own club' };
    }
    if (targetClub.openToChallenges === false) {
      return { canInvite: false, reason: 'Not accepting challenges' };
    }
    if (this.hasActiveChallenge(hostClub.name, targetClub.name)) {
      return { canInvite: false, reason: 'Active or pending challenge exists' };
    }
    const cooldownHrs = this.getRemainingCooldownHours(hostClub.id, targetClub.id);
    if (cooldownHrs > 0) {
      return { canInvite: false, reason: `Declined recently (${cooldownHrs}h cooldown)` };
    }
    if (this.getActiveInterClubCount(hostClub.id) >= MAX_ACTIVE_INTER_CLUB_CHALLENGES) {
      return {
        canInvite: false,
        reason: `Max ${MAX_ACTIVE_INTER_CLUB_CHALLENGES} active inter-club challenges reached`,
      };
    }

    return { canInvite: true };
  }

  // Search opponent clubs for the Challenge modal (supports keyword + sport category filter)
  searchChallengeableClubs(
    hostClubId: string,
    query = '',
    category = 'All',
  ): { club: Club; eligibility: ChallengeEligibility }[] {
    const keyword = query.trim().toLowerCase();
    const normalizedCat = category.trim().toLowerCase();

    return this.clubs
      .filter((club) => club.id !== hostClubId)
      .filter((club) => {
        if (normalizedCat && normalizedCat !== 'all') {
          if (club.category.trim().toLowerCase() !== normalizedCat) {
            return false;
          }
        }
        if (!keyword) return true;
        return (
          club.name.toLowerCase().includes(keyword) ||
          club.category.toLowerCase().includes(keyword) ||
          club.location.toLowerCase().includes(keyword)
        );
      })
      .map((club) => ({
        club,
        eligibility: this.getChallengeEligibility(hostClubId, club.id),
      }))
      .sort((a, b) => Number(b.eligibility.canInvite) - Number(a.eligibility.canInvite));
  }

  private getMetricUnit(metric: string): string {
    if (metric.includes('Effort') || metric.includes('MET')) return 'pts';
    if (metric.includes('Minutes')) return 'min';
    if (metric.includes('Workouts')) return 'sessions';
    return 'km';
  }

  private parseTargetPerMember(target: string, unit: string): number {
    const match = target.match(/(\d+(\.\d+)?)/);
    if (match) {
      const parsed = parseFloat(match[1]);
      if (!isNaN(parsed) && parsed > 0) return parsed;
    }
    if (unit === 'pts') return 150;
    if (unit === 'min') return 30;
    if (unit === 'sessions') return 2;
    return 1;
  }

  private formatScoreValue(val: number, unit: string): string {
    if (unit === 'pts') return `${Math.round(val)} pts`;
    if (unit === 'min') return `${Math.round(val)} min`;
    if (unit === 'sessions') return `${val % 1 === 0 ? val : val.toFixed(1)} sessions`;
    return `${val.toFixed(2)} km`;
  }

  private formatEqualizedValue(val: number, unit: string): string {
    if (unit === 'pts') return `${Math.round(val)} pts/member`;
    if (unit === 'min') return `${val.toFixed(1)} min/member`;
    if (unit === 'sessions') return `${val.toFixed(2)} sessions/member`;
    return `${val.toFixed(2)} km/member`;
  }

  private buildInitialLeaderboard(clubs: Club[], unit = 'pts'): ChallengeParticipant[] {
    const entries: ChallengeParticipant[] = [];
    for (const club of clubs) {
      for (const member of club.members.slice(0, 3)) {
        entries.push({
          rank: entries.length + 1,
          name: member.name,
          clubName: club.name,
          numericScore: 0,
          score: this.formatScoreValue(0, unit),
          avatarText: member.avatarText,
          isCurrentUser: member.name.includes('You'),
        });
      }
    }
    return entries;
  }

  private syncLegacyScoreFields(ch: ClubChallengeMatch): ClubChallengeMatch {
    const host = ch.participants[0];
    const opp = ch.participants[1];
    return {
      ...ch,
      challengerRawScore: host?.rawScore ?? ch.challengerRawScore,
      challengerScore: host?.equalizedScore ?? ch.challengerScore,
      challengerProgress: host?.progressPercent ?? ch.challengerProgress,
      opponentRawScore: opp?.rawScore ?? ch.opponentRawScore,
      opponentScore: opp?.equalizedScore ?? ch.opponentScore,
      opponentProgress: opp?.progressPercent ?? ch.opponentProgress,
    };
  }

  createCompetition(input: CreateCompetitionInput): CreateCompetitionResult {
    this.expireStaleInvites();
    const hostClub = this.getClubById(input.hostClubId);
    if (!hostClub) {
      return { ok: false, error: 'Host club not found.' };
    }
    if (!this.isUserClubAdmin(hostClub)) {
      return { ok: false, error: 'Only a club owner/admin can create a competition.' };
    }

    const durationDays = Math.max(1, input.durationDays ?? 7);
    const verificationMode: VerificationMode = input.verificationMode ?? 'standard';
    const unit = this.getMetricUnit(input.metric);
    const defaultTargetStr =
      unit === 'pts'
        ? '150 pts / member'
        : unit === 'min'
        ? '30 min / member'
        : unit === 'sessions'
        ? '2 sessions / member'
        : '1.00 km / member';
    const trimmedTarget = input.target.trim() || defaultTargetStr;
    const nowIso = new Date().toISOString();

    if (input.competitionType === 'internal') {
      const hostEntry: CompetitionClubEntry = {
        clubId: hostClub.id,
        clubName: hostClub.name,
        category: hostClub.category,
        location: hostClub.location,
        membersCountSnapshot: hostClub.membersCount,
        inviteStatus: 'accepted',
        rawValue: 0,
        rawScore: this.formatScoreValue(0, unit),
        equalizedScore: this.formatEqualizedValue(0, unit),
        progressPercent: 5,
        isHost: true,
      };

      const internalChallenge: ClubChallengeMatch = {
        id: `cm_${Date.now()}`,
        title: input.title.trim() || `${hostClub.name} Internal Challenge`,
        competitionType: 'internal',
        verificationMode,
        status: 'active',
        metric: input.metric,
        target: trimmedTarget,
        durationDays,
        minClubsRequired: 1,
        maxClubs: 1,
        hostClubId: hostClub.id,
        hostClubName: hostClub.name,
        participants: [hostEntry],
        createdAt: nowIso,
        challengerClubName: hostClub.name,
        opponentClubName: 'Internal Club Event',
        challengerMembersCount: hostClub.membersCount,
        opponentMembersCount: hostClub.membersCount,
        challengerRawScore: hostEntry.rawScore,
        opponentRawScore: hostEntry.rawScore,
        challengerScore: hostEntry.equalizedScore,
        opponentScore: hostEntry.equalizedScore,
        challengerProgress: 5,
        opponentProgress: 5,
        endsIn: `${durationDays} days left`,
        leaderboard: this.buildInitialLeaderboard([hostClub], unit),
      };

      this.clubChallenges = [internalChallenge, ...this.clubChallenges];
      return { ok: true, challenge: internalChallenge };
    }

    // Inter-club validation (1v1 or multi_club)
    const uniqueOpponentIds = Array.from(new Set(input.opponentClubIds)).filter(
      (id) => id && id !== hostClub.id,
    );

    if (input.competitionType === '1v1' && uniqueOpponentIds.length !== 1) {
      return { ok: false, error: 'Please select 1 opponent club for a 1v1 Club Clash.' };
    }

    if (input.competitionType === 'multi_club') {
      if (uniqueOpponentIds.length < 2) {
        return {
          ok: false,
          error: 'Select at least 2 opponent clubs (3–6 clubs total) for a Multi-Club Cup.',
        };
      }
      if (uniqueOpponentIds.length + 1 > MAX_MULTI_CLUB_PARTICIPANTS) {
        return {
          ok: false,
          error: `A Multi-Club Cup can include at most ${MAX_MULTI_CLUB_PARTICIPANTS} clubs.`,
        };
      }
    }

    const opponentClubs: Club[] = [];
    for (const oppId of uniqueOpponentIds) {
      const eligibility = this.getChallengeEligibility(hostClub.id, oppId);
      if (!eligibility.canInvite) {
        const opp = this.getClubById(oppId);
        return {
          ok: false,
          error: `${opp?.name ?? 'Opponent club'}: ${eligibility.reason ?? 'Cannot be invited.'}`,
        };
      }
      const oppClub = this.getClubById(oppId);
      if (oppClub) {
        opponentClubs.push(oppClub);
      }
    }

    const hostEntry: CompetitionClubEntry = {
      clubId: hostClub.id,
      clubName: hostClub.name,
      category: hostClub.category,
      location: hostClub.location,
      membersCountSnapshot: hostClub.membersCount,
      inviteStatus: 'accepted',
      rawValue: 0,
      rawScore: this.formatScoreValue(0, unit),
      equalizedScore: this.formatEqualizedValue(0, unit),
      progressPercent: 5,
      isHost: true,
    };

    const opponentEntries: CompetitionClubEntry[] = opponentClubs.map((opp) => ({
      clubId: opp.id,
      clubName: opp.name,
      category: opp.category,
      location: opp.location,
      membersCountSnapshot: opp.membersCount,
      inviteStatus: 'pending',
      rawValue: 0,
      rawScore: this.formatScoreValue(0, unit),
      equalizedScore: this.formatEqualizedValue(0, unit),
      progressPercent: 5,
      isHost: false,
    }));

    const firstOpponent = opponentClubs[0];
    const defaultTitle =
      input.competitionType === '1v1'
        ? `${hostClub.name} vs ${firstOpponent.name}`
        : `${hostClub.name} ${opponentClubs.length + 1}-Club Cup`;

    const expiresAt = new Date(Date.now() + INVITE_EXPIRY_MS).toISOString();

    const newChallenge: ClubChallengeMatch = {
      id: `cm_${Date.now()}`,
      title: input.title.trim() || defaultTitle,
      competitionType: input.competitionType,
      verificationMode,
      status: 'pending',
      metric: input.metric,
      target: trimmedTarget,
      durationDays,
      minClubsRequired: 2,
      maxClubs: input.competitionType === '1v1' ? 2 : MAX_MULTI_CLUB_PARTICIPANTS,
      hostClubId: hostClub.id,
      hostClubName: hostClub.name,
      participants: [hostEntry, ...opponentEntries],
      createdAt: nowIso,
      expiresAt,
      challengerClubName: hostClub.name,
      opponentClubName:
        input.competitionType === '1v1'
          ? firstOpponent.name
          : `${opponentClubs.length} invited clubs`,
      challengerMembersCount: hostClub.membersCount,
      opponentMembersCount: firstOpponent.membersCount,
      challengerRawScore: hostEntry.rawScore,
      opponentRawScore: opponentEntries[0].rawScore,
      challengerScore: hostEntry.equalizedScore,
      opponentScore: opponentEntries[0].equalizedScore,
      challengerProgress: 5,
      opponentProgress: 5,
      endsIn: 'Awaiting response (48h)',
      leaderboard: this.buildInitialLeaderboard([hostClub], unit),
    };

    this.clubChallenges = [newChallenge, ...this.clubChallenges];
    return { ok: true, challenge: newChallenge };
  }

  // Automatically credit a newly recorded workout to all eligible ACTIVE competitions
  recordWorkoutForActiveChallenges(
    record: WorkoutRecordEntry,
    userName = 'You (Athlete)',
  ): WorkoutCompetitionCreditResult {
    this.expireStaleInvites();
    const joinedClubIds = new Set(
      this.clubs.filter((c) => c.isJoined).map((c) => c.id),
    );
    const creditedTitles: string[] = [];
    const skippedStrictTitles: string[] = [];
    const skippedDistanceTitles: string[] = [];

    if (joinedClubIds.size === 0) {
      return { creditedTitles, skippedStrictTitles, skippedDistanceTitles };
    }

    // If the user included a community check-in note, post it to their primary joined club feed
    if (record.checkInNote) {
      const primaryClub = this.clubs.find((c) => c.isJoined);
      if (primaryClub) {
        this.addClubPost(
          primaryClub.id,
          userName,
          `Check-in (${record.type}, ${record.durationMinutes} min · ${record.effortPoints} pts): ${record.checkInNote}`,
        );
      }
    }

    this.clubChallenges = this.clubChallenges.map((ch) => {
      if (ch.status !== 'active') return ch;

      // Pick ONE accepted club the user represents in this competition (prevents double-scoring when in both clubs)
      const representingEntry = ch.participants.find(
        (p) => p.inviteStatus === 'accepted' && joinedClubIds.has(p.clubId),
      );
      if (!representingEntry) return ch;

      // Anti-cheat: Strict mode excludes Manual entries from competitive leaderboards
      if (ch.verificationMode === 'strict' && record.verificationTier === 'manual') {
        skippedStrictTitles.push(ch.title);
        return ch;
      }

      const unit = this.getMetricUnit(ch.metric);
      let delta = 0;

      if (unit === 'pts') {
        // Cross-sport Effort Points (daily-capped at 1,000 pts/day)
        delta = record.competitivePointsAwarded;
      } else if (unit === 'min') {
        // Active Minutes (daily-capped at 120 mins/day)
        delta = record.competitiveMinutesAwarded;
      } else if (unit === 'sessions') {
        delta = record.competitiveMinutesAwarded > 0 ? 1 : 0;
      } else {
        // Distance (km): only Sensor-Verified GPS or structured Swimming laps count
        const isVerifiedDistance =
          (record.verificationTier === 'sensor_verified' ||
            record.typeId === 'swimming') &&
          record.distanceKm > 0;
        if (!isVerifiedDistance) {
          skippedDistanceTitles.push(ch.title);
          return ch;
        }
        delta = record.distanceKm;
      }

      if (delta <= 0) {
        return ch;
      }

      const targetPerMember = this.parseTargetPerMember(ch.target, unit);
      const updatedParticipants = ch.participants.map((p) => {
        if (p.clubId !== representingEntry.clubId) return p;
        const nextRaw = Number((p.rawValue + delta).toFixed(2));
        const equalized = nextRaw / Math.max(1, p.membersCountSnapshot);
        const progress = Math.min(
          100,
          Math.max(5, Math.round((equalized / targetPerMember) * 100)),
        );
        return {
          ...p,
          rawValue: nextRaw,
          rawScore: this.formatScoreValue(nextRaw, unit),
          equalizedScore: this.formatEqualizedValue(equalized, unit),
          progressPercent: progress,
        };
      });

      // Update or add the user's leaderboard entry for their represented club
      let foundUserRow = false;
      const updatedLeaderboard = ch.leaderboard.map((entry) => {
        if (entry.isCurrentUser && entry.clubName === representingEntry.clubName) {
          foundUserRow = true;
          const nextNum = Number((entry.numericScore + delta).toFixed(2));
          return {
            ...entry,
            numericScore: nextNum,
            score: this.formatScoreValue(nextNum, unit),
            lastVerificationTier: record.verificationTier,
            flagged: false,
          };
        }
        return entry;
      });

      if (!foundUserRow) {
        updatedLeaderboard.push({
          rank: updatedLeaderboard.length + 1,
          name: userName,
          clubName: representingEntry.clubName,
          numericScore: delta,
          score: this.formatScoreValue(delta, unit),
          avatarText: userName.slice(0, 2).toUpperCase(),
          lastVerificationTier: record.verificationTier,
          isCurrentUser: true,
        });
      }

      const rankedLeaderboard = updatedLeaderboard
        .sort((a, b) => b.numericScore - a.numericScore)
        .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

      creditedTitles.push(ch.title);
      return this.syncLegacyScoreFields({
        ...ch,
        participants: updatedParticipants,
        leaderboard: rankedLeaderboard,
      });
    });

    return { creditedTitles, skippedStrictTitles, skippedDistanceTitles };
  }

  // Admin/peer accountability: flag and remove a suspicious outlier entry from a competition leaderboard
  flagLeaderboardEntry(
    challengeId: string,
    participantName: string,
    clubName: string,
  ): ClubChallengeMatch | undefined {
    let updatedChallenge: ClubChallengeMatch | undefined;

    this.clubChallenges = this.clubChallenges.map((ch) => {
      if (ch.id !== challengeId) return ch;
      const unit = this.getMetricUnit(ch.metric);
      const targetPerMember = this.parseTargetPerMember(ch.target, unit);
      let deductedAmount = 0;

      const nextLeaderboard = ch.leaderboard
        .map((entry) => {
          if (entry.name === participantName && entry.clubName === clubName && !entry.flagged) {
            deductedAmount = entry.numericScore;
            return {
              ...entry,
              numericScore: 0,
              score: 'Flagged (0)',
              flagged: true,
            };
          }
          return entry;
        })
        .sort((a, b) => b.numericScore - a.numericScore)
        .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

      const nextParticipants = ch.participants.map((p) => {
        if (p.clubName !== clubName || deductedAmount <= 0) return p;
        const nextRaw = Math.max(0, Number((p.rawValue - deductedAmount).toFixed(2)));
        const equalized = nextRaw / Math.max(1, p.membersCountSnapshot);
        const progress = Math.min(
          100,
          Math.max(5, Math.round((equalized / targetPerMember) * 100)),
        );
        return {
          ...p,
          rawValue: nextRaw,
          rawScore: this.formatScoreValue(nextRaw, unit),
          equalizedScore: this.formatEqualizedValue(equalized, unit),
          progressPercent: progress,
        };
      });

      updatedChallenge = this.syncLegacyScoreFields({
        ...ch,
        participants: nextParticipants,
        leaderboard: nextLeaderboard,
      });
      return updatedChallenge;
    });

    return updatedChallenge;
  }

  acceptClubInvite(challengeId: string, clubId: string): ClubChallengeMatch | undefined {
    this.expireStaleInvites();
    let updatedChallenge: ClubChallengeMatch | undefined;

    this.clubChallenges = this.clubChallenges.map((ch) => {
      if (ch.id !== challengeId) return ch;
      if (ch.status !== 'pending' && ch.status !== 'active') return ch;

      const liveClub = this.getClubById(clubId);
      const updatedParticipants = ch.participants.map((p) => {
        if (p.clubId !== clubId || p.inviteStatus !== 'pending') return p;
        return {
          ...p,
          inviteStatus: 'accepted' as ClubInviteStatus,
          membersCountSnapshot: liveClub ? liveClub.membersCount : p.membersCountSnapshot,
        };
      });

      const acceptedClubs = updatedParticipants
        .filter((p) => p.inviteStatus === 'accepted')
        .map((p) => this.getClubById(p.clubId))
        .filter((c): c is Club => Boolean(c));

      const acceptedCount = updatedParticipants.filter((p) => p.inviteStatus === 'accepted').length;
      const becomesActive = acceptedCount >= ch.minClubsRequired;
      const unit = this.getMetricUnit(ch.metric);

      updatedChallenge = {
        ...ch,
        participants: updatedParticipants,
        status: becomesActive ? 'active' : ch.status,
        endsIn: becomesActive ? `${ch.durationDays} days left` : ch.endsIn,
        leaderboard: this.buildInitialLeaderboard(acceptedClubs, unit),
      };
      return updatedChallenge;
    });

    return updatedChallenge;
  }

  declineClubInvite(
    challengeId: string,
    clubId: string,
    reason?: string,
  ): ClubChallengeMatch | undefined {
    this.expireStaleInvites();
    let updatedChallenge: ClubChallengeMatch | undefined;

    this.clubChallenges = this.clubChallenges.map((ch) => {
      if (ch.id !== challengeId) return ch;
      if (ch.status !== 'pending' && ch.status !== 'active') return ch;

      const targetEntry = ch.participants.find((p) => p.clubId === clubId);
      if (!targetEntry || targetEntry.inviteStatus !== 'pending') {
        return ch;
      }

      // Apply 48h anti-spam cooldown so the host cannot immediately re-invite the same club
      this.declineCooldowns[this.getCooldownKey(ch.hostClubId, clubId)] =
        Date.now() + DECLINE_COOLDOWN_MS;

      const updatedParticipants = ch.participants.map((p) =>
        p.clubId === clubId
          ? {
              ...p,
              inviteStatus: 'declined' as ClubInviteStatus,
              declineReason: reason?.trim() || 'Declined by club admin',
            }
          : p,
      );

      const acceptedCount = updatedParticipants.filter((p) => p.inviteStatus === 'accepted').length;
      const pendingCount = updatedParticipants.filter((p) => p.inviteStatus === 'pending').length;

      let nextStatus: ChallengeStatus = ch.status;
      let nextEndsIn = ch.endsIn;

      if (ch.competitionType === '1v1') {
        nextStatus = 'declined';
        nextEndsIn = 'Declined';
      } else if (acceptedCount < ch.minClubsRequired && pendingCount === 0) {
        // Multi-club cup only cancels if fewer than minClubsRequired accepted and nobody else is pending
        nextStatus = 'declined';
        nextEndsIn = 'Declined (fewer than 2 clubs)';
      }

      updatedChallenge = {
        ...ch,
        participants: updatedParticipants,
        status: nextStatus,
        endsIn: nextEndsIn,
      };
      return updatedChallenge;
    });

    return updatedChallenge;
  }

  withdrawCompetition(challengeId: string): ClubChallengeMatch | undefined {
    let updatedChallenge: ClubChallengeMatch | undefined;
    this.clubChallenges = this.clubChallenges.map((ch) => {
      if (ch.id !== challengeId || ch.status !== 'pending') return ch;
      updatedChallenge = {
        ...ch,
        status: 'withdrawn',
        endsIn: 'Withdrawn by host',
      };
      return updatedChallenge;
    });
    return updatedChallenge;
  }

  // Backward-compatible wrapper for creating a 1v1 challenge directly
  createClubChallenge(
    challengerClubName: string,
    opponentClubName: string,
    challengerMembersCount: number,
    opponentMembersCount: number,
    title: string,
    metric: string,
    target: string,
  ): ClubChallengeMatch {
    const hostClub = this.clubs.find(
      (c) => c.name.trim().toLowerCase() === challengerClubName.trim().toLowerCase(),
    );
    const opponentClub = this.clubs.find(
      (c) => c.name.trim().toLowerCase() === opponentClubName.trim().toLowerCase(),
    );

    if (hostClub && opponentClub) {
      const created = this.createCompetition({
        hostClubId: hostClub.id,
        competitionType: '1v1',
        opponentClubIds: [opponentClub.id],
        title,
        metric,
        target,
        durationDays: 7,
      });
      if (created.ok && created.challenge) {
        return created.challenge;
      }
    }

    const unit = this.getMetricUnit(metric);
    const nowIso = new Date().toISOString();
    const fallbackChallenge: ClubChallengeMatch = {
      id: `cm_${Date.now()}`,
      title: title.trim() || `${challengerClubName} vs ${opponentClubName}`,
      competitionType: '1v1',
      verificationMode: 'standard',
      status: 'pending',
      metric,
      target: target.trim() || `0.50 ${unit} / member`,
      durationDays: 7,
      minClubsRequired: 2,
      maxClubs: 2,
      hostClubId: hostClub?.id ?? 'host_club',
      hostClubName: challengerClubName,
      participants: [
        {
          clubId: hostClub?.id ?? 'host_club',
          clubName: challengerClubName,
          category: hostClub?.category ?? 'Fitness',
          location: hostClub?.location ?? 'Singapore',
          membersCountSnapshot: challengerMembersCount,
          inviteStatus: 'accepted',
          rawValue: 0,
          rawScore: this.formatScoreValue(0, unit),
          equalizedScore: this.formatEqualizedValue(0, unit),
          progressPercent: 5,
          isHost: true,
        },
        {
          clubId: opponentClub?.id ?? 'opponent_club',
          clubName: opponentClubName,
          category: opponentClub?.category ?? 'Fitness',
          location: opponentClub?.location ?? 'Singapore',
          membersCountSnapshot: opponentMembersCount,
          inviteStatus: 'pending',
          rawValue: 0,
          rawScore: this.formatScoreValue(0, unit),
          equalizedScore: this.formatEqualizedValue(0, unit),
          progressPercent: 5,
          isHost: false,
        },
      ],
      createdAt: nowIso,
      expiresAt: new Date(Date.now() + INVITE_EXPIRY_MS).toISOString(),
      challengerClubName,
      opponentClubName,
      challengerMembersCount,
      opponentMembersCount,
      challengerRawScore: this.formatScoreValue(0, unit),
      opponentRawScore: this.formatScoreValue(0, unit),
      challengerScore: this.formatEqualizedValue(0, unit),
      opponentScore: this.formatEqualizedValue(0, unit),
      challengerProgress: 5,
      opponentProgress: 5,
      endsIn: 'Awaiting response (48h)',
      leaderboard: hostClub ? this.buildInitialLeaderboard([hostClub], unit) : [],
    };
    this.clubChallenges = [fallbackChallenge, ...this.clubChallenges];
    return fallbackChallenge;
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

  // Check if two clubs already have an active or pending challenge between them
  hasActiveChallenge(clubAName: string, clubBName: string): boolean {
    this.expireStaleInvites();
    const a = clubAName.trim().toLowerCase();
    const b = clubBName.trim().toLowerCase();

    for (let i = 0; i < this.clubChallenges.length; i++) {
      const challenge = this.clubChallenges[i];
      if (challenge.status !== 'active' && challenge.status !== 'pending') {
        continue;
      }
      if (challenge.competitionType === 'internal') {
        continue;
      }
      const activeNames = challenge.participants
        .filter((p) => p.inviteStatus === 'accepted' || p.inviteStatus === 'pending')
        .map((p) => p.clubName.trim().toLowerCase());
      if (activeNames.includes(a) && activeNames.includes(b)) {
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
