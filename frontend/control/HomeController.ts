// # Actor: Registered User (Home Dashboard Stats, Club Pulse & Reminders)
// Controller for Home Dashboard
// Called by: HomeScreen.tsx
// Entities / Controllers used: Account.ts, RecordController.ts, ClubController.ts, ActivityController.ts, ReceiveNotificationController.ts
import { Ionicons } from '@expo/vector-icons';
import { Account } from '../entity/Account';
import { ActivityController } from './ActivityController';
import {
  Club,
  ClubChallengeMatch,
  sharedClubController,
} from './ClubController';
import {
  sharedReceiveNotificationController,
  WeekDay,
} from './ReceiveNotificationController';
import {
  MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY,
  MAX_COMPETITIVE_MINUTES_PER_DAY,
  sharedRecordController,
} from './RecordController';

export interface DailyActivityStats {
  caloriesBurned: number;
  caloriesTarget: number;
  activeMinutes: number;
  activeMinutesTarget: number;
  effortPoints: number;
  effortPointsTarget: number;
  workoutsToday: number;
  dailyMinutesRemaining: number;
  dailyPointsRemaining: number;
  weeklyWorkouts: number;
  weeklyEffortPoints: number;
  dailyBars: { day: string; heightPercent: number; active: boolean }[];
  joinedClubsCount: number;
}

export interface ClubHomeSnapshot {
  primaryClub?: Club;
  joinedClubsCount: number;
  totalClubsCount: number;
  activeChallengesCount: number;
  pendingInvitesCount: number;
  actionableAdminInvitesCount: number;
  isClubAdmin: boolean;
}

export interface ClubPulseFeedItem {
  id: string;
  kind: 'workout' | 'post' | 'self';
  avatarText: string;
  actorName: string;
  clubName: string;
  clubId?: string;
  summary: string;
  metricBadge?: string;
  timeLabel: string;
}

export interface HomeReminderCue {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'success' | 'warning' | 'danger';
  timeLabel: string;
  actionLabel: string;
  actionType: string;
}

export interface HomeNextSession {
  id: string;
  title: string;
  day: WeekDay;
  time: string;
  durationMinutes: number;
  intensity: string;
  isToday: boolean;
}

export interface RecommendedWorkout {
  id: string;
  typeId: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  tintBg: string;
  durationMinutes: number;
  intensity: 'Auto GPS Pace' | 'Fixed Fair Rate';
  pointsPerMin: number;
  caloriesEstimate: number;
  category: 'Running' | 'Strength' | 'Cardio' | 'Mobility';
}

const TINT_BY_SPORT: Record<string, string> = {
  running: '#EFF8FF',
  walking: '#F0FDF9',
  cycling: '#ECFDF3',
  hiit: '#FEF3F2',
  strength: '#FEF0C7',
  yoga: '#F4F3FF',
  swimming: '#F0F9FF',
};

const activityController = new ActivityController();

export class HomeController {
  // Compute real daily & weekly dashboard metrics from RecordController, ActivityController & ClubController
  getDailyStats(user?: Account): DailyActivityStats {
    const records = sharedRecordController.getRecentRecords();
    const weekly = activityController.getWeeklySummary();
    const todayKey = new Date().toISOString().slice(0, 10);

    let caloriesBurned = 0;
    let activeMinutes = 0;
    let effortPoints = 0;
    let workoutsToday = 0;

    for (const rec of records) {
      if (rec.timestamp.toISOString().slice(0, 10) === todayKey) {
        caloriesBurned += rec.caloriesBurned;
        activeMinutes += rec.durationMinutes;
        effortPoints += rec.effortPoints;
        workoutsToday += 1;
      }
    }

    const budget = sharedRecordController.getRemainingDailyCompetitiveBudget(
      user?.accountId || 'current_user',
    );
    const joinedClubsCount = sharedClubController
      .getClubs()
      .filter((c) => c.isJoined).length;

    const caloriesTarget =
      user?.activityLevel === 'very_active'
        ? 850
        : user?.activityLevel === 'sedentary'
        ? 450
        : 600;
    const activeMinutesTarget =
      user?.activityLevel === 'very_active'
        ? 60
        : user?.activityLevel === 'sedentary'
        ? 30
        : 45;

    return {
      caloriesBurned,
      caloriesTarget,
      activeMinutes,
      activeMinutesTarget,
      effortPoints,
      effortPointsTarget: MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY,
      workoutsToday,
      dailyMinutesRemaining: budget.minutesRemaining ?? MAX_COMPETITIVE_MINUTES_PER_DAY,
      dailyPointsRemaining: budget.pointsRemaining ?? MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY,
      weeklyWorkouts: weekly.totalWorkouts,
      weeklyEffortPoints: weekly.totalEffortPoints,
      dailyBars: weekly.dailyBars,
      joinedClubsCount,
    };
  }

