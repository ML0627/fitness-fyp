// Boundary Screen: View Club Competition (Internal, 1v1 Clash, or Multi-Club Cup), Invite Status, Equalizer & Leaderboard (Use Case #33)
// Opened from: ClubScreen.tsx or ClubDetailScreen.tsx
// Controller used: ClubController.ts (sharedClubController)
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
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ClubChallengeMatch,
  sharedClubController,
} from '../control/ClubController';
import {
  MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY,
  MAX_COMPETITIVE_MINUTES_PER_DAY,
  VERIFICATION_LABELS,
} from '../control/RecordController';
import { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import DeclineInviteModal from './components/DeclineInviteModal';

type Props = NativeStackScreenProps<AuthStackParamList, 'ClubChallengeDetail'>;

export default function ClubChallengeDetailScreen(props: Props) {
  const navigation = props.navigation;
  const isGuest = Boolean(props.route.params.isGuest);
  const initialChallenge = props.route.params.challenge;

  const [challenge, setChallenge] = useState<ClubChallengeMatch>(
    () => sharedClubController.getClubChallengeById(initialChallenge.id) ?? initialChallenge,
  );
  const [declineTarget, setDeclineTarget] = useState<{
    clubId: string;
    clubName: string;
  } | null>(null);

  useFocusEffect(
    useCallback(() => {
      const latest = sharedClubController.getClubChallengeById(initialChallenge.id);
      if (latest) {
        setChallenge(latest);
      }
    }, [initialChallenge.id]),
  );

  const adminClubs = isGuest ? [] : sharedClubController.getAdminClubs();
  const adminClubIds = new Set(adminClubs.map((c) => c.id));
  const isHostAdmin = !isGuest && adminClubIds.has(challenge.hostClubId);

  // Pending invites on this competition that the current user can respond to as Admin
  const actionablePendingEntries =
    challenge.status === 'pending' || challenge.status === 'active'
      ? challenge.participants.filter(
          (p) => p.inviteStatus === 'pending' && adminClubIds.has(p.clubId),
        )
      : [];

  const acceptedParticipants = challenge.participants.filter(
    (p) => p.inviteStatus === 'accepted',
  );
  const declinedParticipants = challenge.participants.filter(
    (p) => p.inviteStatus === 'declined',
  );

  const formatLabel =
    challenge.competitionType === 'internal'
      ? 'Internal Club Challenge'
      : challenge.competitionType === 'multi_club'
      ? `Multi-Club Cup (${acceptedParticipants.length}/${challenge.participants.length} joined)`
      : '1v1 Club Clash';

  const statusLabel =
    challenge.status === 'active'
      ? 'LIVE'
      : challenge.status === 'pending'
      ? 'PENDING INVITE'
      : challenge.status === 'declined'
      ? 'DECLINED'
      : challenge.status === 'withdrawn'
      ? 'WITHDRAWN'
      : challenge.status === 'expired'
      ? 'EXPIRED'
      : 'COMPLETED';

  function refreshChallenge(updated?: ClubChallengeMatch) {
    if (updated) {
      setChallenge(updated);
      return;
    }
    const latest = sharedClubController.getClubChallengeById(challenge.id);
    if (latest) {
      setChallenge(latest);
    }
  }

  function handleAccept(clubId: string) {
    const updated = sharedClubController.acceptClubInvite(challenge.id, clubId);
    refreshChallenge(updated);
    if (updated) {
      const msg =
        updated.status === 'active'
          ? `"${updated.title}" is now LIVE! Member counts have been locked for fair Equalizer scoring.`
          : `Accepted "${updated.title}".`;
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined') window.alert(msg);
      } else {
        Alert.alert('Invite Accepted', msg);
      }
    }
  }

  function handleDecline(clubId: string, clubName: string) {
    setDeclineTarget({ clubId, clubName });
  }

  function handleConfirmDecline(reason: string) {
    if (!declineTarget) return;
    const updated = sharedClubController.declineClubInvite(
      challenge.id,
      declineTarget.clubId,
      reason,
    );
    refreshChallenge(updated);
    setDeclineTarget(null);
  }

  function handleWithdraw() {
    if (Platform.OS === 'web') {
      if (
        typeof window === 'undefined' ||
        window.confirm(`Withdraw "${challenge.title}" before it starts?`)
      ) {
        const updated = sharedClubController.withdrawCompetition(challenge.id);
        refreshChallenge(updated);
      }
      return;
    }

    Alert.alert(
      'Withdraw Invite',
      `Cancel "${challenge.title}" before it starts?`,
      [
        { text: 'Keep Pending', style: 'cancel' },
        {
          text: 'Withdraw',
          style: 'destructive',
          onPress: () => {
            const updated = sharedClubController.withdrawCompetition(challenge.id);
            refreshChallenge(updated);
          },
        },
      ],
    );
  }

  function handleFlagEntry(participantName: string, clubName: string) {
    const applyFlag = () => {
      const updated = sharedClubController.flagLeaderboardEntry(
        challenge.id,
        participantName,
        clubName,
      );
      refreshChallenge(updated);
    };

    if (Platform.OS === 'web') {
      if (
        typeof window === 'undefined' ||
        window.confirm(`Flag and zero out ${participantName}'s score as an outlier?`)
      ) {
        applyFlag();
      }
      return;
    }

    Alert.alert(
      'Flag Suspicious Entry',
      `Remove ${participantName}'s points from this competition leaderboard?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Flag & Remove', style: 'destructive', onPress: applyFlag },
      ],
    );
  }

  const hostEntry = challenge.participants[0];
  const opponentEntry = challenge.participants[1];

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
        <Text style={styles.headerTitle}>Club Competition</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.bannerCard}>
          <View style={styles.bannerTop}>
            <View style={styles.bannerPillRow}>
              <View style={styles.metricPill}>
                <Text style={styles.metricPillText}>{formatLabel}</Text>
              </View>
              <View
                style={[
                  styles.statusPill,
                  challenge.status === 'active' && styles.statusPillLive,
                  (challenge.status === 'declined' ||
                    challenge.status === 'withdrawn' ||
                    challenge.status === 'expired') &&
                    styles.statusPillMuted,
                ]}
              >
                <Text style={styles.statusPillText}>{statusLabel}</Text>
              </View>
              <View style={styles.verifyModePill}>
                <Ionicons name="shield-checkmark-outline" size={11} color="#FFFFFF" />
                <Text style={styles.verifyModePillText}>
                  {challenge.verificationMode === 'strict'
                    ? 'Strict · Live/Sensor Only'
                    : 'Standard · Capped'}
                </Text>
              </View>
            </View>
          </View>

          <Text style={styles.challengeTitle}>{challenge.title}</Text>
          <Text style={styles.targetText}>
            {challenge.metric} · Target: {challenge.target} · {challenge.endsIn}
          </Text>

          {challenge.competitionType === 'internal' ? (
            <View style={styles.singleClubBox}>
              <Text style={styles.clubLabel}>{challenge.hostClubName}</Text>
              <Text style={styles.clubScore}>{challenge.challengerScore}</Text>
              <Text style={styles.clubRawMeta}>
                {challenge.challengerRawScore} · {hostEntry?.membersCountSnapshot ?? challenge.challengerMembersCount} members · Internal Event
              </Text>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFillWhite,
                    { width: `${challenge.challengerProgress}%` },
                  ]}
                />
              </View>
            </View>
          ) : challenge.competitionType === '1v1' ? (
            <View style={styles.versusBox}>
              <View style={styles.clubSide}>
                <Text style={styles.clubLabel} numberOfLines={2}>
                  {challenge.challengerClubName}
                </Text>
                <Text style={styles.clubScore}>{challenge.challengerScore}</Text>
                <Text style={styles.clubRawMeta}>
                  {challenge.challengerRawScore} · {hostEntry?.membersCountSnapshot ?? challenge.challengerMembersCount} members
                </Text>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFillWhite,
                      { width: `${challenge.challengerProgress}%` },
                    ]}
                  />
                </View>
              </View>

              <Text style={styles.vsText}>VS</Text>

              <View style={styles.clubSide}>
                <Text style={styles.clubLabel} numberOfLines={2}>
                  {challenge.opponentClubName}
                </Text>
                <Text style={styles.clubScore}>
                  {opponentEntry?.inviteStatus === 'pending'
                    ? 'Pending...'
                    : opponentEntry?.inviteStatus === 'declined'
                    ? 'Declined'
                    : challenge.opponentScore}
                </Text>
                <Text style={styles.clubRawMeta}>
                  {opponentEntry?.inviteStatus === 'declined'
                    ? opponentEntry.declineReason || 'Declined by admin'
                    : `${challenge.opponentRawScore} · ${opponentEntry?.membersCountSnapshot ?? challenge.opponentMembersCount} members`}
                </Text>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFillMuted,
                      { width: `${challenge.opponentProgress}%` },
                    ]}
                  />
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.multiClubBox}>
              <Text style={styles.multiClubCaption}>
                Min {challenge.minClubsRequired} clubs required · Max {challenge.maxClubs} clubs
              </Text>
              {challenge.participants.map((p, idx) => (
                <View key={p.clubId} style={styles.multiClubRow}>
                  <View style={styles.multiClubLeft}>
                    <Text style={styles.multiClubRank}>#{idx + 1}</Text>
                    <View style={styles.multiClubInfo}>
                      <Text style={styles.multiClubName} numberOfLines={1}>
                        {p.clubName} {p.isHost ? '(Host)' : ''}
                      </Text>
                      <Text style={styles.multiClubMeta}>
                        {p.membersCountSnapshot} members · {p.category}
                        {p.inviteStatus === 'declined' && p.declineReason
                          ? ` · ${p.declineReason}`
                          : ''}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.multiClubRight}>
                    {p.inviteStatus === 'accepted' ? (
                      <Text style={styles.multiClubScore}>{p.equalizedScore}</Text>
                    ) : (
                      <View
                        style={[
                          styles.inviteStatusChip,
                          p.inviteStatus === 'declined' && styles.inviteStatusDeclined,
                        ]}
                      >
                        <Text style={styles.inviteStatusChipText}>
                          {p.inviteStatus.toUpperCase()}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Actionable Invite Response Card (for invited club Admin) */}
        {actionablePendingEntries.map((entry) => (
          <View key={entry.clubId} style={styles.responseCard}>
            <View style={styles.responseHeader}>
              <Ionicons name="mail-unread-outline" size={18} color={colors.primary} />
              <Text style={styles.responseTitle}>
                Invite for {entry.clubName}
              </Text>
            </View>
            <Text style={styles.responseDesc}>
              {challenge.hostClubName} invited {entry.clubName} to a {challenge.durationDays}-day {challenge.metric} competition. Accepting locks your current roster size ({entry.membersCountSnapshot} members) for Equalizer scoring.
            </Text>
            <View style={styles.responseActions}>
              <Pressable
                onPress={() => handleAccept(entry.clubId)}
                style={styles.acceptBtn}
              >
                <Text style={styles.acceptBtnText}>Accept Challenge</Text>
              </Pressable>
              <Pressable
                onPress={() => handleDecline(entry.clubId, entry.clubName)}
                style={styles.declineBtn}
              >
                <Text style={styles.declineBtnText}>Decline</Text>
              </Pressable>
            </View>
          </View>
        ))}

        {/* Host Withdraw button while still pending */}
        {isHostAdmin && challenge.status === 'pending' && (
          <Pressable onPress={handleWithdraw} style={styles.withdrawBtn}>
            <Ionicons name="close-circle-outline" size={18} color={colors.danger} />
            <Text style={styles.withdrawBtnText}>Withdraw Pending Invite</Text>
          </Pressable>
        )}

        {/* Decline / Multi-Club Resilience Notice */}
        {declinedParticipants.length > 0 && (
          <View style={styles.noticeCard}>
            <Ionicons name="information-circle-outline" size={18} color={colors.text} />
            <Text style={styles.noticeText}>
              {challenge.competitionType === 'multi_club' && challenge.status !== 'declined'
                ? `${declinedParticipants.length} club(s) declined and dropped out cleanly. The Multi-Club Cup continues as long as at least ${challenge.minClubsRequired} clubs accept.`
                : `Declined by ${declinedParticipants.map((d) => `${d.clubName} (${d.declineReason || 'Declined'})`).join(', ')}. A 48-hour cooldown applies before re-inviting.`}
            </Text>
          </View>
        )}

        <View style={styles.equalizerCard}>
          <View style={styles.equalizerHeader}>
            <Ionicons name="scale-outline" size={18} color={colors.text} />
            <Text style={styles.equalizerTitle}>Balancing Equalizer & Anti-Cheat Rules</Text>
          </View>
          <Text style={styles.equalizerDesc}>
            • Roster Lock: Scores divide by each club&apos;s locked member count at kickoff (Total ÷ Club Size).
            {'\n'}• Daily Cap: Max {MAX_COMPETITIVE_MINUTES_PER_DAY} active min / {MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY} Effort Points per member per day count toward competitions.
            {'\n'}• Verification: {challenge.verificationMode === 'strict' ? 'Strict mode — only GPS-verified & Live-Timed workouts count (Manual logs excluded).' : 'Standard mode — all sports count via MET Effort Points with GPS speed sanity checks.'}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {challenge.competitionType === 'internal'
              ? 'Club Member Leaderboard'
              : 'Challenge Leaderboard'}
          </Text>

          {challenge.leaderboard.length === 0 ? (
            <View style={styles.emptyLeaderBox}>
              <Text style={styles.emptyLeaderText}>
                Leaderboard updates once accepted clubs start logging workouts.
              </Text>
            </View>
          ) : (
            challenge.leaderboard.map((entry) => (
              <View
                key={`${entry.rank}-${entry.name}-${entry.clubName}`}
                style={[
                  styles.leaderRow,
                  entry.isCurrentUser && styles.leaderRowHighlight,
                ]}
              >
                <Text style={styles.rankText}>#{entry.rank}</Text>

                <View
                  style={[
                    styles.avatar,
                    entry.isCurrentUser && styles.avatarHighlight,
                  ]}
                >
                  <Text style={styles.avatarText}>{entry.avatarText}</Text>
                </View>

                <View style={styles.leaderInfo}>
                  <Text style={styles.leaderName}>{entry.name}</Text>
                  <Text style={styles.leaderClub} numberOfLines={1}>
                    {entry.clubName}
                    {entry.lastVerificationTier
                      ? ` · ${VERIFICATION_LABELS[entry.lastVerificationTier]}`
                      : ''}
                  </Text>
                </View>

                <View style={styles.leaderRightCol}>
                  <Text
                    style={[
                      styles.leaderScore,
                      entry.flagged && styles.leaderScoreFlagged,
                    ]}
                  >
                    {entry.score}
                  </Text>
                  {isHostAdmin && !entry.flagged && entry.numericScore > 0 && (
                    <Pressable
                      onPress={() => handleFlagEntry(entry.name, entry.clubName)}
                      hitSlop={8}
                      style={styles.flagBtn}
                    >
                      <Ionicons name="flag-outline" size={13} color={colors.danger} />
                      <Text style={styles.flagBtnText}>Flag</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
      <DeclineInviteModal
        visible={declineTarget !== null}
        challengeTitle={challenge.title}
        clubName={declineTarget?.clubName ?? ''}
        onCancel={() => setDeclineTarget(null)}
        onConfirm={handleConfirmDecline}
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
    gap: 18,
    paddingBottom: 36,
  },
  bannerCard: {
    backgroundColor: '#000000',
    borderRadius: 20,
    padding: 20,
    gap: 10,
  },
  bannerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bannerPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  metricPill: {
    backgroundColor: '#27272A',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  metricPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statusPill: {
    backgroundColor: '#D97706',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusPillLive: {
    backgroundColor: '#12B76A',
  },
  statusPillMuted: {
    backgroundColor: '#52525B',
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  verifyModePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#1E3A8A',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  verifyModePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  challengeTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  targetText: {
    fontSize: 13,
    color: '#D1D5DB',
    marginBottom: 6,
  },
  singleClubBox: {
    backgroundColor: '#18181B',
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  versusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#18181B',
    borderRadius: 14,
    padding: 14,
  },
  clubSide: {
    flex: 1,
    gap: 6,
  },
  clubLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#D1D5DB',
    minHeight: 20,
  },
  clubScore: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  clubRawMeta: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  multiClubBox: {
    backgroundColor: '#18181B',
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  multiClubCaption: {
    fontSize: 11,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  multiClubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#27272A',
  },
  multiClubLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  multiClubRank: {
    width: 24,
    fontSize: 13,
    fontWeight: '800',
    color: '#D1D5DB',
  },
  multiClubInfo: {
    flex: 1,
    gap: 2,
  },
  multiClubName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  multiClubMeta: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  multiClubRight: {
    alignItems: 'flex-end',
  },
  multiClubScore: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  inviteStatusChip: {
    backgroundColor: '#D97706',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  inviteStatusDeclined: {
    backgroundColor: '#52525B',
  },
  inviteStatusChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  responseCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  responseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  responseTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  responseDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
  },
  responseActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  acceptBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  declineBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.danger,
  },
  withdrawBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
  },
  withdrawBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.danger,
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FEF3C7',
    borderRadius: 14,
    padding: 14,
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: colors.text,
  },
  equalizerCard: {
    backgroundColor: '#F3F4F6',
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  equalizerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  equalizerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  equalizerDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#3F3F46',
    overflow: 'hidden',
  },
  progressFillWhite: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 3,
  },
  progressFillMuted: {
    height: '100%',
    backgroundColor: '#9CA3AF',
    borderRadius: 3,
  },
  vsText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#9CA3AF',
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 2,
  },
  emptyLeaderBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  emptyLeaderText: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
  },
  leaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    gap: 12,
  },
  leaderRowHighlight: {
    borderWidth: 1.5,
    borderColor: '#1C1C1E',
    backgroundColor: '#FFFFFF',
  },
  rankText: {
    width: 28,
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#6B7280',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarHighlight: {
    backgroundColor: '#1C1C1E',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  leaderInfo: {
    flex: 1,
    gap: 2,
  },
  leaderName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  leaderClub: {
    fontSize: 12,
    color: colors.textMuted,
  },
  leaderScore: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  leaderScoreFlagged: {
    color: colors.danger,
  },
  leaderRightCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  flagBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: '#FEF2F2',
  },
  flagBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.danger,
  },
});
