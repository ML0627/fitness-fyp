import { sharedClubController } from './ClubController';

export class ViewClubRulesController {
  viewClubRules(clubId: string): string {
    return sharedClubController.viewClubRules(clubId);
  }
}
