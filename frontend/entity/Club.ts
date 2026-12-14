import { apiRequest } from '../api';

export interface ClubParams {
  clubId: string;
  clubName: string;
  clubDescription?: string;
  clubLogo?: string; // URL of the logo image
  createdDate?: Date;
  location?: string;
  maxMember: number;
  isSuspended?: boolean;
  clubOwnerId: string;
  winLoss?: string;
  clubRank?: number;
  clubPoints?: number;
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
}

export class Club {
  clubId: string;
  clubName: string;
  clubDescription: string;
  clubLogo: string;
  createdDate: Date;
  location: string;
  maxMember: number;
  isSuspended: boolean;
  clubOwnerId: string;
  winLoss: string;
  clubRank: number;
  clubPoints: number;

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
  }

  hasCapacity(currentMemberCount: number): boolean {
    return currentMemberCount < this.maxMember;
  }

  // GET /clubs?keywords=...  ->  200 [ClubJson]
  static async searchClub(keywords: string): Promise<Club[]> {
    const { data } = await apiRequest<ClubJson[]>(
      'GET',
      `/clubs?keywords=${encodeURIComponent(keywords.trim())}`,
    );
    return (data ?? []).map(clubFromJson);
  }

  // GET /clubs/<clubId>  ->  200 ClubJson | 404
  static async retrieveClubById(clubId: string): Promise<Club | null> {
    const { ok, data } = await apiRequest<ClubJson>(
      'GET',
      `/clubs/${encodeURIComponent(clubId)}`,
      undefined,
      [404],
    );
    return ok && data ? clubFromJson(data) : null;
  }

  // POST /clubs/<clubId>/suspend  ->  200 | 404
  static async suspendClub(clubId: string): Promise<boolean> {
    const { ok } = await apiRequest(
      'POST',
      `/clubs/${encodeURIComponent(clubId)}/suspend`,
      undefined,
      [404],
    );
    return ok;
  }

  // POST /clubs/<clubId>/activate  ->  200 | 404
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
