// # Actor: System Admin (View / Suspend / Activate Profile Template)
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ViewProfileController } from '../control/ViewProfileController';
import { SuspendProfileController } from '../control/SuspendProfileController';
import { ActivateSuspendedProfileController } from '../control/ActivateSuspendedProfileController';
import type { Profile } from '../entity/Profile';

interface AdminViewProfileScreenProps {
  navigation?: any;
  route?: {
    params?: {
      profileId?: string; // passed from SearchProfilePage when admin taps a profile
      profile?: Profile; // optional: an already-retrieved profile
    };
  };
}

type PermissionKey =
  | 'running'
  | 'cycling'
  | 'walking'
  | 'swimming'
  | 'others'
  | 'createClub'
  | 'joinClub';

const PERMISSION_LABELS: { key: PermissionKey; label: string }[] = [
  { key: 'running', label: 'running' },
  { key: 'cycling', label: 'cycling' },
  { key: 'walking', label: 'walking' },
  { key: 'swimming', label: 'swimming' },
  { key: 'others', label: 'others' },
  { key: 'createClub', label: 'create club' },
  { key: 'joinClub', label: 'join club' },
];

const viewProfileController = new ViewProfileController();
const suspendProfileController = new SuspendProfileController();
const activateSuspendedProfileController =
  new ActivateSuspendedProfileController();

