// # Actor: System Admin (Activate Suspended Club)
// Controller for the Activate Suspended Club use case.
// Receives a clubId from ClubViewPage and asks the Club entity to activate it.

import { Club } from '../entity/Club';

export class ActivateSuspendedClubController {
  // Corresponds to ActivateSuspendedClubController.activateClub(string clubId) : bool
  async activateClub(clubId: string): Promise<boolean> {
    return Club.activateClub(clubId);
  }
}
