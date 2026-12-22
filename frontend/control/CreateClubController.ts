// # Actor: Registered User / Club Owner (US #31 Create Own Fitness Club)
// Controller for Use Case #31: Create Fitness Club
// Called by: ClubScreen.tsx (Create Club modal)
// Links to: sharedClubController (ClubController.ts)
import { Club, sharedClubController } from './ClubController';

export class CreateClubController {
  createClub(
    _accountId: string,
    clubName: string,
    description: string,
    category: string,
    location = 'Singapore',
    schedule = '',
    rules?: string,
  ): Club | null {
    const cleanName = clubName.trim();

    // Name must be at least 3 characters
    if (!cleanName || cleanName.length < 3) {
      return null;
    }

    // Reject duplicate club names
    if (sharedClubController.hasClubName(cleanName)) {
      return null;
    }

    // Save the new club into the shared club list
    return sharedClubController.createClub(
      cleanName,
      category,
      location,
      schedule,
      description,
      rules,
    );
  }
}
