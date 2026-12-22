// # Actor: Registered User / Club Member / Club Admin / Guest (US #29, #30, #40, #42, #46, #51)
// Boundary Screen for viewing a club's details, rules, community posts, and competitor comparison
// Use Cases: #29 Join Club, #30 Leave Club, #40 View Club Rules, #42 View Competitor Club & Challenge
// Opened from: ClubScreen.tsx
// Controllers used: JoinClubController, LeaveClubController, ViewClubRulesController, ViewCompetitorClubController, ClubController
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Club, ClubPost, sharedClubController } from '../control/ClubController';
import { GuestRestrictedFeature } from '../control/GuestController';
import { JoinClubController } from '../control/JoinClubController';
import { LeaveClubController } from '../control/LeaveClubController';
import { ViewClubRulesController } from '../control/ViewClubRulesController';
import { ViewCompetitorClubController } from '../control/ViewCompetitorClubController';
import { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import ChallengeSetupModal from './components/ChallengeSetupModal';
import GuestSignUpModal from './components/GuestSignUpModal';
import PrimaryButton from './components/PrimaryButton';

type Props = NativeStackScreenProps<AuthStackParamList, 'ClubDetail'>;

// Controller instances used by this screen
const joinClubController = new JoinClubController();
const leaveClubController = new LeaveClubController();
const viewClubRulesController = new ViewClubRulesController();
const viewCompetitorClubController = new ViewCompetitorClubController();

export default function ClubDetailScreen(props: Props) {
  const navigation = props.navigation;
  const route = props.route;

  const initialClub = route.params.club;
  const isGuest = Boolean(route.params?.isGuest);
  const [guestModalFeature, setGuestModalFeature] =
    useState<GuestRestrictedFeature | null>(null);

  let startMode: 'details' | 'community' = 'details';
  if (route.params && route.params.mode && !isGuest) {
    startMode = route.params.mode;
  }

  function navigateToAuth(screen: 'SignUp' | 'Login') {
    setGuestModalFeature(null);
    navigation.navigate(screen);
  }

  const [mode, setMode] = useState<'details' | 'community'>(startMode);
  const [club, setClub] = useState<Club>(() => {
    const found = sharedClubController.getClubById(initialClub.id);
    if (found) {
      return found;
    }
    return initialClub;
  });
  const [posts, setPosts] = useState<ClubPost[]>(() => {
    return sharedClubController.getClubPosts(initialClub.id);
  });
  const [postText, setPostText] = useState('');
  const [showChallengeModal, setShowChallengeModal] = useState(false);

  const adminClubs = isGuest ? [] : sharedClubController.getAdminClubs();
  const isThisClubAdmin = !isGuest && sharedClubController.isUserClubAdmin(club);

  // Find the user's joined club so we can compare against competitor clubs (Use Case #42)
  const allClubs = sharedClubController.getClubs();
  const myJoinedClub = adminClubs[0] ?? allClubs.find((c) => c.isJoined);

  let competitorComparison: { club: Club | undefined; myClub: Club | undefined } | null = null;
  if (!isGuest && !club.isJoined && myJoinedClub) {
    competitorComparison = viewCompetitorClubController.viewCompetitorClub(
      club.id,
      myJoinedClub.id,
    );
  }

  // Load rules text from ViewClubRulesController (Use Case #40)
  const clubRulesText = viewClubRulesController.viewClubRules(club.id);

  // Add a post to this club's community feed (ClubController.ts)
  function handleAddPost() {
    if (isGuest) {
      setGuestModalFeature('club_community');
      return;
    }
    if (postText.trim() === '') {
      return;
    }
    const updatedPosts = sharedClubController.addClubPost(club.id, 'You', postText);
    setPosts(updatedPosts);
    setPostText('');
  }

  // Use Case #42: Open Competition Setup modal pre-filled with this competitor club (Admin only)
  function handleChallengeCompetitor() {
    if (isGuest) {
      setGuestModalFeature('challenge_club');
      return;
    }
    if (!myJoinedClub) {
      Alert.alert('Join a Club First', 'You need to belong to a club before challenging a competitor.');
      return;
    }
    if (adminClubs.length === 0) {
      Alert.alert(
        'Club Admin Only',
        'Only a club owner or admin can send challenge invites to other clubs.',
      );
      return;
    }
    if (club.openToChallenges === false) {
      Alert.alert(
        'Not Accepting Challenges',
        `${club.name} is currently not accepting external challenge invites.`,
      );
      return;
    }

    setShowChallengeModal(true);
  }

  function handleToggleOpenToChallenges() {
    const updated = sharedClubController.toggleOpenToChallenges(club.id);
    if (updated) {
      setClub(updated);
    }
  }

  // Use Cases #29 (Join) and #30 (Leave): calls JoinClubController or LeaveClubController
  function handleToggleJoin() {
    if (isGuest) {
      setGuestModalFeature('join_club');
      return;
    }

    if (club.isJoined) {
      Alert.alert(
        'Leave Club',
        'Are you sure you want to leave ' + club.name + '?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Leave',
            style: 'destructive',
            onPress: () => {
              const left = leaveClubController.leaveClub('current_user', club.id);
              if (left) {
                const updated = sharedClubController.getClubById(club.id);
                if (updated) {
                  setClub(updated);
                }
                Alert.alert('Left Club', 'You have left ' + club.name + '.', [
                  { text: 'OK', onPress: () => navigation.goBack() },
                ]);
              } else {
                Alert.alert('Error', 'Membership not found.');
              }
            },
          },
        ],
      );
      return;
    }

    const joined = joinClubController.joinClub('current_user', club.id);
    if (joined) {
      const updated = sharedClubController.getClubById(club.id);
      if (updated) {
        setClub(updated);
      }
      Alert.alert('Joined Club', 'Welcome to ' + club.name + '!');
    } else {
      Alert.alert('Unable to Join', 'You are already a member or this club cannot be joined.');
    }
  }

  let headerText = 'Club Details';
  if (mode === 'community') {
    headerText = club.name + ' Community';
  }

  let detailsTabStyle: any = styles.modeTab;
  let detailsTabTextStyle: any = styles.modeTabText;
  let communityTabStyle: any = styles.modeTab;
  let communityTabTextStyle: any = styles.modeTabText;
  if (mode === 'details') {
    detailsTabStyle = [styles.modeTab, styles.modeTabActive];
    detailsTabTextStyle = [styles.modeTabText, styles.modeTabTextActive];
  } else {
    communityTabStyle = [styles.modeTab, styles.modeTabActive];
    communityTabTextStyle = [styles.modeTabText, styles.modeTabTextActive];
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
        <Text style={styles.headerTitle}>{headerText}</Text>
        <View style={styles.headerSpacer} />
      </View>

      {club.isJoined && !isGuest && (
        <View style={styles.modeSwitchRow}>
          <Pressable onPress={() => setMode('details')} style={detailsTabStyle}>
            <Text style={detailsTabTextStyle}>Details & Rules</Text>
          </Pressable>
          <Pressable onPress={() => setMode('community')} style={communityTabStyle}>
            <Text style={communityTabTextStyle}>Community</Text>
          </Pressable>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {mode === 'details' ? (
          <>
        <View style={styles.heroCard}>
          <View style={styles.tagPill}>
            <Text style={styles.tagText}>{club.tag}</Text>
          </View>
          <Text style={styles.clubName}>{club.name}</Text>
          <Text style={styles.clubCategory}>{club.category}</Text>

          <View style={styles.metaList}>
            <View style={styles.metaRow}>
              <Ionicons name="location-outline" size={18} color={colors.textMuted} />
              <Text style={styles.metaText}>{club.location}</Text>
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="time-outline" size={18} color={colors.textMuted} />
              <Text style={styles.metaText}>{club.schedule}</Text>
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="people-outline" size={18} color={colors.textMuted} />
              <Text style={styles.metaText}>{club.membersCount} members</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.description}>{club.description}</Text>
        </View>

        <View style={styles.membersSection}>
          <View style={styles.membersHeader}>
            <Text style={styles.sectionTitle}>
              Members ({club.members.length})
            </Text>
            <Pressable
              onPress={() => navigation.navigate('ClubMembers', { club, isGuest })}
              hitSlop={8}
            >
              <Text style={styles.seeAllText}>See all</Text>
            </Pressable>
          </View>

          <View style={styles.memberPreviewList}>
            {club.members.slice(0, 3).map((member) => (
              <View key={member.id} style={styles.memberPreviewRow}>
                <View style={styles.memberAvatar}>
                  <Text style={styles.memberAvatarText}>{member.avatarText}</Text>
                </View>
                <View style={styles.memberPreviewInfo}>
                  <Text style={styles.memberPreviewName}>{member.name}</Text>
                  <Text style={styles.memberPreviewMeta}>
                    {member.role} · {member.weeklyRuns}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {competitorComparison?.club && competitorComparison?.myClub && (
          <View style={styles.competitorCard}>
            <Text style={styles.competitorTitle}>Head-to-Head Comparison</Text>
            <View style={styles.competitorRow}>
              <View style={styles.competitorCol}>
                <Text style={styles.competitorLabel}>Your Club</Text>
                <Text style={styles.competitorClubName} numberOfLines={1}>
                  {competitorComparison.myClub.name}
                </Text>
                <Text style={styles.competitorStat}>
                  {competitorComparison.myClub.membersCount} members
                </Text>
              </View>
              <Text style={styles.competitorVs}>VS</Text>
              <View style={styles.competitorCol}>
                <Text style={styles.competitorLabel}>Competitor</Text>
                <Text style={styles.competitorClubName} numberOfLines={1}>
                  {competitorComparison.club.name}
                </Text>
                <Text style={styles.competitorStat}>
                  {competitorComparison.club.membersCount} members
                </Text>
              </View>
            </View>
            {adminClubs.length > 0 ? (
              <PrimaryButton
                label={
                  club.openToChallenges === false
                    ? 'Not Accepting Challenges'
                    : 'Challenge Club'
                }
                variant="outline"
                onPress={handleChallengeCompetitor}
                disabled={club.openToChallenges === false}
              />
            ) : (
              <Text style={styles.adminOnlyHint}>
                Only your club&apos;s Admin can send challenge invites.
              </Text>
            )}
          </View>
        )}

        {isThisClubAdmin && (
          <View style={styles.adminSettingCard}>
            <View style={styles.adminSettingInfo}>
              <Text style={styles.adminSettingTitle}>Accept External Challenges</Text>
              <Text style={styles.adminSettingSub}>
                Allow other club admins to find and send challenge invites to {club.name}.
              </Text>
            </View>
            <Switch
              value={club.openToChallenges !== false}
              onValueChange={handleToggleOpenToChallenges}
              trackColor={{ false: '#D1D5DB', true: colors.primary }}
            />
          </View>
        )}

        <View style={styles.footerAction}>
          <PrimaryButton
            label={isGuest ? 'Sign Up to Join Club' : club.isJoined ? 'Leave Club' : 'Join Club'}
            variant={!isGuest && club.isJoined ? 'outline' : 'solid'}
            onPress={handleToggleJoin}
          />
        </View>
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              padding: 14,
              marginTop: 12,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 6 }}>
              Club Rules
            </Text>
            <Text style={{ fontSize: 13, color: colors.textMuted, lineHeight: 19 }}>
              {clubRulesText}
            </Text>
          </View>
          </>
        ) : (
        <View style={{ marginTop: 4 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 10 }}>
            {club.name} Community
          </Text>

          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            <TextInput
              value={postText}
              onChangeText={setPostText}
              placeholder={`Share an update with ${club.name}...`}
              placeholderTextColor="#9CA3AF"
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 8,
                fontSize: 14,
                color: colors.text,
                backgroundColor: '#FFFFFF',
              }}
            />
            <Pressable
              onPress={handleAddPost}
              style={{
                backgroundColor: colors.primary,
                borderRadius: 10,
                paddingHorizontal: 14,
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 14 }}>Post</Text>
            </Pressable>
          </View>

          {posts.length === 0 ? (
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              No posts yet. Start the conversation for {club.name}!
            </Text>
          ) : (
            posts.map((post) => (
              <View
                key={post.id}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 8,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Text style={{ fontWeight: '600', fontSize: 13, color: colors.text }}>
                    {post.author}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted }}>
                    {post.timeAgo}
                  </Text>
                </View>
                <Text style={{ fontSize: 14, color: colors.text }}>{post.text}</Text>
              </View>
            ))
          )}
        </View>
        )}
      </ScrollView>

      <ChallengeSetupModal
        visible={showChallengeModal}
        adminClubs={adminClubs}
        initialHostClubId={adminClubs[0]?.id}
        initialOpponent={club}
        onClose={() => setShowChallengeModal(false)}
        onCreated={(created) => {
          setShowChallengeModal(false);
          navigation.navigate('ClubChallengeDetail', { challenge: created, isGuest });
        }}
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
    gap: 20,
    paddingBottom: 36,
  },
  heroCard: {
    backgroundColor: '#F3F4F6',
    borderRadius: 18,
    padding: 20,
    gap: 8,
  },
  tagPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#E5E7EB',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 4,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  clubName: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
  },
  clubCategory: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 8,
  },
  metaList: {
    gap: 8,
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaText: {
    fontSize: 14,
    color: colors.text,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
  },
  membersSection: {
    gap: 10,
  },
  membersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  memberPreviewList: {
    gap: 10,
  },
  memberPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
  },
  memberAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  memberPreviewInfo: {
    flex: 1,
    gap: 1,
  },
  memberPreviewName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  memberPreviewMeta: {
    fontSize: 12,
    color: colors.textMuted,
  },
  footerAction: {
    marginTop: 8,
  },
  modeSwitchRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  modeTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  modeTabActive: {
    backgroundColor: '#1C1C1E',
  },
  modeTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
  },
  modeTabTextActive: {
    color: '#FFFFFF',
  },
  competitorCard: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  competitorTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  competitorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  competitorCol: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 10,
    gap: 2,
  },
  competitorLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  competitorClubName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  competitorStat: {
    fontSize: 12,
    color: colors.textMuted,
  },
  competitorVs: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textMuted,
  },
  adminOnlyHint: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    fontWeight: '600',
  },
  adminSettingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    padding: 14,
  },
  adminSettingInfo: {
    flex: 1,
    gap: 3,
  },
  adminSettingTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  adminSettingSub: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 17,
  },
});
