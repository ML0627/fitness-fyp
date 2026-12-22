// # Actor: System Admin (View Club Member List)
// Controller for the View Club Member List use case.
// Receives a clubId from the boundary and asks ClubMembership for the member list.

import { ClubMembership, ClubMemberDetails } from '../entity/ClubMembership';

export class ViewMemberListController {
  // Corresponds to ViewMemberListController.getMemberList(string clubId) :
  // list of ClubMembership joins with Account
  async getMemberList(clubId: string): Promise<ClubMemberDetails[]> {
    return ClubMembership.getMemberList(clubId);
  }
}
