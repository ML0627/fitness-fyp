import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';

const UPCOMING_SESSIONS = [
  { id: '1', day: 'Thu, 28 Nov', time: '07:00 AM', title: 'Morning 5K Tempo Run', club: 'Bishan-AMK Runners' },
  { id: '2', day: 'Sat, 30 Nov', time: '08:00 AM', title: 'Weekend Long Run (12 km)', club: 'Bishan-AMK Runners' },
  { id: '3', day: 'Mon, 02 Dec', time: '06:30 PM', title: 'Track Intervals', club: 'Bishan-AMK Runners' },
];

export default function ScheduleScreen() {
  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Schedule</Text>
        <Text style={styles.subtitle}>Upcoming club sessions and workouts</Text>

        <View style={styles.list}>
          {UPCOMING_SESSIONS.map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={styles.iconWrap}>
                <Ionicons name="calendar-outline" size={20} color={colors.text} />
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.sessionTitle}>{item.title}</Text>
                <Text style={styles.sessionMeta}>
                  {item.day} · {item.time}
                </Text>
                <Text style={styles.clubName}>{item.club}</Text>
              </View>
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
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 20,
  },
  list: {
    gap: 12,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
    gap: 2,
  },
  sessionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  sessionMeta: {
    fontSize: 13,
    color: colors.textMuted,
  },
  clubName: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
    marginTop: 2,
  },
});
