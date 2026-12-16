// Controller for Use Case #42: View Competitor Club Profile & Challenge Club
// Called by: ClubDetailScreen.tsx
// Links to: sharedClubController (ClubController.ts)
import { sharedClubController } from './ClubController';

export class ViewCompetitorClubController {
  // Get both the competitor club and the user's own club for comparison
  viewCompetitorClub(clubId: string, myClubId: string) {
    return sharedClubController.viewCompetitorClub(clubId, myClubId);
  }

  // Start a new head-to-head challenge against a competitor club
  challengeClub(myClubId: string, targetClubId: string): boolean {
    const myClub = sharedClubController.getClubById(myClubId);
    const targetClub = sharedClubController.getClubById(targetClubId);

    // Stop if either club is missing or both are the same club
    if (!myClub || !targetClub || myClub.id === targetClub.id) {
      return false;
    }

    // Stop if there is already an active challenge between these two clubs
    if (sharedClubController.hasActiveChallenge(myClub.name, targetClub.name)) {
      return false;
    }

    sharedClubController.createClubChallenge(
      myClub.name,
      targetClub.name,
      myClub.membersCount,
      targetClub.membersCount,
      `${myClub.name} vs ${targetClub.name}`,
      'Total Distance (km)',
      '0.50 km / member',
    );
    return true;
  }
}
