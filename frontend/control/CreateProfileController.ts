// # Actor: System Admin (Create User Profile Template)
// Controller for the Create Profile use case.
// Receives the form values from CreateProfilePage and asks the Profile entity to create.

import { Profile } from '../entity/Profile';

export class CreateProfileController {
  // Corresponds to CreateProfileController.createProfile(...) : Bool
  // Returns false if a profile with the same name already exists.
  async createProfile(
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
    return Profile.createProfile(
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
