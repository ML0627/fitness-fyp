import { Account } from '../entity/Account';
import { Club as ControllerClub, ClubChallengeMatch, ClubMember } from '../control/ClubController';
import { Profile } from '../entity/Profile';
import { Club } from '../entity/Club';
import { ClubMembership } from '../entity/ClubMembership';

export type MainTabParamList = {
  Home: { user?: Account; isGuest?: boolean; showProfileSetup?: boolean } | undefined;
  Club: { user?: Account; isGuest?: boolean } | undefined;
  Record: { routine?: string; user?: Account; isGuest?: boolean } | undefined;
  Schedule: { user?: Account; isGuest?: boolean } | undefined;
  Activity: { user?: Account; isGuest?: boolean } | undefined;
};

export type AuthStackParamList = {
  Welcome: undefined;
  AuthChoice: undefined;
  Login: undefined;
  SignUp: undefined;
  Home:
    | {
        user?: Account;
        isGuest?: boolean;
        initialTab?: keyof MainTabParamList;
        showProfileSetup?: boolean;
      }
    | undefined;
  AdminDashBoard: { account?: Account } | undefined;
  Profile: { user?: Account; isGuest?: boolean } | undefined;
  UpdateAccount: { user?: Account } | undefined;
  ClubDetail: { club: ControllerClub; mode?: 'details' | 'community'; isGuest?: boolean };
  ClubMembers: { club: ControllerClub; isGuest?: boolean };
  ClubChallengeDetail: { challenge: ClubChallengeMatch; isGuest?: boolean };
  MemberProfile: {
    clubId: string;
    clubName: string;
    member: ClubMember;
    openChat?: boolean;
    isGuest?: boolean;
  };
};

export type AdminStackParamList = {
  AdminDashBoard: { account?: Account } | undefined;
  AdminCreateAccount: undefined;
  AdminCreateProfile: undefined;

  AdminSearchAccount: undefined;
  AdminSearchProfile: undefined;
  AdminSearchClub: undefined;

  AdminViewAccount: { account: Account };
  AdminViewProfile: { profile: Profile };
  AdminViewClub: { club: Club };

  AdminUpdateAccount: { account: Account };
  AdminUpdateProfile: { profile: Profile };

  AdminClubMembers: {
    club: Club;
    clubMembership: ClubMembership;
};

};


