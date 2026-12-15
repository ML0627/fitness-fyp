import { sharedClubController } from './ClubController';

export class LeaveClubController {
  leaveClub(_accountId: string, clubId: string): boolean {
    const club = sharedClubController.getClubById(clubId);
    if (!club || !club.isJoined) return false;
    sharedClubController.toggleJoinClub(clubId);
    return true;
  }
}
