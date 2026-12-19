// Boundary Screen for Clubs tab (Use Cases #28 Browse, #29 Join, #30 Leave, #31 Create, #41 Search Competitor Clubs)
// Controllers used: ClubController, CreateClubController, JoinClubController, LeaveClubController, SearchCompetitorClubsController
// Navigates to: ClubDetailScreen, ClubMembersScreen, ClubChallengeDetailScreen
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Club,
  ClubChallengeMatch,
  sharedClubController,
} from '../control/ClubController';
import { CreateClubController } from '../control/CreateClubController';
import {
  GuestRestrictedFeature,
  guestController,
} from '../control/GuestController';
import { JoinClubController } from '../control/JoinClubController';
import { LeaveClubController } from '../control/LeaveClubController';
import { SearchCompetitorClubsController } from '../control/SearchCompetitorClubsController';
import { Account } from '../entity/Account';
import { colors } from '../theme/colors';
import GuestSignUpModal from './components/GuestSignUpModal';
import PrimaryButton from './components/PrimaryButton';

// Controller instances used by this screen
const createClubController = new CreateClubController();
const joinClubController = new JoinClubController();
const leaveClubController = new LeaveClubController();
const searchCompetitorClubsController = new SearchCompetitorClubsController();

interface ClubScreenProps {
  navigation?: any;
  route?: {
    params?: {
      user?: Account;
      isGuest?: boolean;
    };
  };
}

const METRIC_OPTIONS = [
  { label: 'Total Distance (km)', defaultTarget: '0.50 km / member' },
  { label: 'Active Minutes', defaultTarget: '15 min / member' },
  { label: 'Workouts Completed', defaultTarget: '1.0 sessions / member' },
];

const CATEGORY_OPTIONS = [
  'Running',
  'Cycling',
  'Gym',
  'Swimming',
  'Hiking',
  'Yoga',
  'HIIT',
  'Walking',
];

const LOCATION_REGIONS: Record<'North' | 'East' | 'South' | 'West', string[]> = {
  North: ['Yishun', 'Sembawang', 'Woodlands', 'Admiralty', 'Khatib', 'Ang Mo Kio'],
  East: ['Tampines', 'Bedok', 'Pasir Ris', 'Paya Lebar', 'East Coast Park', 'Changi'],
  South: ['Marina Bay', 'Tiong Bahru', 'HarbourFront', 'Tanjong Pagar', 'Sentosa', 'Queenstown'],
  West: ['Jurong East', 'Jurong West', 'Clementi', 'Bukit Batok', 'Choa Chu Kang', 'Boon Lay'],
};

