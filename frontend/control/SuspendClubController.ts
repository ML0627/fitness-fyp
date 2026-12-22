// # Actor: System Admin (Suspend Fitness Club)
// Controller for the Suspend Club use case.
// Receives a clubId from ClubViewPage and asks the Club entity to suspend it.

import { Club } from '../entity/Club';

export class SuspendClubController {
  // Corresponds to SuspendClubController.suspendClub(string clubId) : bool
  async suspendClub(clubId: string): Promise<boolean> {
    return Club.suspendClub(clubId);
  }
}