  // Return the most relevant active or pending club competition for the Home snapshot
  getFeaturedCompetition(): ClubChallengeMatch | undefined {
    const all = sharedClubController.getClubChallenges();
    return (
      all.find((c) => c.status === 'active') ??
      all.find((c) => c.status === 'pending')
    );
  }

  // Return club membership & competition summary for the Home Club Pulse scoreboard
  getClubSnapshot(): ClubHomeSnapshot {
    const allClubs = sharedClubController.getClubs();
    const joinedClubs = allClubs.filter((c) => c.isJoined);
    const adminClubs = sharedClubController.getAdminClubs();
    const adminClubIds = new Set(adminClubs.map((c) => c.id));
    const primaryClub = adminClubs[0] ?? joinedClubs[0];
    const allChallenges = sharedClubController.getClubChallenges();
    const activeChallengesCount = allChallenges.filter(
      (c) => c.status === 'active',
    ).length;
    const pendingInvitesCount = allChallenges.filter(
      (c) => c.status === 'pending',
    ).length;
    const actionableAdminInvitesCount = allChallenges.filter(
      (ch) =>
        (ch.status === 'pending' || ch.status === 'active') &&
        ch.participants.some(
          (p) => p.inviteStatus === 'pending' && adminClubIds.has(p.clubId),
        ),
    ).length;

    return {
      primaryClub,
      joinedClubsCount: joinedClubs.length,
      totalClubsCount: allClubs.length,
      activeChallengesCount,
      pendingInvitesCount,
      actionableAdminInvitesCount,
      isClubAdmin: Boolean(
        primaryClub && sharedClubController.isUserClubAdmin(primaryClub),
      ),
    };
  }

  // Live Club Pulse feed combining today's own workouts, club posts, and teammates' recent activities
  getClubPulseFeed(user?: Account): ClubPulseFeedItem[] {
    const items: ClubPulseFeedItem[] = [];
    const joinedClubs = sharedClubController.getClubs().filter((c) => c.isJoined);
    const primaryClubName = joinedClubs[0]?.name;
    const primaryClubId = joinedClubs[0]?.id;
    const todayKey = new Date().toISOString().slice(0, 10);

    // 1. User's own workouts logged today (credited to club if joined)
    const recentRecords = sharedRecordController.getRecentRecords();
    for (const rec of recentRecords) {
      if (rec.timestamp.toISOString().slice(0, 10) !== todayKey) continue;
      items.push({
        id: `self_${rec.id}`,
        kind: 'self',
        avatarText: (user?.username || 'ME').slice(0, 2).toUpperCase(),
        actorName: 'You',
        clubName: primaryClubName || 'Personal Session',
        clubId: primaryClubId,
        summary: `${rec.type} · ${rec.durationMinutes} min`,
        metricBadge: `+${rec.effortPoints} pts`,
        timeLabel: 'Today',
      });
    }

    // 2. Club community posts & teammates' recent workouts from joined clubs
    for (const club of joinedClubs) {
      if (club.posts) {
        for (const post of club.posts.slice(0, 2)) {
          items.push({
            id: `post_${club.id}_${post.id}`,
            kind: 'post',
            avatarText: post.avatarText,
            actorName: post.author,
            clubName: club.name,
            clubId: club.id,
            summary: post.text,
            timeLabel: post.timeAgo,
          });
        }
      }

      for (const member of club.members) {
        if (member.name.includes('You')) continue;
        const latest = member.recentActivities[0];
        if (!latest) continue;
        items.push({
          id: `act_${club.id}_${member.id}_${latest.id}`,
          kind: 'workout',
          avatarText: member.avatarText,
          actorName: member.name,
          clubName: club.name,
          clubId: club.id,
          summary: `${latest.title} · ${latest.duration}`,
          metricBadge: latest.metric,
          timeLabel: latest.date,
        });
      }
    }

    return items.slice(0, 4);
  }

