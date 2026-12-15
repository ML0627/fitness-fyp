import { Club, sharedClubController } from './ClubController';

export class SearchCompetitorClubsController {
  searchCompetitorClubs(query: string): Club[] {
    return sharedClubController.searchCompetitorClubs(query);
  }
}
