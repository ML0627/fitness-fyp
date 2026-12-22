// # Actor: System Admin (View / Suspend / Activate User Account)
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
import { ViewAccountController } from '../control/ViewAccountController';
import { ViewProfileController } from '../control/ViewProfileController';
import { SuspendAccountController } from '../control/SuspendAccountController';
import { ActivateSuspendedAccountController } from '../control/ActivateSuspendedAccountController';
import type { Account } from '../entity/Account';

interface AdminViewAccountScreenProps {
  navigation?: any;
  route?: {
    params?: {
      accountId?: string; // passed from SearchAccountPage when admin taps an account
      account?: Account; // optional: an already-retrieved account
    };
  };
}

const viewAccountController = new ViewAccountController();
const viewProfileController = new ViewProfileController();
const suspendAccountController = new SuspendAccountController();
const activateSuspendedAccountController =
  new ActivateSuspendedAccountController();

const formatDate = (value?: Date | string | null): string => {
  if (!value) return '-';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${date.getFullYear()}`;
};

const display = (value?: string | number | null): string =>
  value === undefined || value === null || value === '' ? '-' : String(value);

export default function AdminViewAccountScreen({
  navigation,
  route,
}: AdminViewAccountScreenProps) {
  const accountId =
    route?.params?.accountId ?? route?.params?.account?.accountId;

  const [account, setAccount] = useState<Account | null>(
    route?.params?.account ?? null,
  );
  const [isSuspended, setIsSuspended] = useState<boolean>(
    route?.params?.account?.isSuspended ?? false,
  );
  const [loading, setLoading] = useState<boolean>(!route?.params?.account);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [profileName, setProfileName] = useState<string>('');

  // retrieveAccountById(accountId) -> returns Account 
  useEffect(() => {
    if (route?.params?.account || !accountId) {
      if (!accountId && !route?.params?.account) {
        setErrorMessage('No account selected.');
        setLoading(false);
      }
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        const result = await viewAccountController.retrieveAccountById(accountId);
        if (cancelled) return;
        if (!result) {
          setErrorMessage('Account not found.');
        } else {
          setAccount(result);
          setIsSuspended(result.isSuspended);
        }
      } catch {
        if (!cancelled) {
          setErrorMessage('Unable to load account. Please try again.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();

    return () => {
      cancelled = true;
    };
  }, [accountId, route?.params?.account]);

  // Show the profile's name (looked up from the backend) instead of its raw id
  useEffect(() => {
    if (!account?.profileId) return;
    let cancelled = false;

    const loadProfileName = async () => {
      try {
        const profile = await viewProfileController.retrieveProfileById(
          account.profileId,
        );
        if (!cancelled) setProfileName(profile?.profileName ?? account.profileId);
      } catch {
        if (!cancelled) setProfileName(account.profileId);
      }
    };
    loadProfileName();

    return () => {
      cancelled = true;
    };
  }, [account?.profileId]);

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

  const handleUpdateAccount = () => {
    if (!account) return;
    navigation?.navigate?.('AdminUpdateAccount', { account });
  };

  // Button switches between Suspend / Activate depending on isSuspended
  const handleToggleSuspension = () => {
    if (!account) return;

    const willSuspend = !isSuspended;
    const actionLabel = willSuspend ? 'Suspend' : 'Activate';

    Alert.alert(
      `${actionLabel} account`,
      `Are you sure you want to ${actionLabel.toLowerCase()} "${account.username}"?`,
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
                ? await suspendAccountController.suspendAccount(account.accountId)
                : await activateSuspendedAccountController.activateAccount(
                    account.accountId,
                  );

              if (!success) {
                setErrorMessage(
                  `Unable to ${actionLabel.toLowerCase()} account. Please try again.`,
                );
                return;
              }
              setIsSuspended(willSuspend);
            } catch {
              setErrorMessage(
                `Unable to ${actionLabel.toLowerCase()} account. Please try again.`,
              );
            } finally {
              setUpdatingStatus(false);
            }
          },
        },
      ],
    );
  };

  const rows: { label: string; value: string }[] = account
    ? [
        { label: 'Username', value: display(account.username) },
        { label: 'Email', value: display(account.email) },
        { label: 'D.O.B', value: formatDate(account.dob) },
        { label: 'Gender', value: display(account.gender) },
        { label: 'Height', value: display(account.height) },
        { label: 'weight', value: display(account.weight) },
        { label: 'Created on', value: formatDate(account.createdOn) },
        { label: 'Suspended', value: isSuspended ? 'True' : 'False' },
        { label: 'Profile', value: display(profileName || account.profileId) },
      ]
    : [];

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

        <Text style={styles.headerTitle}>Account</Text>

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

          {rows.map((row) => (
            <View key={row.label} style={styles.fieldGroup}>
              <Text style={styles.label}>{row.label}</Text>
              <Text
                style={[
                  styles.value,
                  row.label === 'Suspended' &&
                    isSuspended &&
                    styles.valueSuspended,
                ]}
              >
                {row.value}
              </Text>
            </View>
          ))}
        </ScrollView>

        {/* Action buttons */}
        {account ? (
          <View style={styles.footer}>
            <Pressable
              style={({ pressed }) => [
                styles.actionBtn,
                styles.updateBtn,
                pressed && styles.updateBtnPressed,
              ]}
              onPress={handleUpdateAccount}
            >
              <Text style={styles.actionBtnText}>Update account</Text>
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
                {isSuspended ? 'Activate account' : 'Suspend account'}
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