// # Actor: Shared (System Admin / Registered User / Club Member / Club Admin / Guest)
// Unified Club Entity for Use Cases #9-#12 (System Admin), #28, #31 (Registered User),
// #40-#42 (Club Member), #46 (Club Admin), #51 (Guest)
import { apiRequest } from '../api';

export interface ClubParams {
  // # Shared: System Admin / Registered User / Club Member / Club Admin / Guest
  clubId: string;
  clubName: string;
  clubDescription?: string;
  location?: string;
  clubOwnerId: string; // # Club Admin / Club Owner

  // # System Admin (Club Moderation & Capacity Management)
  clubLogo?: string; // URL of the logo image
  createdDate?: Date;
  maxMember: number;
  isSuspended?: boolean;
  clubRank?: number;
  clubPoints?: number;

  // # Registered User / Club Member / Club Admin / Guest (BCE #28, #31, #40-#42, #46, #51)
  category?: string;
  rules?: string;
  memberCount?: number;
  winLoss?: string;
  allowChallenges?: boolean; // # Club Admin (US #46 External Challenge Opt-In)
}

// JSON shape returned by the Flask API
export interface ClubJson {
  clubId: string;
  clubName: string;
  clubDescription: string;
  clubLogo: string;
  createdDate: string; // ISO timestamp
  location: string;
  maxMember: number;
  isSuspended: boolean;
  clubOwnerId: string;
  winLoss: string;
  clubRank: number;
  clubPoints: number;
  category?: string;
  rules?: string;
  memberCount?: number;
  allowChallenges?: boolean;
}

export class Club {
  // # Shared: System Admin / Registered User / Club Member / Club Admin / Guest
  clubId: string;
  clubName: string;
  clubDescription: string;
  location: string;
  clubOwnerId: string; // # Club Admin / Club Owner

  // # System Admin (Club Moderation & Capacity Management)
  clubLogo: string;
  createdDate: Date;
  maxMember: number;
  isSuspended: boolean;
  clubRank: number;
  clubPoints: number;

  // # Registered User / Club Member / Club Admin / Guest (BCE #28, #31, #40-#42, #46, #51)
  category: string;
  rules: string;
  memberCount: number;
  winLoss: string;
  allowChallenges: boolean;

  constructor(params: ClubParams) {
    this.clubId = params.clubId;
    this.clubName = params.clubName;
    this.clubDescription = params.clubDescription ?? '';
    this.clubLogo = params.clubLogo ?? '';
    this.createdDate = params.createdDate ?? new Date();
    this.location = params.location ?? '';
    this.maxMember = params.maxMember;
    this.isSuspended = params.isSuspended ?? false;
    this.clubOwnerId = params.clubOwnerId;
    this.winLoss = params.winLoss ?? '0-0';
    this.clubRank = params.clubRank ?? 0;
    this.clubPoints = params.clubPoints ?? 0;
    this.category = params.category ?? 'General';
    this.rules = params.rules ?? '';
    this.memberCount = params.memberCount ?? 0;
    this.allowChallenges = params.allowChallenges ?? true;
  }

  // # System Admin / Registered User
  hasCapacity(currentMemberCount: number): boolean {
    return currentMemberCount < this.maxMember;
  }

  // # Club Member / Guest (BCE #40, #51): +getClubRules(string clubId) : string
  getClubRules(): string {
    return this.rules;
  }

  // # Club Admin (BCE #46): +updateChallengeSetting(string clubId, bool enabled) : Club
  updateChallengeSetting(enabled: boolean): Club {
    this.allowChallenges = enabled;
    return this;
  }

  // # System Admin / Registered User — GET /clubs?keywords=... -> 200 [ClubJson]
  static async searchClub(keywords: string): Promise<Club[]> {
    const { data } = await apiRequest<ClubJson[]>(
      'GET',
      `/clubs?keywords=${encodeURIComponent(keywords.trim())}`,
    );
    return (data ?? []).map(clubFromJson);
  }

  // # System Admin / Registered User — GET /clubs/<clubId> -> 200 ClubJson | 404
  static async retrieveClubById(clubId: string): Promise<Club | null> {
    const { ok, data } = await apiRequest<ClubJson>(
      'GET',
      `/clubs/${encodeURIComponent(clubId)}`,
      undefined,
      [404],
    );
    return ok && data ? clubFromJson(data) : null;
  }

  // # System Admin — POST /clubs/<clubId>/suspend -> 200 | 404
  static async suspendClub(clubId: string): Promise<boolean> {
    const { ok } = await apiRequest(
      'POST',
      `/clubs/${encodeURIComponent(clubId)}/suspend`,
      undefined,
      [404],
    );
    return ok;
  }

  // # System Admin — POST /clubs/<clubId>/activate -> 200 | 404
  static async activateClub(clubId: string): Promise<boolean> {
    const { ok } = await apiRequest(
      'POST',
      `/clubs/${encodeURIComponent(clubId)}/activate`,
      undefined,
      [404],
    );
    return ok;
  }
}

export function clubFromJson(json: ClubJson): Club {
  return new Club({ ...json, createdDate: new Date(json.createdDate) });
}
