// # Actor: System Admin (View User Profile Template)
// Controller for the View Profile use case.
// Receives a profileId from the boundary and asks the Profile entity for the profile.

import { Profile } from '../entity/Profile';

export class ViewProfileController {
  // Corresponds to ViewProfileController.retrieveProfileById(string profileId) : Profile
  // Returns null when no profile has that id.
  async retrieveProfileById(profileId: string): Promise<Profile | null> {
    return Profile.retrieveProfileById(profileId);
  }
}
