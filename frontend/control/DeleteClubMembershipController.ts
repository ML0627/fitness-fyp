// # Actor: System Admin (Delete Club Membership)
// Controller for the Delete Club Membership use case.
// NOTE: not in the supplied diagrams; adjust to match your Remove Member BCE.

import { ClubMembership } from '../entity/ClubMembership';

export class DeleteClubMembershipController {
  // Returns true if the member was removed from the club
  async deleteClubMembership(clubId: string, accountId: string): Promise<boolean> {
    return ClubMembership.deleteClubMembership(clubId, accountId);
  }
}
