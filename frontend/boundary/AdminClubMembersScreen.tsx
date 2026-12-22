// # Actor: System Admin (View & Remove Club Members)
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ViewMemberListController } from '../control/ViewMemberListController';
import { DeleteClubMembershipController } from '../control/DeleteClubMembershipController';
import type { Club } from '../entity/Club';
import type { ClubMemberDetails } from '../entity/ClubMembership';

interface AdminClubMembersScreenProps {
  navigation?: any;
  route?: {
    params?: {
      clubId?: string; // passed from the View Club screen
      club?: Club; // used for the header title and as a fallback clubId
    };
  };
}

const viewMemberListController = new ViewMemberListController();
const deleteClubMembershipController = new DeleteClubMembershipController();

export default function AdminClubMembersScreen({
  navigation,
  route,
}: AdminClubMembersScreenProps) {
  const clubId = route?.params?.clubId ?? route?.params?.club?.clubId;
  const clubName = route?.params?.club?.clubName;

  const [members, setMembers] = useState<ClubMemberDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const submitViewMemberList = async (id: string) => {
    setErrorMessage(null);
    setLoading(true);

    try {
      // getMemberList(clubId) -> list of ClubMembership joins with Account
      const list = await viewMemberListController.getMemberList(id);

      // alt [if list contains no member] -> Display error message
      if (list.length === 0) {
        setMembers([]);
        setErrorMessage('This club has no members.');
        return;
      }

      // Display list of members page
      setMembers(list);
    } catch {
      setMembers([]);
      setErrorMessage('Unable to load members. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!clubId) {
      setErrorMessage('No club selected.');
      setLoading(false);
      return;
    }
    submitViewMemberList(clubId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clubId]);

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

  const handleRemoveMember = (member: ClubMemberDetails) => {
    if (!clubId) return;

    const { account, membership } = member;

    Alert.alert(
      'Remove member',
      `Are you sure you want to remove "${account.username}" from this club?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setRemovingId(membership.accountId);
            setErrorMessage(null);
            try {
              const removed = await deleteClubMembershipController.deleteClubMembership(
                clubId,
                membership.accountId,
              );

              if (!removed) {
                setErrorMessage('Unable to remove member. Please try again.');
                return;
              }

              const remaining = members.filter(
                (m) => m.membership.accountId !== membership.accountId,
              );
              setMembers(remaining);
              if (remaining.length === 0) {
                setErrorMessage('This club has no members.');
              }
            } catch {
              setErrorMessage('Unable to remove member. Please try again.');
            } finally {
              setRemovingId(null);
            }
          },
        },
      ],
    );
  };

  const renderMemberRow = ({ item }: { item: ClubMemberDetails }) => {
    const { account, membership } = item;
    const isOwner = membership.role === 'owner';
    const isRemoving = removingId === membership.accountId;

    return (
      <View style={styles.row}>
        <View style={styles.memberBox}>
          <Text style={styles.memberName} numberOfLines={1}>
            {account.username}
          </Text>
          <Text style={styles.memberRole} numberOfLines={1}>
            {membership.role}
          </Text>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.removeBtn,
            pressed && styles.removeBtnPressed,
            (isOwner || isRemoving) && styles.removeBtnDisabled,
          ]}
          onPress={() => handleRemoveMember(item)}
          disabled={isOwner || isRemoving}
          accessibilityLabel={`Remove ${account.username}`}
        >
          <Text style={styles.removeBtnText}>Remove</Text>
        </Pressable>
      </View>
    );
  };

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

        <Text style={styles.headerTitle} numberOfLines={1}>
          {clubName ? `${clubName}'s members` : 'Club members'}
        </Text>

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
        {errorMessage ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={18} color="#B91C1C" />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        {loading ? <Text style={styles.statusText}>Loading...</Text> : null}

        <FlatList
          data={members}
          keyExtractor={(item) => item.membership.accountId}
          renderItem={renderMemberRow}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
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
    gap: 8,
  },
  backBtn: {
    width: 40,
    height: 36,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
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
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 18,
    gap: 12,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#B91C1C',
    fontWeight: '500',
  },
  statusText: {
    fontSize: 14,
    color: '#64748B',
  },
  listContent: {
    gap: 10,
    paddingBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  memberBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  memberName: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '500',
  },
  memberRole: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  removeBtn: {
    backgroundColor: '#DC2626',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtnPressed: {
    backgroundColor: '#B91C1C',
  },
  removeBtnDisabled: {
    opacity: 0.4,
  },
  removeBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});