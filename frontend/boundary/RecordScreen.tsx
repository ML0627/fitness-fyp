// # Actor: Registered User / Guest (US #23 Track Workouts, US #50 Guest Preview)
// Boundary Screen for Use Case #23: Live Workout Tracker (Fixed Points + Conditional Proof)
// - Top deck: activity selector, daily points left, and "Rules" modal (shows all point rules)
// - Center stage: GPS map (Running/Cycling/Walking) or sport-specific logger (HIIT/Gym/Swim/Yoga)
//   plus a collapsible live conditions pill showing which verification checks are met
// - Bottom dock: live timer, kcal/pts/km stats, and Start/Pause/Finish controls
// - Foreground Lock (AppState): pauses non-GPS sessions immediately if the user switches apps
// Controllers used: RecordController.ts, ClubController.ts, ReceiveNotificationController.ts
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  Vibration,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { sharedClubController } from '../control/ClubController';
import {
  GuestRestrictedFeature,
  guestController,
} from '../control/GuestController';
import { sharedReceiveNotificationController } from '../control/ReceiveNotificationController';
import {
  GPS_IDLE_AUTO_PAUSE_SECONDS,
  HIIT_MAX_SESSIONS_PER_DAY,
  INDOOR_CHECKIN_INTERVAL_SECONDS,
  INDOOR_CHECKIN_TIMEOUT_SECONDS,
  STRENGTH_MAX_SETS_PER_DAY,
  STRENGTH_POINTS_PER_SET,
  STRENGTH_SET_COOLDOWN_SECONDS,
  SWIM_MAX_POINTS_PER_DAY,
  SWIM_MIN_DURATION_MINUTES,
  SWIM_MIN_SECONDS_PER_25M_LAP,
  SWIM_MIN_SECONDS_PER_50M_LAP,
  SWIM_POINTS_PER_25M_LAP,
  SWIM_POINTS_PER_50M_LAP,
  VERIFICATION_LABELS,
  VerificationTier,
  WorkoutTypeOption,
  YOGA_FLAT_SESSION_POINTS,
  YOGA_MAX_SESSIONS_PER_DAY,
  YOGA_MIN_DURATION_MINUTES,
  YOGA_REQUIRED_CHECKPOINTS,
  sharedRecordController,
} from '../control/RecordController';
import { Account } from '../entity/Account';
import { colors } from '../theme/colors';
import GuestSignUpModal from './components/GuestSignUpModal';
import LiveMapView, { LatLng } from './components/LiveMapView';

interface RecordScreenProps {
  navigation?: any;
  route?: {
    params?: {
      routine?: string;
      user?: Account;
      isGuest?: boolean;
    };
  };
}

const HIIT_PRESETS = [
  { label: '30s / 15s × 8', workSec: 30, restSec: 15, rounds: 8 },
  { label: '40s / 20s × 10', workSec: 40, restSec: 20, rounds: 10 },
  { label: '45s / 15s × 12', workSec: 45, restSec: 15, rounds: 12 },
];

const REST_TIMER_PRESETS = [60, 90, 120];

