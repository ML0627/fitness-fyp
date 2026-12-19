// Reusable Boundary Modal: Prompts Guest users to Create Account or Log In
// when they tap a registered-user feature (Join/Create Club, Save Workout, Chat, Edit Profile, etc.)
import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  GuestRestrictedFeature,
  guestController,
} from '../../control/GuestController';
import { colors } from '../../theme/colors';
import PrimaryButton from './PrimaryButton';

interface GuestSignUpModalProps {
  visible: boolean;
  feature: GuestRestrictedFeature | null;
  customDetail?: string;
  onClose: () => void;
  onSignUp: () => void;
  onLogIn: () => void;
}

export default function GuestSignUpModal({
  visible,
  feature,
  customDetail,
  onClose,
  onSignUp,
  onLogIn,
}: GuestSignUpModalProps) {
  if (!feature) {
    return null;
  }

  const prompt = guestController.getFeaturePrompt(feature);

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.topRow}>
            <View style={styles.memberBadge}>
              <Ionicons name="lock-closed" size={12} color={colors.primary} />
              <Text style={styles.memberBadgeText}>Member Feature</Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={styles.closeBtn}
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={18} color={colors.textMuted} />
            </Pressable>
          </View>

          <View style={styles.iconCircle}>
            <Ionicons name={prompt.icon} size={26} color="#FFFFFF" />
          </View>

          <Text style={styles.title}>{prompt.title}</Text>
          <Text style={styles.message}>{prompt.message}</Text>

          {customDetail ? (
            <View style={styles.detailBanner}>
              <Ionicons name="sparkles-outline" size={15} color={colors.primary} />
              <Text style={styles.detailBannerText}>{customDetail}</Text>
            </View>
          ) : null}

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

          <View style={styles.actions}>
            <PrimaryButton label="Create Free Account" onPress={onSignUp} />
            <PrimaryButton
              label="Log In"
              variant="outline"
              onPress={onLogIn}
            />
          </View>

          <Pressable onPress={onClose} hitSlop={8} style={styles.laterBtn}>
            <Text style={styles.laterText}>Continue browsing as Guest</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  memberBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
    textAlign: 'center',
  },
  detailBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  detailBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 17,
  },
  highlightsBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 12,
    gap: 8,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  highlightText: {
    flex: 1,
    fontSize: 13,
    color: colors.text,
    fontWeight: '500',
  },
  actions: {
    gap: 10,
    marginTop: 4,
  },
  laterBtn: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  laterText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
});
