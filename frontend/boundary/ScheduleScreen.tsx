// # Actor: Registered User / Guest (US #24 Workout Plans, US #26 Reminders, US #52 Locked Features)
// Boundary Screen: Schedule tab (placeholder for Workout Plans #24 & Reminders #26; Guest teaser gate)
// Opened from: MainTabNavigator ("Schedule" tab)
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { guestController } from '../control/GuestController';
import { Account } from '../entity/Account';
import { colors } from '../theme/colors';
import PrimaryButton from './components/PrimaryButton';

interface ScheduleScreenProps {
  navigation?: any;
  route?: {
    params?: {
      user?: Account;
      isGuest?: boolean;
    };
  };
}

export default function ScheduleScreen(props: ScheduleScreenProps) {
  const navigation = props.navigation;
  const route = props.route;
  const isGuest = guestController.isGuest(route?.params?.user, route?.params?.isGuest);

  function navigateToAuth(screen: 'SignUp' | 'Login') {
    const parentNav = navigation?.getParent?.();
    if (parentNav?.navigate) {
      parentNav.navigate(screen);
    } else if (navigation?.navigate) {
      navigation.navigate(screen);
    }
  }

  if (isGuest) {
    const prompt = guestController.getFeaturePrompt('schedule');

    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Schedule</Text>
          <Text style={styles.headerSubtitle}>
            Weekly workout plans & smart reminders
          </Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.guestContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.lockedCard}>
            <View style={styles.memberBadge}>
              <Ionicons name="lock-closed" size={12} color={colors.primary} />
              <Text style={styles.memberBadgeText}>Members Only</Text>
            </View>

            <View style={styles.iconCircle}>
              <Ionicons name={prompt.icon} size={28} color="#FFFFFF" />
            </View>

            <Text style={styles.lockedTitle}>{prompt.title}</Text>
            <Text style={styles.lockedDesc}>{prompt.message}</Text>

            <View style={styles.highlightsBox}>
              {prompt.highlights.map((item) => (
                <View key={item} style={styles.highlightRow}>
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={colors.primary}
                  />
                  <Text style={styles.highlightText}>{item}</Text>
                </View>
              ))}
            </View>

            <View style={styles.ctaGroup}>
              <PrimaryButton
                label="Create Free Account"
                onPress={() => navigateToAuth('SignUp')}
              />
              <PrimaryButton
                label="Log In"
                variant="outline"
                onPress={() => navigateToAuth('Login')}
              />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.center}>
        <Text style={styles.text}>To be continued</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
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
  guestContent: {
    padding: 20,
    paddingBottom: 40,
  },
  lockedCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  memberBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 4,
  },
  lockedTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
  },
  lockedDesc: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
    textAlign: 'center',
  },
  highlightsBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 10,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  highlightText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: colors.text,
  },
  ctaGroup: {
    gap: 10,
    marginTop: 4,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textMuted,
  },
});
