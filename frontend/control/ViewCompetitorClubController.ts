import { sharedClubController } from './ClubController';

export class ViewCompetitorClubController {
  viewCompetitorClub(clubId: string, myClubId: string) {
    return sharedClubController.viewCompetitorClub(clubId, myClubId);
  }

  challengeClub(myClubId: string, targetClubId: string): boolean {
    const myClub = sharedClubController.getClubById(myClubId);
    const targetClub = sharedClubController.getClubById(targetClubId);
    if (!myClub || !targetClub) return false;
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
