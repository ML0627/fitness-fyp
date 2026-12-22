// # Actor: System Admin (Search Fitness Clubs)
// Controller for the Search Club use case.
// Receives keywords from SearchClubPage and asks the Club entity for matches.

import { Club } from '../entity/Club';

export class SearchClubController {
  // Corresponds to SearchClubController.searchClub(string keywords) : list of Club
  async searchClub(keywords: string): Promise<Club[]> {
    return Club.searchClub(keywords);
  }
}
