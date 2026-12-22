// # Actor: Club Member / Guest (US #38 View Member Profile, US #39 Chat)
// Boundary Screen for Use Case #38: View Member Profile (and opens Use Case #39 Chat Modal)
// Opened from: ClubMembersScreen.tsx (tapping a member row)
// Links to: sharedClubController (ClubController.ts), components/MemberChatModal.tsx
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClubMember, sharedClubController } from '../control/ClubController';
import { GuestRestrictedFeature } from '../control/GuestController';
import { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import GuestSignUpModal from './components/GuestSignUpModal';
import MemberChatModal from './components/MemberChatModal';

type Props = NativeStackScreenProps<AuthStackParamList, 'MemberProfile'>;

export default function MemberProfileScreen(props: Props) {
  const navigation = props.navigation;
  const clubId = props.route.params.clubId;
  const clubName = props.route.params.clubName;
  const initialMember = props.route.params.member;
  const isGuest = Boolean(props.route.params?.isGuest);

  const [member, setMember] = useState<ClubMember>(initialMember);
  const [showChat, setShowChat] = useState(false);
  const [guestModalFeature, setGuestModalFeature] =
    useState<GuestRestrictedFeature | null>(null);

  function navigateToAuth(screen: 'SignUp' | 'Login') {
    setGuestModalFeature(null);
    navigation.navigate(screen);
  }

  // Follow or unfollow this member via ClubController.ts
  function handleToggleFollow() {
    if (isGuest) {
      setGuestModalFeature('member_social');
      return;
    }
    const updated = sharedClubController.toggleFollowMember(clubId, member.id);
    if (updated) {
      setMember(updated);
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
        <Text style={styles.headerTitle}>Member Profile</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{member.avatarText}</Text>
          </View>

          <View style={styles.nameRow}>
            <Text style={styles.name}>{member.name}</Text>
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
          </View>

          <Text style={styles.meta}>
            {clubName} · {member.location}
          </Text>
          <Text style={styles.bio}>{member.bio}</Text>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{member.followersCount}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{member.followingCount}</Text>
              <Text style={styles.statLabel}>Following</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{member.weeklyRuns.split(' ')[0]}</Text>
              <Text style={styles.statLabel}>Sessions/wk</Text>
            </View>
          </View>

          <View style={styles.actionRow}>
            <Pressable
              onPress={handleToggleFollow}
              style={[
                styles.followBtn,
                member.isFollowing && styles.followingBtn,
              ]}
            >
              <Ionicons
                name={member.isFollowing ? 'checkmark' : 'person-add-outline'}
                size={16}
                color={member.isFollowing ? colors.text : '#FFFFFF'}
              />
              <Text
                style={[
                  styles.followBtnText,
                  member.isFollowing && styles.followingBtnText,
                ]}
              >
                {member.isFollowing ? 'Following' : 'Follow'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                if (isGuest) {
                  setGuestModalFeature('member_social');
                } else {
                  setShowChat(true);
                }
              }}
              style={styles.chatBtn}
            >
              <Ionicons name="chatbubble-outline" size={16} color={colors.text} />
              <Text style={styles.chatBtnText}>Chat</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>

          {member.recentActivities.map((activity) => (
            <View key={activity.id} style={styles.activityCard}>
              <View style={styles.activityIcon}>
                <Ionicons name="fitness-outline" size={20} color={colors.text} />
              </View>
              <View style={styles.activityInfo}>
                <Text style={styles.activityTitle}>{activity.title}</Text>
                <Text style={styles.activityMeta}>
                  {activity.date} · {activity.duration}
                </Text>
              </View>
              <Text style={styles.activityMetric}>{activity.metric}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <MemberChatModal
        visible={showChat}
        member={member}
        clubName={clubName}
        onClose={() => setShowChat(false)}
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
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  headerSpacer: {
    width: 36,
  },
  content: {
    padding: 20,
    gap: 24,
    paddingBottom: 36,
  },
  profileCard: {
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  roleBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: '#E5E7EB',
  },
  adminBadge: {
    backgroundColor: '#1C1C1E',
  },
  roleText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text,
  },
  adminRoleText: {
    color: '#FFFFFF',
  },
  meta: {
    fontSize: 13,
    color: colors.textMuted,
  },
  bio: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
    textAlign: 'center',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-around',
    paddingVertical: 14,
    marginTop: 6,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E5E7EB',
  },
  statItem: {
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textMuted,
  },
  actionRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginTop: 8,
  },
  followBtn: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#1C1C1E',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  followingBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  followBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  followingBtnText: {
    color: colors.text,
  },
  chatBtn: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chatBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    gap: 12,
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityInfo: {
    flex: 1,
    gap: 2,
  },
  activityTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  activityMeta: {
    fontSize: 12,
    color: colors.textMuted,
  },
  activityMetric: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  chatRoot: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  chatHeaderInfo: {
    alignItems: 'center',
  },
  chatName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  chatSub: {
    fontSize: 12,
    color: colors.textMuted,
  },
  chatBody: {
    flex: 1,
  },
  messagesList: {
    padding: 20,
    gap: 12,
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
  },
  bubbleThem: {
    alignSelf: 'flex-start',
    backgroundColor: '#F3F4F6',
  },
  bubbleMe: {
    alignSelf: 'flex-end',
    backgroundColor: '#1C1C1E',
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
  },
  bubbleTextMe: {
    color: '#FFFFFF',
  },
  bubbleTime: {
    fontSize: 10,
    color: colors.textMuted,
    alignSelf: 'flex-end',
  },
  bubbleTimeMe: {
    color: '#D1D5DB',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  composerInput: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    fontSize: 14,
    color: colors.text,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
