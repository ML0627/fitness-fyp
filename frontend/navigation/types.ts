import { Account } from '../entity/Account';
import { Club as ControllerClub, ClubChallengeMatch, ClubMember } from '../control/ClubController';
import { User } from '../entity/User';
import { Profile } from '../entity/Profile';
import { Club } from '../entity/Club';
import { ClubMembership } from '../entity/ClubMembership';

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
  AdminDashBoard: { account?: Account } | undefined;
  Profile: { user?: User } | undefined;
  UpdateAccount: { user?: User } | undefined;
  ClubDetail: { club: ControllerClub; mode?: 'details' | 'community' };
  ClubMembers: { club: ControllerClub };
  ClubChallengeDetail: { challenge: ClubChallengeMatch };
  MemberProfile: {
    clubId: string;
    clubName: string;
    member: ClubMember;
    openChat?: boolean;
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


