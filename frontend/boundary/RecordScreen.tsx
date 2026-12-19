// Boundary Screen for Use Case #23: Record Workout (Adaptive GPS, HIIT Interval, Indoor Timed, Strength & Swimming)
// Opened from: MainTabNavigator ("Record" tab) or HomeScreen recommended workout
// Controllers used: RecordController.ts (sharedRecordController), ClubController.ts, ReceiveNotificationController.ts
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
  CHECK_IN_RECOMMENDED_MINUTES,
  MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY,
  MAX_COMPETITIVE_MINUTES_PER_DAY,
  VERIFICATION_LABELS,
  VerificationTier,
  WorkoutIntensity,
  WorkoutTypeOption,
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

const INTENSITY_OPTIONS: { value: WorkoutIntensity; label: string; multLabel: string }[] = [
  { value: 'light', label: 'Light', multLabel: '0.8×' },
  { value: 'moderate', label: 'Moderate', multLabel: '1.0×' },
  { value: 'vigorous', label: 'Vigorous', multLabel: '1.25×' },
];

const HIIT_PRESETS = [
  { label: '30s / 15s × 8', workSec: 30, restSec: 15, rounds: 8 },
  { label: '40s / 20s × 10', workSec: 40, restSec: 20, rounds: 10 },
  { label: '45s / 15s × 12', workSec: 45, restSec: 15, rounds: 12 },
];

const REST_TIMER_PRESETS = [60, 90, 120];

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

