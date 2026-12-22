// # Actor: System Admin (Search User Profile Templates)
// Controller for the Search Profile use case.
// Receives keywords from SearchProfilePage and asks the Profile entity for matches.

import { Profile } from '../entity/Profile';

export class SearchProfileController {
  // Corresponds to SearchProfileController.searchProfile(string keywords) : list of Profile
  async searchProfile(keywords: string): Promise<Profile[]> {
    return Profile.searchProfile(keywords);
  }
}
