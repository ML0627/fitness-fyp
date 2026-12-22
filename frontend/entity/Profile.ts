// # Actor: System Admin (Use Cases #16-#19 User Profile Permission Templates)
// Note: Distinct from Registered User fitness profile metrics stored on Account.ts
import { apiRequest } from '../api';

export interface ProfileParams {
  profileId: string;
  profileName: string;
  profileDescription?: string;
  createdDate?: string; // ISO date string
  isSuspended?: boolean;
  running?: boolean;
  cycling?: boolean;
  walking?: boolean;
  swimming?: boolean;
  others?: boolean;
  createClub?: boolean;
  joinClub?: boolean;
  isAdmin?: boolean; // true = this profile may log into the admin dashboard
}

// JSON shape returned by the Flask API (same field names as the entity)
export type ProfileJson = Required<ProfileParams>;

export class Profile {
  profileId: string;
  profileName: string;
  profileDescription: string;
  createdDate: string;
  isSuspended: boolean;
  running: boolean;
  cycling: boolean;
  walking: boolean;
  swimming: boolean;
  others: boolean;
  createClub: boolean;
  joinClub: boolean;
  isAdmin: boolean;

  constructor(params: ProfileParams) {
    this.profileId = params.profileId;
    this.profileName = params.profileName;
    this.profileDescription = params.profileDescription ?? '';
    this.createdDate = params.createdDate ?? new Date().toISOString();
    this.isSuspended = params.isSuspended ?? false;
    this.running = params.running ?? false;
    this.cycling = params.cycling ?? false;
    this.walking = params.walking ?? false;
    this.swimming = params.swimming ?? false;
    this.others = params.others ?? false;
    this.createClub = params.createClub ?? false;
    this.joinClub = params.joinClub ?? false;
    this.isAdmin = params.isAdmin ?? false;
  }

  get preferredActivities(): string[] {
    const activities: string[] = [];
    if (this.running) activities.push('running');
    if (this.cycling) activities.push('cycling');
    if (this.walking) activities.push('walking');
    if (this.swimming) activities.push('swimming');
    if (this.others) activities.push('others');
    return activities;
  }

  // POST /profiles  ->  201 created | 409 profile name already exists
  static async createProfile(
    profileName: string,
    profileDescription: string,
    running: boolean,
    cycling: boolean,
    walking: boolean,
    swimming: boolean,
    others: boolean,
    createClub: boolean,
    joinClub: boolean,
  ): Promise<boolean> {
    const { ok } = await apiRequest('POST', '/profiles', {
      profileName,
      profileDescription,
      running,
      cycling,
      walking,
      swimming,
      others,
      createClub,
      joinClub,
    }, [409]);
    return ok;
  }

  // GET /profiles?keywords=...  ->  200 [ProfileJson]
  static async searchProfile(keywords: string): Promise<Profile[]> {
    const { data } = await apiRequest<ProfileJson[]>(
      'GET',
      `/profiles?keywords=${encodeURIComponent(keywords.trim())}`,
    );
    return (data ?? []).map((json) => new Profile(json));
  }

  // GET /profiles/<profileId>  ->  200 ProfileJson | 404
  static async retrieveProfileById(profileId: string): Promise<Profile | null> {
    const { ok, data } = await apiRequest<ProfileJson>(
      'GET',
      `/profiles/${encodeURIComponent(profileId)}`,
      undefined,
      [404],
    );
    return ok && data ? new Profile(data) : null;
  }

  // PUT /profiles/<profileId>  ->  200 | 404 | 409 name taken by another profile
  static async updateProfile(
    profileId: string,
    profileName: string,
    profileDescription: string,
    running: boolean,
    cycling: boolean,
    walking: boolean,
    swimming: boolean,
    others: boolean,
    createClub: boolean,
    joinClub: boolean,
  ): Promise<boolean> {
    const { ok } = await apiRequest(
      'PUT',
      `/profiles/${encodeURIComponent(profileId)}`,
      {
        profileName,
        profileDescription,
        running,
        cycling,
        walking,
        swimming,
        others,
        createClub,
        joinClub,
      },
      [404, 409],
    );
    return ok;
  }

  // POST /profiles/<profileId>/suspend  ->  200 | 404
  static async suspendProfile(profileId: string): Promise<boolean> {
    const { ok } = await apiRequest(
      'POST',
      `/profiles/${encodeURIComponent(profileId)}/suspend`,
      undefined,
      [404],
    );
    return ok;
  }

  // POST /profiles/<profileId>/activate  ->  200 | 404
  static async activateProfile(profileId: string): Promise<boolean> {
    const { ok } = await apiRequest(
      'POST',
      `/profiles/${encodeURIComponent(profileId)}/activate`,
      undefined,
      [404],
    );
    return ok;
  }
}
