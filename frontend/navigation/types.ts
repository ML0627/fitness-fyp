import { Club, ClubChallengeMatch, ClubMember } from '../control/ClubController';
import { User } from '../entity/User';

export type MainTabParamList = {
  Home: { user?: User } | undefined;
  Club: undefined;
  Record: { routine?: string } | undefined;
  Schedule: undefined;
  Activity: undefined;
};

export type AuthStackParamList = {
  Welcome: undefined;
  AuthChoice: undefined;
  Login: undefined;
  SignUp: undefined;
  Home: { user?: User } | undefined;
  Profile: { user?: User } | undefined;
  ClubDetail: { club: Club };
  ClubMembers: { club: Club };
  ClubChallengeDetail: { challenge: ClubChallengeMatch };
  MemberProfile: {
    clubId: string;
    clubName: string;
    member: ClubMember;
    openChat?: boolean;
  };
};
