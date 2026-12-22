// # Actor: System Admin (Search Fitness Clubs)
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SearchClubController } from '../control/SearchClubController';
import type { Club } from '../entity/Club';

interface AdminSearchClubScreenProps {
  navigation?: any;
  route?: {
    params?: {
      account?: any;
      club?: Club;
    };
  };
}

const ITEMS_PER_PAGE = 8;

const searchClubController = new SearchClubController();

// Shows the club logo from its URL, or a placeholder when it is empty / fails to load
function ClubLogo({ uri }: { uri?: string }) {
  const [failed, setFailed] = useState(false);

  if (!uri || failed) {
    return (
      <View style={[styles.logo, styles.logoPlaceholder]}>
        <Ionicons name="image-outline" size={40} color="#94A3B8" />
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={styles.logo}
      resizeMode="cover"
      onError={() => setFailed(true)}
    />
  );
}

export default function AdminSearchClubScreen({
  navigation,
  route,
}: AdminSearchClubScreenProps) {
  const adminAccount = route?.params?.account;

  const [keywords, setKeywords] = useState('');
  const [results, setResults] = useState<Club[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Pagination calculations
  const totalPages = Math.max(1, Math.ceil(results.length / ITEMS_PER_PAGE));

  const paginatedClubs = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return results.slice(start, start + ITEMS_PER_PAGE);
  }, [results, currentPage]);

  const submitSearch = async (searchQuery?: string) => {
    const query = (searchQuery !== undefined ? searchQuery : keywords).trim();

    setErrorMessage(null);
    setCurrentPage(1);

    try {
      // searchClub(keywords) -> return list of Club
      const matched: Club[] = await searchClubController.searchClub(query);

      // alt [if list contains no Club] -> Display error message
      if (matched.length === 0) {
        setResults([]);
        setErrorMessage(
          query ? `No clubs found matching "${query}".` : 'No clubs found.',
        );
        return;
      }

      // Display list of Club
      setResults(matched);
    } catch {
      setResults([]);
      setErrorMessage('Unable to search clubs. Please try again.');
    }
  };

  // Load the full club list when the screen opens
  useEffect(() => {
    submitSearch('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Back Navigation
  const handleBack = () => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else if (navigation?.navigate) {
      navigation.navigate('AdminDashBoard', {
        account: adminAccount,
      });
    }
  };

  // Logout
  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out of the Admin Dashboard?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: () => {
            if (navigation?.reset) {
              navigation.reset({
                index: 0,
                routes: [{ name: 'Welcome' }],
              });
            } else if (navigation?.navigate) {
              navigation.navigate('Welcome');
            }
          },
        },
      ],
    );
  };

  // Select Club
  const handleSelectClub = (club: Club) => {
    const statusLabel = club.isSuspended ? 'Suspended' : 'Active';

    if (navigation?.navigate) {
      navigation.navigate('AdminViewClub', {
        club,
        adminAccount,
      });
    } else {
      Alert.alert(
        club.clubName,
        `ID: ${club.clubId}\nStatus: ${statusLabel}`,
      );
    }
  };

  // Pagination Display
  const paginationItems = useMemo(() => {
    if (totalPages <= 6) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    if (currentPage <= 3) {
      return [1, 2, 3, '...', totalPages - 1, totalPages];
    }

    if (currentPage >= totalPages - 2) {
      return [1, 2, '...', totalPages - 2, totalPages - 1, totalPages];
    }

    return [1, '...', currentPage, '...', totalPages];
  }, [currentPage, totalPages]);

  // Render Club Row (logo on the left, name + description on the right)
  const renderClubRow = ({ item }: { item: Club }) => (
    <Pressable
      style={({ pressed }) => [
        styles.rowCard,
        pressed && styles.rowCardPressed,
      ]}
      onPress={() => handleSelectClub(item)}
    >
      <ClubLogo uri={item.clubLogo} />

      <View style={styles.rowText}>
        <Text style={styles.clubName} numberOfLines={2}>
          {item.clubName}
          {item.isSuspended ? (
            <Text style={styles.suspendedTag}> (suspended)</Text>
          ) : null}
        </Text>

        <Text style={styles.clubDescription} numberOfLines={3}>
          {item.clubDescription}
        </Text>
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" />

      {/* Royal Blue Top Header */}
      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          hitSlop={10}
          style={styles.backBtn}
          accessibilityLabel="Back"
        >
          <Ionicons
            name="play-skip-back-outline"
            size={22}
            color="#FFFFFF"
          />
        </Pressable>

        <Text style={styles.headerTitle}>Search Club</Text>

        <Pressable
          onPress={handleLogout}
          hitSlop={10}
          style={styles.logoutBtn}
          accessibilityLabel="Log out"
        >
          <Ionicons
            name="log-out-outline"
            size={16}
            color="#FFFFFF"
          />
          <Text style={styles.logoutBtnText}>Log out</Text>
        </Pressable>
      </View>

      {/* Main Ice-Blue Content Area */}
      <View style={styles.body}>
        {/* Search Input Bar */}
        <View style={styles.searchBar}>
          <TextInput
            style={styles.searchInput}
            value={keywords}
            onChangeText={(text) => {
              setKeywords(text);
              if (errorMessage) setErrorMessage(null);
            }}
            onSubmitEditing={() => submitSearch()}
            placeholder="Keywords"
            placeholderTextColor="#94A3B8"
            returnKeyType="search"
            autoCapitalize="none"
          />

          <Pressable
            onPress={() => submitSearch()}
            hitSlop={8}
            accessibilityLabel="Search"
          >
            <Ionicons
              name="search-outline"
              size={20}
              color="#1E3A8A"
            />
          </Pressable>
        </View>

        {/* Error Message */}
        {errorMessage ? (
          <View style={styles.errorBox}>
            <Ionicons
              name="alert-circle-outline"
              size={18}
              color="#B91C1C"
            />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        {/* Club List */}
        <FlatList
          data={paginatedClubs}
          keyExtractor={(item) => item.clubId}
          renderItem={renderClubRow}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />

        {/* Pagination Bar */}
        {results.length > 0 ? (
          <View style={styles.paginationRow}>
            {paginationItems.map((entry, idx) => {
              if (entry === '...') {
                return (
                  <Text
                    key={`ellipsis-${idx}`}
                    style={styles.ellipsisText}
                  >
                    ...
                  </Text>
                );
              }

              const pageNum = Number(entry);
              const isActive = pageNum === currentPage;

              return (
                <Pressable
                  key={`page-${pageNum}`}
                  style={[
                    styles.pageBtn,
                    isActive && styles.pageBtnActive,
                  ]}
                  onPress={() => setCurrentPage(pageNum)}
                >
                  <Text
                    style={[
                      styles.pageBtnText,
                      isActive && styles.pageBtnTextActive,
                    ]}
                  >
                    {pageNum}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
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
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 36,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#93C5FD',
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  logoutBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  body: {
    flex: 1,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 18,
    gap: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    paddingVertical: 0,
    marginRight: 10,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#B91C1C',
    fontWeight: '500',
  },
  listContent: {
    gap: 10,
    paddingBottom: 8,
  },
  rowCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    overflow: 'hidden',
  },
  rowCardPressed: {
    backgroundColor: '#DBEAFE',
  },
  logo: {
    width: 110,
    height: 110,
  },
  logoPlaceholder: {
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  clubName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  suspendedTag: {
    fontSize: 14,
    fontWeight: '600',
    color: '#DC2626',
  },
  clubDescription: {
    fontSize: 13,
    color: '#64748B',
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
    paddingLeft: 4,
  },
  pageBtn: {
    minWidth: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  pageBtnActive: {
    backgroundColor: '#2563EB',
  },
  pageBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  pageBtnTextActive: {
    color: '#FFFFFF',
  },
  ellipsisText: {
    fontSize: 14,
    color: '#64748B',
    paddingHorizontal: 4,
  },
});