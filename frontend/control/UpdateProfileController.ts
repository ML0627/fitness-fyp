// # Actor: System Admin (Update User Profile Template)
// Controller for the Update Profile use case.
// Receives the edited details from UpdateProfilePage and asks the Profile entity to update.

import { Profile } from '../entity/Profile';

export class UpdateProfileController {
  // Corresponds to UpdateProfileController.updateProfile(...) : Bool
  // NOTE: profileId is added as the first parameter
  // so the entity knows which profile to update.
  // Returns false if the profile is not found or the name is taken by another profile.
  async updateProfile(
    profileId: string,
    profileName: string,
    profileDescription: string,
    running: boolean,
    cycling: boolean,
    walking: boolean,
    swimming: boolean,
    others: boolean,
    createClub: boolean,
    joinClub: boolean,
  ): Promise<boolean> {
    return Profile.updateProfile(
      profileId,
      profileName,
      profileDescription,
      running,
      cycling,
      walking,
      swimming,
      others,
      createClub,
      joinClub,
    );
  }
}
