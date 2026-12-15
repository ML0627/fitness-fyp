import { Club, sharedClubController } from './ClubController';

export class CreateClubController {
  createClub(_accountId: string, clubName: string, description: string, category: string): Club | null {
    if (!clubName.trim()) return null;
    return sharedClubController.createClub(clubName, category, 'Singapore', '', description);
  }
}
