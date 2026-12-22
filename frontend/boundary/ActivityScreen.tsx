// # Actor: Registered User / Guest (US #27 View Workout History; Guest locked teaser)
// Boundary Screen for Use Case #27: View Workout History & Weekly Activity
// Opened from: MainTabNavigator ("Activity" tab)
// Controller used: ActivityController.ts
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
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
  ActivityController,
  ActivityHistoryItem,
} from '../control/ActivityController';
import {
  GuestRestrictedFeature,
  guestController,
} from '../control/GuestController';
import { Account } from '../entity/Account';
import { colors } from '../theme/colors';
import GuestSignUpModal from './components/GuestSignUpModal';
import PrimaryButton from './components/PrimaryButton';

const activityController = new ActivityController();

interface ActivityScreenProps {
  navigation?: any;
  route?: {
    params?: {
      user?: Account;
      isGuest?: boolean;
    };
  };
}

export default function ActivityScreen(props: ActivityScreenProps) {
  const navigation = props.navigation;
  const route = props.route;
  const isGuest = guestController.isGuest(route?.params?.user, route?.params?.isGuest);
  const [guestModalFeature, setGuestModalFeature] =
    useState<GuestRestrictedFeature | null>(null);

  function navigateToAuth(screen: 'SignUp' | 'Login') {
    setGuestModalFeature(null);
    const parentNav = navigation?.getParent?.();
    if (parentNav?.navigate) {
      parentNav.navigate(screen);
    } else if (navigation?.navigate) {
      navigation.navigate(screen);
    }
  }
  // Refresh weekly overview and workout history whenever user focuses Activity tab
  const [weeklySummary, setWeeklySummary] = useState(() =>
    activityController.getWeeklySummary(),
  );
  const [allHistory, setAllHistory] = useState<ActivityHistoryItem[]>(() =>
    activityController.getActivityHistory(),
  );

  useFocusEffect(
    useCallback(() => {
      setWeeklySummary(activityController.getWeeklySummary());
      setAllHistory(activityController.getActivityHistory());
    }, []),
  );

  const [selectedFilter, setSelectedFilter] = useState<string>('All');
  const filters = ['All', 'Running', 'Strength', 'Cardio', 'Mobility'];

  // Filter workout list by the selected category chip
  const filteredHistory: ActivityHistoryItem[] = [];
  for (let i = 0; i < allHistory.length; i++) {
    const item = allHistory[i];
    if (selectedFilter === 'All') {
      filteredHistory.push(item);
    } else if (item.category.toLowerCase() === selectedFilter.toLowerCase()) {
      filteredHistory.push(item);
    }
  }

  // Show popup with full workout details when user taps a row
  function handleItemPress(item: ActivityHistoryItem) {
    let details =
      'Category: ' + item.category +
      '\nDate: ' + item.date +
      '\nDuration: ' + item.duration +
      '\nCalories Burned: ' + item.calories + ' kcal' +
      '\nEffort Points: ' + item.effortPoints + ' pts (MET-Min)' +
      '\nVerification: ' + item.verificationLabel;
    if (item.tag) {
      details = details + '\nDetails: ' + item.tag;
    }
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') window.alert(`${item.title}\n\n${details}`);
    } else {
      Alert.alert(item.title, details);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Activity & Analytics</Text>
          <Text style={styles.headerSubtitle}>
            {isGuest
              ? 'Preview analytics — sign up to track your progress'
              : 'Your workout progress & personal records'}
          </Text>
        </View>
        <Pressable
          style={styles.headerIconBtn}
          onPress={() => {
            if (isGuest) {
              setGuestModalFeature('export_stats');
            } else {
              Alert.alert('Export Stats', 'Exporting workout logs in PDF / CSV format.');
            }
          }}
        >
          <Ionicons name="share-outline" size={22} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Weekly Performance Overview Card */}
        <View style={styles.weeklyCard}>
          <View style={styles.weeklyHeader}>
            <View>
              <Text style={styles.weeklyTitle}>Weekly Overview</Text>
              <Text style={styles.weeklySubtitle}>Goal Completion: {weeklySummary.dailyGoalAchievementPercent}%</Text>
            </View>
            <View style={styles.streakBadge}>
              <Ionicons name="flame" size={14} color="#F04438" />
              <Text style={styles.streakBadgeText}>0-Day Streak</Text>
            </View>
          </View>

          {/* Bar Chart Representation */}
          <View style={styles.chartContainer}>
            {weeklySummary.dailyBars.map((bar, i) => (
              <View key={i} style={styles.barCol}>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { height: `${bar.heightPercent}%` },
                      bar.active && styles.barFillActive,
                    ]}
                  />
                </View>
                <Text style={[styles.barDayLabel, bar.active && styles.barDayLabelActive]}>
                  {bar.day}
                </Text>
              </View>
            ))}
          </View>

          {/* Key Summary Stats */}
          <View style={styles.summaryStatsRow}>
            <View style={styles.summaryStatItem}>
              <Text style={styles.summaryStatNum}>{weeklySummary.totalWorkouts}</Text>
              <Text style={styles.summaryStatLabel}>Workouts</Text>
            </View>
            <View style={styles.summaryStatDivider} />
            <View style={styles.summaryStatItem}>
              <Text style={styles.summaryStatNum}>{weeklySummary.totalDurationMinutes}m</Text>
              <Text style={styles.summaryStatLabel}>Total Time</Text>
            </View>
            <View style={styles.summaryStatDivider} />
            <View style={styles.summaryStatItem}>
              <Text style={styles.summaryStatNum}>{weeklySummary.totalEffortPoints.toLocaleString()}</Text>
              <Text style={styles.summaryStatLabel}>Effort Pts</Text>
            </View>
            <View style={styles.summaryStatDivider} />
            <View style={styles.summaryStatItem}>
              <Text style={styles.summaryStatNum}>{weeklySummary.totalCalories.toLocaleString()}</Text>
              <Text style={styles.summaryStatLabel}>Calories</Text>
            </View>
          </View>
        </View>

        {/* Filter Categories */}
        <View style={styles.filterRow}>
          {filters.map((filter) => {
            const isSelected = selectedFilter === filter;
            return (
              <Pressable
                key={filter}
                style={[styles.filterChip, isSelected && styles.filterChipSelected]}
                onPress={() => setSelectedFilter(filter)}
              >
                <Text style={[styles.filterChipText, isSelected && styles.filterChipTextSelected]}>
                  {filter}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {isGuest ? (
          <View style={styles.guestLockCard}>
            <View style={styles.guestLockBadge}>
              <Ionicons name="lock-closed" size={12} color={colors.primary} />
              <Text style={styles.guestLockBadgeText}>Members Only</Text>
            </View>
            <Text style={styles.guestLockTitle}>
              Unlock Full Activity & Workout History
            </Text>
            <Text style={styles.guestLockDesc}>
              Create a free ClubFit account to record workouts, build daily streaks, filter past sessions, and export your stats.
            </Text>
            <View style={styles.guestLockActions}>
              <PrimaryButton
                label="Create Free Account"
                onPress={() => navigateToAuth('SignUp')}
                style={styles.guestLockBtn}
              />
              <PrimaryButton
                label="Log In"
                variant="outline"
                onPress={() => navigateToAuth('Login')}
                style={styles.guestLockBtn}
              />
            </View>
          </View>
        ) : (
          <>
            {/* History List */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Workout History</Text>
              <Text style={styles.sectionCount}>{filteredHistory.length} recorded</Text>
            </View>

            <View style={styles.historyList}>
              {filteredHistory.map((item) => (
                <Pressable
                  key={item.id}
                  style={styles.historyCard}
                  onPress={() => handleItemPress(item)}
                >
                  <View style={[styles.historyIcon, { backgroundColor: item.iconBg }]}>
                    <Ionicons name={item.icon} size={22} color={colors.primary} />
                  </View>

                  <View style={styles.historyDetails}>
                    <Text style={styles.historyTitle}>{item.title}</Text>
                    <Text style={styles.historyMeta}>
                      {item.date} • {item.duration}
                    </Text>
                    {item.tag ? (
                      <View style={styles.tagWrap}>
                        <Text style={styles.tagText}>{item.tag}</Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.historyRight}>
                    <Text style={styles.historyCalories}>+{item.effortPoints} pts</Text>
                    <Text style={styles.historyCalUnit}>{item.calories} kcal</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </ScrollView>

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
  headerIconBtn: {
    padding: 6,
  },
  content: {
    padding: 20,
    gap: 18,
    paddingBottom: 40,
  },
  weeklyCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 16,
  },
  weeklyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  weeklyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  weeklySubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3F2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  streakBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D92D20',
  },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 120,
    paddingTop: 10,
    paddingHorizontal: 6,
  },
  barCol: {
    alignItems: 'center',
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
    gap: 6,
  },
  barTrack: {
    width: 22,
    height: 85,
    backgroundColor: colors.background,
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    backgroundColor: '#A3D9C4',
    borderRadius: 6,
  },
  barFillActive: {
    backgroundColor: colors.primary,
  },
  barDayLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  barDayLabelActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  summaryStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    padding: 12,
    borderRadius: 14,
  },
  summaryStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryStatNum: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  summaryStatLabel: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  summaryStatDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.border,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  filterChipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  sectionCount: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '600',
  },
  historyList: {
    gap: 10,
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  historyIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyDetails: {
    flex: 1,
    gap: 3,
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  historyMeta: {
    fontSize: 12,
    color: colors.textMuted,
  },
  tagWrap: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 2,
  },
  tagText: {
    fontSize: 10,
    color: colors.primary,
    fontWeight: '700',
  },
  historyRight: {
    alignItems: 'flex-end',
  },
  historyCalories: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  historyCalUnit: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
  guestLockCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  guestLockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  guestLockBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  guestLockTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  guestLockDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
  },
  guestLockActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  guestLockBtn: {
    flex: 1,
  },
});
