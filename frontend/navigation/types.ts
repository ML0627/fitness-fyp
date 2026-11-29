import { User } from '../entity/User';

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
};
