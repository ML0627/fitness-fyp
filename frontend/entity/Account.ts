// # Actor: Shared (System Admin / Registered User / Club Member / Club Admin / Guest)
// Unified Account Entity for Use Cases #1-#8 (System Admin), #20-#22, #25, #32 (Registered User), #48-#49, #52 (Guest)
import { apiRequest, setAuthToken, toDateOnly, fromDateOnly } from '../api';

// char in the Admin class diagram: M = male, F = female, O = other
export type AccountGender = 'M' | 'F' | 'O';

// Detailed gender values stored in Firestore / ProfileSetupModal
export type Gender = 'male' | 'female' | 'other' | 'prefer_not_to_say';

export type AnyGender = AccountGender | Gender;

export type FitnessGoal =
  | 'weight_loss'
  | 'build_muscle'
  | 'stay_fit'
  | 'improve_endurance'
  | 'increase_strength';

export type ActivityLevel =
  | 'sedentary'
  | 'lightly_active'
  | 'moderately_active'
  | 'very_active';

export function toAccountGender(g?: AnyGender): AccountGender {
  if (g === 'M' || g === 'male') return 'M';
  if (g === 'F' || g === 'female') return 'F';
  return 'O';
}

export function toProfileGender(g?: AnyGender): Gender | undefined {
  if (!g) return undefined;
  if (g === 'M') return 'male';
  if (g === 'F') return 'female';
  if (g === 'O') return 'other';
  return g;
}

// App-level account role:
// - 'admin'  -> triggers System Administrator Dashboard (AdminNavigator)
// - 'member' -> triggers Registered User App (MainTabNavigator)
// Note: Club Member & Club Admin are per-club roles stored on ClubMembership.role / Club.clubOwnerId
//       (a single Registered User can be Club Admin of one club and Club Member of another).
export type AccountRole = 'member' | 'admin';

export interface AccountParams {
  // # Shared: System Admin / Registered User / Club Member / Club Admin
  accountId?: string;
  username?: string;
  email: string;
  role?: AccountRole;
  isSuspended?: boolean;
  isLoggedIn?: boolean;
  createdOn?: Date;

  // # System Admin (User & Profile Management)
  passwordHash?: string;
  emailVerified?: boolean;
  profileId?: string;
  dob?: Date;

  // # Registered User / Club Member / Club Admin (optional for System Admin)
  gender?: AnyGender;
  age?: number;
  height?: number; // in cm
  weight?: number; // in kg
  fitnessGoal?: FitnessGoal;
  activityLevel?: ActivityLevel;
  isProfilePrivate?: boolean;
  pdpaAccepted?: boolean;
  pdpaAcceptedAt?: string;
  authProvider?: 'email' | 'google';
}

// JSON shape returned by the Flask API (never includes the password / hash)
export interface AccountJson {
  accountId: string;
  username: string;
  email: string;
  role?: AccountRole;
  dob: string; // 'YYYY-MM-DD'
  createdOn: string; // ISO timestamp
  isSuspended: boolean;
  emailVerified: boolean;
  profileId: string;
  gender?: AccountGender;
  height?: number;
  weight?: number;
}

// Unified Account entity for System Admin, Registered User, Club Member, Club Admin, and Guest
export class Account {
  // # Shared: System Admin / Registered User / Club Member / Club Admin
  accountId: string;
  username: string;
  email: string;
  role: AccountRole; // 'admin' -> System Admin page | 'member' -> Registered User app
  isSuspended: boolean;
  isLoggedIn: boolean; // false when browsing as Guest
  createdOn: Date;

  // # System Admin (User & Profile Management)
  passwordHash: string;
  emailVerified: boolean;
  profileId: string;
  dob?: Date;

  // # Registered User / Club Member / Club Admin (optional for System Admin)
  gender?: AnyGender;
  private _age?: number;
  height?: number;
  weight?: number;
  fitnessGoal?: FitnessGoal;
  activityLevel?: ActivityLevel;
  isProfilePrivate: boolean;
  pdpaAccepted: boolean;
  pdpaAcceptedAt?: string;
  authProvider: 'email' | 'google';

