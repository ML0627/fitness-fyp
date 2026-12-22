// # Actor: Registered User (US #29 Join a Fitness Club)
// Controller for Use Case #29: Join Fitness Club
// Called by: ClubScreen.tsx, ClubDetailScreen.tsx
// Links to: sharedClubController (ClubController.ts)
import { sharedClubController } from './ClubController';

export class JoinClubController {
  joinClub(_accountId: string, clubId: string): boolean {
    const club = sharedClubController.getClubById(clubId);

    // Stop if the club does not exist or the user already joined it
    if (!club) {
      return false;
    }
    if (club.isJoined) {
      return false;
    }

    sharedClubController.toggleJoinClub(clubId);
    return true;
  }
}
