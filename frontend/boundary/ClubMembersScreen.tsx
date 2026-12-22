// # Actor: Club Member / Club Admin / Guest
// Boundary Screen: List, search, chat & kick members inside one club
// Use Cases: #38 View Member Profile, #39 Chat Club Member, #47 Remove and Kick Suspicious Members (Club Admin)
// Opened from: ClubScreen.tsx ("Members" tile) or ClubDetailScreen.tsx ("See all")
// Links to: sharedClubController (ClubController.ts), MemberProfileScreen.tsx, components/MemberChatModal.tsx
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClubMember, sharedClubController } from '../control/ClubController';
import { GuestRestrictedFeature } from '../control/GuestController';
import { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import GuestSignUpModal from './components/GuestSignUpModal';
import MemberChatModal from './components/MemberChatModal';

type Props = NativeStackScreenProps<AuthStackParamList, 'ClubMembers'>;

export default function ClubMembersScreen(props: Props) {
  const navigation = props.navigation;
  const route = props.route;

  const initialClub = route.params.club;
  const isGuest = Boolean(route.params?.isGuest);
  const [guestModalFeature, setGuestModalFeature] =
    useState<GuestRestrictedFeature | null>(null);

  function navigateToAuth(screen: 'SignUp' | 'Login') {
    setGuestModalFeature(null);
    navigation.navigate(screen);
  }
  const [club, setClub] = useState(() => {
    const found = sharedClubController.getClubById(initialClub.id);
    if (found) {
      return found;
    }
    return initialClub;
  });
  const [query, setQuery] = useState('');
  const [chatMember, setChatMember] = useState<ClubMember | null>(null);
  const canKickMembers = !isGuest && sharedClubController.isClubAdmin(club);

  function showNotice(title: string, message: string) {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') window.alert(message);
    } else {
      Alert.alert(title, message);
    }
  }

  // # Club Admin (US #47): confirm and kick a suspicious member from the club
  function handleKickMember(member: ClubMember) {
    const confirmKick = () => {
      const removed = sharedClubController.kickMember(club.id, member.id);
      if (removed) {
        const latest = sharedClubController.getClubById(club.id);
        if (latest) {
          setClub(latest);
        }
        showNotice(
          'Member Removed',
          `${member.name} has been removed and kicked from ${club.name}. Competition standings have been updated.`,
        );
      }
    };

    const promptMsg = `Remove and kick ${member.name} from ${club.name}? Their points will be removed from active club competitions to keep standings fair.`;
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || window.confirm(promptMsg)) {
        confirmKick();
      }
      return;
    }

    Alert.alert('Remove & Kick Member', promptMsg, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove & Kick', style: 'destructive', onPress: confirmKick },
    ]);
  }

  // Refresh club members when returning to this screen
  useFocusEffect(
    useCallback(() => {
      const latest = sharedClubController.getClubById(initialClub.id);
      if (latest) {
        setClub(latest);
      }
    }, [initialClub.id]),
  );

  // Filter members by name or role
  const keyword = query.trim().toLowerCase();
  const filteredMembers: ClubMember[] = [];
  for (let i = 0; i < club.members.length; i++) {
    const m = club.members[i];
    if (keyword === '') {
      filteredMembers.push(m);
    } else {
      const matchName = m.name.toLowerCase().includes(keyword);
      const matchRole = m.role.toLowerCase().includes(keyword);
      if (matchName || matchRole) {
        filteredMembers.push(m);
      }
    }
  }

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={10}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Members</Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {club.name}
          </Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.searchWrap}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#9CA3AF" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search members..."
            placeholderTextColor="#9CA3AF"
            style={styles.searchInput}
          />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {filteredMembers.length === 0 ? (
          <Text style={styles.emptyText}>No members match "{query}".</Text>
        ) : (
          filteredMembers.map((member) => (
            <Pressable
              key={member.id}
              onPress={() =>
                navigation.navigate('MemberProfile', {
                  clubId: club.id,
                  clubName: club.name,
                  member,
                  isGuest,
                })
              }
              style={styles.memberRow}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{member.avatarText}</Text>
              </View>
              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>{member.name}</Text>
                <Text style={styles.memberActivity}>{member.weeklyRuns} this week</Text>
              </View>
              <View
                style={[
                  styles.roleBadge,
                  member.role === 'Admin' && styles.adminBadge,
                ]}
              >
                <Text
                  style={[
                    styles.roleText,
                    member.role === 'Admin' && styles.adminRoleText,
                  ]}
                >
                  {member.role}
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  if (isGuest) {
                    setGuestModalFeature('member_social');
                  } else {
                    setChatMember(member);
                  }
                }}
                hitSlop={8}
                style={styles.quickChatBtn}
                accessibilityLabel={`Chat with ${member.name}`}
              >
                <Ionicons name="chatbubble-outline" size={16} color={colors.text} />
              </Pressable>
              {canKickMembers && member.role !== 'Admin' && !member.name.includes('You') && (
                <Pressable
                  onPress={() => handleKickMember(member)}
                  hitSlop={8}
                  style={styles.kickBtn}
                  accessibilityLabel={`Kick ${member.name}`}
                >
                  <Ionicons name="person-remove-outline" size={14} color={colors.danger} />
                  <Text style={styles.kickBtnText}>Kick</Text>
                </Pressable>
              )}
            </Pressable>
          ))
        )}
      </ScrollView>

      <MemberChatModal
        visible={chatMember !== null}
        member={chatMember}
        clubName={club.name}
        onClose={() => setChatMember(null)}
      />

      <GuestSignUpModal
        visible={guestModalFeature !== null}
        feature={guestModalFeature}
        onClose={() => setGuestModalFeature(null)}
        onSignUp={() => navigateToAuth('SignUp')}
        onLogIn={() => navigateToAuth('Login')}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
  },
  headerSpacer: {
    width: 36,
  },
  searchWrap: {
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 12,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    gap: 12,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  memberInfo: {
    flex: 1,
    gap: 2,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  memberActivity: {
    fontSize: 13,
    color: colors.textMuted,
  },
  roleBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#E5E7EB',
  },
  adminBadge: {
    backgroundColor: '#1C1C1E',
  },
  roleText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  adminRoleText: {
    color: '#FFFFFF',
  },
  quickChatBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 32,
    borderRadius: 999,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  kickBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.danger,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: 20,
  },
});