export default function AdminViewProfileScreen({
  navigation,
  route,
}: AdminViewProfileScreenProps) {
  const profileId =
    route?.params?.profileId ?? route?.params?.profile?.profileId;

  const [profile, setProfile] = useState<Profile | null>(
    route?.params?.profile ?? null,
  );
  const [isSuspended, setIsSuspended] = useState<boolean>(
    route?.params?.profile?.isSuspended ?? false,
  );
  const [loading, setLoading] = useState<boolean>(!route?.params?.profile);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // retrieveProfileById(profileId) -> returns Profile 
  useEffect(() => {
    if (route?.params?.profile) return;

    if (!profileId) {
      setErrorMessage('No profile selected.');
      setLoading(false);
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        const result = await viewProfileController.retrieveProfileById(profileId);
        if (cancelled) return;
        if (!result) {
          setErrorMessage('Profile not found.');
        } else {
          setProfile(result);
          setIsSuspended(result.isSuspended);
        }
      } catch {
        if (!cancelled) {
          setErrorMessage('Unable to load profile. Please try again.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();

    return () => {
      cancelled = true;
    };
  }, [profileId, route?.params?.profile]);

  const handleBack = () => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else if (navigation?.navigate) {
      navigation.navigate('AdminDashboard');
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out of the Admin Dashboard?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: () => {
            if (navigation?.reset) {
              navigation.reset({
                index: 0,
                routes: [{ name: 'Welcome' }],
              });
            } else if (navigation?.navigate) {
              navigation.navigate('Welcome');
            }
          },
        },
      ],
    );
  };

  const handleUpdateProfile = () => {
    if (!profile) return;
    navigation?.navigate?.('AdminUpdateProfile', { profile });
  };

  // Button switches between Suspend / Activate depending on isSuspended
  const handleToggleSuspension = () => {
    if (!profile) return;

    const willSuspend = !isSuspended;
    const actionLabel = willSuspend ? 'Suspend' : 'Activate';

    Alert.alert(
      `${actionLabel} profile`,
      `Are you sure you want to ${actionLabel.toLowerCase()} "${profile.profileName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: actionLabel,
          style: willSuspend ? 'destructive' : 'default',
          onPress: async () => {
            setUpdatingStatus(true);
            setErrorMessage(null);
            try {
              const success: boolean = willSuspend
                ? await suspendProfileController.suspendProfile(profile.profileId)
                : await activateSuspendedProfileController.activateProfile(
                    profile.profileId,
                  );

              if (!success) {
                setErrorMessage(
                  `Unable to ${actionLabel.toLowerCase()} profile. Please try again.`,
                );
                return;
              }
              setIsSuspended(willSuspend);
            } catch {
              setErrorMessage(
                `Unable to ${actionLabel.toLowerCase()} profile. Please try again.`,
              );
            } finally {
              setUpdatingStatus(false);
            }
          },
        },
      ],
    );
  };

  // Comma-separated list of enabled permissions, e.g. "running, cycling"
  const permissionsText = profile
    ? PERMISSION_LABELS.filter((p) => profile[p.key])
        .map((p) => p.label)
        .join(', ') || 'None'
    : '';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" />

      {/* Royal Blue Top Header */}
      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          hitSlop={10}
          style={styles.backBtn}
          accessibilityLabel="Back"
        >
          <Ionicons name="play-skip-back-outline" size={22} color="#FFFFFF" />
        </Pressable>

        <Text style={styles.headerTitle}>Profile</Text>

        <Pressable
          onPress={handleLogout}
          hitSlop={10}
          style={styles.logoutBtn}
          accessibilityLabel="Log out"
        >
          <Ionicons name="log-out-outline" size={16} color="#FFFFFF" />
          <Text style={styles.logoutBtnText}>Log out</Text>
        </Pressable>
      </View>

      <View style={styles.body}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {errorMessage ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color="#B91C1C" />
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
            </View>
          ) : null}

          {loading ? <Text style={styles.statusText}>Loading...</Text> : null}

          {profile ? (
            <>
              {/* Profile name */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Profile name</Text>
                <Text style={styles.value}>{profile.profileName || '-'}</Text>
              </View>

              {/* Description */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Description</Text>
                <Text style={styles.value}>
                  {profile.profileDescription || '-'}
                </Text>
              </View>

              {/* Suspended status */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Suspended</Text>
                <Text
                  style={[styles.value, isSuspended && styles.valueSuspended]}
                >
                  {isSuspended ? 'True' : 'False'}
                </Text>
              </View>

              {/* Permissions */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Permissions</Text>
                <View style={styles.permissionsBox}>
                  <Text style={styles.permissionsText}>{permissionsText}</Text>
                </View>
              </View>
            </>
          ) : null}
        </ScrollView>

        {/* Action buttons */}
        {profile ? (
          <View style={styles.footer}>
            <Pressable
              style={({ pressed }) => [
                styles.actionBtn,
                styles.updateBtn,
                pressed && styles.updateBtnPressed,
              ]}
              onPress={handleUpdateProfile}
            >
              <Text style={styles.actionBtnText}>Update Profile</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.actionBtn,
                isSuspended ? styles.activateBtn : styles.suspendBtn,
                pressed &&
                  (isSuspended
                    ? styles.activateBtnPressed
                    : styles.suspendBtnPressed),
                updatingStatus && styles.actionBtnDisabled,
              ]}
              onPress={handleToggleSuspension}
              disabled={updatingStatus}
            >
              <Text style={styles.actionBtnText}>
                {isSuspended ? 'Activate Profile' : 'Suspend Profile'}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#1E3A8A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 36,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#93C5FD',
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  logoutBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  body: {
    flex: 1,
    backgroundColor: '#EFF6FF',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 24,
    gap: 14,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 12,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    color: '#B91C1C',
    fontWeight: '500',
  },
  statusText: {
    fontSize: 14,
    color: '#64748B',
  },
  fieldGroup: {
    gap: 4,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  value: {
    fontSize: 14,
    color: '#0F172A',
    paddingLeft: 12,
  },
  valueSuspended: {
    color: '#B91C1C',
    fontWeight: '700',
  },
  permissionsBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    minHeight: 56,
  },
  permissionsText: {
    fontSize: 14,
    color: '#0F172A',
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    backgroundColor: '#EFF6FF',
    borderTopWidth: 1,
    borderTopColor: '#BFDBFE',
  },
  actionBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  actionBtnDisabled: {
    opacity: 0.6,
  },
  updateBtn: {
    backgroundColor: '#2563EB',
  },
  updateBtnPressed: {
    backgroundColor: '#1D4ED8',
  },
  suspendBtn: {
    backgroundColor: '#DC2626',
  },
  suspendBtnPressed: {
    backgroundColor: '#B91C1C',
  },
  activateBtn: {
    backgroundColor: '#16A34A',
  },
  activateBtnPressed: {
    backgroundColor: '#15803D',
  },
});