  // Pull today's top Smart Reminder and next planned session for Home's "Up Next & Reminders" card
  async getTodaysReminder(
    accountId?: string,
    userAge?: number,
  ): Promise<{ reminder?: HomeReminderCue; nextSession?: HomeNextSession }> {
    const id = accountId || 'current_user';
    const [dueReminders, schedules] = await Promise.all([
      sharedReceiveNotificationController.getDueReminders(id, userAge),
      sharedReceiveNotificationController.getSchedules(id),
    ]);

    const topRem = dueReminders.find((r) => !r.isDismissed);
    const reminder: HomeReminderCue | undefined = topRem
      ? {
          id: topRem.getNotificationId(),
          // Keep headings crisp and icon-only (strip decorative emojis)
          title: topRem.title.replace(/[\u{1F300}-\u{1FAFF}]/gu, '').trim(),
          message: topRem.getMessage(),
          severity: topRem.severity,
          timeLabel: topRem.getScheduledTime(),
          actionLabel: topRem.actionLabel,
          actionType: topRem.actionType,
        }
      : undefined;

    const dayMap: WeekDay[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const todayDay = dayMap[new Date().getDay()];
    const planned = schedules.filter(
      (s) => s.status === 'planned' && s.category !== 'Rest',
    );
    const nextRaw = planned.find((s) => s.day === todayDay) ?? planned[0];
    const nextSession: HomeNextSession | undefined = nextRaw
      ? {
          id: nextRaw.id,
          title: nextRaw.title,
          day: nextRaw.day,
          time: nextRaw.time,
          durationMinutes: nextRaw.durationMinutes,
          intensity: nextRaw.intensity,
          isToday: nextRaw.day === todayDay,
        }
      : undefined;

    return { reminder, nextSession };
  }

  // Generate personalized quick-start workouts backed by RecordController's real sport colors & pts/min rates
  getRecommendedWorkouts(user?: Account): RecommendedWorkout[] {
    const goal = user?.fitnessGoal;
    const weightKg = user?.weight;

    const orderByGoal: Record<string, string[]> = {
      weight_loss: ['hiit', 'running', 'cycling', 'walking'],
      build_muscle: ['strength', 'hiit', 'yoga', 'running'],
      increase_strength: ['strength', 'swimming', 'yoga', 'cycling'],
      improve_endurance: ['running', 'cycling', 'swimming', 'walking'],
      stay_fit: ['running', 'strength', 'hiit', 'yoga'],
    };

    const selectedIds = (goal && orderByGoal[goal]) || orderByGoal.stay_fit;
    const defaultDurations: Record<string, number> = {
      running: 30,
      walking: 35,
      cycling: 40,
      hiit: 20,
      strength: 45,
      yoga: 25,
      swimming: 30,
    };

    return selectedIds.map((typeId) => {
      const opt = sharedRecordController.getWorkoutTypeById(typeId);
      const mins = defaultDurations[typeId] ?? 30;
      const rate = sharedRecordController.getPointsPerMinute(typeId, 'moderate');
      const kcal = sharedRecordController.calculateCalories(
        typeId,
        mins,
        'moderate',
        weightKg,
      );
      return {
        id: `rec_quick_${typeId}`,
        typeId,
        title: opt.name,
        icon: opt.icon,
        color: opt.color,
        tintBg: TINT_BY_SPORT[typeId] ?? '#F3F4F6',
        durationMinutes: mins,
        intensity: opt.trackingMode === 'gps' ? 'Auto GPS Pace' : 'Fixed Fair Rate',
        pointsPerMin: rate,
        caloriesEstimate: kcal,
        category: opt.category,
      };
    });
  }
}
