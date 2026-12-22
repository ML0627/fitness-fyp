// # Actor: Registered User / Club Member (US #30 Leave a Fitness Club)
// Controller for Use Case #30: Leave Fitness Club
// Called by: ClubScreen.tsx, ClubDetailScreen.tsx
// Links to: sharedClubController (ClubController.ts)
import { sharedClubController } from './ClubController';

export class LeaveClubController {
  leaveClub(_accountId: string, clubId: string): boolean {
    const club = sharedClubController.getClubById(clubId);

    // Stop if the club does not exist or the user is not a member
    if (!club) {
      return false;
    }
    if (!club.isJoined) {
      return false;
    }

    sharedClubController.toggleJoinClub(clubId);
    return true;
  }
}