  constructor(params: AccountParams) {
    this.accountId =
      params.accountId ||
      'usr_' + params.email.toLowerCase().replace(/[^a-z0-9]/g, '');
    this.username = params.username || params.email.split('@')[0];
    this.email = params.email;
    this.role = params.role ?? 'member';
    this.passwordHash = params.passwordHash ?? '';
    this.dob = params.dob;
    this.createdOn = params.createdOn ?? new Date();
    this.isSuspended = params.isSuspended ?? false;
    this.isLoggedIn = params.isLoggedIn ?? false;
    this.isProfilePrivate = params.isProfilePrivate ?? false;
    this.emailVerified = params.emailVerified ?? false;
    this.profileId = params.profileId ?? '';
    this.gender = params.gender;
    this._age = params.age;
    this.height = params.height;
    this.weight = params.weight;
    this.fitnessGoal = params.fitnessGoal;
    this.activityLevel = params.activityLevel;
    this.pdpaAccepted = Boolean(params.pdpaAccepted);
    this.pdpaAcceptedAt = params.pdpaAcceptedAt;
    this.authProvider = params.authProvider ?? 'email';
  }

  // Only accounts with role === 'admin' open the System Administrator Dashboard
  get isSystemAdmin(): boolean {
    return this.role === 'admin';
  }

  // # Guest (BCE #48): -pdpaDate : string
  get pdpaDate(): string | undefined {
    return this.pdpaAcceptedAt;
  }

  // # Guest (BCE #49, #52): +checkLogin() : bool
  checkLogin(): boolean {
    return this.isLoggedIn;
  }

  // # Registered User (BCE #25): +updateFitnessProfile(...) : Account
  updateFitnessProfile(
    height?: number,
    weight?: number,
    fitnessGoal?: FitnessGoal,
    activityLevel?: ActivityLevel,
  ): Account {
    if (height !== undefined) this.height = height;
    if (weight !== undefined) this.weight = weight;
    if (fitnessGoal !== undefined) this.fitnessGoal = fitnessGoal;
    if (activityLevel !== undefined) this.activityLevel = activityLevel;
    return this;
  }

  // ISO date string matching BCE #43 (-createdDate : string)
  get createdDate(): string {
    return this.createdOn.toISOString();
  }

  get age(): number | undefined {
    if (this._age !== undefined) return this._age;
    if (!this.dob) return undefined;
    const today = new Date();
    let age = today.getFullYear() - this.dob.getFullYear();
    const hasHadBirthday =
      today.getMonth() > this.dob.getMonth() ||
      (today.getMonth() === this.dob.getMonth() &&
        today.getDate() >= this.dob.getDate());
    if (!hasHadBirthday) age -= 1;
    return age;
  }

  get bmi(): number | null {
    if (!this.height || !this.weight || this.height <= 0) return null;
    const heightInMeters = this.height / 100;
    const value = this.weight / (heightInMeters * heightInMeters);
    return Math.round(value * 10) / 10;
  }

  // BCE #3: POST /accounts -> 201 created | 409 username/email already exists
  // The plain password goes over HTTPS; Flask hashes it before saving.
  static async registerAccount(
    username: string,
    email: string,
    password: string,
    dob: Date,
    gender: AccountGender,
    height: number,
    weight: number,
    profileId: string,
  ): Promise<boolean> {
    const { ok } = await apiRequest('POST', '/accounts', {
      username,
      email,
      password,
      dob: toDateOnly(dob),
      gender,
      height,
      weight,
      profileId,
    }, [409]);
    return ok;
  }

  // BCE #43: Create a new Account instance (used by Guest Sign Up)
  static createAccount(
    username: string,
    email: string,
    _password: string,
    extra: Partial<Omit<AccountParams, 'username' | 'email'>> = {},
  ): Account {
    return new Account({
      ...extra,
      username,
      email,
      isLoggedIn: true,
    });
  }

