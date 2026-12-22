// # Actor: Shared (System Admin / Registered User / Club Member / Club Admin)
// Entity for Use Cases #14-#15 (Admin), #29 Join Club, #30 Leave Club, #37 Contributions, #47 Kick Member
import { apiRequest } from '../api';
import { Account, AccountJson, accountFromJson } from './Account';

export interface ClubMembershipParams {
  // # Shared: System Admin / Registered User / Club Member / Club Admin
  membershipId?: string;
  clubId: string;
  accountId: string;
  role: string; // 'owner' | 'admin' | 'member'
  joinDate?: Date;

  // # Club Member (US #37 View Personal Fitness Contributions)
  totalPoints?: number;
  totalWorkouts?: number;
}

// A ClubMembership joined with the Account it belongs to
export interface ClubMemberDetails {
  membership: ClubMembership;
  account: Account;
}

// One row of the API's joined member list
interface ClubMemberJson {
  clubId: string;
  accountId: string;
  role: string;
  joinDate: string; // ISO timestamp
  account: AccountJson;
}

export class ClubMembership {
  // # Shared: System Admin / Registered User / Club Member / Club Admin
  membershipId: string;
  clubId: string;
  accountId: string;
  role: string;
  joinDate: Date;

  // # Club Member (US #37 Contributions)
  totalPoints: number;
  totalWorkouts: number;

  constructor(params: ClubMembershipParams) {
    this.membershipId = params.membershipId ?? `mem_${params.clubId}_${params.accountId}`;
    this.clubId = params.clubId;
    this.accountId = params.accountId;
    this.role = params.role;
    this.joinDate = params.joinDate ?? new Date();
    this.totalPoints = params.totalPoints ?? 0;
    this.totalWorkouts = params.totalWorkouts ?? 0;
  }

  // ISO string alias matching BCE #29 (-joinedDate : string)
  get joinedDate(): string {
    return this.joinDate.toISOString();
  }

  // # System Admin / Club Admin — GET /clubs/<clubId>/members
  static async getMemberList(clubId: string): Promise<ClubMemberDetails[]> {
    const { data } = await apiRequest<ClubMemberJson[]>(
      'GET',
      `/clubs/${encodeURIComponent(clubId)}/members`,
    );

    return (data ?? []).map((row) => ({
      membership: new ClubMembership({
        clubId: row.clubId,
        accountId: row.accountId,
        role: row.role,
        joinDate: new Date(row.joinDate),
      }),
      account: accountFromJson(row.account),
    }));
  }

  // # System Admin — DELETE /clubs/<clubId>/members/<accountId>
  static async deleteClubMembership(clubId: string, accountId: string): Promise<boolean> {
    const { ok } = await apiRequest(
      'DELETE',
      `/clubs/${encodeURIComponent(clubId)}/members/${encodeURIComponent(accountId)}`,
      undefined,
      [404],
    );
    return ok;
  }

  // # Club Admin (US #47 Kick Member) / # Registered User (US #30 Leave Club)
  static async removeMember(accountId: string, clubId: string): Promise<boolean> {
    return ClubMembership.deleteClubMembership(clubId, accountId);
  }
}