export default function ClubScreen(props: ClubScreenProps) {
  const navigation = props.navigation;
  const route = props.route;
  const isGuest = guestController.isGuest(route?.params?.user, route?.params?.isGuest);
  const [guestModalFeature, setGuestModalFeature] =
    useState<GuestRestrictedFeature | null>(null);

  const [clubs, setClubs] = useState<Club[]>(() => sharedClubController.getClubs());
  const [clubChallenges, setClubChallenges] = useState<ClubChallengeMatch[]>(() =>
    sharedClubController.getClubChallenges(),
  );
  const [searchQuery, setSearchQuery] = useState('');

  function navigateToAuth(screen: 'SignUp' | 'Login') {
    setGuestModalFeature(null);
    const parentNav = navigation?.getParent?.();
    if (parentNav?.navigate) {
      parentNav.navigate(screen);
    } else if (navigation?.navigate) {
      navigation.navigate(screen);
    }
  }

  // Challenge modal inputs
  const [showChallengeModal, setShowChallengeModal] = useState(false);
  const [selectedOpponentId, setSelectedOpponentId] = useState<string>('');
  const [challengeTitle, setChallengeTitle] = useState('');
  const [selectedMetric, setSelectedMetric] = useState(METRIC_OPTIONS[0].label);
  const [challengeTarget, setChallengeTarget] = useState(METRIC_OPTIONS[0].defaultTarget);

  // Create Club modal inputs
  const [showCreateClubModal, setShowCreateClubModal] = useState(false);
  const [newClubName, setNewClubName] = useState('');
  const [newClubCategory, setNewClubCategory] = useState('Running');
  const [selectedRegion, setSelectedRegion] = useState<'North' | 'East' | 'South' | 'West'>('North');
  const [newClubLocation, setNewClubLocation] = useState(LOCATION_REGIONS.North[0]);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [newClubDescription, setNewClubDescription] = useState('');
  const [newClubRules, setNewClubRules] = useState('');

  // Use Case #31: Create a new club via CreateClubController, then open ClubDetailScreen
  function handleCreateClub() {
    const trimmedName = newClubName.trim();
    if (trimmedName === '') {
      Alert.alert('Missing Name', 'Please enter a club name.');
      return;
    }
    if (trimmedName.length < 3) {
      Alert.alert('Invalid Name', 'Club name must be at least 3 characters.');
      return;
    }

    const created = createClubController.createClub(
      'current_user',
      trimmedName,
      newClubDescription.trim(),
      newClubCategory,
      newClubLocation,
      '',
      newClubRules.trim(),
    );

    if (!created) {
      Alert.alert(
        'Duplicate Club Name',
        'A club named "' + trimmedName + '" already exists. Please choose another name.',
      );
      return;
    }

    // Refresh club list and clear form fields
    setClubs(sharedClubController.getClubs());
    setNewClubName('');
    setNewClubCategory('Running');
    setNewClubLocation(LOCATION_REGIONS.North[0]);
    setSelectedRegion('North');
    setNewClubDescription('');
    setNewClubRules('');
    setShowCreateClubModal(false);

    // Go to ClubDetailScreen to show the newly created club
    openClubDetail(created, 'details');
  }

  // Reload club list whenever we come back to this tab
  useFocusEffect(
    useCallback(() => {
      setClubs(sharedClubController.getClubs());
      setClubChallenges(sharedClubController.getClubChallenges());
    }, []),
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Filter the user's joined clubs by search query (Guests never have joined clubs)
  const myClubs: Club[] = [];
  if (!isGuest) {
    for (let i = 0; i < clubs.length; i++) {
      const club = clubs[i];
      if (!club.isJoined) {
        continue;
      }
      if (normalizedQuery === '') {
        myClubs.push(club);
      } else {
        const matchName = club.name.toLowerCase().includes(normalizedQuery);
        const matchCat = club.category.toLowerCase().includes(normalizedQuery);
        const matchLoc = club.location.toLowerCase().includes(normalizedQuery);
        if (matchName || matchCat || matchLoc) {
          myClubs.push(club);
        }
      }
    }
  }

  // Use Case #41: Search unjoined competitor clubs (Guests can search all clubs read-only)
  let searchResults: Club[] = [];
  if (normalizedQuery !== '') {
    if (isGuest) {
      searchResults = clubs.filter(
        (club) =>
          club.name.toLowerCase().includes(normalizedQuery) ||
          club.category.toLowerCase().includes(normalizedQuery) ||
          club.location.toLowerCase().includes(normalizedQuery),
      );
    } else {
      searchResults = searchCompetitorClubsController.searchCompetitorClubs(searchQuery);
    }
  }

  // Other clubs that can be selected as an opponent in the Challenge modal
  const opponentCandidates: Club[] = [];
  const firstMyClubId = myClubs.length > 0 ? myClubs[0].id : '';
  for (let i = 0; i < clubs.length; i++) {
    if (clubs[i].id !== firstMyClubId) {
      opponentCandidates.push(clubs[i]);
    }
  }

  // Check if the current user is an Admin of any joined club
  let isClubAdmin = false;
  for (let i = 0; i < myClubs.length; i++) {
    const members = myClubs[i].members;
    for (let j = 0; j < members.length; j++) {
      if (members[j].name.includes('You') && members[j].role === 'Admin') {
        isClubAdmin = true;
      }
    }
  }

  // Only show challenges involving clubs the user is currently in
  const myClubNames = new Set(myClubs.map((c) => c.name.trim().toLowerCase()));
  const myClubChallenges = clubChallenges.filter(
    (ch) =>
      myClubNames.has(ch.challengerClubName.trim().toLowerCase()) ||
      myClubNames.has(ch.opponentClubName.trim().toLowerCase()),
  );

  // Navigate to ClubMembersScreen
  function openClubMembers(club: Club) {
    const parentNav = navigation?.getParent?.();
    if (parentNav?.navigate) {
      parentNav.navigate('ClubMembers', { club, isGuest });
    } else {
      navigation?.navigate?.('ClubMembers', { club, isGuest });
    }
  }

  // Navigate to ClubDetailScreen
  function openClubDetail(club: Club, mode: 'details' | 'community' = 'details') {
    const parentNav = navigation?.getParent?.();
    if (parentNav?.navigate) {
      parentNav.navigate('ClubDetail', { club, mode, isGuest });
    } else {
      navigation?.navigate?.('ClubDetail', { club, mode, isGuest });
    }
  }

  // Navigate to ClubChallengeDetailScreen
  function openChallengeDetail(challenge: ClubChallengeMatch) {
    const parentNav = navigation?.getParent?.();
    if (parentNav?.navigate) {
      parentNav.navigate('ClubChallengeDetail', { challenge, isGuest });
    } else {
      navigation?.navigate?.('ClubChallengeDetail', { challenge, isGuest });
    }
  }

  // Open the Challenge a Club popup
  function handleOpenChallengeModal(opponent?: Club) {
    if (isGuest) {
      setGuestModalFeature('challenge_club');
      return;
    }

    if (myClubs.length === 0) {
      Alert.alert('Join a Club First', 'You need to be in a club to challenge another club.');
      return;
    }

    let defaultOpponent = opponent;
    if (!defaultOpponent && opponentCandidates.length > 0) {
      defaultOpponent = opponentCandidates[0];
    }

    if (!defaultOpponent) {
      Alert.alert('No Opponent Clubs', 'There are no other clubs available to challenge.');
      return;
    }

    setSelectedOpponentId(defaultOpponent.id);
    setChallengeTitle('');
    setSelectedMetric(METRIC_OPTIONS[0].label);
    setChallengeTarget(METRIC_OPTIONS[0].defaultTarget);
    setShowChallengeModal(true);
  }

  // Save a new club challenge via ClubController
  function handleCreateChallenge() {
    const myClub = myClubs[0];
    let opponent: Club | undefined = undefined;
    for (let i = 0; i < clubs.length; i++) {
      if (clubs[i].id === selectedOpponentId) {
        opponent = clubs[i];
        break;
      }
    }
    if (!myClub || !opponent) {
      return;
    }

    const trimmedTitle = challengeTitle.trim();
    if (trimmedTitle === '' || trimmedTitle.length < 3) {
      Alert.alert('Invalid Title', 'Please enter a challenge title (at least 3 characters).');
      return;
    }

    const trimmedTarget = challengeTarget.trim();
    if (trimmedTarget === '') {
      Alert.alert('Missing Target', 'Please enter a challenge target.');
      return;
    }

    const created = sharedClubController.createClubChallenge(
      myClub.name,
      opponent.name,
      myClub.membersCount,
      opponent.membersCount,
      trimmedTitle,
      selectedMetric,
      trimmedTarget,
    );
    setClubChallenges(sharedClubController.getClubChallenges());
    setShowChallengeModal(false);
    openChallengeDetail(created);
  }

  // Use Cases #29 (Join) and #30 (Leave): calls JoinClubController or LeaveClubController
  function handleToggleJoin(club: Club) {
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
                setClubs(sharedClubController.getClubs());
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
      setClubs(sharedClubController.getClubs());
      Alert.alert('Joined Club', 'Welcome to ' + club.name + '!');
    } else {
      Alert.alert('Unable to Join', 'You are already a member or this club cannot be joined.');
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Clubs</Text>
        <Pressable
          style={styles.createBtn}
          onPress={() => {
            if (isGuest) {
              setGuestModalFeature('create_club');
            } else {
              setShowCreateClubModal(true);
            }
          }}
        >
          <Text style={styles.createBtnText}>+ Create</Text>
        </Pressable>
      </View>

      {isGuest && (
        <View style={styles.guestBanner}>
          <Ionicons name="eye-outline" size={16} color={colors.primary} />
          <Text style={styles.guestBannerText}>
            Guest Preview: Browse clubs & rules. Sign up to join, create, or challenge.
          </Text>
          <Pressable
            onPress={() => navigateToAuth('SignUp')}
            style={styles.guestBannerBtn}
          >
            <Text style={styles.guestBannerBtnText}>Sign Up</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.searchWrap}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#9CA3AF" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search clubs, members..."
            placeholderTextColor="#9CA3AF"
            style={styles.searchInput}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color="#9CA3AF" />
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {myClubs.length === 0 && !normalizedQuery && (
          <View style={styles.emptyCard}>
            <Ionicons name="people-outline" size={28} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>
              {isGuest ? 'Explore Fitness Clubs' : 'No clubs joined yet'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {isGuest
                ? 'Search above to preview club details and rules. Create a free account to join clubs, chat with members, and compete in Club Wars.'
                : 'Search above to find and join a club.'}
            </Text>
            {isGuest && (
              <View style={styles.guestEmptyActions}>
                <Pressable
                  onPress={() => setGuestModalFeature('join_club')}
                  style={styles.primarySmallBtn}
                >
                  <Text style={styles.primarySmallBtnText}>Join a Club</Text>
                </Pressable>
                <Pressable
                  onPress={() => setGuestModalFeature('challenge_club')}
                  style={styles.secondaryBtn}
                >
                  <Text style={styles.secondaryBtnText}>Club Wars</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

        {isGuest && !normalizedQuery && clubs.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Discover Clubs</Text>
            {clubs.map((club) => (
              <Pressable
                key={club.id}
                onPress={() => openClubDetail(club, 'details')}
                style={styles.clubCard}
              >
                <View style={styles.clubTop}>
                  <View style={styles.clubInfo}>
                    <Text style={styles.clubName}>{club.name}</Text>
                    <Text style={styles.clubMeta}>
                      {club.membersCount} members · {club.location}
                    </Text>
                  </View>
                  <View style={styles.tagPill}>
                    <Text style={styles.tagText}>{club.tag}</Text>
                  </View>
                </View>

                <Text style={styles.clubCategory}>
                  {club.category} · {club.schedule}
                </Text>
                <Text style={styles.clubDesc} numberOfLines={2}>
                  {club.description}
                </Text>

                <View style={styles.cardActions}>
                  <Pressable
                    onPress={() => handleToggleJoin(club)}
                    style={styles.primarySmallBtn}
                  >
                    <Text style={styles.primarySmallBtnText}>Join</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleOpenChallengeModal(club)}
                    style={styles.secondaryBtn}
                  >
                    <Text style={styles.secondaryBtnText}>Challenge</Text>
                  </Pressable>
                </View>
              </Pressable>
            ))}
          </View>
        )}

        {myClubs.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>My Clubs</Text>
            {myClubs.map((club) => (
              <View key={club.id} style={styles.myClubBlock}>
                <Pressable
                  onPress={() => openClubDetail(club, 'community')}
                  style={styles.clubCard}
                >
                  <View style={styles.clubTop}>
                    <View style={styles.clubInfo}>
                      <Text style={styles.clubName}>{club.name}</Text>
                      <Text style={styles.clubMeta}>
                        {club.membersCount} members · {club.location}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => handleToggleJoin(club)}
                      style={styles.leavePill}
                    >
                      <Text style={styles.leavePillText}>Leave</Text>
                    </Pressable>
                  </View>

                  <Text style={styles.clubCategory}>
                    {club.category} · {club.schedule}
                  </Text>
                  <Text style={styles.clubDesc} numberOfLines={2}>
                    {club.description}
                  </Text>
                </Pressable>
              </View>
            ))}

            <View style={styles.tileGrid}>
              <Pressable
                onPress={() => openClubDetail(myClubs[0])}
                style={styles.tileCard}
              >
                <View style={styles.tileIconWrap}>
                  <Ionicons name="information-circle-outline" size={20} color={colors.text} />
                </View>
                <Text style={styles.tileLabel}>Club Details</Text>
              </Pressable>

              <Pressable
                onPress={() => openClubMembers(myClubs[0])}
                    style={styles.tileCard}
                  >
                    <View style={styles.tileIconWrap}>
                      <Ionicons name="people-outline" size={20} color={colors.text} />
                    </View>
                    <Text style={styles.tileLabel}>Members</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      if (myClubChallenges.length > 0) {
                        openChallengeDetail(myClubChallenges[0]);
                      } else {
                        handleOpenChallengeModal();
                      }
                    }}
                    style={styles.tileCard}
                  >
                    <View style={styles.tileIconWrap}>
                      <Ionicons name="trophy-outline" size={20} color={colors.text} />
                    </View>
                    <Text style={styles.tileLabel}>Leaderboard</Text>
                  </Pressable>

                  {isClubAdmin && (
                    <Pressable
                      onPress={() => handleOpenChallengeModal()}
                      style={styles.tileCard}
                    >
                      <View style={styles.tileIconWrap}>
                        <Ionicons name="scale-outline" size={20} color={colors.text} />
                      </View>
                      <Text style={styles.tileLabel}>Challenge Club</Text>
                    </Pressable>
                  )}
                </View>
          </View>
        )}

        {!normalizedQuery && myClubs.length > 0 && (myClubChallenges.length > 0 || isClubAdmin) && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Club Challenges</Text>
              {isClubAdmin && (
                <Pressable
                  onPress={() => handleOpenChallengeModal()}
                  style={styles.challengeActionPill}
                >
                  <Text style={styles.challengeActionText}>+ Challenge Club</Text>
                </Pressable>
              )}
            </View>

            {myClubChallenges.map((ch) => (
              <Pressable
                key={ch.id}
                onPress={() => openChallengeDetail(ch)}
                style={styles.challengeCard}
              >
                <View style={styles.challengeTop}>
                  <Text style={styles.challengeMetric}>{ch.metric}</Text>
                  <Text style={styles.challengeEnds}>{ch.endsIn}</Text>
                </View>

                <Text style={styles.challengeTitle}>{ch.title}</Text>
                <Text style={styles.challengeTarget}>
                  Equalized Target: {ch.target} · Fair per-member scoring
                </Text>

                <View style={styles.versusRow}>
                  <View style={styles.versusClub}>
                    <Text style={styles.versusName} numberOfLines={1}>
                      {ch.challengerClubName}
                    </Text>
                    <Text style={styles.versusScore}>{ch.challengerScore}</Text>
                  </View>
                  <Text style={styles.vsBadge}>VS</Text>
                  <View style={styles.versusClub}>
                    <Text style={styles.versusName} numberOfLines={1}>
                      {ch.opponentClubName}
                    </Text>
                    <Text style={styles.versusScore}>{ch.opponentScore}</Text>
                  </View>
                </View>

                <View style={styles.leaderboardLinkRow}>
                  <Text style={styles.leaderboardLinkText}>
                    View Leaderboard & Details
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color="#FFFFFF" />
                </View>
              </Pressable>
            ))}
          </View>
        )}

        {normalizedQuery.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Search Results</Text>

            {searchResults.length === 0 ? (
              <Text style={styles.noResults}>
                No clubs found for "{searchQuery}". Try a different search term.
              </Text>
            ) : (
              searchResults.map((club) => (
                <Pressable
                  key={club.id}
                  onPress={() => openClubDetail(club)}
                  style={styles.clubCard}
                >
                  <View style={styles.clubTop}>
                    <View style={styles.clubInfo}>
                      <Text style={styles.clubName}>{club.name}</Text>
                      <Text style={styles.clubMeta}>
                        {club.membersCount} members · {club.location}
                      </Text>
                    </View>
                    <View style={styles.tagPill}>
                      <Text style={styles.tagText}>{club.tag}</Text>
                    </View>
                  </View>

                  <Text style={styles.clubCategory}>
                    {club.category} · {club.schedule}
                  </Text>
                  <Text style={styles.clubDesc} numberOfLines={2}>
                    {club.description}
                  </Text>

                  <View style={styles.cardActions}>
                    <Pressable
                      onPress={() => handleToggleJoin(club)}
                      style={styles.primarySmallBtn}
                    >
                      <Text style={styles.primarySmallBtnText}>Join</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => handleOpenChallengeModal(club)}
                      style={styles.secondaryBtn}
                    >
                      <Text style={styles.secondaryBtnText}>Challenge</Text>
                    </Pressable>
                  </View>
                </Pressable>
              ))
            )}
          </View>
        )}
      </ScrollView>

      <Modal
        visible={showChallengeModal}
        animationType="slide"
        onRequestClose={() => setShowChallengeModal(false)}
      >
        <SafeAreaView style={styles.modalRoot}>
          <View style={styles.modalHeader}>
            <Pressable
              onPress={() => setShowChallengeModal(false)}
              style={styles.modalCloseBtn}
              hitSlop={10}
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
            <Text style={styles.modalTitle}>Challenge a Club</Text>
            <View style={styles.modalSpacer} />
          </View>

          <ScrollView
            contentContainerStyle={styles.modalBody}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.fieldLabel}>Opponent Club</Text>
            <View style={styles.chipGroup}>
              {opponentCandidates.map((club) => {
                const active = club.id === selectedOpponentId;
                return (
                  <Pressable
                    key={club.id}
                    onPress={() => setSelectedOpponentId(club.id)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {club.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>What are you competing on?</Text>
            <View style={styles.chipGroup}>
              {METRIC_OPTIONS.map((opt) => {
                const active = opt.label === selectedMetric;
                return (
                  <Pressable
                    key={opt.label}
                    onPress={() => {
                      setSelectedMetric(opt.label);
                      setChallengeTarget(opt.defaultTarget);
                    }}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Challenge Title</Text>
            <TextInput
              value={challengeTitle}
              onChangeText={setChallengeTitle}
              placeholder="e.g. Weekend 50K Club Clash"
              placeholderTextColor="#9CA3AF"
              style={styles.modalInput}
            />

            <Text style={styles.fieldLabel}>Target</Text>
            <TextInput
              value={challengeTarget}
              onChangeText={setChallengeTarget}
              placeholder="e.g. 50 km"
              placeholderTextColor="#9CA3AF"
              style={styles.modalInput}
            />

            <View style={styles.modalFooter}>
              <PrimaryButton
                label="Start Challenge"
                onPress={handleCreateChallenge}
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal
        visible={showCreateClubModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowCreateClubModal(false)}
      >
        <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Create Club</Text>
            <Pressable onPress={() => setShowCreateClubModal(false)}>
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={styles.fieldLabel}>Club Name *</Text>
            <TextInput
              value={newClubName}
              onChangeText={setNewClubName}
              placeholder="e.g. East Coast Runners"
              placeholderTextColor="#9CA3AF"
              style={styles.modalInput}
            />

            <Text style={styles.fieldLabel}>Category</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              {CATEGORY_OPTIONS.map((cat) => {
                const active = newClubCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setNewClubCategory(cat)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: 16,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.primarySoft : '#FFFFFF',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: active ? '600' : '400',
                        color: active ? colors.primary : colors.text,
                      }}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Location (Region)</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              {(['North', 'East', 'South', 'West'] as const).map((region) => {
                const active = selectedRegion === region;
                return (
                  <Pressable
                    key={region}
                    onPress={() => {
                      setSelectedRegion(region);
                      setNewClubLocation(LOCATION_REGIONS[region][0]);
                      setShowLocationDropdown(true);
                    }}
                    style={{
                      flex: 1,
                      paddingVertical: 8,
                      borderRadius: 8,
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.primarySoft : '#FFFFFF',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '600',
                        color: active ? colors.primary : colors.text,
                      }}
                    >
                      {region}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={() => setShowLocationDropdown((prev) => !prev)}
              style={[
                styles.modalInput,
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                },
              ]}
            >
              <Text style={{ color: colors.text, fontSize: 14 }}>
                {newClubLocation} ({selectedRegion})
              </Text>
              <Ionicons
                name={showLocationDropdown ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.textMuted}
              />
            </Pressable>

            {showLocationDropdown && (
              <View
                style={{
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 10,
                  backgroundColor: '#FFFFFF',
                  marginTop: -6,
                  marginBottom: 12,
                  overflow: 'hidden',
                }}
              >
                {LOCATION_REGIONS[selectedRegion].map((area) => {
                  const selected = newClubLocation === area;
                  return (
                    <Pressable
                      key={area}
                      onPress={() => {
                        setNewClubLocation(area);
                        setShowLocationDropdown(false);
                      }}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        backgroundColor: selected ? colors.primarySoft : '#FFFFFF',
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 14,
                          color: selected ? colors.primary : colors.text,
                          fontWeight: selected ? '600' : '400',
                        }}
                      >
                        {area}
                      </Text>
                      {selected && (
                        <Ionicons name="checkmark" size={16} color={colors.primary} />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            )}

            <Text style={styles.fieldLabel}>Description</Text>
            <TextInput
              value={newClubDescription}
              onChangeText={setNewClubDescription}
              placeholder="What is your club about?"
              placeholderTextColor="#9CA3AF"
              style={styles.modalInput}
              multiline
            />

            <Text style={styles.fieldLabel}>Club Rules & Guidelines (Optional)</Text>
            <TextInput
              value={newClubRules}
              onChangeText={setNewClubRules}
              placeholder="e.g. Respect all members, arrive 10 mins early..."
              placeholderTextColor="#9CA3AF"
              style={styles.modalInput}
              multiline
            />

            <View style={styles.modalFooter}>
              <PrimaryButton label="Create Club" onPress={handleCreateClub} />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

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
  safe: {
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
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
  },
  createBtn: {
    backgroundColor: '#000000',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  createBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  searchWrap: {
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    gap: 8,
    backgroundColor: '#FFFFFF',
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 22,
  },
  emptyCard: {
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: 4,
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  section: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  challengeActionPill: {
    backgroundColor: '#1C1C1E',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  challengeActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  myClubBlock: {
    gap: 12,
  },
  leavePill: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
  },
  leavePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.danger,
  },
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tileCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 14,
    gap: 12,
  },
  tileIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  clubCard: {
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  clubTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  clubInfo: {
    flex: 1,
    gap: 2,
  },
  clubName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  clubMeta: {
    fontSize: 13,
    color: colors.textMuted,
  },
  clubCategory: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  tagPill: {
    backgroundColor: '#E5E7EB',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  clubDesc: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  secondaryBtn: {
    flex: 1,
    height: 38,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  primarySmallBtn: {
    flex: 1,
    height: 38,
    borderRadius: 999,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primarySmallBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  leaveBtn: {
    height: 38,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leaveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.danger,
  },
  challengeCard: {
    backgroundColor: '#000000',
    borderRadius: 18,
    padding: 18,
    gap: 8,
  },
  challengeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  challengeMetric: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D1D5DB',
  },
  challengeEnds: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  challengeTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  challengeTarget: {
    fontSize: 13,
    color: '#9CA3AF',
    marginBottom: 4,
  },
  versusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#18181B',
    borderRadius: 12,
    padding: 12,
  },
  versusClub: {
    flex: 1,
    gap: 2,
  },
  versusName: {
    fontSize: 12,
    color: '#D1D5DB',
  },
  versusScore: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  vsBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#9CA3AF',
  },
  leaderboardLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  leaderboardLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  noResults: {
    fontSize: 14,
    color: colors.textMuted,
    paddingVertical: 12,
  },
  modalRoot: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  modalSpacer: {
    width: 36,
  },
  modalBody: {
    padding: 20,
    gap: 14,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginTop: 4,
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  chipActive: {
    backgroundColor: '#1C1C1E',
    borderColor: '#1C1C1E',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  modalInput: {
    height: 46,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.text,
  },
  modalFooter: {
    marginTop: 12,
  },
  guestBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F3F4F6',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 12,
  },
  guestBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  guestBannerBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  guestBannerBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  guestEmptyActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 10,
  },
});