// Haversine formula: computes distance in km between two GPS coordinates
function distanceKmBetween(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * sinLon * sinLon;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

interface ConditionCheckItem {
  label: string;
  met: boolean;
  failed?: boolean;
}

export default function RecordScreen(props: RecordScreenProps) {
  const navigation = props.navigation;
  const route = props.route;
  const user = route?.params?.user;
  const isGuest = guestController.isGuest(user, route?.params?.isGuest);
  const accountId = user?.accountId || 'current_user';

  const workoutTypes = sharedRecordController.getWorkoutTypes();
  const [selectedType, setSelectedType] = useState<WorkoutTypeOption>(workoutTypes[0]);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [conditionsExpanded, setConditionsExpanded] = useState(false);

  // Daily global & per-activity anti-cheat budget
  const [dailyBudget, setDailyBudget] = useState(() =>
    sharedRecordController.getRemainingDailyCompetitiveBudget(accountId),
  );
  const [activityUsage, setActivityUsage] = useState(() =>
    sharedRecordController.getDailyActivityUsage(accountId, workoutTypes[0].id),
  );

  useFocusEffect(
    useCallback(() => {
      setDailyBudget(sharedRecordController.getRemainingDailyCompetitiveBudget(accountId));
      setActivityUsage(
        sharedRecordController.getDailyActivityUsage(accountId, selectedType.id),
      );
    }, [accountId, selectedType.id]),
  );

  // Guest prompt modal state
  const [guestModalFeature, setGuestModalFeature] =
    useState<GuestRestrictedFeature | null>(null);
  const [guestModalDetail, setGuestModalDetail] = useState<string | undefined>(undefined);

  function navigateToAuth(screen: 'SignUp' | 'Login') {
    setGuestModalFeature(null);
    const parentNav = navigation?.getParent?.();
    if (parentNav?.navigate) {
      parentNav.navigate(screen);
    } else if (navigation?.navigate) {
      navigation.navigate(screen);
    }
  }

  function showNotice(title: string, message: string) {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') window.alert(`${title}\n\n${message}`);
      return;
    }
    Alert.alert(title, message);
  }

  // Live Timer & Anti-Cheat State
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const timerSecondsRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastMovementSecRef = useRef(0);
  const nextCheckInAtSecRef = useRef(INDOOR_CHECKIN_INTERVAL_SECONDS);
  const [checkInSecondsLeft, setCheckInSecondsLeft] = useState<number | null>(null);
  const [checkInPromptKind, setCheckInPromptKind] = useState<
    'gym' | 'hiit' | 'yoga' | null
  >(null);
  const [idlePauseReason, setIdlePauseReason] = useState<string | null>(null);

  // Read-only wearable heart rate reading (populated automatically when a smartwatch / Health Connect sensor is linked)
  const connectedHrBpm: number | null = null;

  // HIIT Interval State + Mid-Session Check-In Proof
  const [hiitPresetIdx, setHiitPresetIdx] = useState(1); // default 40/20 x 10
  const hiitPreset = HIIT_PRESETS[hiitPresetIdx];
  const [hiitCheckInPassed, setHiitCheckInPassed] = useState(false);
  const hiitCheckInTriggeredRef = useRef(false);

  // Gym / Strength Confirmed Set State (15 pts/set + 60s cooldown)
  const [confirmedSets, setConfirmedSets] = useState(0);
  const [setCooldownLeft, setSetCooldownLeft] = useState(0);
  const [restSecondsLeft, setRestSecondsLeft] = useState(0);
  const restTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Swimming Laps State (10 pts/50m or 5 pts/25m + realistic pace cooldown)
  const [poolLengthM, setPoolLengthM] = useState<25 | 50>(50);
  const [swimLaps, setSwimLaps] = useState(0);
  const [lapCooldownLeft, setLapCooldownLeft] = useState(0);

  // Yoga / Non-Physical Attention Checkpoints State (2 checkpoints + >=15m)
  const [yogaCheckpointsConfirmed, setYogaCheckpointsConfirmed] = useState(0);
  const yogaNextCheckpointSecRef = useRef(300); // 5 min, then 10 min

  // Live GPS & Route State (only used when trackingMode === 'gps')
  const [permissionStatus, setPermissionStatus] = useState<'loading' | 'granted' | 'denied'>('loading');
  const [currentLocation, setCurrentLocation] = useState<LatLng | null>(null);
  const [routeCoords, setRouteCoords] = useState<LatLng[]>([]);
  const [gpsDistanceKm, setGpsDistanceKm] = useState(0);
  const locationSubRef = useRef<Location.LocationSubscription | null>(null);

  const isGpsMode = selectedType.trackingMode === 'gps';
  const isIntervalMode = selectedType.trackingMode === 'interval';
  const isStrengthMode = selectedType.trackingMode === 'strength';
  const isSwimmingMode = selectedType.trackingMode === 'swimming';
  const isYogaMode = selectedType.trackingMode === 'timed';

  const swimDistanceKm = Number(((swimLaps * poolLengthM) / 1000).toFixed(2));
  const activeDistanceKm = isGpsMode ? gpsDistanceKm : isSwimmingMode ? swimDistanceKm : 0;

  // Request foreground GPS permission and center map on user's current position
  async function initLocation() {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setPermissionStatus('denied');
        return;
      }
      setPermissionStatus('granted');

      const lastKnown = await Location.getLastKnownPositionAsync();
      if (lastKnown) {
        setCurrentLocation({
          latitude: lastKnown.coords.latitude,
          longitude: lastKnown.coords.longitude,
        });
      }

      const fresh = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCurrentLocation({
        latitude: fresh.coords.latitude,
        longitude: fresh.coords.longitude,
      });
    } catch {
      setPermissionStatus('denied');
    }
  }

  useEffect(() => {
    if (isGpsMode && permissionStatus === 'loading') {
      initLocation();
    }
  }, [isGpsMode, permissionStatus]);

  useEffect(() => {
    timerSecondsRef.current = timerSeconds;
  }, [timerSeconds]);

  // -------------------------------------------------------------------------
  // FOREGROUND LOCK (AppState): Leaving ClubFit to open another app/game
  // immediately pauses non-GPS sessions so points cannot be farmed in background
  // -------------------------------------------------------------------------
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (!isGpsMode && isTimerRunning && nextState !== 'active') {
        setIsTimerRunning(false);
        setIdlePauseReason(
          'Paused by Foreground Lock: Switching apps pauses this session so points cannot be farmed in the background.',
        );
      }
    });
    return () => sub.remove();
  }, [isGpsMode, isTimerRunning]);

  // Main live stopwatch tick + cooldown timers
  const useGpsIdleCheck = isGpsMode && permissionStatus === 'granted' && Platform.OS !== 'web';
  useEffect(() => {
    if (isTimerRunning) {
      intervalRef.current = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
        setSetCooldownLeft((c) => (c > 0 ? c - 1 : 0));
        setLapCooldownLeft((c) => (c > 0 ? c - 1 : 0));
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isTimerRunning]);

  // Compute HIIT Work/Rest phase & round directly from timerSeconds
  const cycleSec = hiitPreset.workSec + hiitPreset.restSec;
  const hiitTotalSec = cycleSec * hiitPreset.rounds;
  const hiitCompleted = isIntervalMode && timerSeconds >= hiitTotalSec;
  const hiitRound = Math.min(hiitPreset.rounds, Math.floor(timerSeconds / cycleSec) + 1);
  const posInCycle = timerSeconds % cycleSec;
  const hiitIsWork = !hiitCompleted && posInCycle < hiitPreset.workSec;
  const hiitPhaseRemaining = hiitCompleted
    ? 0
    : hiitIsWork
    ? hiitPreset.workSec - posInCycle
    : cycleSec - posInCycle;

  // Anti-cheat watchdog: GPS 2-min idle pause, HIIT mid-session check-in, Yoga 2 attention checkpoints, Gym 10-min check-in
  useEffect(() => {
    if (!isTimerRunning || timerSeconds <= 0) return;

    // 1. GPS stationary auto-pause (2 min without movement)
    if (useGpsIdleCheck) {
      if (timerSeconds - lastMovementSecRef.current >= GPS_IDLE_AUTO_PAUSE_SECONDS) {
        setIsTimerRunning(false);
        setTimerSeconds((s) => Math.max(0, s - GPS_IDLE_AUTO_PAUSE_SECONDS));
        setIdlePauseReason(
          'Auto-paused: No GPS movement for 2 min. Idle time removed — tap Resume when moving.',
        );
      }
      return;
    }

    // 2. Active countdown if a checkpoint prompt is already on screen
    if (checkInSecondsLeft !== null) {
      if (checkInSecondsLeft <= 1) {
        setIsTimerRunning(false);
        setCheckInSecondsLeft(null);
        setCheckInPromptKind(null);
        setTimerSeconds((s) => Math.max(0, s - INDOOR_CHECKIN_TIMEOUT_SECONDS));
        nextCheckInAtSecRef.current =
          Math.max(0, timerSeconds - INDOOR_CHECKIN_TIMEOUT_SECONDS) +
          INDOOR_CHECKIN_INTERVAL_SECONDS;
        setIdlePauseReason(
          'Auto-paused: Missed active verification checkpoint (20s window). Tap Resume when actively training.',
        );
      } else {
        setCheckInSecondsLeft((c) => (c !== null ? c - 1 : null));
      }
      return;
    }

    // 3. HIIT mid-session randomized check-in (at ~45% of preset)
    if (isIntervalMode) {
      const triggerAt = Math.max(30, Math.floor(hiitTotalSec * 0.45));
      if (!hiitCheckInPassed && !hiitCheckInTriggeredRef.current && timerSeconds >= triggerAt) {
        hiitCheckInTriggeredRef.current = true;
        setCheckInPromptKind('hiit');
        setCheckInSecondsLeft(INDOOR_CHECKIN_TIMEOUT_SECONDS);
        if (Platform.OS !== 'web') Vibration.vibrate(250);
      }
      return;
    }

    // 4. Yoga / Non-Physical attention checkpoints (2 required: at 5 min and 10 min)
    if (isYogaMode) {
      if (
        yogaCheckpointsConfirmed < YOGA_REQUIRED_CHECKPOINTS &&
        timerSeconds >= yogaNextCheckpointSecRef.current
      ) {
        setCheckInPromptKind('yoga');
        setCheckInSecondsLeft(INDOOR_CHECKIN_TIMEOUT_SECONDS);
        if (Platform.OS !== 'web') Vibration.vibrate(250);
      }
      return;
    }

    // 5. Gym / Swim periodic 10-min active check-in
    if (timerSeconds >= nextCheckInAtSecRef.current) {
      setCheckInPromptKind('gym');
      setCheckInSecondsLeft(INDOOR_CHECKIN_TIMEOUT_SECONDS);
      if (Platform.OS !== 'web') Vibration.vibrate(250);
    }
  }, [
    timerSeconds,
    isTimerRunning,
    useGpsIdleCheck,
    isIntervalMode,
    isYogaMode,
    hiitTotalSec,
    hiitCheckInPassed,
    yogaCheckpointsConfirmed,
    checkInSecondsLeft,
  ]);

  // Called when user taps "Confirm" on an active verification checkpoint
  function confirmStillActive() {
    if (checkInPromptKind === 'hiit') {
      setHiitCheckInPassed(true);
    } else if (checkInPromptKind === 'yoga') {
      setYogaCheckpointsConfirmed((prev) => {
        const next = prev + 1;
        yogaNextCheckpointSecRef.current = timerSecondsRef.current + 300; // next checkpoint in 5 min
        return next;
      });
    }
    setCheckInSecondsLeft(null);
    setCheckInPromptKind(null);
    setIdlePauseReason(null);
    nextCheckInAtSecRef.current = timerSecondsRef.current + INDOOR_CHECKIN_INTERVAL_SECONDS;
  }

  // Vibrate on HIIT phase transition
  const prevHiitWorkRef = useRef<boolean>(hiitIsWork);
  useEffect(() => {
    if (isIntervalMode && isTimerRunning && timerSeconds > 0) {
      if (prevHiitWorkRef.current !== hiitIsWork && Platform.OS !== 'web') {
        Vibration.vibrate(250);
      }
      if (hiitCompleted) {
        setIsTimerRunning(false);
        if (Platform.OS !== 'web') {
          Vibration.vibrate([0, 300, 150, 300]);
        }
      }
    }
    prevHiitWorkRef.current = hiitIsWork;
  }, [isIntervalMode, isTimerRunning, timerSeconds, hiitIsWork, hiitCompleted]);

  // Gym between-set rest timer tick
  useEffect(() => {
    if (restSecondsLeft > 0) {
      restTimerRef.current = setInterval(() => {
        setRestSecondsLeft((prev) => {
          if (prev <= 1) {
            if (Platform.OS !== 'web') Vibration.vibrate(200);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (restTimerRef.current) {
      clearInterval(restTimerRef.current);
    }
    return () => {
      if (restTimerRef.current) clearInterval(restTimerRef.current);
    };
  }, [restSecondsLeft > 0]);

  // Watch live GPS coordinates ONLY when a GPS activity (Running/Cycling/Walking) is running
  useEffect(() => {
    let cancelled = false;

    async function startWatching() {
      if (!isGpsMode || !isTimerRunning || permissionStatus !== 'granted') return;
      try {
        const sub = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 2000,
            distanceInterval: 3,
          },
          (pos) => {
            if (cancelled) return;
            const point: LatLng = {
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
            };
            setCurrentLocation(point);
            setRouteCoords((prev) => {
              if (prev.length > 0) {
                const delta = distanceKmBetween(prev[prev.length - 1], point);
                if (delta > 0.001 && delta < 0.5) {
                  setGpsDistanceKm((d) => d + delta);
                  if (delta >= 0.005) {
                    lastMovementSecRef.current = timerSecondsRef.current;
                  }
                }
              }
              return [...prev, point];
            });
          },
        );
        if (cancelled) {
          sub.remove();
        } else {
          locationSubRef.current = sub;
        }
      } catch {
        // Ignore transient GPS watch errors
      }
    }

    startWatching();

    return () => {
      cancelled = true;
      if (locationSubRef.current) {
        locationSubRef.current.remove();
        locationSubRef.current = null;
      }
    };
  }, [isGpsMode, isTimerRunning, permissionStatus]);

  function formatTimer(totalSec: number) {
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    if (hours > 0) return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
    return `${pad(minutes)}:${pad(seconds)}`;
  }

  // Live Fixed-Point + Conditional Proof Evaluation (ZERO passive ticking!)
  const liveMinutesExact = timerSeconds / 60;
  const liveVerificationTier: VerificationTier =
    isGpsMode && gpsDistanceKm > 0 ? 'sensor_verified' : 'live_timed';

  const liveEval = sharedRecordController.evaluateActivityPoints({
    typeId: selectedType.id,
    durationMinutes: liveMinutesExact,
    durationSeconds: timerSeconds,
    distanceKm: activeDistanceKm,
    avgHeartRateBpm: isGpsMode ? connectedHrBpm : null,
    verificationTier: liveVerificationTier,
    confirmedSets,
    hiitPresetCompleted: hiitCompleted,
    hiitCheckInPassed,
    swimLaps,
    poolLengthM,
    yogaCheckpointsConfirmed,
  });

  const liveCalories = sharedRecordController.calculateCalories(
    selectedType.id,
    liveMinutesExact,
    liveEval.intensity,
    user?.weight,
  );

  // Build live condition checklist shown directly on screen so users see EXACTLY what unlocks points
  const liveChecklist: ConditionCheckItem[] = (() => {
    if (isGpsMode && selectedType.paceThresholds) {
      const list: ConditionCheckItem[] = [
        {
          label: `GPS movement required (${gpsDistanceKm.toFixed(2)} km — 0 km = 0 pts)`,
          met: gpsDistanceKm > 0,
        },
        {
          label: `Speed ${selectedType.paceThresholds.minValidKmh}–${selectedType.maxRealisticSpeedKmh} km/h (+20% bonus ≥${selectedType.paceThresholds.vigorousMinKmh} km/h)`,
          met: liveEval.speedValid && gpsDistanceKm > 0,
          failed:
            gpsDistanceKm > 0 &&
            !liveEval.speedValid,
        },
      ];
      if (selectedType.hrThresholds) {
        list.push({
          label:
            connectedHrBpm !== null
              ? `Watch HR: ${connectedHrBpm} bpm (needs ≥${selectedType.hrThresholds.minActiveBpm}; +15% at ≥${selectedType.hrThresholds.bonusBpm})`
              : `Heart Rate (optional watch): ≥${selectedType.hrThresholds.minActiveBpm} bpm active (+15% ≥${selectedType.hrThresholds.bonusBpm})`,
          met:
            connectedHrBpm === null
              ? true
              : connectedHrBpm >= selectedType.hrThresholds.minActiveBpm,
          failed: liveEval.hrFailed,
        });
      }
      return list;
    }

    if (isIntervalMode) {
      return [
        {
          label: `Finish all ${hiitPreset.rounds} rounds (${hiitCompleted ? 'Completed' : `Round ${hiitRound}/${hiitPreset.rounds}`})`,
          met: hiitCompleted,
        },
        {
          label: 'Confirm mid-session active check-in (20s window)',
          met: hiitCheckInPassed,
        },
        {
          label: `Foreground Lock active · Daily limit ${activityUsage.sessions}/${HIIT_MAX_SESSIONS_PER_DAY} presets`,
          met: activityUsage.sessions < HIIT_MAX_SESSIONS_PER_DAY,
          failed: activityUsage.sessions >= HIIT_MAX_SESSIONS_PER_DAY,
        },
      ];
    }

    if (isStrengthMode) {
      const totalSetsToday = activityUsage.sets + confirmedSets;
      return [
        {
          label: `Log completed sets (+${STRENGTH_POINTS_PER_SET} pts each · timer alone = 0 pts)`,
          met: confirmedSets > 0,
        },
        {
          label:
            setCooldownLeft > 0
              ? `Next set unlocks in ${setCooldownLeft}s (60s anti-spam cooldown)`
              : '60s between-set cooldown ready',
          met: setCooldownLeft === 0,
        },
        {
          label: `Foreground Lock active · Daily limit ${totalSetsToday}/${STRENGTH_MAX_SETS_PER_DAY} sets`,
          met: totalSetsToday < STRENGTH_MAX_SETS_PER_DAY,
          failed: totalSetsToday >= STRENGTH_MAX_SETS_PER_DAY,
        },
      ];
    }

    if (isSwimmingMode) {
      const minLapSec =
        poolLengthM === 25 ? SWIM_MIN_SECONDS_PER_25M_LAP : SWIM_MIN_SECONDS_PER_50M_LAP;
      const ptsPerLap =
        poolLengthM === 25 ? SWIM_POINTS_PER_25M_LAP : SWIM_POINTS_PER_50M_LAP;
      return [
        {
          label: `Log laps (+${ptsPerLap} pts/${poolLengthM}m lap · min ${minLapSec}s cooldown)`,
          met: swimLaps > 0,
        },
        {
          label: `Reach ≥${SWIM_MIN_DURATION_MINUTES} min session (${Math.floor(liveMinutesExact)}/${SWIM_MIN_DURATION_MINUTES} min)`,
          met: liveMinutesExact >= SWIM_MIN_DURATION_MINUTES,
        },
        {
          label: `Daily swimming limit: ${activityUsage.points}/${SWIM_MAX_POINTS_PER_DAY} pts`,
          met: activityUsage.points < SWIM_MAX_POINTS_PER_DAY,
          failed: activityUsage.points >= SWIM_MAX_POINTS_PER_DAY,
        },
      ];
    }

    // Yoga / Low-Motion Non-Physical
    return [
      {
        label: `Complete ≥${YOGA_MIN_DURATION_MINUTES} min (${Math.floor(liveMinutesExact)}/${YOGA_MIN_DURATION_MINUTES} min · flat ${YOGA_FLAT_SESSION_POINTS} pts)`,
        met: liveMinutesExact >= YOGA_MIN_DURATION_MINUTES,
      },
      {
        label: `Confirm ${YOGA_REQUIRED_CHECKPOINTS} attention checkpoints (${yogaCheckpointsConfirmed}/${YOGA_REQUIRED_CHECKPOINTS})`,
        met: yogaCheckpointsConfirmed >= YOGA_REQUIRED_CHECKPOINTS,
      },
      {
        label: `Foreground Lock active · Max ${YOGA_MAX_SESSIONS_PER_DAY} session/day (${activityUsage.sessions}/${YOGA_MAX_SESSIONS_PER_DAY} used)`,
        met: activityUsage.sessions < YOGA_MAX_SESSIONS_PER_DAY,
        failed: activityUsage.sessions >= YOGA_MAX_SESSIONS_PER_DAY,
      },
    ];
  })();

  // Switch selected activity (blocked while a session is running) and reset session state
  function handleSelectType(type: WorkoutTypeOption) {
    if (isTimerRunning) {
      showNotice('Workout In Progress', 'Pause or finish your current session before switching activities.');
      return;
    }
    setSelectedType(type);
    setActivityUsage(sharedRecordController.getDailyActivityUsage(accountId, type.id));
    handleResetTimer();
  }

  // Start or pause the live workout stopwatch and reset idle/check-in timers on resume
  function handleStartPause() {
    setIsTimerRunning((prev) => {
      if (!prev) {
        setIdlePauseReason(null);
        setCheckInSecondsLeft(null);
        setCheckInPromptKind(null);
        lastMovementSecRef.current = timerSecondsRef.current;
        nextCheckInAtSecRef.current = timerSecondsRef.current + INDOOR_CHECKIN_INTERVAL_SECONDS;
      }
      return !prev;
    });
  }

  // Reset all session timers, GPS route, sets, laps, and checkpoints back to zero
  function handleResetTimer() {
    setIsTimerRunning(false);
    setTimerSeconds(0);
    setRouteCoords([]);
    setGpsDistanceKm(0);
    setSwimLaps(0);
    setLapCooldownLeft(0);
    setConfirmedSets(0);
    setSetCooldownLeft(0);
    setHiitCheckInPassed(false);
    hiitCheckInTriggeredRef.current = false;
    setYogaCheckpointsConfirmed(0);
    yogaNextCheckpointSecRef.current = 300;
    setCheckInSecondsLeft(null);
    setCheckInPromptKind(null);
    setIdlePauseReason(null);
    lastMovementSecRef.current = 0;
    nextCheckInAtSecRef.current = INDOOR_CHECKIN_INTERVAL_SECONDS;
  }

  // Log a confirmed Gym set (+15 pts) enforcing timer-running, 60s cooldown, and 12 sets/day cap
  function handleLogStrengthSet() {
    if (!isTimerRunning) {
      showNotice('Start Timer First', 'Tap Start Workout before logging completed sets.');
      return;
    }
    if (setCooldownLeft > 0) {
      showNotice(
        'Set Cooldown Active',
        `Please wait ${setCooldownLeft}s before logging the next set (prevents rapid tap-farming).`,
      );
      return;
    }
    if (activityUsage.sets + confirmedSets >= STRENGTH_MAX_SETS_PER_DAY) {
      showNotice(
        'Daily Set Limit Reached',
        `You have reached the daily competitive limit of ${STRENGTH_MAX_SETS_PER_DAY} sets (${STRENGTH_POINTS_PER_SET * STRENGTH_MAX_SETS_PER_DAY} pts).`,
      );
      return;
    }
    setConfirmedSets((s) => s + 1);
    setSetCooldownLeft(STRENGTH_SET_COOLDOWN_SECONDS);
    nextCheckInAtSecRef.current = timerSecondsRef.current + INDOOR_CHECKIN_INTERVAL_SECONDS;
    if (Platform.OS !== 'web') Vibration.vibrate(120);
  }

  // Log a completed Swimming lap (+10 pts/50m or +5 pts/25m) with realistic pace cooldown
  function handleLogSwimLap() {
    if (!isTimerRunning) {
      showNotice('Start Timer First', 'Tap Start Workout before logging pool laps.');
      return;
    }
    if (lapCooldownLeft > 0) {
      showNotice(
        'Realistic Lap Pace Cooldown',
        `Wait ${lapCooldownLeft}s before logging the next ${poolLengthM}m lap.`,
      );
      return;
    }
    const minSec =
      poolLengthM === 25 ? SWIM_MIN_SECONDS_PER_25M_LAP : SWIM_MIN_SECONDS_PER_50M_LAP;
    setSwimLaps((l) => l + 1);
    setLapCooldownLeft(minSec);
    nextCheckInAtSecRef.current = timerSecondsRef.current + INDOOR_CHECKIN_INTERVAL_SECONDS;
  }

  // Format post-save summary alert and credit verified points to active club competitions
  function buildPostSaveMessage(
    record: NonNullable<ReturnType<typeof sharedRecordController.saveRecord>['record']>,
    antiCheatNotice?: string,
  ): string {
    const credit = sharedClubController.recordWorkoutForActiveChallenges(
      record,
      user?.username || 'You',
    );

    const lines = [
      `• ${record.durationMinutes} min ${record.type} (${record.intensity})`,
      `• ~${record.caloriesBurned} kcal · ${record.effortPoints} Verified Points`,
      `• Verification: ${VERIFICATION_LABELS[record.verificationTier]}`,
    ];

    if (record.distanceKm > 0) {
      lines.push(`• Distance: ${record.distanceKm.toFixed(2)} km`);
    }
    if (record.avgHeartRateBpm) {
      lines.push(`• Avg Heart Rate: ${record.avgHeartRateBpm} bpm`);
    }
    if (credit.creditedTitles.length > 0) {
      lines.push(`\nCredited to active competition(s): ${credit.creditedTitles.join(', ')}`);
    }
    if (credit.skippedStrictTitles.length > 0) {
      lines.push(
        `\nSkipped in Strict competition(s): ${credit.skippedStrictTitles.join(', ')}`,
      );
    }
    if (credit.skippedDistanceTitles.length > 0) {
      lines.push(
        `\nNot counted for Distance-only competition(s): ${credit.skippedDistanceTitles.join(', ')}`,
      );
    }
    if (antiCheatNotice) {
      lines.push(`\nVerification Notice: ${antiCheatNotice}`);
    }

    return lines.join('\n');
  }

  // Validate duration (>=10s), save via RecordController, update reminders & daily budget
  function handleFinishLiveWorkout() {
    if (isGuest) {
      const mins = Math.max(1, Math.round(timerSeconds / 60));
      setIsTimerRunning(false);
      setGuestModalDetail(
        timerSeconds >= 10
          ? `You tracked ${mins} min (~${liveCalories} kcal · ${liveEval.points} verified pts) of ${selectedType.name}. Create a free account to save this session!`
          : 'Create a free account to save live tracked workouts to your profile and club challenges.',
      );
      setGuestModalFeature('save_workout');
      return;
    }

    if (timerSeconds < 10) {
      showNotice('Session Too Short', 'Live workouts under 10 seconds cannot be logged.');
      return;
    }

    const mins = Math.max(1, Math.round(timerSeconds / 60));
    const result = sharedRecordController.saveRecord({
      typeId: selectedType.id,
      type: selectedType.name,
      durationMinutes: mins,
      durationSeconds: timerSeconds,
      distanceKm: activeDistanceKm,
      avgHeartRateBpm: isGpsMode ? connectedHrBpm : null,
      verificationTier: liveVerificationTier,
      userWeightKg: user?.weight,
      accountId,
      confirmedSets,
      hiitPresetCompleted: hiitCompleted,
      hiitCheckInPassed,
      swimLaps,
      poolLengthM,
      yogaCheckpointsConfirmed,
      notes:
        `Live ${selectedType.name} session` +
        (activeDistanceKm > 0 ? ` · ${activeDistanceKm.toFixed(2)} km` : '') +
        (confirmedSets > 0 ? ` · ${confirmedSets} sets` : ''),
    });

    if (result.ok && result.record) {
      sharedReceiveNotificationController.recordCompletedWorkout(
        user?.accountId || 'guest',
        {
          type: result.record.type,
          durationMinutes: result.record.durationMinutes,
          caloriesBurned: result.record.caloriesBurned,
          peakHeartRate: result.record.avgHeartRateBpm,
        },
      );
      setDailyBudget(sharedRecordController.getRemainingDailyCompetitiveBudget(accountId));
      setActivityUsage(
        sharedRecordController.getDailyActivityUsage(accountId, selectedType.id),
      );
      const detailMsg = buildPostSaveMessage(result.record, result.antiCheatNotice);
      showNotice('Workout Saved', detailMsg);
      handleResetTimer();
    }
  }

  const liveBadgeText = isGpsMode
    ? isTimerRunning
      ? 'GPS LIVE TRACKING'
      : 'GPS MODE'
    : isIntervalMode
    ? isTimerRunning
      ? 'HIIT INTERVAL ACTIVE'
      : 'HIIT COACH'
    : isSwimmingMode
    ? 'POOL LAP TRACKER'
    : isStrengthMode
    ? 'STRENGTH SET TRACKER'
    : 'MINDFULNESS / FLOW';

  const metCount = liveChecklist.filter((c) => c.met && !c.failed).length;
  const hasFailedCondition = liveChecklist.some((c) => c.failed);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* Compact Top Bar + Activity Selector (Zero-Scroll HUD) */}
      <View style={styles.topDeck}>
        <View style={styles.topBarRow}>
          <View style={styles.topTitleGroup}>
            <Text style={styles.headerTitle}>Record</Text>
            {!isGuest && (
              <View style={styles.capChip}>
                <Text style={styles.capChipText}>
                  {dailyBudget.pointsRemaining} pts left today
                </Text>
              </View>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="View all activity point rules"
            android_ripple={{ color: '#E5E7EB' }}
            onPress={() => setShowRulesModal(true)}
            style={({ pressed }) => [styles.rulesHeaderBtn, pressed && styles.pressed]}
          >
            <Ionicons name="help-circle-outline" size={15} color={colors.text} />
            <Text style={styles.rulesHeaderBtnText}>Rules</Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.typeSelectorRow}
        >
          {workoutTypes.map((type) => {
            const isSelected = selectedType.id === type.id;
            return (
              <Pressable
                key={type.id}
                style={[styles.typeChip, isSelected && styles.typeChipSelected]}
                onPress={() => handleSelectType(type)}
              >
                <Ionicons
                  name={type.icon}
                  size={15}
                  color={isSelected ? '#FFFFFF' : colors.text}
                />
                <Text style={[styles.typeChipText, isSelected && styles.typeChipTextSelected]}>
                  {type.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {isGuest && (
        <View style={styles.guestBanner}>
          <Ionicons name="sparkles-outline" size={15} color={colors.primary} />
          <Text style={styles.guestBannerText} numberOfLines={1}>
            Guest Try-Out · Sign up to save sessions
          </Text>
          <Pressable
            onPress={() => navigateToAuth('SignUp')}
            style={styles.guestBannerBtn}
          >
            <Text style={styles.guestBannerBtnText}>Sign Up</Text>
          </Pressable>
        </View>
      )}

      {/* FULL-BLEED DYNAMIC MIDDLE STAGE (Fills exact viewport height) */}
      <View style={styles.stageWrap}>
        {isGpsMode ? (
          <LiveMapView
            fullBleed
            currentLocation={currentLocation}
            routeCoords={routeCoords}
            permissionStatus={permissionStatus}
            isTracking={isTimerRunning}
            onRequestPermission={initLocation}
          />
        ) : isIntervalMode ? (
          <View style={styles.indoorStage}>
            <View
              style={[
                styles.stageRing,
                {
                  borderColor: hiitCompleted
                    ? '#111113'
                    : hiitIsWork
                    ? '#D92D20'
                    : '#12B76A',
                },
              ]}
            >
              <Text style={styles.stageRingEyebrow}>
                {hiitCompleted ? 'COMPLETE' : hiitIsWork ? 'WORK' : 'REST'}
              </Text>
              <Text style={styles.stageRingNum}>{hiitPhaseRemaining}s</Text>
              <Text style={styles.stageRingSub}>
                Round {hiitRound}/{hiitPreset.rounds}
              </Text>
            </View>

            <View style={styles.stagePresetRow}>
              {HIIT_PRESETS.map((preset, idx) => {
                const active = idx === hiitPresetIdx;
                return (
                  <Pressable
                    key={preset.label}
                    disabled={isTimerRunning}
                    onPress={() => {
                      setHiitPresetIdx(idx);
                      handleResetTimer();
                    }}
                    style={[styles.presetPill, active && styles.presetPillActive]}
                  >
                    <Text
                      style={[
                        styles.presetPillText,
                        active && styles.presetPillTextActive,
                      ]}
                    >
                      {preset.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : isStrengthMode ? (
          <View style={styles.indoorStage}>
            <View style={styles.strengthStageHeader}>
              <Text style={styles.stageEyebrowMuted}>
                CONFIRMED SETS · +{STRENGTH_POINTS_PER_SET} PTS EACH
              </Text>
              <Text style={styles.stageBigCounter}>
                {confirmedSets}
                <Text style={styles.stageBigCounterSub}>
                  {' '}/ {STRENGTH_MAX_SETS_PER_DAY}
                </Text>
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Log completed gym set"
              android_ripple={{ color: '#3F3F46' }}
              onPress={handleLogStrengthSet}
              style={({ pressed }) => [
                styles.logSetStageBtn,
                (!isTimerRunning || setCooldownLeft > 0) && styles.logSetBtnDisabled,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
              <Text style={styles.logSetBtnText}>
                {setCooldownLeft > 0
                  ? `Next Set Unlocks in ${setCooldownLeft}s`
                  : `Log Completed Set (+${STRENGTH_POINTS_PER_SET} pts)`}
              </Text>
            </Pressable>

            <View style={styles.stagePresetRow}>
              {REST_TIMER_PRESETS.map((sec) => (
                <Pressable
                  key={sec}
                  onPress={() => setRestSecondsLeft(sec)}
                  style={[
                    styles.presetPill,
                    restSecondsLeft > 0 && styles.presetPillSoft,
                  ]}
                >
                  <Text style={styles.presetPillText}>
                    {restSecondsLeft > 0 ? `Rest ${formatTimer(restSecondsLeft)}` : `${sec}s Rest`}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : isSwimmingMode ? (
          <View style={styles.indoorStage}>
            <View style={styles.poolToggleRow}>
              {([25, 50] as const).map((len) => (
                <Pressable
                  key={len}
                  disabled={isTimerRunning}
                  onPress={() => setPoolLengthM(len)}
                  style={[
                    styles.poolLenBtn,
                    poolLengthM === len && styles.poolLenBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.poolLenText,
                      poolLengthM === len && styles.poolLenTextActive,
                    ]}
                  >
                    {len}m Pool ({len === 25 ? SWIM_POINTS_PER_25M_LAP : SWIM_POINTS_PER_50M_LAP} pts)
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.swimDialRow}>
              <Pressable
                onPress={() => setSwimLaps((l) => Math.max(0, l - 1))}
                style={styles.swimBigBtn}
              >
                <Ionicons name="remove" size={24} color={colors.text} />
              </Pressable>
              <View style={styles.lapCenter}>
                <Text style={styles.stageBigCounter}>{swimLaps}</Text>
                <Text style={styles.lapDist}>
                  laps · {swimDistanceKm.toFixed(2)} km
                </Text>
                {lapCooldownLeft > 0 && (
                  <Text style={styles.cooldownChipText}>
                    Next lap in {lapCooldownLeft}s
                  </Text>
                )}
              </View>
              <Pressable onPress={handleLogSwimLap} style={styles.swimBigBtn}>
                <Ionicons name="add" size={24} color={colors.text} />
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.indoorStage}>
            <View
              style={[
                styles.stageRing,
                {
                  borderColor: liveEval.conditionsMet ? '#12B76A' : '#111113',
                },
              ]}
            >
              <Text style={styles.stageRingEyebrow}>FOCUS MODE</Text>
              <Text style={styles.stageRingNum}>
                {Math.floor(liveMinutesExact)}/{YOGA_MIN_DURATION_MINUTES}m
              </Text>
              <Text style={styles.stageRingSub}>
                {yogaCheckpointsConfirmed}/{YOGA_REQUIRED_CHECKPOINTS} checks · {YOGA_FLAT_SESSION_POINTS} pts flat
              </Text>
            </View>
            <View style={styles.lockPillInline}>
              <Ionicons name="lock-closed-outline" size={13} color={colors.text} />
              <Text style={styles.lockPillText}>
                Foreground Lock active · Switching apps pauses timer
              </Text>
            </View>
          </View>
        )}

        {/* FLOATING EXPANDABLE CONDITIONS DRAWER (Never pushes Start off-screen!) */}
        <View style={styles.floatingConditionsWrap} pointerEvents="box-none">
          {conditionsExpanded && (
            <View style={styles.floatingChecklistCard}>
              <View style={styles.checklistWrap}>
                {liveChecklist.map((item) => (
                  <View key={item.label} style={styles.checkRow}>
                    <Ionicons
                      name={
                        item.failed
                          ? 'alert-circle'
                          : item.met
                          ? 'checkmark-circle'
                          : 'ellipse-outline'
                      }
                      size={16}
                      color={
                        item.failed
                          ? '#DC2626'
                          : item.met
                          ? '#12B76A'
                          : '#9CA3AF'
                      }
                    />
                    <Text
                      style={[
                        styles.checkText,
                        item.met && styles.checkTextMet,
                        item.failed && styles.checkTextFailed,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </View>
                ))}
              </View>

              {isGpsMode && selectedType.hrThresholds && (
                <View style={styles.hrStrip}>
                  <View style={styles.hrStripHeader}>
                    <Ionicons name="watch-outline" size={14} color={colors.textMuted} />
                    <Text style={styles.hrStripTitle}>
                      Wearable HR Sensor · Not Connected
                    </Text>
                  </View>
                  <Text style={styles.hrStripSub}>
                    Sync watch via Health Connect / Apple Health for automatic HR verification (≥{selectedType.hrThresholds.minActiveBpm} bpm) & +15% peak bonus.
                  </Text>
                </View>
              )}
            </View>
          )}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle live point verification conditions"
            android_ripple={{ color: '#E5E7EB' }}
            onPress={() => setConditionsExpanded((e) => !e)}
            style={({ pressed }) => [styles.conditionsPill, pressed && styles.pressed]}
          >
            <Ionicons
              name={
                hasFailedCondition
                  ? 'alert-circle'
                  : liveEval.conditionsMet
                  ? 'shield-checkmark'
                  : 'shield-checkmark-outline'
              }
              size={15}
              color={
                hasFailedCondition
                  ? '#DC2626'
                  : liveEval.conditionsMet
                  ? '#12B76A'
                  : '#111113'
              }
            />
            <Text style={styles.conditionsPillText} numberOfLines={1}>
              {selectedType.fixedPointsLabel} · {metCount}/{liveChecklist.length} checks met
            </Text>
            <Ionicons
              name={conditionsExpanded ? 'chevron-down' : 'chevron-up'}
              size={16}
              color={colors.textMuted}
            />
          </Pressable>
        </View>
      </View>

      {/* PINNED BOTTOM HUD CONTROL DOCK (Always right under your thumb — ZERO scrolling!) */}
      <View style={styles.bottomDock}>
        {checkInSecondsLeft !== null && (
          <View style={styles.idleBanner}>
            <Ionicons name="hand-left-outline" size={17} color="#B54708" />
            <Text style={styles.idleBannerText}>
              {checkInPromptKind === 'yoga'
                ? `Checkpoint (${yogaCheckpointsConfirmed + 1}/${YOGA_REQUIRED_CHECKPOINTS}): `
                : 'Active Check-In: '}
              Confirm in <Text style={styles.boldText}>{checkInSecondsLeft}s</Text>
            </Text>
            <Pressable onPress={confirmStillActive} style={styles.idleConfirmBtn}>
              <Text style={styles.idleConfirmBtnText}>Confirm</Text>
            </Pressable>
          </View>
        )}

        {idlePauseReason && checkInSecondsLeft === null && (
          <View style={styles.idleBanner}>
            <Ionicons name="pause-circle-outline" size={17} color="#B54708" />
            <Text style={styles.idleBannerText}>{idlePauseReason}</Text>
          </View>
        )}

        {/* Compact Telemetry Row: Timer on left, Live Stats on right */}
        <View style={styles.hudTelemetryRow}>
          <View style={styles.hudTimerCol}>
            <View style={styles.hudLiveRow}>
              <View style={[styles.liveDot, isTimerRunning && styles.liveDotActive]} />
              <Text style={styles.hudLiveLabel}>{liveBadgeText}</Text>
            </View>
            <Text style={styles.hudTimerText}>{formatTimer(timerSeconds)}</Text>
          </View>

          <View style={styles.hudStatsGroup}>
            <View style={styles.hudStatCell}>
              <Text style={styles.hudStatVal}>{liveCalories}</Text>
              <Text style={styles.hudStatLbl}>KCAL</Text>
            </View>
            <View style={styles.hudStatDivider} />
            <View style={styles.hudStatCell}>
              <Text
                style={[
                  styles.hudStatVal,
                  liveEval.points > 0 && { color: '#12B76A' },
                ]}
              >
                {liveEval.points}
              </Text>
              <Text style={styles.hudStatLbl}>PTS</Text>
            </View>
            {(isGpsMode || isSwimmingMode) && (
              <>
                <View style={styles.hudStatDivider} />
                <View style={styles.hudStatCell}>
                  <Text style={styles.hudStatVal}>{activeDistanceKm.toFixed(2)}</Text>
                  <Text style={styles.hudStatLbl}>KM</Text>
                </View>
              </>
            )}
          </View>
        </View>

        <Text style={styles.dockHintText} numberOfLines={1}>
          {liveEval.breakdownLabel}
        </Text>

        {/* Pinned Thumb-Zone Controls */}
        <View style={styles.timerControls}>
          {timerSeconds > 0 && !isTimerRunning ? (
            <Pressable style={styles.resetBtn} onPress={handleResetTimer}>
              <Ionicons name="refresh" size={20} color={colors.textMuted} />
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isTimerRunning ? 'Pause Session' : 'Start Workout'}
            android_ripple={{ color: '#3F3F46' }}
            style={({ pressed }) => [
              styles.mainTimerBtn,
              isTimerRunning ? styles.pauseBtn : styles.startBtn,
              pressed && styles.pressed,
            ]}
            onPress={handleStartPause}
          >
            <Ionicons
              name={isTimerRunning ? 'pause' : 'play'}
              size={22}
              color="#FFFFFF"
            />
            <Text style={styles.mainTimerBtnText}>
              {isTimerRunning ? 'Pause' : timerSeconds > 0 ? 'Resume' : 'Start Workout'}
            </Text>
          </Pressable>

          {timerSeconds > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Finish Workout"
              style={({ pressed }) => [styles.finishBtn, pressed && styles.pressed]}
              onPress={handleFinishLiveWorkout}
            >
              <Ionicons name="checkmark-done" size={21} color="#FFFFFF" />
              <Text style={styles.finishBtnText}>Finish</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Full Fixed-Points & Anti-Cheat Rules Guide Modal */}
      <Modal
        visible={showRulesModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowRulesModal(false)}
      >
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>How ClubFit Points Work</Text>
              <Text style={styles.modalSub}>
                Fixed points + proof conditions (no idle timer farming)
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close rules"
              hitSlop={8}
              onPress={() => setShowRulesModal(false)}
              style={styles.modalCloseBtn}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.modalContent}>
            {workoutTypes.map((wt) => (
              <View key={wt.id} style={styles.modalRuleCard}>
                <View style={styles.modalRuleHead}>
                  <View style={styles.modalRuleTitleRow}>
                    <Ionicons name={wt.icon} size={18} color={wt.color} />
                    <Text style={styles.modalRuleTitle}>{wt.name}</Text>
                  </View>
                  <View style={styles.modalRulePill}>
                    <Text style={styles.modalRulePillText}>{wt.fixedPointsLabel}</Text>
                  </View>
                </View>
                {wt.howToEarnRules.map((rule) => (
                  <View key={rule} style={styles.modalBulletRow}>
                    <Text style={styles.modalBulletDot}>•</Text>
                    <Text style={styles.modalBulletText}>{rule}</Text>
                  </View>
                ))}
                <Text style={styles.modalCapFoot}>{wt.dailyActivityCapLabel}</Text>
              </View>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <GuestSignUpModal
        visible={guestModalFeature !== null}
        feature={guestModalFeature}
        customDetail={guestModalDetail}
        onClose={() => {
          setGuestModalFeature(null);
          setGuestModalDetail(undefined);
        }}
        onSignUp={() => navigateToAuth('SignUp')}
        onLogIn={() => navigateToAuth('Login')}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  pressed: {
    opacity: 0.82,
  },
  // Compact Top Deck + Full-Bleed HUD Cockpit Styles
  topDeck: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingTop: 10,
    paddingBottom: 10,
    gap: 10,
  },
  topBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  topTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#111113',
  },
  capChip: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  capChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  rulesHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 11,
    minHeight: 34,
    borderRadius: 999,
  },
  rulesHeaderBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  typeSelectorRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 6,
  },
  typeChipSelected: {
    backgroundColor: '#111113',
    borderColor: '#111113',
  },
  typeChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  typeChipTextSelected: {
    color: '#FFFFFF',
  },
  // Middle Full-Height Visual Stage
  stageWrap: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#F4F4F5',
  },
  indoorStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingBottom: 62,
    gap: 18,
  },
  stageRing: {
    width: 176,
    height: 176,
    borderRadius: 88,
    borderWidth: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  stageRingEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
  stageRingNum: {
    fontSize: 34,
    fontWeight: '900',
    color: '#111113',
    fontVariant: ['tabular-nums'],
  },
  stageRingSub: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
  },
  stagePresetRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  strengthStageHeader: {
    alignItems: 'center',
    gap: 4,
  },
  stageEyebrowMuted: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
  stageBigCounter: {
    fontSize: 46,
    fontWeight: '900',
    color: '#111113',
    fontVariant: ['tabular-nums'],
  },
  stageBigCounterSub: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textMuted,
  },
  logSetStageBtn: {
    width: '100%',
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: '#111113',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  swimDialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  swimBigBtn: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cooldownChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B54708',
    marginTop: 2,
  },
  lockPillInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  lockPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  // Floating Collapsible Conditions Pill & Drawer
  floatingConditionsWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 12,
    gap: 8,
  },
  floatingChecklistCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
    gap: 10,
  },
  conditionsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 999,
    paddingHorizontal: 14,
    minHeight: 40,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  conditionsPillText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#111113',
  },
  // Pinned Bottom HUD Dock
  bottomDock: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 14,
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -3 },
    elevation: 8,
  },
  hudTelemetryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  hudTimerCol: {
    gap: 2,
  },
  hudLiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hudLiveLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.6,
  },
  hudTimerText: {
    fontSize: 36,
    fontWeight: '900',
    color: '#111113',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.5,
  },
  hudStatsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 10,
  },
  hudStatCell: {
    alignItems: 'center',
    minWidth: 38,
  },
  hudStatVal: {
    fontSize: 15,
    fontWeight: '900',
    color: '#111113',
    fontVariant: ['tabular-nums'],
  },
  hudStatLbl: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  hudStatDivider: {
    width: 1,
    height: 22,
    backgroundColor: '#E5E7EB',
  },
  dockHintText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  // Live Conditions Checklist & Wearable HR Status Styles
  checklistWrap: {
    gap: 8,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  checkText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: '#374151',
    fontWeight: '600',
  },
  checkTextMet: {
    color: '#065F46',
  },
  checkTextFailed: {
    color: '#B91C1C',
  },
  hrStrip: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
    gap: 4,
  },
  hrStripHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hrStripTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  hrStripSub: {
    fontSize: 11,
    lineHeight: 16,
    color: colors.textMuted,
  },
  boldText: {
    fontWeight: '800',
    color: colors.text,
  },
  presetPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FAFAFA',
    alignItems: 'center',
  },
  presetPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  presetPillSoft: {
    borderColor: colors.primary,
  },
  presetPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text,
  },
  presetPillTextActive: {
    color: '#FFFFFF',
  },
  logSetBtnDisabled: {
    backgroundColor: '#71717A',
  },
  logSetBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  poolToggleRow: {
    flexDirection: 'row',
    gap: 6,
  },
  poolLenBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FAFAFA',
  },
  poolLenBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  poolLenText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  poolLenTextActive: {
    color: '#FFFFFF',
  },
  lapCenter: {
    alignItems: 'center',
  },
  lapDist: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '600',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.textMuted,
  },
  liveDotActive: {
    backgroundColor: '#12B76A',
  },
  timerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  resetBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainTimerBtn: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  startBtn: {
    backgroundColor: '#111113',
  },
  pauseBtn: {
    backgroundColor: '#D97706',
  },
  mainTimerBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  finishBtn: {
    backgroundColor: '#12B76A',
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  finishBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  guestBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F3F4F6',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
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
  idleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: '100%',
    backgroundColor: '#FFFAEB',
    borderWidth: 1,
    borderColor: '#FEDF89',
    borderRadius: 12,
    padding: 10,
  },
  idleBannerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: '#93370D',
    fontWeight: '600',
  },
  idleConfirmBtn: {
    backgroundColor: '#B54708',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  idleConfirmBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  // Rules Modal
  modalSafe: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111113',
  },
  modalSub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContent: {
    padding: 18,
    gap: 12,
    paddingBottom: 36,
  },
  modalRuleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 14,
    gap: 8,
  },
  modalRuleHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  modalRuleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalRuleTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111113',
  },
  modalRulePill: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  modalRulePillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#111113',
    fontVariant: ['tabular-nums'],
  },
  modalBulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  modalBulletDot: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 18,
  },
  modalBulletText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#374151',
  },
  modalCapFoot: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 8,
    marginTop: 2,
  },
});
