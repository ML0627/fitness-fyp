import { Account } from '../entity/Account';
import { User } from '../entity/User';
import { Profile } from '../entity/Profile';
import { Club } from '../entity/Club';
import { ClubMembership } from '../entity/ClubMembership';

export type MainTabParamList = {
  Home: { user?: User } | undefined;
  Club: undefined;
  Record: { routine?: string } | undefined;
  Activity: undefined;
  Profile: { user?: User } | undefined;
};

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  SignUp: undefined;
  Home: { user?: User } | undefined;
  AdminDashBoard: { account?: Account } | undefined;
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
