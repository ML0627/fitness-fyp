import { apiRequest } from '../api';
import { Account, AccountJson, accountFromJson } from './Account';

export interface ClubMembershipParams {
  clubId: string;
  accountId: string;
  role: string; // e.g. 'owner', 'admin', 'member'
  joinDate?: Date;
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
  clubId: string;
  accountId: string;
  role: string;
  joinDate: Date;

  constructor(params: ClubMembershipParams) {
    this.clubId = params.clubId;
    this.accountId = params.accountId;
    this.role = params.role;
    this.joinDate = params.joinDate ?? new Date();
  }

  // GET /clubs/<clubId>/members  ->  200 [ClubMemberJson]  (membership JOIN account)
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

  // DELETE /clubs/<clubId>/members/<accountId>  ->  200/204 | 404
  static async deleteClubMembership(clubId: string, accountId: string): Promise<boolean> {
    const { ok } = await apiRequest(
      'DELETE',
      `/clubs/${encodeURIComponent(clubId)}/members/${encodeURIComponent(accountId)}`,
      undefined,
      [404],
    );
    return ok;
  }
}
