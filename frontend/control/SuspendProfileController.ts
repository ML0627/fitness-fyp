// # Actor: System Admin (Suspend User Profile Template)
// Controller for the Suspend Profile use case.
// Receives a profileId from ProfileViewPage and asks the Profile entity to suspend it.

import { Profile } from '../entity/Profile';

export class SuspendProfileController {
  // Corresponds to SuspendProfileController.suspendProfile(string profileId) : bool
  async suspendProfile(profileId: string): Promise<boolean> {
    return Profile.suspendProfile(profileId);
  }
}