export default function RecordScreen(props: RecordScreenProps) {
  const navigation = props.navigation;
  const route = props.route;
  const user = route?.params?.user;
  const isGuest = guestController.isGuest(user, route?.params?.isGuest);
  const accountId = user?.accountId || 'current_user';

  const workoutTypes = sharedRecordController.getWorkoutTypes();
  const [selectedType, setSelectedType] = useState<WorkoutTypeOption>(workoutTypes[0]);
  const [intensity, setIntensity] = useState<WorkoutIntensity>('moderate');

  // Anti-cheat daily competitive budget state
  const [dailyBudget, setDailyBudget] = useState(() =>
    sharedRecordController.getRemainingDailyCompetitiveBudget(accountId),
  );

  useFocusEffect(
    useCallback(() => {
      setDailyBudget(sharedRecordController.getRemainingDailyCompetitiveBudget(accountId));
    }, [accountId]),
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

  // Live Timer State
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // HIIT Interval State
  const [hiitPresetIdx, setHiitPresetIdx] = useState(1); // default 40/20 x 10
  const hiitPreset = HIIT_PRESETS[hiitPresetIdx];

  // Gym Between-Set Rest Countdown State
  const [restSecondsLeft, setRestSecondsLeft] = useState(0);
  const restTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Swimming Laps & Pool Length State
  const [poolLengthM, setPoolLengthM] = useState<25 | 50>(50);
  const [swimLaps, setSwimLaps] = useState(0);

  // Live GPS & Route State (only used when trackingMode === 'gps')
  const [permissionStatus, setPermissionStatus] = useState<'loading' | 'granted' | 'denied'>('loading');
  const [currentLocation, setCurrentLocation] = useState<LatLng | null>(null);
  const [routeCoords, setRouteCoords] = useState<LatLng[]>([]);
  const [gpsDistanceKm, setGpsDistanceKm] = useState(0);
  const locationSubRef = useRef<Location.LocationSubscription | null>(null);

  // Manual Log State
  const [manualDuration, setManualDuration] = useState('30');
  const [manualNotes, setManualNotes] = useState('');
  const [checkInNote, setCheckInNote] = useState('');

  const isGpsMode = selectedType.trackingMode === 'gps';
  const isIntervalMode = selectedType.trackingMode === 'interval';
  const isStrengthMode = selectedType.trackingMode === 'strength';
  const isSwimmingMode = selectedType.trackingMode === 'swimming';

  const swimDistanceKm = Number(((swimLaps * poolLengthM) / 1000).toFixed(2));
  const activeDistanceKm = isGpsMode ? gpsDistanceKm : isSwimmingMode ? swimDistanceKm : 0;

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

  // Only request GPS location when user is in an outdoor GPS-tracked activity
  useEffect(() => {
    if (isGpsMode && permissionStatus === 'loading') {
      initLocation();
    }
  }, [isGpsMode, permissionStatus]);

  // Main live stopwatch tick
  useEffect(() => {
    if (isTimerRunning) {
      intervalRef.current = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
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

  // Vibrate on HIIT phase transition (Android / iOS)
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

  // Watch GPS position ONLY when an outdoor GPS workout is actively running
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

  const effectiveMet = sharedRecordController.getEffectiveMet(selectedType.id, intensity);
  const liveMinutesExact = timerSeconds / 60;
  const liveCalories = sharedRecordController.calculateCalories(
    selectedType.id,
    liveMinutesExact,
    intensity,
    user?.weight,
  );
  const liveEffortPoints = sharedRecordController.calculateEffortPoints(
    selectedType.id,
    liveMinutesExact,
    intensity,
  );

  const manualMinsNum = parseInt(manualDuration, 10) || 0;
  const manualCalsPreview = sharedRecordController.calculateCalories(
    selectedType.id,
    manualMinsNum,
    intensity,
    user?.weight,
  );
  const manualPointsPreview = sharedRecordController.calculateEffortPoints(
    selectedType.id,
    manualMinsNum,
    intensity,
  );

  function handleSelectType(type: WorkoutTypeOption) {
    if (isTimerRunning) {
      showNotice('Workout In Progress', 'Pause or finish your current session before switching activities.');
      return;
    }
    setSelectedType(type);
  }

  function handleStartPause() {
    setIsTimerRunning((prev) => !prev);
  }

  function handleResetTimer() {
    setIsTimerRunning(false);
    setTimerSeconds(0);
    setRouteCoords([]);
    setGpsDistanceKm(0);
    setSwimLaps(0);
  }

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
      `• ~${record.caloriesBurned} kcal · ${record.effortPoints} Effort Points (MET-Min)`,
      `• Verification: ${VERIFICATION_LABELS[record.verificationTier]}`,
    ];

    if (record.distanceKm > 0) {
      lines.push(`• Distance: ${record.distanceKm.toFixed(2)} km`);
    }
    if (credit.creditedTitles.length > 0) {
      lines.push(`\nCredited to active competition(s): ${credit.creditedTitles.join(', ')}`);
    }
    if (credit.skippedStrictTitles.length > 0) {
      lines.push(
        `\nSkipped in Strict competition(s) (Manual logs excluded): ${credit.skippedStrictTitles.join(', ')}`,
      );
    }
    if (credit.skippedDistanceTitles.length > 0) {
      lines.push(
        `\nNot counted for Distance-only competition(s) (requires verified GPS / swim laps): ${credit.skippedDistanceTitles.join(', ')}`,
      );
    }
    if (antiCheatNotice) {
      lines.push(`\nAnti-Cheat Notice: ${antiCheatNotice}`);
    }

    return lines.join('\n');
  }

  // Save the live timed workout via sharedRecordController
  function handleFinishLiveWorkout() {
    if (isGuest) {
      const mins = Math.max(1, Math.round(timerSeconds / 60));
      setIsTimerRunning(false);
      setGuestModalDetail(
        timerSeconds >= 10
          ? `You tracked ${mins} min (~${liveCalories} kcal · ${Math.max(1, liveEffortPoints)} Effort Points${activeDistanceKm > 0 ? ` · ${activeDistanceKm.toFixed(2)} km` : ''}) of ${selectedType.name}. Create a free account to save this session!`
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
    const verificationTier: VerificationTier =
      isGpsMode && gpsDistanceKm > 0 ? 'sensor_verified' : 'live_timed';

    const result = sharedRecordController.saveRecord({
      typeId: selectedType.id,
      type: selectedType.name,
      durationMinutes: mins,
      distanceKm: activeDistanceKm,
      intensity,
      verificationTier,
      userWeightKg: user?.weight,
      accountId,
      notes:
        `Live ${isIntervalMode ? 'HIIT interval' : isGpsMode ? 'GPS' : 'timed'} session (${selectedType.name})` +
        (activeDistanceKm > 0 ? ` · ${activeDistanceKm.toFixed(2)} km` : ''),
    });

    if (result.ok && result.record) {
      sharedReceiveNotificationController.recordCompletedWorkout(
        user?.accountId || 'guest',
        {
          type: result.record.type,
          durationMinutes: result.record.durationMinutes,
          caloriesBurned: result.record.caloriesBurned,
        },
      );
      setDailyBudget(sharedRecordController.getRemainingDailyCompetitiveBudget(accountId));
      const detailMsg = buildPostSaveMessage(result.record, result.antiCheatNotice);
      showNotice('Workout Saved! 🏆', detailMsg);
      handleResetTimer();
    }
  }

  // Save a manually logged workout with anti-cheat transparency
  function handleManualSave() {
    const durationNum = parseInt(manualDuration, 10);
    if (isNaN(durationNum) || durationNum <= 0 || durationNum > 1440) {
      showNotice(
        'Invalid Duration',
        'Please enter a valid workout duration between 1 and 1440 minutes.',
      );
      return;
    }

    if (isGuest) {
      setGuestModalDetail(
        `Estimated: ~${manualCalsPreview} kcal · ${manualPointsPreview} Effort Points for ${durationNum} mins of ${selectedType.name}. Create a free account to log sessions!`,
      );
      setGuestModalFeature('save_workout');
      return;
    }

    const result = sharedRecordController.saveRecord({
      typeId: selectedType.id,
      type: selectedType.name,
      durationMinutes: durationNum,
      distanceKm: isSwimmingMode ? swimDistanceKm : 0,
      intensity,
      verificationTier: 'manual',
      userWeightKg: user?.weight,
      accountId,
      notes: manualNotes.trim() || undefined,
      checkInNote: checkInNote.trim() || undefined,
    });

    if (result.ok && result.record) {
      sharedReceiveNotificationController.recordCompletedWorkout(
        user?.accountId || 'guest',
        {
          type: result.record.type,
          durationMinutes: result.record.durationMinutes,
          caloriesBurned: result.record.caloriesBurned,
        },
      );
      setDailyBudget(sharedRecordController.getRemainingDailyCompetitiveBudget(accountId));
      const detailMsg = buildPostSaveMessage(result.record, result.antiCheatNotice);
      showNotice('Activity Logged! 🌟', detailMsg);
      setManualNotes('');
      setCheckInNote('');
    }
  }

  const liveBadgeText = isGpsMode
    ? isTimerRunning
      ? 'GPS LIVE TRACKING'
      : 'OUTDOOR GPS MODE'
    : isIntervalMode
    ? isTimerRunning
      ? 'HIIT INTERVAL ACTIVE'
      : 'INDOOR HIIT COACH'
    : isSwimmingMode
    ? 'POOL LAP TRACKER'
    : 'INDOOR LIVE TIMER';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Record Workout</Text>
          <Text style={styles.headerSubtitle}>
            {isGuest
              ? 'Try adaptive live tracking & Effort Points in Guest mode'
              : 'Adaptive tracker · Earns cross-sport Effort Points (MET-Min)'}
          </Text>
        </View>
      </View>

      {isGuest && (
        <View style={styles.guestBanner}>
          <Ionicons name="sparkles-outline" size={16} color={colors.primary} />
          <Text style={styles.guestBannerText}>
            Guest Try-Out: Test live tracking freely. Sign up to save sessions.
          </Text>
          <Pressable
            onPress={() => navigateToAuth('SignUp')}
            style={styles.guestBannerBtn}
          >
            <Text style={styles.guestBannerBtnText}>Sign Up</Text>
          </Pressable>
        </View>
      )}

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Select Workout Type */}
          <View style={styles.sectionTopRow}>
            <Text style={styles.sectionTitle}>Choose Activity</Text>
            <Text style={styles.metTag}>{effectiveMet} MET</Text>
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
                  <View
                    style={[
                      styles.typeChipIcon,
                      { backgroundColor: isSelected ? '#FFFFFF' : colors.primarySoft },
                    ]}
                  >
                    <Ionicons
                      name={type.icon}
                      size={18}
                      color={isSelected ? colors.primary : colors.text}
                    />
                  </View>
                  <Text style={[styles.typeChipText, isSelected && styles.typeChipTextSelected]}>
                    {type.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Intensity Selector (adjusts MET & Effort Points across all sports) */}
          <View style={styles.intensityCard}>
            <View style={styles.intensityHeader}>
              <Text style={styles.intensityLabel}>Effort Intensity</Text>
              <Text style={styles.intensityMeta}>
                {selectedType.baseMet} base MET → {effectiveMet} effective MET
              </Text>
            </View>
            <View style={styles.intensityRow}>
              {INTENSITY_OPTIONS.map((opt) => {
                const active = intensity === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => setIntensity(opt.value)}
                    style={[styles.intensityPill, active && styles.intensityPillActive]}
                  >
                    <Text
                      style={[
                        styles.intensityPillText,
                        active && styles.intensityPillTextActive,
                      ]}
                    >
                      {opt.label} ({opt.multLabel})
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Adaptive Sensor / Tool Card — GPS Map ONLY for outdoor GPS activities */}
          {isGpsMode ? (
            <LiveMapView
              currentLocation={currentLocation}
              routeCoords={routeCoords}
              permissionStatus={permissionStatus}
              isTracking={isTimerRunning}
              onRequestPermission={initLocation}
            />
          ) : isIntervalMode ? (
            <View style={styles.adaptiveCard}>
              <View style={styles.adaptiveHeaderRow}>
                <View style={styles.adaptiveTitleRow}>
                  <Ionicons name="flame-outline" size={18} color="#D92D20" />
                  <Text style={styles.adaptiveTitle}>HIIT Interval Coach</Text>
                </View>
                <View
                  style={[
                    styles.phaseBadge,
                    hiitCompleted
                      ? styles.phaseBadgeDone
                      : hiitIsWork
                      ? styles.phaseBadgeWork
                      : styles.phaseBadgeRest,
                  ]}
                >
                  <Text style={styles.phaseBadgeText}>
                    {hiitCompleted ? 'DONE' : hiitIsWork ? 'WORK' : 'REST'}
                  </Text>
                </View>
              </View>

              <View style={styles.hiitCenterRow}>
                <View style={styles.hiitStatBox}>
                  <Text style={styles.hiitBigNum}>{hiitPhaseRemaining}s</Text>
                  <Text style={styles.hiitSmallLabel}>Phase Left</Text>
                </View>
                <View style={styles.hiitDivider} />
                <View style={styles.hiitStatBox}>
                  <Text style={styles.hiitBigNum}>
                    {hiitRound}/{hiitPreset.rounds}
                  </Text>
                  <Text style={styles.hiitSmallLabel}>Round</Text>
                </View>
              </View>

              <View style={styles.presetRow}>
                {HIIT_PRESETS.map((preset, idx) => {
                  const active = idx === hiitPresetIdx;
                  return (
                    <Pressable
                      key={preset.label}
                      disabled={isTimerRunning}
                      onPress={() => {
                        setHiitPresetIdx(idx);
                        setTimerSeconds(0);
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
          ) : isSwimmingMode ? (
            <View style={styles.adaptiveCard}>
              <View style={styles.adaptiveHeaderRow}>
                <View style={styles.adaptiveTitleRow}>
                  <Ionicons name="water-outline" size={18} color="#0086C9" />
                  <Text style={styles.adaptiveTitle}>Pool Lap Tracker (No GPS needed)</Text>
                </View>
                <View style={styles.poolToggleRow}>
                  {([25, 50] as const).map((len) => (
                    <Pressable
                      key={len}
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
                        {len}m
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.lapCounterRow}>
                <Pressable
                  onPress={() => setSwimLaps((l) => Math.max(0, l - 1))}
                  style={styles.lapStepBtn}
                >
                  <Ionicons name="remove" size={20} color={colors.text} />
                </Pressable>
                <View style={styles.lapCenter}>
                  <Text style={styles.lapNum}>{swimLaps} laps</Text>
                  <Text style={styles.lapDist}>
                    {swimDistanceKm.toFixed(2)} km ({poolLengthM}m pool)
                  </Text>
                </View>
                <Pressable
                  onPress={() => setSwimLaps((l) => l + 1)}
                  style={styles.lapStepBtn}
                >
                  <Ionicons name="add" size={20} color={colors.text} />
                </Pressable>
              </View>
            </View>
          ) : isStrengthMode ? (
            <View style={styles.adaptiveCard}>
              <View style={styles.adaptiveHeaderRow}>
                <View style={styles.adaptiveTitleRow}>
                  <Ionicons name="barbell-outline" size={18} color="#B54708" />
                  <Text style={styles.adaptiveTitle}>Gym Rest Timer (No GPS needed)</Text>
                </View>
                {restSecondsLeft > 0 ? (
                  <Pressable onPress={() => setRestSecondsLeft(0)}>
                    <Text style={styles.restActiveText}>
                      Rest: {formatTimer(restSecondsLeft)} (Cancel)
                    </Text>
                  </Pressable>
                ) : (
                  <Text style={styles.restIdleText}>Tap between sets</Text>
                )}
              </View>
              <View style={styles.presetRow}>
                {REST_TIMER_PRESETS.map((sec) => (
                  <Pressable
                    key={sec}
                    onPress={() => setRestSecondsLeft(sec)}
                    style={[
                      styles.presetPill,
                      restSecondsLeft > 0 && styles.presetPillSoft,
                    ]}
                  >
                    <Text style={styles.presetPillText}>{sec}s Rest</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            <View style={styles.adaptiveCard}>
              <View style={styles.adaptiveTitleRow}>
                <Ionicons name="body-outline" size={18} color="#6941C6" />
                <Text style={styles.adaptiveTitle}>Indoor Flow Mode (No GPS needed)</Text>
              </View>
              <Text style={styles.adaptiveHint}>
                Use the live timer below so your {selectedType.name} session earns the{' '}
                <Text style={styles.boldText}>Live-Timed</Text> badge and counts toward Strict and Standard cross-sport competitions via Effort Points.
              </Text>
            </View>
          )}

          {/* Live Tracker Card */}
          <View style={styles.timerCard}>
            <View style={styles.timerHeader}>
              <View style={styles.liveBadge}>
                <View style={[styles.liveDot, isTimerRunning && styles.liveDotActive]} />
                <Text style={styles.liveText}>{liveBadgeText}</Text>
              </View>
              <Text style={styles.workoutName}>{selectedType.name}</Text>
            </View>

            {/* Timer Counter */}
            <Text style={styles.timerText}>{formatTimer(timerSeconds)}</Text>

            {/* Live Stats */}
            <View style={styles.liveMetricsRow}>
              <View style={styles.liveMetric}>
                <Ionicons name="flame" size={18} color="#F04438" />
                <Text style={styles.liveMetricVal}>{liveCalories}</Text>
                <Text style={styles.liveMetricLabel}>kcal</Text>
              </View>

              <View style={styles.liveMetricDivider} />

              <View style={styles.liveMetric}>
                <Ionicons name="flash" size={18} color={colors.primary} />
                <Text style={styles.liveMetricVal}>{liveEffortPoints}</Text>
                <Text style={styles.liveMetricLabel}>pts</Text>
              </View>

              {(isGpsMode || isSwimmingMode) && (
                <>
                  <View style={styles.liveMetricDivider} />
                  <View style={styles.liveMetric}>
                    <Ionicons name="navigate" size={18} color="#175CD3" />
                    <Text style={styles.liveMetricVal}>{activeDistanceKm.toFixed(2)}</Text>
                    <Text style={styles.liveMetricLabel}>km</Text>
                  </View>
                </>
              )}
            </View>

            {/* Timer Controls */}
            <View style={styles.timerControls}>
              {timerSeconds > 0 && !isTimerRunning ? (
                <Pressable style={styles.resetBtn} onPress={handleResetTimer}>
                  <Ionicons name="refresh" size={20} color={colors.textMuted} />
                </Pressable>
              ) : null}

              <Pressable
                style={[styles.mainTimerBtn, isTimerRunning ? styles.pauseBtn : styles.startBtn]}
                onPress={handleStartPause}
              >
                <Ionicons
                  name={isTimerRunning ? 'pause' : 'play'}
                  size={24}
                  color="#FFFFFF"
                />
                <Text style={styles.mainTimerBtnText}>
                  {isTimerRunning ? 'Pause Session' : timerSeconds > 0 ? 'Resume' : 'Start Workout'}
                </Text>
              </Pressable>

              {timerSeconds > 0 ? (
                <Pressable style={styles.finishBtn} onPress={handleFinishLiveWorkout}>
                  <Ionicons name="checkmark-done" size={22} color="#FFFFFF" />
                  <Text style={styles.finishBtnText}>Finish</Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          {/* Quick Manual Log Section */}
          <Text style={styles.sectionTitle}>Or Quick Log Completed Activity</Text>
          <View style={styles.manualCard}>
            {/* Anti-cheat daily cap transparency banner */}
            {!isGuest && (
              <View style={styles.antiCheatBanner}>
                <Ionicons name="shield-checkmark-outline" size={16} color={colors.primary} />
                <Text style={styles.antiCheatText}>
                  Competitive cap left today:{' '}
                  <Text style={styles.boldText}>
                    {dailyBudget.minutesRemaining}/{MAX_COMPETITIVE_MINUTES_PER_DAY} min
                  </Text>{' '}
                  ·{' '}
                  <Text style={styles.boldText}>
                    {dailyBudget.pointsRemaining}/{MAX_COMPETITIVE_EFFORT_POINTS_PER_DAY} pts
                  </Text>
                  . Manual logs are tagged &ldquo;Manual&rdquo; and excluded from Strict challenges.
                </Text>
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Duration (Minutes)</Text>
              <TextInput
                style={styles.textInput}
                keyboardType="numeric"
                value={manualDuration}
                onChangeText={setManualDuration}
                placeholder="e.g. 45"
              />
            </View>

            <View style={styles.calPreviewRow}>
              <View>
                <Text style={styles.calPreviewLabel}>Estimated Burn</Text>
                <Text style={styles.calPreviewValue}>~{manualCalsPreview} kcal</Text>
              </View>
              <View style={styles.previewRight}>
                <Text style={styles.calPreviewLabel}>Effort Points (MET-Min)</Text>
                <Text style={styles.calPreviewValue}>+{manualPointsPreview} pts</Text>
              </View>
            </View>

            {manualMinsNum >= CHECK_IN_RECOMMENDED_MINUTES && (
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  Club Check-In Note (Recommended for {CHECK_IN_RECOMMENDED_MINUTES}+ min sessions)
                </Text>
                <TextInput
                  style={styles.textInput}
                  value={checkInNote}
                  onChangeText={setCheckInNote}
                  placeholder="Share quick accountability note to your club community..."
                  placeholderTextColor="#9CA3AF"
                />
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Notes / Exercises (Optional)</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                multiline
                numberOfLines={3}
                value={manualNotes}
                onChangeText={setManualNotes}
                placeholder="e.g. 4 sets of bench press, 30m vinyasa flow..."
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <Pressable style={styles.saveManualBtn} onPress={handleManualSave}>
              <Ionicons
                name={isGuest ? 'lock-closed-outline' : 'add-circle'}
                size={20}
                color="#FFFFFF"
              />
              <Text style={styles.saveManualBtnText}>
                {isGuest ? 'Sign Up to Log Session' : 'Log Completed Session'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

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
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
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
  content: {
    padding: 20,
    gap: 16,
    paddingBottom: 40,
  },
  sectionTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  metTag: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  typeSelectorRow: {
    gap: 10,
    paddingVertical: 4,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  typeChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  typeChipIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  typeChipTextSelected: {
    color: '#FFFFFF',
  },
  intensityCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  intensityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  intensityLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  intensityMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  intensityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  intensityPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  intensityPillActive: {
    backgroundColor: '#1C1C1E',
    borderColor: '#1C1C1E',
  },
  intensityPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  intensityPillTextActive: {
    color: '#FFFFFF',
  },
  adaptiveCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  adaptiveHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  adaptiveTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  adaptiveTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  adaptiveHint: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
  },
  boldText: {
    fontWeight: '700',
    color: colors.text,
  },
  phaseBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  phaseBadgeWork: {
    backgroundColor: '#D92D20',
  },
  phaseBadgeRest: {
    backgroundColor: '#12B76A',
  },
  phaseBadgeDone: {
    backgroundColor: '#1C1C1E',
  },
  phaseBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  hiitCenterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingVertical: 12,
  },
  hiitStatBox: {
    alignItems: 'center',
    gap: 2,
  },
  hiitBigNum: {
    fontSize: 26,
    fontWeight: '900',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  hiitSmallLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  hiitDivider: {
    width: 1,
    height: 32,
    backgroundColor: colors.border,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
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
    backgroundColor: colors.background,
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
  lapCounterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: 14,
    padding: 12,
  },
  lapStepBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lapCenter: {
    alignItems: 'center',
  },
  lapNum: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  lapDist: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '600',
  },
  restActiveText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.danger,
  },
  restIdleText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  timerCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: 18,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  timerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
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
  liveText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  workoutName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  timerText: {
    fontSize: 54,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
    marginVertical: 4,
  },
  liveMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
    backgroundColor: colors.background,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
  },
  liveMetric: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  liveMetricVal: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  liveMetricLabel: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '600',
  },
  liveMetricDivider: {
    width: 1,
    height: 20,
    backgroundColor: colors.border,
  },
  timerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    marginTop: 4,
  },
  resetBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainTimerBtn: {
    flex: 1,
    height: 52,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  startBtn: {
    backgroundColor: colors.primary,
  },
  pauseBtn: {
    backgroundColor: '#D97706',
  },
  mainTimerBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
  },
  finishBtn: {
    backgroundColor: '#12B76A',
    height: 52,
    paddingHorizontal: 18,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  finishBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  manualCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
  },
  antiCheatBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.primarySoft,
    borderRadius: 12,
    padding: 12,
  },
  antiCheatText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textMuted,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  textInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
  },
  textArea: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  calPreviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ECFDF3',
    padding: 12,
    borderRadius: 12,
  },
  previewRight: {
    alignItems: 'flex-end',
  },
  calPreviewLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  calPreviewValue: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primary,
  },
  saveManualBtn: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  saveManualBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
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
});
