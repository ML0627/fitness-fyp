import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Club, ClubChallenge, ClubController } from '../control/ClubController';
import { colors } from '../theme/colors';

const clubController = new ClubController();

export default function ClubScreen() {
  const [clubs, setClubs] = useState<Club[]>(() => clubController.getClubs());
  const [challenges] = useState<ClubChallenge[]>(() => clubController.getChallenges());
  const [activeTab, setActiveTab] = useState<'clubs' | 'leaderboard'>('clubs');
  const leaderboard = clubController.getLeaderboard();

  const handleToggleJoin = (clubId: string, clubName: string, isJoined: boolean) => {
    const updated = clubController.toggleJoinClub(clubId);
    setClubs(updated);
    Alert.alert(
      isJoined ? 'Left Club' : 'Joined Club! 🎉',
      isJoined ? `You have left ${clubName}.` : `Welcome to ${clubName}! You can now share activities and compete with club members.`,
    );
  };

  const handleJoinChallenge = (title: string) => {
    Alert.alert('Challenge Joined!', `You have joined the "${title}". Your workouts will automatically count towards this challenge.`);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Club & Community</Text>
          <Text style={styles.headerSubtitle}>Train, compete, and grow together</Text>
        </View>
        <Pressable
          style={styles.iconBtn}
          onPress={() => Alert.alert('Create Club', 'Create a new fitness club or challenge for your peers!')}
        >
          <Ionicons name="add-circle-outline" size={26} color={colors.primary} />
        </Pressable>
      </View>

      {/* Segment Switcher */}
      <View style={styles.segmentContainer}>
        <Pressable
          style={[styles.segmentBtn, activeTab === 'clubs' && styles.segmentBtnActive]}
          onPress={() => setActiveTab('clubs')}
        >
          <Ionicons
            name="people"
            size={16}
            color={activeTab === 'clubs' ? '#FFFFFF' : colors.textMuted}
          />
          <Text style={[styles.segmentText, activeTab === 'clubs' && styles.segmentTextActive]}>
            Clubs & Challenges
          </Text>
        </Pressable>

        <Pressable
          style={[styles.segmentBtn, activeTab === 'leaderboard' && styles.segmentBtnActive]}
          onPress={() => setActiveTab('leaderboard')}
        >
          <Ionicons
            name="trophy"
            size={16}
            color={activeTab === 'leaderboard' ? '#FFFFFF' : colors.textMuted}
          />
          <Text style={[styles.segmentText, activeTab === 'leaderboard' && styles.segmentTextActive]}>
            Leaderboard
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'clubs' ? (
          <>
            {/* Active Challenges */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Featured Challenges</Text>
              <Text style={styles.sectionAction}>Monthly</Text>
            </View>

            <View style={styles.challengesContainer}>
              {challenges.map((ch) => (
                <View key={ch.id} style={styles.challengeCard}>
                  <View style={styles.challengeTop}>
                    <View style={styles.badgeWrap}>
                      <Ionicons name="ribbon" size={16} color="#D97706" />
                      <Text style={styles.challengeBadge}>{ch.rewardBadge}</Text>
                    </View>
                    <Text style={styles.challengeDays}>{ch.daysLeft} days left</Text>
                  </View>

                  <Text style={styles.challengeTitle}>{ch.title}</Text>

                  <View style={styles.progressRow}>
                    <View style={styles.progressBarBg}>
                      <View style={[styles.progressBarFill, { width: `${ch.progressPercent}%` }]} />
                    </View>
                    <Text style={styles.progressText}>{ch.progressPercent}%</Text>
                  </View>

                  <View style={styles.challengeBottom}>
                    <Text style={styles.participantsText}>
                      👥 {ch.participantsCount} athletes participating
                    </Text>
                    <Pressable
                      style={styles.challengeJoinBtn}
                      onPress={() => handleJoinChallenge(ch.title)}
                    >
                      <Text style={styles.challengeJoinText}>Join</Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>

            {/* Fitness Clubs */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Fitness Clubs</Text>
              <Text style={styles.sectionAction}>{clubs.length} clubs</Text>
            </View>

            <View style={styles.clubsList}>
              {clubs.map((c) => (
                <View key={c.id} style={styles.clubCard}>
                  <View style={styles.clubHeader}>
                    <View style={styles.clubIcon}>
                      <Ionicons name="barbell" size={22} color={colors.primary} />
                    </View>
                    <View style={styles.clubInfo}>
                      <View style={styles.clubTitleRow}>
                        <Text style={styles.clubName}>{c.name}</Text>
                      </View>
                      <Text style={styles.clubMeta}>
                        {c.category} • {c.membersCount} members
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.clubDesc}>{c.description}</Text>

                  <View style={styles.clubFooter}>
                    <View style={styles.tagBadge}>
                      <Text style={styles.tagText}>{c.tag}</Text>
                    </View>

                    <Pressable
                      style={[styles.joinBtn, c.isJoined && styles.joinBtnJoined]}
                      onPress={() => handleToggleJoin(c.id, c.name, c.isJoined)}
                    >
                      <Text style={[styles.joinBtnText, c.isJoined && styles.joinBtnTextJoined]}>
                        {c.isJoined ? 'Joined ✓' : '+ Join Club'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          </>
        ) : (
          /* Leaderboard Tab */
          <View style={styles.leaderboardContainer}>
            <View style={styles.podiumBanner}>
              <Ionicons name="trophy" size={36} color="#EAAA08" />
              <Text style={styles.podiumTitle}>Weekly Fitness Champions</Text>
              <Text style={styles.podiumSub}>Ranked by active calories & workout consistency</Text>
            </View>

            <View style={styles.leaderboardList}>
              {leaderboard.map((m) => {
                const isTop3 = m.rank <= 3;
                const rankColor = m.rank === 1 ? '#EAAA08' : m.rank === 2 ? '#98A2B3' : m.rank === 3 ? '#B54708' : colors.textMuted;
                return (
                  <View
                    key={m.rank}
                    style={[styles.leaderboardRow, m.isCurrentUser && styles.leaderboardRowCurrent]}
                  >
                    <View style={styles.rankBadge}>
                      <Text style={[styles.rankText, isTop3 && { color: rankColor, fontWeight: '800' }]}>
                        {m.rank === 1 ? '🥇' : m.rank === 2 ? '🥈' : m.rank === 3 ? '🥉' : `#${m.rank}`}
                      </Text>
                    </View>

                    <View style={[styles.memberAvatar, m.isCurrentUser && { backgroundColor: colors.primary }]}>
                      <Text style={styles.memberAvatarText}>{m.avatarText}</Text>
                    </View>

                    <View style={styles.memberDetails}>
                      <Text style={[styles.memberName, m.isCurrentUser && { color: colors.primary, fontWeight: '800' }]}>
                        {m.name}
                      </Text>
                      <Text style={styles.memberScoreLabel}>Total Score</Text>
                    </View>

                    <Text style={styles.memberScore}>{m.score}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  headerSubtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  iconBtn: {
    padding: 6,
  },
  segmentContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 14,
    backgroundColor: '#E4EAE6',
    borderRadius: 14,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  segmentBtnActive: {
    backgroundColor: colors.primary,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  segmentTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  content: {
    padding: 20,
    gap: 18,
    paddingBottom: 40,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  sectionAction: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '700',
  },
  challengesContainer: {
    gap: 12,
  },
  challengeCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  challengeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF0C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  challengeBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B54708',
  },
  challengeDays: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '600',
  },
  challengeTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  progressBarBg: {
    flex: 1,
    height: 8,
    backgroundColor: colors.background,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  challengeBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  participantsText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  challengeJoinBtn: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
  },
  challengeJoinText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  clubsList: {
    gap: 12,
  },
  clubCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  clubHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  clubIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clubInfo: {
    flex: 1,
  },
  clubTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clubName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  clubMeta: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  clubDesc: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 18,
  },
  clubFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
  },
  tagBadge: {
    backgroundColor: colors.background,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  joinBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  joinBtnJoined: {
    backgroundColor: colors.primarySoft,
  },
  joinBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  joinBtnTextJoined: {
    color: colors.primary,
  },
  leaderboardContainer: {
    gap: 16,
  },
  podiumBanner: {
    backgroundColor: '#FEF0C7',
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#FEDF89',
  },
  podiumTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#B54708',
  },
  podiumSub: {
    fontSize: 12,
    color: '#93370D',
    textAlign: 'center',
  },
  leaderboardList: {
    gap: 10,
  },
  leaderboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  leaderboardRowCurrent: {
    borderColor: colors.primary,
    backgroundColor: '#F3FAF6',
  },
  rankBadge: {
    width: 28,
    alignItems: 'center',
  },
  rankText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMuted,
  },
  memberAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#123628',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  memberDetails: {
    flex: 1,
  },
  memberName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  memberScoreLabel: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  memberScore: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
  },
});
