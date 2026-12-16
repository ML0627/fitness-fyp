import { apiRequest, setAuthToken, toDateOnly, fromDateOnly } from '../api';

// char in the class diagram: M = male, F = female, O = other
export type AccountGender = 'M' | 'F' | 'O';

export interface AccountParams {
  accountId: string;
  username: string;
  email: string;
  passwordHash: string;
  dob: Date;
  createdOn?: Date;
  isSuspended?: boolean;
  emailVerified?: boolean;
  profileId: string;
  gender?: AccountGender;
  height?: number;
  weight?: number;
}

// JSON shape returned by the Flask API (never includes the password / hash)
export interface AccountJson {
  accountId: string;
  username: string;
  email: string;
  dob: string; // 'YYYY-MM-DD'
  createdOn: string; // ISO timestamp
  isSuspended: boolean;
  emailVerified: boolean;
  profileId: string;
  gender?: AccountGender;
  height?: number;
  weight?: number;
}

export class Account {
  accountId: string;
  username: string;
  email: string;
  passwordHash: string;
  dob: Date;
  createdOn: Date;
  isSuspended: boolean;
  emailVerified: boolean;
  profileId: string;
  gender?: AccountGender;
  height?: number;
  weight?: number;

  constructor(params: AccountParams) {
    this.accountId = params.accountId;
    this.username = params.username;
    this.email = params.email;
    this.passwordHash = params.passwordHash;
    this.dob = params.dob;
    this.createdOn = params.createdOn ?? new Date();
    this.isSuspended = params.isSuspended ?? false;
    this.emailVerified = params.emailVerified ?? false;
    this.profileId = params.profileId;
    this.gender = params.gender;
    this.height = params.height;
    this.weight = params.weight;
  }

  get age(): number {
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

  // POST /accounts  ->  201 created | 409 username/email already exists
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

  // POST /auth/login  { email, password }  ->  200 { token, account: AccountJson } | 401 wrong credentials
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
    return { account: accountFromJson(data.account), token: data.token };
  }

  // GET /accounts?keywords=...  ->  200 [AccountJson]
  static async searchAccount(keywords: string): Promise<Account[]> {
    const { data } = await apiRequest<AccountJson[]>(
      'GET',
      `/accounts?keywords=${encodeURIComponent(keywords.trim())}`,
    );
    return (data ?? []).map(accountFromJson);
  }

  // GET /accounts/<accountId>  ->  200 AccountJson | 404
  static async retrieveAccountById(accountId: string): Promise<Account | null> {
    const { ok, data } = await apiRequest<AccountJson>(
      'GET',
      `/accounts/${encodeURIComponent(accountId)}`,
      undefined,
      [404],
    );
    return ok && data ? accountFromJson(data) : null;
  }

  // PUT /accounts/<accountId>  ->  200 | 404 | 409 username/email taken by another account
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

  // POST /accounts/<accountId>/suspend  ->  200 | 404
  static async suspendAccount(accountId: string): Promise<boolean> {
    const { ok } = await apiRequest(
      'POST',
      `/accounts/${encodeURIComponent(accountId)}/suspend`,
      undefined,
      [404],
    );
    return ok;
  }

  // POST /accounts/<accountId>/activate  ->  200 | 404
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