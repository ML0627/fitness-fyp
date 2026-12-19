// Cross-platform Modal for declining a club challenge invite with a reason (works on Web, iOS, Android)
// Used by: ClubScreen.tsx, ClubChallengeDetailScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors } from '../../theme/colors';

const QUICK_REASONS = [
  'Busy this week',
  'Different sport / category',
  'Roster size mismatch',
  'Resting / recovery period',
];

interface DeclineInviteModalProps {
  visible: boolean;
  challengeTitle: string;
  clubName: string;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}

export default function DeclineInviteModal({
  visible,
  challengeTitle,
  clubName,
  onCancel,
  onConfirm,
}: DeclineInviteModalProps) {
  const [selectedReason, setSelectedReason] = useState(QUICK_REASONS[0]);
  const [customReason, setCustomReason] = useState('');

  useEffect(() => {
    if (visible) {
      setSelectedReason(QUICK_REASONS[0]);
      setCustomReason('');
    }
  }, [visible]);

  function handleConfirm() {
    const finalReason = customReason.trim() || selectedReason;
    onConfirm(finalReason);
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Decline Challenge Invite</Text>
            <Pressable onPress={onCancel} hitSlop={8}>
              <Ionicons name="close" size={20} color={colors.textMuted} />
            </Pressable>
          </View>

          <Text style={styles.subtitle}>
            Declining &ldquo;{challengeTitle}&rdquo; for {clubName}. No penalty applies, and a 48-hour cooldown will prevent immediate re-invites.
          </Text>

          <Text style={styles.label}>Reason (optional)</Text>
          <View style={styles.chipWrap}>
            {QUICK_REASONS.map((reason) => {
              const active = selectedReason === reason && customReason.trim() === '';
              return (
                <Pressable
                  key={reason}
                  onPress={() => {
                    setSelectedReason(reason);
                    setCustomReason('');
                  }}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {reason}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            value={customReason}
            onChangeText={setCustomReason}
            placeholder="Or write a short custom note..."
            placeholderTextColor="#9CA3AF"
            style={styles.input}
          />

          <View style={styles.actions}>
            <Pressable onPress={onCancel} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
            <Pressable onPress={handleConfirm} style={styles.confirmBtn}>
              <Text style={styles.confirmBtnText}>Confirm Decline</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  chipActive: {
    backgroundColor: '#1C1C1E',
    borderColor: '#1C1C1E',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  input: {
    height: 42,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.text,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  confirmBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
