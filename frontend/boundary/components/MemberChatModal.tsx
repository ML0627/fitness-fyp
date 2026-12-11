import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClubMember } from '../../control/ClubController';
import { colors } from '../../theme/colors';

interface ChatMessage {
  id: string;
  sender: 'me' | 'them';
  text: string;
  time: string;
}

interface MemberChatModalProps {
  visible: boolean;
  member: ClubMember | null;
  clubName: string;
  onClose: () => void;
}

export default function MemberChatModal({
  visible,
  member,
  clubName,
  onClose,
}: MemberChatModalProps) {
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    if (member) {
      setMessages([
        {
          id: `init-${member.id}`,
          sender: 'them',
          text: `Hey! Are you joining the next ${clubName} session?`,
          time: '08:15 AM',
        },
      ]);
      setDraft('');
    }
  }, [member?.id, clubName]);

  const handleSendMessage = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}`,
        sender: 'me',
        text: trimmed,
        time: 'Just now',
      },
    ]);
    setDraft('');
  };

  if (!member) return null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.chatRoot}>
        <View style={styles.chatHeader}>
          <Pressable onPress={onClose} style={styles.backBtn} hitSlop={10}>
            <Ionicons name="close" size={20} color={colors.text} />
          </Pressable>
          <View style={styles.chatHeaderInfo}>
            <Text style={styles.chatName}>{member.name}</Text>
            <Text style={styles.chatSub}>{clubName}</Text>
          </View>
          <View style={styles.headerSpacer} />
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.chatBody}
        >
          <ScrollView
            contentContainerStyle={styles.messagesList}
            showsVerticalScrollIndicator={false}
          >
            {messages.map((msg) => (
              <View
                key={msg.id}
                style={[
                  styles.bubble,
                  msg.sender === 'me' ? styles.bubbleMe : styles.bubbleThem,
                ]}
              >
                <Text
                  style={[
                    styles.bubbleText,
                    msg.sender === 'me' && styles.bubbleTextMe,
                  ]}
                >
                  {msg.text}
                </Text>
                <Text
                  style={[
                    styles.bubbleTime,
                    msg.sender === 'me' && styles.bubbleTimeMe,
                  ]}
                >
                  {msg.time}
                </Text>
              </View>
            ))}
          </ScrollView>

          <View style={styles.composer}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={`Message ${member.name}...`}
              placeholderTextColor="#9CA3AF"
              style={styles.composerInput}
              onSubmitEditing={handleSendMessage}
            />
            <Pressable onPress={handleSendMessage} style={styles.sendBtn}>
              <Ionicons name="send" size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  chatRoot: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatHeaderInfo: {
    alignItems: 'center',
  },
  chatName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  chatSub: {
    fontSize: 12,
    color: colors.textMuted,
  },
  headerSpacer: {
    width: 36,
  },
  chatBody: {
    flex: 1,
  },
  messagesList: {
    padding: 20,
    gap: 12,
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
  },
  bubbleThem: {
    alignSelf: 'flex-start',
    backgroundColor: '#F3F4F6',
  },
  bubbleMe: {
    alignSelf: 'flex-end',
    backgroundColor: '#1C1C1E',
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
  },
  bubbleTextMe: {
    color: '#FFFFFF',
  },
  bubbleTime: {
    fontSize: 10,
    color: colors.textMuted,
    alignSelf: 'flex-end',
  },
  bubbleTimeMe: {
    color: '#D1D5DB',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  composerInput: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    fontSize: 14,
    color: colors.text,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
