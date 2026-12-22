// # Actor: Club Member / Club Admin (US #41 Search Competitor Clubs)
// Controller for Use Case #41: Search for Competitor Clubs
// Called by: ClubScreen.tsx (search bar)
// Links to: sharedClubController (ClubController.ts)
import { Club, sharedClubController } from './ClubController';

export class SearchCompetitorClubsController {
  // Search clubs that the user has not joined yet
  searchCompetitorClubs(query: string): Club[] {
    return sharedClubController.searchCompetitorClubs(query);
  }
}
