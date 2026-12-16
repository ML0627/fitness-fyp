// Boundary Modal for PDPA Privacy & Consent (part of Use Case #43: Create Account)
// Opened by: SignUpScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import PrimaryButton from './PrimaryButton';

interface PDPAConsentModalProps {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

const CONSENT_ITEMS: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}[] = [
  {
    icon: 'person-outline',
    title: 'What we collect',
    description: 'Name, email, username, workout logs and club activity.',
  },
  {
    icon: 'locate-outline',
    title: 'Why we use it',
    description: 'To run your account, track sessions and improve the app.',
  },
  {
    icon: 'share-social-outline',
    title: 'Who we share with',
    description: 'Club admins, service providers, or when required by law.',
  },
  {
    icon: 'time-outline',
    title: 'How long we keep it',
    description: 'While active, then removed within 30 days on request.',
  },
  {
    icon: 'shield-checkmark-outline',
    title: 'Your rights',
    description: 'Access, correct, export or delete your data anytime.',
  },
];

export default function PDPAConsentModal(props: PDPAConsentModalProps) {
  const visible = props.visible;
  const onAccept = props.onAccept;
  const onDecline = props.onDecline;

  // Checkbox starts unchecked so the user must actively agree
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Reset the checkbox back to unchecked every time the modal opens
  useEffect(() => {
    if (visible) {
      setAgreedToTerms(false);
    }
  }, [visible]);

  function handleConfirm() {
    if (agreedToTerms) {
      onAccept();
    }
  }

  function handleToggleCheckbox() {
    if (agreedToTerms) {
      setAgreedToTerms(false);
    } else {
      setAgreedToTerms(true);
    }
  }

  let checkboxStyle: any = styles.checkbox;
  if (agreedToTerms) {
    checkboxStyle = [styles.checkbox, styles.checkboxChecked];
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onDecline}
    >
      <SafeAreaView style={styles.root}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Pressable hitSlop={10} onPress={onDecline} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>

          <Text style={styles.title}>Privacy & Consent</Text>
          <Text style={styles.subtitle}>
            Before you continue, please review how ClubFit uses your personal data.
          </Text>

          <View style={styles.list}>
            {CONSENT_ITEMS.map((item) => (
              <View key={item.title} style={styles.listItem}>
                <View style={styles.iconBox}>
                  <Ionicons name={item.icon} size={20} color={colors.textMuted} />
                </View>
                <View style={styles.itemText}>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={styles.itemDescription}>{item.description}</Text>
                </View>
              </View>
            ))}
          </View>

          <Pressable
            onPress={handleToggleCheckbox}
            style={styles.checkboxRow}
          >
            <View style={checkboxStyle}>
              {agreedToTerms && (
                <Ionicons name="checkmark" size={14} color="#FFFFFF" />
              )}
            </View>
            <Text style={styles.checkboxLabel}>
              I have read and accept the PDPA Notice and agree to the processing of my personal data.
            </Text>
          </Pressable>

          <View style={styles.actions}>
            <PrimaryButton
              label="Accept & Continue"
              onPress={handleConfirm}
              disabled={!agreedToTerms}
            />
            <PrimaryButton
              label="Decline & exit"
              variant="outline"
              onPress={onDecline}
            />
          </View>

          <Text style={styles.footerNote}>
            You can change your consent anytime in Profile → Privacy & Data.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
    marginBottom: 24,
  },
  list: {
    gap: 18,
    marginBottom: 28,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  itemText: {
    flex: 1,
    gap: 2,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  itemDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 24,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.text,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: colors.text,
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
  },
  actions: {
    gap: 12,
    marginBottom: 20,
  },
  footerNote: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
  },
});
