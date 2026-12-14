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
import { Club, sharedClubController } from '../control/ClubController';
import { AuthStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import PrimaryButton from './components/PrimaryButton';

type Props = NativeStackScreenProps<AuthStackParamList, 'ClubDetail'>;

export default function ClubDetailScreen({ navigation, route }: Props) {
  const initialClub = route.params.club;
  const [club, setClub] = useState<Club>(
    () => sharedClubController.getClubById(initialClub.id) ?? initialClub,
  );

  const handleToggleJoin = () => {
    sharedClubController.toggleJoinClub(club.id);
    const updated = sharedClubController.getClubById(club.id);
    if (updated) {
      setClub(updated);
      Alert.alert(
        updated.isJoined ? 'Joined Club' : 'Left Club',
        updated.isJoined
          ? `Welcome to ${updated.name}!`
          : `You have left ${updated.name}.`,
      );
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={10}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Club Details</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          <View style={styles.tagPill}>
            <Text style={styles.tagText}>{club.tag}</Text>
          </View>
          <Text style={styles.clubName}>{club.name}</Text>
          <Text style={styles.clubCategory}>{club.category}</Text>

          <View style={styles.metaList}>
            <View style={styles.metaRow}>
              <Ionicons name="location-outline" size={18} color={colors.textMuted} />
              <Text style={styles.metaText}>{club.location}</Text>
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="time-outline" size={18} color={colors.textMuted} />
              <Text style={styles.metaText}>{club.schedule}</Text>
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="people-outline" size={18} color={colors.textMuted} />
              <Text style={styles.metaText}>{club.membersCount} members</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.description}>{club.description}</Text>
        </View>

        <View style={styles.membersSection}>
          <View style={styles.membersHeader}>
            <Text style={styles.sectionTitle}>
              Members ({club.members.length})
            </Text>
            <Pressable
              onPress={() => navigation.navigate('ClubMembers', { club })}
              hitSlop={8}
            >
              <Text style={styles.seeAllText}>See all</Text>
            </Pressable>
          </View>

          <View style={styles.memberPreviewList}>
            {club.members.slice(0, 3).map((member) => (
              <View key={member.id} style={styles.memberPreviewRow}>
                <View style={styles.memberAvatar}>
                  <Text style={styles.memberAvatarText}>{member.avatarText}</Text>
                </View>
                <View style={styles.memberPreviewInfo}>
                  <Text style={styles.memberPreviewName}>{member.name}</Text>
                  <Text style={styles.memberPreviewMeta}>
                    {member.role} · {member.weeklyRuns}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.footerAction}>
          <PrimaryButton
            label={club.isJoined ? 'Leave Club' : 'Join Club'}
            variant={club.isJoined ? 'outline' : 'solid'}
            onPress={handleToggleJoin}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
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
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  headerSpacer: {
    width: 36,
  },
  content: {
    padding: 20,
    gap: 20,
    paddingBottom: 36,
  },
  heroCard: {
    backgroundColor: '#F3F4F6',
    borderRadius: 18,
    padding: 20,
    gap: 8,
  },
  tagPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#E5E7EB',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 4,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  clubName: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
  },
  clubCategory: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 8,
  },
  metaList: {
    gap: 8,
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaText: {
    fontSize: 14,
    color: colors.text,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
  },
  membersSection: {
    gap: 10,
  },
  membersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  memberPreviewList: {
    gap: 10,
  },
  memberPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
  },
  memberAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  memberPreviewInfo: {
    flex: 1,
    gap: 1,
  },
  memberPreviewName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  memberPreviewMeta: {
    fontSize: 12,
    color: colors.textMuted,
  },
  footerAction: {
    marginTop: 8,
  },
});
