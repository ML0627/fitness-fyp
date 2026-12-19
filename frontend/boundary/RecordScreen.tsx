// Boundary Screen for Use Case #23: Record Workout (Live timer & manual log)
// Opened from: MainTabNavigator ("Record" tab) or HomeScreen recommended workout
// Controller used: RecordController.ts
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  GuestRestrictedFeature,
  guestController,
} from '../control/GuestController';
import { sharedReceiveNotificationController } from '../control/ReceiveNotificationController';
import { RecordController, WorkoutTypeOption } from '../control/RecordController';
import { Account } from '../entity/Account';
import { colors } from '../theme/colors';
import GuestSignUpModal from './components/GuestSignUpModal';
import LiveMapView, { LatLng } from './components/LiveMapView';

const recordController = new RecordController();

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
  const isGuest = guestController.isGuest(route?.params?.user, route?.params?.isGuest);

  const workoutTypes = recordController.getWorkoutTypes();
  const [selectedType, setSelectedType] = useState<WorkoutTypeOption>(workoutTypes[0]);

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

  // Live Timer State
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Live GPS & Route State
  const [permissionStatus, setPermissionStatus] = useState<'loading' | 'granted' | 'denied'>('loading');
  const [currentLocation, setCurrentLocation] = useState<LatLng | null>(null);
  const [routeCoords, setRouteCoords] = useState<LatLng[]>([]);
  const [distanceKm, setDistanceKm] = useState(0);
  const locationSubRef = useRef<Location.LocationSubscription | null>(null);

  // Manual Log State
  const [manualDuration, setManualDuration] = useState('30');
  const [manualNotes, setManualNotes] = useState('');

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
    initLocation();
  }, []);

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

  // Watch GPS position while a workout is actively running
  useEffect(() => {
    let cancelled = false;

    async function startWatching() {
      if (!isTimerRunning || permissionStatus !== 'granted') return;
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
                  setDistanceKm((d) => d + delta);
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
  }, [isTimerRunning, permissionStatus]);

  // Turn total seconds into MM:SS or HH:MM:SS text
  function formatTimer(totalSec: number) {
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;

    function addZero(num: number) {
      return String(num).padStart(2, '0');
    }

    if (hours > 0) {
      return addZero(hours) + ':' + addZero(minutes) + ':' + addZero(seconds);
    }
    return addZero(minutes) + ':' + addZero(seconds);
  }

  const liveCalories = Math.round((selectedType.defaultCaloriesPerHour / 3600) * timerSeconds);

  function handleStartPause() {
    if (isTimerRunning) {
      setIsTimerRunning(false);
    } else {
      setIsTimerRunning(true);
    }
  }

  function handleResetTimer() {
    setIsTimerRunning(false);
    setTimerSeconds(0);
    setRouteCoords([]);
    setDistanceKm(0);
  }

  // Save the live timed workout via RecordController.saveRecord()
  function handleFinishLiveWorkout() {
    if (isGuest) {
      const mins = Math.max(1, Math.round(timerSeconds / 60));
      setIsTimerRunning(false);
      setGuestModalDetail(
        timerSeconds >= 10
          ? `You tracked ${mins} min (~${liveCalories} kcal${distanceKm > 0 ? ` · ${distanceKm.toFixed(2)} km` : ''}) of ${selectedType.name}. Create a free account to save this session!`
          : 'Create a free account to save live tracked workouts to your profile and club challenges.',
      );
      setGuestModalFeature('save_workout');
      return;
    }

    if (timerSeconds < 10) {
      Alert.alert('Session Too Short', 'Workouts under 10 seconds cannot be logged.');
      return;
    }

    const mins = Math.max(1, Math.round(timerSeconds / 60));
    const result = recordController.saveRecord({
      type: selectedType.name,
      durationMinutes: mins,
      caloriesBurned: liveCalories,
      notes:
        'Live tracked session with ' +
        selectedType.name +
        (distanceKm > 0 ? ' (' + distanceKm.toFixed(2) + ' km)' : ''),
    });

    if (result.ok) {
      sharedReceiveNotificationController.recordCompletedWorkout(
        route?.params?.user?.accountId || 'guest',
        {
          type: selectedType.name,
          durationMinutes: mins,
          caloriesBurned: liveCalories,
        },
      );
      Alert.alert(
        'Workout Saved! 🏆',
        result.message +
          '\nBurned approx ' +
          liveCalories +
          ' kcal in ' +
          mins +
          ' mins' +
          (distanceKm > 0 ? ' · ' + distanceKm.toFixed(2) + ' km.' : '.'),
      );
      handleResetTimer();
    }
  }

  // Save a manually typed workout via RecordController.calculateCalories() + saveRecord()
  function handleManualSave() {
    const durationNum = parseInt(manualDuration, 10);
    if (isNaN(durationNum) || durationNum <= 0 || durationNum > 1440) {
      Alert.alert(
        'Invalid Duration',
        'Please enter a valid workout duration between 1 and 1440 minutes.',
      );
      return;
    }

    const cals = recordController.calculateCalories(selectedType.id, durationNum);
    if (isGuest) {
      setGuestModalDetail(
        `Estimated burn: ~${cals} kcal for ${durationNum} mins of ${selectedType.name}. Create a free account to log and save your sessions!`,
      );
      setGuestModalFeature('save_workout');
      return;
    }

    const result = recordController.saveRecord({
      type: selectedType.name,
      durationMinutes: durationNum,
      caloriesBurned: cals,
      notes: manualNotes.trim() || undefined,
    });

    if (result.ok) {
      sharedReceiveNotificationController.recordCompletedWorkout(
        route?.params?.user?.accountId || 'guest',
        {
          type: selectedType.name,
          durationMinutes: durationNum,
          caloriesBurned: cals,
        },
      );
      Alert.alert(
        'Activity Logged! 🌟',
        'Successfully logged ' + durationNum + ' mins of ' + selectedType.name + ' (~' + cals + ' kcal).',
      );
      setManualNotes('');
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Record Workout</Text>
          <Text style={styles.headerSubtitle}>
            {isGuest
              ? 'Try live tracking & calorie calculator in Guest mode'
              : 'Track live session or log past activity'}
          </Text>
        </View>
      </View>

      {isGuest && (
        <View style={styles.guestBanner}>
          <Ionicons name="sparkles-outline" size={16} color={colors.primary} />
          <Text style={styles.guestBannerText}>
            Guest Try-Out: Test the live tracker freely. Sign up to save sessions.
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
          <Text style={styles.sectionTitle}>Choose Activity</Text>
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
                  onPress={() => setSelectedType(type)}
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

          {/* Live GPS Map */}
          <LiveMapView
            currentLocation={currentLocation}
            routeCoords={routeCoords}
            permissionStatus={permissionStatus}
            isTracking={isTimerRunning}
            onRequestPermission={initLocation}
          />

          {/* Live Tracker Card */}
          <View style={styles.timerCard}>
            <View style={styles.timerHeader}>
              <View style={styles.liveBadge}>
                <View style={[styles.liveDot, isTimerRunning && styles.liveDotActive]} />
                <Text style={styles.liveText}>
                  {isTimerRunning ? 'LIVE TRACKING' : 'READY TO TRACK'}
                </Text>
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
                <Ionicons name="navigate" size={18} color="#175CD3" />
                <Text style={styles.liveMetricVal}>{distanceKm.toFixed(2)}</Text>
                <Text style={styles.liveMetricLabel}>km</Text>
              </View>

              <View style={styles.liveMetricDivider} />

              <View style={styles.liveMetric}>
                <Ionicons name="speedometer-outline" size={18} color={colors.primary} />
                <Text style={styles.liveMetricVal}>{selectedType.defaultCaloriesPerHour}</Text>
                <Text style={styles.liveMetricLabel}>kcal/hr</Text>
              </View>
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
              <Text style={styles.calPreviewLabel}>Calculated Burn:</Text>
              <Text style={styles.calPreviewValue}>
                ~
                {recordController.calculateCalories(
                  selectedType.id,
                  parseInt(manualDuration, 10) || 0,
                )}{' '}
                kcal
              </Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Notes / Exercises (Optional)</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                multiline
                numberOfLines={3}
                value={manualNotes}
                onChangeText={setManualNotes}
                placeholder="e.g. 4 sets of bench press, 3 sets pullups..."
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
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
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
  calPreviewLabel: {
    fontSize: 13,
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
    marginTop: 4,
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
