// Loads the profile list from the backend for the "Profile" dropdowns
// (Create Account / Update Account). Replaces the old hard-coded profile list.

import { useEffect, useState } from 'react';
import { SearchProfileController } from '../control/SearchProfileController';

export interface ProfileOption {
  id: string;
  label: string;
}

const searchProfileController = new SearchProfileController();

export function useProfileOptions() {
  const [options, setOptions] = useState<ProfileOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const profiles = await searchProfileController.searchProfile('');
        if (cancelled) return;
        setOptions(
          profiles.map((p) => ({
            id: p.profileId,
            label: p.isSuspended ? `${p.profileName} (suspended)` : p.profileName,
          })),
        );
      } catch {
        if (!cancelled) setError('Unable to load profiles. Please try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();

    return () => {
      cancelled = true;
    };
  }, []);

  return { options, loading, error };
}
