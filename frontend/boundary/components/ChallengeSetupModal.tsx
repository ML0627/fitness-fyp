// Reusable Modal for Creating Internal, 1v1, or Multi-Club Competitions with Searchable Opponent Picker
// Used by: ClubScreen.tsx, ClubDetailScreen.tsx
// Controller used: ClubController.ts (sharedClubController)
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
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
  CompetitionType,
  MAX_MULTI_CLUB_PARTICIPANTS,
  VerificationMode,
  sharedClubController,
} from '../../control/ClubController';
import { colors } from '../../theme/colors';
import PrimaryButton from './PrimaryButton';

interface ChallengeSetupModalProps {
  visible: boolean;
  adminClubs: Club[];
  initialHostClubId?: string;
  initialOpponent?: Club;
  onClose: () => void;
  onCreated: (challenge: ClubChallengeMatch) => void;
}

const FORMAT_OPTIONS: {
  type: CompetitionType;
  label: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    type: 'internal',
    label: 'Internal',
    subtitle: 'Own club only',
    icon: 'people-outline',
  },
  {
    type: '1v1',
    label: '1v1 Clash',
    subtitle: '2 clubs head-to-head',
    icon: 'flash-outline',
  },
  {
    type: 'multi_club',
    label: 'Multi-Club',
    subtitle: `3–${MAX_MULTI_CLUB_PARTICIPANTS} clubs cup`,
    icon: 'trophy-outline',
  },
];

const METRIC_OPTIONS = [
  {
    label: 'Effort Points (MET-Min)',
    defaultTarget: '150 pts / member',
    hint: 'Cross-sport equalizer — Yoga, HIIT, Gym, Run & Cycle compete fairly (Duration × MET).',
  },
  {
    label: 'Total Distance (km)',
    defaultTarget: '2.00 km / member',
    hint: 'Sensor-verified GPS distance (Run, Walk, Cycle) or Swimming laps only.',
  },
  {
    label: 'Active Minutes',
    defaultTarget: '30 min / member',
    hint: 'All exercises count (capped at 120 competitive mins/day per member).',
  },
  {
    label: 'Workouts Completed',
    defaultTarget: '2 sessions / member',
    hint: 'Rewards consistency across any workout type.',
  },
];

const VERIFICATION_MODES: {
  mode: VerificationMode;
  label: string;
  desc: string;
}[] = [
  {
    mode: 'standard',
    label: 'Standard (Capped)',
    desc: 'GPS + Live-Timed + Manual (120 min / 1,000 pts daily cap)',
  },
  {
    mode: 'strict',
    label: 'Strict (No Manual)',
    desc: 'Only GPS-verified & Live-Timed workouts count',
  },
];

const DURATION_OPTIONS = [3, 7, 14, 30];

const CATEGORY_FILTERS = [
  'All',
  'Running',
  'Cycling',
  'Gym',
  'Swimming',
  'Hiking',
  'Yoga',
  'HIIT',
  'Walking',
];

const MAX_OPPONENTS_MULTI = MAX_MULTI_CLUB_PARTICIPANTS - 1;

