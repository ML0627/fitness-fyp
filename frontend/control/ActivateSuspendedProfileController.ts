// # Actor: System Admin (Activate Suspended Profile Template)
// Controller for the Activate Suspended Profile use case.

import { Profile } from '../entity/Profile';

export class ActivateSuspendedProfileController {
  // Returns true if the profile was activated
  async activateProfile(profileId: string): Promise<boolean> {
    return Profile.activateProfile(profileId);
  }
}
