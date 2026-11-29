import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors } from '../../theme/colors';
import PrimaryButton from './PrimaryButton';

interface PDPAConsentModalProps {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export default function PDPAConsentModal({
  visible,
  onAccept,
  onDecline,
}: PDPAConsentModalProps) {
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const handleConfirm = () => {
    if (agreedToTerms) {
      onAccept();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDecline}
    >
      <View style={styles.backdrop}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.iconCircle}>
              <Ionicons name="shield-checkmark" size={26} color={colors.primary} />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.title}>PDPA Consent Notice</Text>
              <Text style={styles.subtitle}>Personal Data Protection Act Compliance</Text>
            </View>
            <Pressable hitSlop={10} onPress={onDecline} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={colors.textMuted} />
            </Pressable>
          </View>

          {/* Scrollable Terms */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator
          >
            <View style={styles.noticeBox}>
              <Ionicons name="information-circle" size={18} color={colors.primary} />
              <Text style={styles.noticeText}>
                Before creating your ClubFit profile, please review how we collect, protect, and use your health and personal data.
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>1. Data We Collect</Text>
              <Text style={styles.bodyText}>
                To provide tailored fitness and wellness recommendations, ClubFit collects personal identification details (Name, Email) and biometric health indicators (Age, Gender, Height, Weight, Activity Levels, and Fitness Goals).
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>2. Purpose of Collection & Use</Text>
              <Text style={styles.bodyText}>
                Your data is strictly utilized to:
                {'\n'}• Compute health metrics such as Body Mass Index (BMI) and metabolic baseline.
                {'\n'}• Formulate adaptive workout plans and progression tracking.
                {'\n'}• Ensure secure account authentication and habit reminders.
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>3. Confidentiality & Security Safeguards</Text>
              <Text style={styles.bodyText}>
                ClubFit adheres to rigorous PDPA standards. Your health and personal records are encrypted in transit and at rest. We never sell, rent, or trade your personal or health data to third-party marketing brokers.
              </Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>4. Rights to Access & Withdrawal of Consent</Text>
              <Text style={styles.bodyText}>
                In accordance with the Personal Data Protection Act, you retain full rights to request access to your records, rectify inaccurate details, or withdraw consent at any time via your Account Settings. Withdrawing consent may limit personalized app features.
              </Text>
            </View>
          </ScrollView>

          {/* Checkbox agreement & Actions */}
          <View style={styles.footer}>
            <Pressable
              style={styles.checkboxRow}
              onPress={() => setAgreedToTerms((prev) => !prev)}
            >
              <View
                style={[
                  styles.checkbox,
                  agreedToTerms && styles.checkboxActive,
                ]}
              >
                {agreedToTerms ? (
                  <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                ) : null}
              </View>
              <Text style={styles.checkboxLabel}>
                I have read, understood, and give my consent under the PDPA for the processing of my fitness and personal data.
              </Text>
            </Pressable>

            <View style={styles.btnRow}>
              <Pressable style={styles.declineBtn} onPress={onDecline}>
                <Text style={styles.declineText}>Decline</Text>
              </Pressable>
              <PrimaryButton
                label="Consent & Continue"
                onPress={handleConfirm}
                disabled={!agreedToTerms}
                style={[styles.acceptBtn, !agreedToTerms && styles.acceptBtnDisabled]}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 54, 40, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '85%',
    backgroundColor: colors.surface,
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  scrollArea: {
    paddingHorizontal: 20,
  },
  scrollContent: {
    paddingVertical: 18,
    gap: 16,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    padding: 12,
    borderRadius: 12,
    gap: 10,
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    color: colors.primaryPressed,
    lineHeight: 18,
    fontWeight: '500',
  },
  section: {
    gap: 6,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  bodyText: {
    fontSize: 13,
    lineHeight: 20,
    color: colors.textMuted,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    gap: 16,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    backgroundColor: colors.surface,
  },
  checkboxActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: colors.text,
    fontWeight: '500',
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  declineBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  declineText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textMuted,
  },
  acceptBtn: {
    flex: 2,
    minHeight: 48,
    borderRadius: 14,
  },
  acceptBtnDisabled: {
    opacity: 0.45,
  },
});