export default function ChallengeSetupModal({
  visible,
  adminClubs,
  initialHostClubId,
  initialOpponent,
  onClose,
  onCreated,
}: ChallengeSetupModalProps) {
  const [hostClubId, setHostClubId] = useState<string>('');
  const [competitionType, setCompetitionType] = useState<CompetitionType>('1v1');
  const [selectedOpponentIds, setSelectedOpponentIds] = useState<string[]>([]);
  const [opponentQuery, setOpponentQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedMetric, setSelectedMetric] = useState(METRIC_OPTIONS[0].label);
  const [challengeTarget, setChallengeTarget] = useState(METRIC_OPTIONS[0].defaultTarget);
  const [verificationMode, setVerificationMode] = useState<VerificationMode>('standard');
  const [durationDays, setDurationDays] = useState<number>(7);
  const [challengeTitle, setChallengeTitle] = useState('');
  const [formError, setFormError] = useState<string>('');

  // Reset form each time modal opens
  useEffect(() => {
    if (!visible) return;
    const defaultHost =
      (initialHostClubId && adminClubs.find((c) => c.id === initialHostClubId)?.id) ||
      adminClubs[0]?.id ||
      '';
    setHostClubId(defaultHost);

    if (initialOpponent && initialOpponent.id !== defaultHost) {
      setCompetitionType('1v1');
      setSelectedOpponentIds([initialOpponent.id]);
    } else {
      setCompetitionType('1v1');
      setSelectedOpponentIds([]);
    }

    setOpponentQuery('');
    setCategoryFilter('All');
    setSelectedMetric(METRIC_OPTIONS[0].label);
    setChallengeTarget(METRIC_OPTIONS[0].defaultTarget);
    setVerificationMode('standard');
    setDurationDays(7);
    setChallengeTitle('');
    setFormError('');
  }, [visible, initialHostClubId, initialOpponent, adminClubs]);

  const activeHostClub = useMemo(
    () => adminClubs.find((c) => c.id === hostClubId) ?? adminClubs[0],
    [adminClubs, hostClubId],
  );

  // Searchable opponent clubs filtered by keyword & sport category
  const candidateResults = useMemo(() => {
    if (!activeHostClub) return [];
    return sharedClubController.searchChallengeableClubs(
      activeHostClub.id,
      opponentQuery,
      categoryFilter,
    );
  }, [activeHostClub, opponentQuery, categoryFilter, visible]);

  const selectedOpponentClubs = useMemo(
    () =>
      selectedOpponentIds
        .map((id) => sharedClubController.getClubById(id))
        .filter((c): c is Club => Boolean(c)),
    [selectedOpponentIds],
  );

  function handleSwitchFormat(nextType: CompetitionType) {
    setFormError('');
    setCompetitionType(nextType);
    if (nextType === 'internal') {
      setSelectedOpponentIds([]);
    } else if (nextType === '1v1' && selectedOpponentIds.length > 1) {
      setSelectedOpponentIds([selectedOpponentIds[0]]);
    }
  }

  function handleSelectHostClub(nextHostId: string) {
    setFormError('');
    setHostClubId(nextHostId);
    // Remove the new host from selected opponents if it was picked
    setSelectedOpponentIds((prev) => prev.filter((id) => id !== nextHostId));
  }

  function handleToggleOpponent(clubId: string, canInvite: boolean, reason?: string) {
    if (!canInvite) {
      setFormError(reason || 'This club cannot be challenged right now.');
      return;
    }

    setFormError('');
    if (competitionType === '1v1') {
      setSelectedOpponentIds((prev) => (prev[0] === clubId ? [] : [clubId]));
      return;
    }

    setSelectedOpponentIds((prev) => {
      if (prev.includes(clubId)) {
        return prev.filter((id) => id !== clubId);
      }
      if (prev.length >= MAX_OPPONENTS_MULTI) {
        setFormError(
          `A Multi-Club Cup can include up to ${MAX_MULTI_CLUB_PARTICIPANTS} clubs total (your club + ${MAX_OPPONENTS_MULTI} invited clubs).`,
        );
        return prev;
      }
      return [...prev, clubId];
    });
  }

  function handleSubmit() {
    setFormError('');
    if (!activeHostClub) {
      setFormError('You must be an Admin of a club to create a challenge.');
      return;
    }

    const trimmedTitle = challengeTitle.trim();
    if (trimmedTitle.length < 3) {
      setFormError('Please enter a competition title (at least 3 characters).');
      return;
    }

    const trimmedTarget = challengeTarget.trim();
    if (!trimmedTarget) {
      setFormError('Please enter an equalized target.');
      return;
    }

    if (competitionType === '1v1' && selectedOpponentIds.length !== 1) {
      setFormError('Search and select 1 opponent club to challenge.');
      return;
    }

    if (competitionType === 'multi_club' && selectedOpponentIds.length < 2) {
      setFormError(
        `Select between 2 and ${MAX_OPPONENTS_MULTI} opponent clubs (3–${MAX_MULTI_CLUB_PARTICIPANTS} clubs total).`,
      );
      return;
    }

    const result = sharedClubController.createCompetition({
      hostClubId: activeHostClub.id,
      competitionType,
      opponentClubIds: selectedOpponentIds,
      title: trimmedTitle,
      metric: selectedMetric,
      target: trimmedTarget,
      durationDays,
      verificationMode,
    });

    if (!result.ok || !result.challenge) {
      setFormError(result.error || 'Cannot create competition. Please check your selection.');
      return;
    }

    onCreated(result.challenge);
  }

  const submitLabel =
    competitionType === 'internal'
      ? 'Start Internal Challenge'
      : competitionType === '1v1'
      ? 'Send Challenge Invite'
      : `Send Invites (${selectedOpponentIds.length} clubs)`;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.root}>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={10}>
            <Ionicons name="close" size={22} color={colors.text} />
          </Pressable>
          <Text style={styles.headerTitle}>New Club Competition</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Step 1: Host Club (Admin only) */}
          <Text style={styles.fieldLabel}>Hosting Club (Admin)</Text>
          {adminClubs.length > 1 ? (
            <View style={styles.chipGroup}>
              {adminClubs.map((club) => {
                const active = club.id === activeHostClub?.id;
                return (
                  <Pressable
                    key={club.id}
                    onPress={() => handleSelectHostClub(club.id)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {club.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : activeHostClub ? (
            <View style={styles.hostPill}>
              <Ionicons name="shield-checkmark-outline" size={16} color={colors.primary} />
              <Text style={styles.hostPillText}>
                {activeHostClub.name} · {activeHostClub.membersCount} members
              </Text>
            </View>
          ) : null}

          {/* Step 2: Competition Format */}
          <Text style={styles.fieldLabel}>Competition Format</Text>
          <View style={styles.formatRow}>
            {FORMAT_OPTIONS.map((opt) => {
              const active = competitionType === opt.type;
              return (
                <Pressable
                  key={opt.type}
                  onPress={() => handleSwitchFormat(opt.type)}
                  style={[styles.formatCard, active && styles.formatCardActive]}
                >
                  <Ionicons
                    name={opt.icon}
                    size={18}
                    color={active ? '#FFFFFF' : colors.text}
                  />
                  <Text style={[styles.formatTitle, active && styles.formatTitleActive]}>
                    {opt.label}
                  </Text>
                  <Text style={[styles.formatSub, active && styles.formatSubActive]}>
                    {opt.subtitle}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Rule summary banner */}
          <View style={styles.ruleBanner}>
            <Ionicons name="information-circle-outline" size={16} color={colors.textMuted} />
            <Text style={styles.ruleBannerText}>
              {competitionType === 'internal'
                ? 'Starts immediately for your club members only — no external invite needed.'
                : competitionType === '1v1'
                ? 'Sends an invite to the opponent club Admin (48h window). If declined, a 48h cooldown applies.'
                : `Invite 2–${MAX_OPPONENTS_MULTI} clubs (max ${MAX_MULTI_CLUB_PARTICIPANTS} total). Proceeds once at least 2 clubs accept — declining clubs drop out cleanly.`}
            </Text>
          </View>

          {/* Step 3: Searchable Opponent Club Picker (for 1v1 & Multi-Club) */}
          {competitionType !== 'internal' && (
            <View style={styles.opponentSection}>
              <View style={styles.opponentHeaderRow}>
                <Text style={styles.fieldLabel}>
                  {competitionType === '1v1' ? 'Search Opponent Club' : 'Invite Clubs'}
                </Text>
                <Text style={styles.selectionCounter}>
                  {competitionType === '1v1'
                    ? `${selectedOpponentIds.length}/1 selected`
                    : `${selectedOpponentIds.length}/${MAX_OPPONENTS_MULTI} invited (${selectedOpponentIds.length + 1}/${MAX_MULTI_CLUB_PARTICIPANTS} total)`}
                </Text>
              </View>

              {/* Selected opponents pills */}
              {selectedOpponentClubs.length > 0 && (
                <View style={styles.selectedTray}>
                  {selectedOpponentClubs.map((club) => (
                    <Pressable
                      key={club.id}
                      onPress={() => handleToggleOpponent(club.id, true)}
                      style={styles.selectedChip}
                    >
                      <Text style={styles.selectedChipText}>{club.name}</Text>
                      <Ionicons name="close" size={14} color="#FFFFFF" />
                    </Pressable>
                  ))}
                </View>
              )}

              {/* Search bar */}
              <View style={styles.searchBar}>
                <Ionicons name="search-outline" size={18} color="#9CA3AF" />
                <TextInput
                  value={opponentQuery}
                  onChangeText={setOpponentQuery}
                  placeholder="Search by club name, sport, or location..."
                  placeholderTextColor="#9CA3AF"
                  style={styles.searchInput}
                />
                {opponentQuery.length > 0 && (
                  <Pressable onPress={() => setOpponentQuery('')} hitSlop={8}>
                    <Ionicons name="close-circle" size={18} color="#9CA3AF" />
                  </Pressable>
                )}
              </View>

              {/* Sport category filter */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterRow}
              >
                {CATEGORY_FILTERS.map((cat) => {
                  const active = categoryFilter === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setCategoryFilter(cat)}
                      style={[styles.filterPill, active && styles.filterPillActive]}
                    >
                      <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Filtered club list */}
              <View style={styles.resultsList}>
                {candidateResults.length === 0 ? (
                  <View style={styles.emptySearchBox}>
                    <Text style={styles.emptySearchText}>
                      {opponentQuery.trim() || categoryFilter !== 'All'
                        ? 'No matching clubs found. Try another keyword or sport filter.'
                        : 'No other clubs available to challenge yet.'}
                    </Text>
                  </View>
                ) : (
                  candidateResults.map(({ club, eligibility }) => {
                    const isSelected = selectedOpponentIds.includes(club.id);
                    const disabled = !eligibility.canInvite && !isSelected;
                    return (
                      <Pressable
                        key={club.id}
                        onPress={() =>
                          handleToggleOpponent(
                            club.id,
                            eligibility.canInvite || isSelected,
                            eligibility.reason,
                          )
                        }
                        style={[
                          styles.clubRow,
                          isSelected && styles.clubRowSelected,
                          disabled && styles.clubRowDisabled,
                        ]}
                      >
                        <View style={styles.clubRowInfo}>
                          <View style={styles.clubRowTop}>
                            <Text style={styles.clubRowName} numberOfLines={1}>
                              {club.name}
                            </Text>
                            <View style={styles.sportBadge}>
                              <Text style={styles.sportBadgeText}>{club.category}</Text>
                            </View>
                          </View>
                          <Text style={styles.clubRowMeta}>
                            {club.membersCount} members · {club.location}
                          </Text>
                          {!eligibility.canInvite && eligibility.reason && (
                            <Text style={styles.unavailableText}>{eligibility.reason}</Text>
                          )}
                        </View>
                        <Ionicons
                          name={
                            isSelected
                              ? 'checkmark-circle'
                              : disabled
                              ? 'ban-outline'
                              : 'ellipse-outline'
                          }
                          size={22}
                          color={
                            isSelected
                              ? colors.primary
                              : disabled
                              ? '#9CA3AF'
                              : '#6B7280'
                          }
                        />
                      </Pressable>
                    );
                  })
                )}
              </View>
            </View>
          )}

          {/* Step 4: Metric, Anti-Cheat Mode & Duration */}
          <Text style={styles.fieldLabel}>Scoring Metric</Text>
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
          <Text style={styles.metricHint}>
            {METRIC_OPTIONS.find((m) => m.label === selectedMetric)?.hint}
          </Text>

          <Text style={styles.fieldLabel}>Anti-Cheat Verification Mode</Text>
          <View style={styles.verifyRow}>
            {VERIFICATION_MODES.map((opt) => {
              const active = verificationMode === opt.mode;
              return (
                <Pressable
                  key={opt.mode}
                  onPress={() => setVerificationMode(opt.mode)}
                  style={[styles.verifyCard, active && styles.verifyCardActive]}
                >
                  <Text style={[styles.verifyTitle, active && styles.verifyTitleActive]}>
                    {opt.label}
                  </Text>
                  <Text style={[styles.verifyDesc, active && styles.verifyDescActive]}>
                    {opt.desc}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>Duration</Text>
          <View style={styles.chipGroup}>
            {DURATION_OPTIONS.map((days) => {
              const active = durationDays === days;
              return (
                <Pressable
                  key={days}
                  onPress={() => setDurationDays(days)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {days} days
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>Competition Title</Text>
          <TextInput
            value={challengeTitle}
            onChangeText={setChallengeTitle}
            placeholder={
              competitionType === 'internal'
                ? 'e.g. Monthly Club 30K Push'
                : competitionType === '1v1'
                ? 'e.g. Weekend 50K Club Clash'
                : 'e.g. East Coast Multi-Club Cup'
            }
            placeholderTextColor="#9CA3AF"
            style={styles.input}
          />

          <Text style={styles.fieldLabel}>Equalized Target (Per Member)</Text>
          <TextInput
            value={challengeTarget}
            onChangeText={setChallengeTarget}
            placeholder="e.g. 0.50 km / member"
            placeholderTextColor="#9CA3AF"
            style={styles.input}
          />

          {formError ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
              <Text style={styles.errorText}>{formError}</Text>
            </View>
          ) : null}

          <View style={styles.footer}>
            <PrimaryButton label={submitLabel} onPress={handleSubmit} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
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
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeBtn: {
    width: 36,
    height: 36,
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
  body: {
    padding: 20,
    gap: 12,
    paddingBottom: 36,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginTop: 4,
  },
  hostPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  hostPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  formatRow: {
    flexDirection: 'row',
    gap: 8,
  },
  formatCard: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    padding: 12,
    gap: 4,
    alignItems: 'flex-start',
  },
  formatCardActive: {
    backgroundColor: '#1C1C1E',
    borderColor: '#1C1C1E',
  },
  formatTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  formatTitleActive: {
    color: '#FFFFFF',
  },
  formatSub: {
    fontSize: 11,
    color: colors.textMuted,
  },
  formatSubActive: {
    color: '#D1D5DB',
  },
  ruleBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 12,
  },
  ruleBannerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textMuted,
  },
  opponentSection: {
    gap: 10,
  },
  opponentHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectionCounter: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  selectedTray: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1C1C1E',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  selectedChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
    backgroundColor: '#FFFFFF',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  filterPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  resultsList: {
    gap: 8,
  },
  emptySearchBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  emptySearchText: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
  },
  clubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  clubRowSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  clubRowDisabled: {
    opacity: 0.6,
    backgroundColor: '#F9FAFB',
  },
  clubRowInfo: {
    flex: 1,
    gap: 3,
  },
  clubRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clubRowName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    flexShrink: 1,
  },
  sportBadge: {
    backgroundColor: '#E5E7EB',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  sportBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text,
  },
  clubRowMeta: {
    fontSize: 12,
    color: colors.textMuted,
  },
  unavailableText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.danger,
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
  metricHint: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textMuted,
    marginTop: -4,
  },
  verifyRow: {
    flexDirection: 'row',
    gap: 8,
  },
  verifyCard: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  verifyCardActive: {
    backgroundColor: '#1C1C1E',
    borderColor: '#1C1C1E',
  },
  verifyTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
  },
  verifyTitleActive: {
    color: '#FFFFFF',
  },
  verifyDesc: {
    fontSize: 11,
    lineHeight: 15,
    color: colors.textMuted,
  },
  verifyDescActive: {
    color: '#D1D5DB',
  },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.text,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerSoft,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
  },
  footer: {
    marginTop: 12,
  },
});