  // BCE #1 & #20: POST /auth/login { email, password } -> 200 { token, account: AccountJson } | 401
  // Stores the token so later requests are authenticated. Returns null on wrong credentials.
  static async login(
    email: string,
    password: string,
  ): Promise<{ account: Account; token: string } | null> {
    const { ok, data } = await apiRequest<{ token: string; account: AccountJson }>(
      'POST',
      '/auth/login',
      { email: email.trim(), password },
      [400, 401, 404],
    );
    if (!ok || !data) return null;
    setAuthToken(data.token);
    const account = accountFromJson(data.account);
    account.isLoggedIn = true;
    return { account, token: data.token };
  }

  // BCE #21: Clear auth session token for the logged-in account
  static async logout(_accountId: string): Promise<boolean> {
    setAuthToken(null);
    return true;
  }

  // BCE #4: GET /accounts?keywords=... -> 200 [AccountJson]
  static async searchAccount(keywords: string): Promise<Account[]> {
    const { data } = await apiRequest<AccountJson[]>(
      'GET',
      `/accounts?keywords=${encodeURIComponent(keywords.trim())}`,
    );
    return (data ?? []).map(accountFromJson);
  }

  // BCE #32: Search users by query -> List<Account>
  static async findUsers(query: string): Promise<Account[]> {
    return Account.searchAccount(query);
  }

  // BCE #6: GET /accounts/<accountId> -> 200 AccountJson | 404
  static async retrieveAccountById(accountId: string): Promise<Account | null> {
    const { ok, data } = await apiRequest<AccountJson>(
      'GET',
      `/accounts/${encodeURIComponent(accountId)}`,
      undefined,
      [404],
    );
    return ok && data ? accountFromJson(data) : null;
  }

  // BCE #38: View a club member's Account profile
  static async viewMemberProfile(
    targetAccountId: string,
    _clubId: string,
  ): Promise<Account | null> {
    return Account.retrieveAccountById(targetAccountId);
  }

  // BCE #5 & #22: PUT /accounts/<accountId> -> 200 | 404 | 409 username/email taken
  static async updateAccount(
    accountId: string,
    username: string,
    email: string,
    dob: Date,
    gender: AccountGender,
    height: number,
    weight: number,
    profileId: string,
    currentPassword?: string,
    newPassword?: string,
  ): Promise<boolean> {
    const payload: Record<string, unknown> = {
      username,
      email,
      dob: toDateOnly(dob),
      gender,
      height,
      weight,
      profileId,
    };
    if (newPassword) {
      payload.currentPassword = currentPassword;
      payload.password = newPassword;
    }

    const { ok } = await apiRequest(
      'PUT',
      `/accounts/${encodeURIComponent(accountId)}`,
      payload,
      [404, 409],
    );
    return ok;
  }

  // BCE #7: POST /accounts/<accountId>/suspend -> 200 | 404
  static async suspendAccount(accountId: string): Promise<boolean> {
    const { ok } = await apiRequest(
      'POST',
      `/accounts/${encodeURIComponent(accountId)}/suspend`,
      undefined,
      [404],
    );
    return ok;
  }

  // BCE #8: POST /accounts/<accountId>/activate -> 200 | 404
  static async activateAccount(accountId: string): Promise<boolean> {
    const { ok } = await apiRequest(
      'POST',
      `/accounts/${encodeURIComponent(accountId)}/activate`,
      undefined,
      [404],
    );
    return ok;
  }
}

// Converts the API's JSON into an Account (the API never sends the password hash)
export function accountFromJson(json: AccountJson): Account {
  return new Account({
    accountId: json.accountId,
    username: json.username,
    email: json.email,
    role: json.role === 'admin' ? 'admin' : 'member',
    passwordHash: '',
    dob: fromDateOnly(json.dob),
    createdOn: new Date(json.createdOn),
    isSuspended: json.isSuspended,
    emailVerified: json.emailVerified,
    profileId: json.profileId,
    gender: json.gender,
    height: json.height,
    weight: json.weight,
  });
}
