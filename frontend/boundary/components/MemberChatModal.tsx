// Chat popup for Use Case #39 (Chat Club Member)
// Opened from: MemberProfileScreen.tsx and ClubMembersScreen.tsx
// Links to: ChatClubMemberController.ts -> ClubController.ts
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  Alert,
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
import { ChatClubMemberController } from '../../control/ChatClubMemberController';
import { ClubMember } from '../../control/ClubController';
import { colors } from '../../theme/colors';

const chatController = new ChatClubMemberController();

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

export default function MemberChatModal(props: MemberChatModalProps) {
  const visible = props.visible;
  const member = props.member;
  const clubName = props.clubName;
  const onClose = props.onClose;

  // What the user is currently typing in the input box
  const [messageText, setMessageText] = useState('');
  // List of chat bubbles shown on screen
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  // Runs every time the chat popup opens for a member
  useEffect(() => {
    if (!visible || !member) {
      return;
    }

    // Start with one default welcome message from the club member
    const list: ChatMessage[] = [
      {
        id: 'init-' + member.id,
        sender: 'them',
        text: 'Hey! Are you joining the next ' + clubName + ' session?',
        time: '08:15 AM',
      },
    ];

    // Load older messages saved in ChatClubMemberController.ts
    const saved = chatController.getMessages(member.id);
    for (let i = 0; i < saved.length; i++) {
      const item = saved[i];
      let senderType: 'me' | 'them' = 'them';
      if (item.senderId === 'current_user') {
        senderType = 'me';
      }

      list.push({
        id: item.messageId,
        sender: senderType,
        text: item.content,
        time: 'Sent',
      });
    }

    setMessages(list);
    setMessageText('');
  }, [visible, member, clubName]);

  // Runs when the user presses the Send button
  function handleSendMessage() {
    if (!member) {
      return;
    }

    const cleanText = messageText.trim();
    if (cleanText === '') {
      return;
    }

    // Call controller to save the message (Use Case #39)
    const sent = chatController.chatClubMember('current_user', member.id, cleanText);
    if (sent === false) {
      Alert.alert('Send Failed', 'Could not send message. Please try again.');
      return;
    }

    // Add the new message to the screen and clear the text box
    const newMsg: ChatMessage = {
      id: String(Date.now()),
      sender: 'me',
      text: cleanText,
      time: 'Just now',
    };

    const updatedList = messages.concat(newMsg);
    setMessages(updatedList);
    setMessageText('');
  }

  if (!member) {
    return null;
  }

  const isEmpty = messageText.trim() === '';
  let sendButtonStyle: any = styles.sendBtn;
  if (isEmpty) {
    sendButtonStyle = [styles.sendBtn, styles.sendBtnDisabled];
  }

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
            {messages.map((msg) => {
              const isMe = msg.sender === 'me';

              let bubbleStyle: any = [styles.bubble, styles.bubbleThem];
              let textStyle: any = styles.bubbleText;
              let timeStyle: any = styles.bubbleTime;

              if (isMe) {
                bubbleStyle = [styles.bubble, styles.bubbleMe];
                textStyle = [styles.bubbleText, styles.bubbleTextMe];
                timeStyle = [styles.bubbleTime, styles.bubbleTimeMe];
              }

              return (
                <View key={msg.id} style={bubbleStyle}>
                  <Text style={textStyle}>{msg.text}</Text>
                  <Text style={timeStyle}>{msg.time}</Text>
                </View>
              );
            })}
          </ScrollView>

          <View style={styles.composer}>
            <TextInput
              value={messageText}
              onChangeText={setMessageText}
              placeholder={'Message ' + member.name + '...'}
              placeholderTextColor="#9CA3AF"
              style={styles.composerInput}
              onSubmitEditing={handleSendMessage}
            />
            <Pressable
              onPress={handleSendMessage}
              disabled={isEmpty}
              style={sendButtonStyle}
            >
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
  sendBtnDisabled: {
    opacity: 0.4,
  },
});
