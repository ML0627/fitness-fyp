// # Actor: Registered User / Club Member / Club Admin
// Entity matching BCE Diagrams #33 (View Club Rankings), #34 (Completed Results),
// #43 (Create Competition), #44 (Respond to Invites), #45 (Withdraw Invite)
import type {
  ChallengeStatus,
  CompetitionClubEntry,
  CompetitionType,
  VerificationMode,
} from '../control/ClubController';

export interface CompetitionParams {
  // # Shared: Registered User / Club Member / Club Admin (US #33, #34, #43-#45)
  competitionId: string;
  hostClubId: string;
  title: string;
  format: CompetitionType;
  metric: string;
  verificationMode: VerificationMode;
  status: ChallengeStatus;

  // # Club Admin (US #44, #45 Invite Lifecycle)
  expiryDate?: string;
  timeLeft?: string;
  declineReason?: string;

  // # Registered User / Club Member / Club Admin (US #33, #34 Rankings & Results)
  participants?: CompetitionClubEntry[];
  clubScores?: string[];
  winnerClubId?: string;
  completedDate?: string;
}

export class Competition {
  // # Shared: Registered User / Club Member / Club Admin
  competitionId: string;
  hostClubId: string;
  title: string;
  format: CompetitionType;
  metric: string;
  verificationMode: VerificationMode;
  status: ChallengeStatus;

  // # Club Admin (Invite Lifecycle)
  expiryDate?: string;
  timeLeft: string;
  declineReason?: string;

  // # Registered User / Club Member / Club Admin (Rankings & Results)
  participants: CompetitionClubEntry[];
  clubScores: string[];
  winnerClubId?: string;
  completedDate?: string;

  constructor(params: CompetitionParams) {
    this.competitionId = params.competitionId;
    this.hostClubId = params.hostClubId;
    this.title = params.title;
    this.format = params.format;
    this.metric = params.metric;
    this.verificationMode = params.verificationMode;
    this.status = params.status;
    this.expiryDate = params.expiryDate;
    this.timeLeft = params.timeLeft ?? '';
    this.declineReason = params.declineReason;
    this.participants = params.participants ?? [];
    this.clubScores = params.clubScores ?? [];
    this.winnerClubId = params.winnerClubId;
    this.completedDate = params.completedDate;
  }
}
