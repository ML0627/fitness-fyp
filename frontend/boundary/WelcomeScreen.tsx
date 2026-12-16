import { Button, Alert } from 'react-native'; // Add Button and Alert to your existing react-native import
import { logWorkout } from '../../services/api'; // Adjust '../' if your file is deeper in folders
// Boundary Screen: Landing / Welcome screen
// Navigates to: SignUpScreen.tsx, LoginScreen.tsx, or Home (Guest mode)
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import PrimaryButton from './components/PrimaryButton';
import { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<AuthStackParamList, 'Welcome'>;

export default function WelcomeScreen({ navigation }: Props) {
  const handleTestBackend = async () => {
  try {
    const result = await logWorkout('athlete_01', 320, 145);
    Alert.alert('Success', `Saved workout ID: ${result.id}`);
  } catch (error) {
    Alert.alert('Connection Failed', String(error));
  }
};
const QUICK_TOOLS: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
}[] = [
  { icon: 'trophy-outline', label: 'Club Wars' },
  { icon: 'scale-outline', label: 'Club Equalizer' },
  { icon: 'radio-button-on-outline', label: 'Track Session' },
  { icon: 'calendar-outline', label: 'Schedule' },
  { icon: 'stats-chart-outline', label: 'Activity' },
  { icon: 'people-outline', label: 'Members' },
];

export default function WelcomeScreen(props: Props) {
  const navigation = props.navigation;
  const [agreed, setAgreed] = useState(true);

  function handleAction(target: 'SignUp' | 'Login' | 'Guest') {
    if (agreed === false) {
      Alert.alert(
        'Terms & Privacy',
        'Please agree to the Terms & Conditions and Privacy Policy to continue.',
      );
      return;
    }

    if (target === 'Guest') {
      navigation.replace('Home');
    } else {
      navigation.navigate(target);
    }
  }

  function handleToggleAgreed() {
    if (agreed) {
      setAgreed(false);
    } else {
      setAgreed(true);
    }
  }

  let checkboxStyle: any = styles.checkbox;
  if (agreed) {
    checkboxStyle = [styles.checkbox, styles.checkboxChecked];
  }

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <View style={styles.brandPill}>
            <View style={styles.brandDot} />
            <Text style={styles.brandPillText}>ClubFit</Text>
          </View>

          <Pressable
            onPress={() =>
              Alert.alert(
                'About ClubFit',
                'Train with your club, track every workout, and compete fairly using the Club Equalizer.',
              )
            }
            style={styles.menuBtn}
            hitSlop={10}
          >
            <Ionicons name="menu-outline" size={20} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.audiencePill}>
          <Text style={styles.audienceText}>For clubs & everyday athletes</Text>
        </View>

        <Text style={styles.heroTitle}>
          Train with your club.{'\n'}Compete fairly.
        </Text>
        <Text style={styles.heroSubtitle}>
          Track every session, join club challenges, and compete on equal footing — all in one place.
        </Text>

        <View style={styles.toolsContainer}>
          <Text style={styles.toolsHeading}>Quick tools</Text>
          <Text style={styles.toolsSubheading}>Jump straight to what you need</Text>

          <View style={styles.toolsGrid}>
            {QUICK_TOOLS.map((tool) => (
              <Pressable
                key={tool.label}
                onPress={() => handleAction('Guest')}
                style={styles.toolCard}
              >
                <View style={styles.toolIconWrap}>
                  <Ionicons name={tool.icon} size={18} color={colors.text} />
                </View>
                <Text style={styles.toolLabel}>{tool.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={styles.pinnedFooter}>
        <View style={styles.ctaRow}>
          <PrimaryButton
            label="Create Account"
            onPress={() => handleAction('SignUp')}
            style={styles.ctaBtn}
          />
          <PrimaryButton
            label="Sign In"
            variant="outline"
            onPress={() => handleAction('Login')}
            style={styles.ctaBtn}
          />
          <Button title="Test Backend" onPress={handleTestBackend} />
        </View>

        <View style={styles.footerBottomRow}>
          <Pressable
            onPress={handleToggleAgreed}
            style={styles.termsRow}
          >
            <View style={checkboxStyle}>
              {agreed && <Ionicons name="checkmark" size={12} color="#FFFFFF" />}
            </View>
            <Text style={styles.termsText}>Agree to Terms & Privacy</Text>
          </Pressable>

          <Pressable onPress={() => handleAction('Guest')} hitSlop={8}>
            <Text style={styles.guestText}>Continue as Guest</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F7F7F8',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 36,
    gap: 14,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  brandDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1C1C1E',
  },
  brandPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  menuBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  audiencePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#E5E7EB',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  audienceText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  heroTitle: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.5,
  },
  heroMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  heroSubtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
    marginBottom: 4,
  },
  toolsContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 6,
  },
  toolsHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  toolsSubheading: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 8,
  },
  toolsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  toolCard: {
    width: '48%',
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 14,
    gap: 10,
  },
  toolIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#EFEFF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  pinnedFooter: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 10,
  },
  ctaRow: {
    flexDirection: 'row',
    gap: 10,
  },
  ctaBtn: {
    flex: 1,
  },
  footerBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  guestText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.text,
  },
  termsText: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
