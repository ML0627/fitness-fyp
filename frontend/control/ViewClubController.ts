// # Actor: System Admin (View Fitness Club)
// Controller for the View Club use case.
// Receives a clubId from the boundary and asks the Club entity for the club.

import { Club } from '../entity/Club';

export class ViewClubController {
  // Corresponds to ViewClubController.retrieveClubById(string clubId) : Club
  async retrieveClubById(clubId: string): Promise<Club | null> {
    return Club.retrieveClubById(clubId);
  }
}
