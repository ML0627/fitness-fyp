// # Actor: Club Member / Club Admin (US #42 View Competitor Club Profile)
// Controller for Use Case #42: View Competitor Club Profile & Challenge Club
// Called by: ClubDetailScreen.tsx
// Links to: sharedClubController (ClubController.ts)
import {
  CreateCompetitionInput,
  CreateCompetitionResult,
  sharedClubController,
} from './ClubController';

export class ViewCompetitorClubController {
  // Get both the competitor club and the user's own club for comparison
  viewCompetitorClub(clubId: string, myClubId: string) {
    return sharedClubController.viewCompetitorClub(clubId, myClubId);
  }

  // Send a challenge invite (only allowed for club admins, respects cooldown & open-to-challenges)
  challengeClub(
    myClubId: string,
    targetClubId: string,
    options?: Partial<Pick<CreateCompetitionInput, 'title' | 'metric' | 'target' | 'durationDays'>>,
  ): CreateCompetitionResult {
    const myClub = sharedClubController.getClubById(myClubId);
    const targetClub = sharedClubController.getClubById(targetClubId);

    if (!myClub || !targetClub || myClub.id === targetClub.id) {
      return { ok: false, error: 'Selected club is invalid.' };
    }

    return sharedClubController.createCompetition({
      hostClubId: myClub.id,
      competitionType: '1v1',
      opponentClubIds: [targetClub.id],
      title: options?.title ?? `${myClub.name} vs ${targetClub.name}`,
      metric: options?.metric ?? 'Total Distance (km)',
      target: options?.target ?? '0.50 km / member',
      durationDays: options?.durationDays ?? 7,
    });
  }
}
