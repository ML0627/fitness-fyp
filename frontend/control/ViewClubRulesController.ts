// Controller for Use Case #40: View Club Rules
// Called by: ClubDetailScreen.tsx
// Links to: sharedClubController (ClubController.ts)
import { sharedClubController } from './ClubController';

export class ViewClubRulesController {
  // Return the rules text for the selected club
  viewClubRules(clubId: string): string {
    return sharedClubController.viewClubRules(clubId);
  }
}
