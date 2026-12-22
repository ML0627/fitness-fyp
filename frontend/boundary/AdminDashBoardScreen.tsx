// # Actor: System Admin (System Administrator Dashboard — triggered by Account.role === 'admin')
import { Ionicons } from '@expo/vector-icons';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LogoutController } from '../control/LogoutController';
import { Account } from '../entity/Account';

interface AdminDashboardScreenProps {
  navigation?: any;
  route?: {
    params?: {
      account?: Account;
    };
  };
}

const logoutController = new LogoutController();

export default function AdminDashboardScreen({
  navigation,
  route,
}: AdminDashboardScreenProps) {
  const adminAccount = route?.params?.account;

  const performLogout = async () => {
    const ok = await logoutController.logout(adminAccount?.accountId);
    if (!ok) {
      if (Platform.OS === 'web') {
        window.alert('Log Out Failed. Please try again.');
      } else {
        Alert.alert('Log Out Failed', 'Please try again.');
      }
      return;
    }

    const rootNav = navigation?.getParent?.() ?? navigation;
    if (rootNav?.reset) {
      rootNav.reset({
        index: 0,
        routes: [{ name: 'Welcome' }],
      });
    } else if (rootNav?.navigate) {
      rootNav.navigate('Welcome');
    }
  };

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      if (
        typeof window === 'undefined' ||
        window.confirm('Are you sure you want to log out of the Admin Dashboard?')
      ) {
        void performLogout();
      }
      return;
    }

    Alert.alert(
      'Log Out',
      'Are you sure you want to log out of the Admin Dashboard?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: () => {
            void performLogout();
          },
        },
      ],
    );
  };

  const handleNavigate = (screenName: string, fallbackTitle: string) => {
    if (navigation?.navigate) {
      navigation.navigate(screenName, { account: adminAccount });
    } else {
      Alert.alert(fallbackTitle, `Navigating to ${fallbackTitle}...`);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" />

      {/* Royal Blue Top Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => Alert.alert('Admin Profile', 'Admin profile view is not available yet')}
          hitSlop={10}
          style={styles.profileIconBtn}
          accessibilityLabel="Admin Profile"
        >
          <Ionicons name="person-outline" size={24} color="#FFFFFF" />
        </Pressable>

        <Text style={styles.headerTitle}>Dashboard</Text>

        <Pressable
          onPress={handleLogout}
          hitSlop={10}
          style={styles.logoutBtn}
          accessibilityLabel="Log out"
        >
          <Ionicons name="log-out-outline" size={16} color="#FFFFFF" />
          <Text style={styles.logoutBtnText}>Log out</Text>
        </Pressable>
      </View>

      {/* Main Ice-Blue Content Area */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Section 1: Account management */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccentBar} />
            <Text style={styles.sectionTitle}>Account management</Text>
          </View>

          <View style={styles.gridRow}>
            <Pressable
              style={({ pressed }) => [
                styles.actionCard,
                styles.halfCard,
                pressed && styles.cardPressed,
              ]}
              onPress={() => handleNavigate('AdminCreateAccount', 'Create account')}
            >
              <View style={styles.iconBadge}>
                <Ionicons name="person-add-outline" size={20} color="#1D4ED8" />
              </View>
              <Text style={styles.cardLabel}>Create account</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.actionCard,
                styles.halfCard,
                pressed && styles.cardPressed,
              ]}
              onPress={() => handleNavigate('AdminSearchAccount', 'Search account')}
            >
              <View style={styles.iconBadge}>
                <Ionicons name="search-outline" size={20} color="#1D4ED8" />
              </View>
              <Text style={styles.cardLabel}>Search account</Text>
            </Pressable>
          </View>
        </View>

        {/* Section 2: Profile management */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccentBar} />
            <Text style={styles.sectionTitle}>Profile management</Text>
          </View>

          <View style={styles.gridRow}>
            <Pressable
              style={({ pressed }) => [
                styles.actionCard,
                styles.halfCard,
                pressed && styles.cardPressed,
              ]}
              onPress={() => handleNavigate('AdminCreateProfile', 'Create profile')}
            >
              <View style={styles.iconBadge}>
                <Ionicons name="id-card-outline" size={20} color="#1D4ED8" />
              </View>
              <Text style={styles.cardLabel}>Create profile</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.actionCard,
                styles.halfCard,
                pressed && styles.cardPressed,
              ]}
              onPress={() => handleNavigate('AdminSearchProfile', 'Search profile')}
            >
              <View style={styles.iconBadge}>
                <Ionicons name="people-outline" size={20} color="#1D4ED8" />
              </View>
              <Text style={styles.cardLabel}>Search profile</Text>
            </Pressable>
          </View>
        </View>

        {/* Section 3: Club management */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccentBar} />
            <Text style={styles.sectionTitle}>Club management</Text>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.actionCard,
              styles.fullCard,
              pressed && styles.cardPressed,
            ]}
            onPress={() => handleNavigate('AdminSearchClub', 'Search Club')}
          >
            <View style={styles.iconBadge}>
              <Ionicons name="business-outline" size={20} color="#1D4ED8" />
            </View>
            <Text style={styles.cardLabel}>Search Club</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#1E3A8A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 18,
  },
  profileIconBtn: {
    width: 40,
    height: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#93C5FD',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  logoutBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#EFF6FF',
  },
  content: {
    padding: 20,
    gap: 24,
    paddingBottom: 40,
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionAccentBar: {
    width: 3,
    height: 16,
    borderRadius: 2,
    backgroundColor: '#2563EB',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  actionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    justifyContent: 'space-between',
    minHeight: 108,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  halfCard: {
    flex: 1,
  },
  fullCard: {
    width: '100%',
  },
  cardPressed: {
    opacity: 0.8,
    backgroundColor: '#F8FAFC',
    transform: [{ scale: 0.99 }],
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
});