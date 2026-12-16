// Boundary Screen: View 1v1 Club Challenge, Equalizer scoring, and Challenge Leaderboard (Use Case #33)
// Opened from: ClubScreen.tsx ("Leaderboard" / challenge card) or ClubDetailScreen.tsx ("View Challenge")
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<AuthStackParamList, 'ClubChallengeDetail'>;

export default function ClubChallengeDetailScreen(props: Props) {
  const navigation = props.navigation;
  const challenge = props.route.params.challenge;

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
        <Text style={styles.headerTitle}>Club Challenge</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.bannerCard}>
          <View style={styles.bannerTop}>
            <View style={styles.metricPill}>
              <Text style={styles.metricPillText}>{challenge.metric}</Text>
            </View>
            <Text style={styles.endsIn}>{challenge.endsIn}</Text>
          </View>

          <Text style={styles.challengeTitle}>{challenge.title}</Text>
          <Text style={styles.targetText}>
            Competing on: {challenge.metric} · Target: {challenge.target}
          </Text>

          <View style={styles.versusBox}>
            <View style={styles.clubSide}>
              <Text style={styles.clubLabel} numberOfLines={2}>
                {challenge.challengerClubName}
              </Text>
              <Text style={styles.clubScore}>{challenge.challengerScore}</Text>
              <Text style={styles.clubRawMeta}>
                {challenge.challengerRawScore} · {challenge.challengerMembersCount} members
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
              <Text style={styles.clubScore}>{challenge.opponentScore}</Text>
              <Text style={styles.clubRawMeta}>
                {challenge.opponentRawScore} · {challenge.opponentMembersCount} members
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
        </View>

        <View style={styles.equalizerCard}>
          <View style={styles.equalizerHeader}>
            <Ionicons name="scale-outline" size={18} color={colors.text} />
            <Text style={styles.equalizerTitle}>Balancing Equalizer Active</Text>
          </View>
          <Text style={styles.equalizerDesc}>
            Scores are normalized by each club&apos;s member count (Total Output ÷ Club Size) so large and small clubs compete on equal footing.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Challenge Leaderboard</Text>

          {challenge.leaderboard.map((entry) => (
            <View
              key={`${entry.rank}-${entry.name}`}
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
                </Text>
              </View>

              <Text style={styles.leaderScore}>{entry.score}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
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
  endsIn: {
    fontSize: 12,
    color: '#9CA3AF',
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
    marginBottom: 8,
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
    minHeight: 32,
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
});
