// Boundary Screen for Use Case #22: Update Account (Registered User)
// Opened from: ProfileScreen.tsx ("Edit" button)
// Controller used: UpdateAccountController.ts (which calls Account.updateAccount in entity/Account.ts)
// Returns to: ProfileScreen.tsx with the updated User object
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError } from '../api';
import {
  UpdateAccountController,
  UpdateAccountErrors,
} from '../control/UpdateAccountController';
import { AccountGender } from '../entity/Account';
import { User } from '../entity/User';
import { colors } from '../theme/colors';

interface UpdateAccountScreenProps {
  navigation?: any;
  route?: {
    params?: {
      user?: User;
    };
  };
}

const updateAccountController = new UpdateAccountController();

// Convert User gender ('male'/'female'/'other') to AccountGender ('M'/'F'/'O') for Account.ts
function getGenderCode(gender?: User['gender']): AccountGender {
  if (gender === 'male') {
    return 'M';
  }
  if (gender === 'female') {
    return 'F';
  }
  return 'O';
}

// Estimate date of birth from age (defaults to 25 years old if age is not set)
function getDobFromAge(age?: number): Date {
  let years = 25;
  if (age && age >= 13 && age <= 100) {
    years = age;
  }
  const today = new Date();
  return new Date(today.getFullYear() - years, today.getMonth(), today.getDate());
}

export default function UpdateAccountScreen(props: UpdateAccountScreenProps) {
  const navigation = props.navigation;
  const route = props.route;
  const user = route?.params?.user;

  let startWeight = '';
  if (user && user.weight) {
    startWeight = String(user.weight);
  }
  let startHeight = '';
  if (user && user.height) {
    startHeight = String(user.height);
  }

  const [username, setUsername] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [weight, setWeight] = useState(startWeight);
  const [height, setHeight] = useState(startHeight);
  const [errors, setErrors] = useState<UpdateAccountErrors>({});
  const [saving, setSaving] = useState(false);

  // Clear one field's error text when the user starts typing again
  function clearError(field: keyof UpdateAccountErrors) {
    if (errors[field]) {
      setErrors({ ...errors, [field]: undefined });
    }
  }

  // Step 1: Validate inputs with UpdateAccountController.validate()
  // Step 2: Send updated details to UpdateAccountController.updateAccount() -> Account.updateAccount()
  // Step 3: Go back to ProfileScreen with the updated User data
  async function submitUpdateAccount() {
    const validationErrors = updateAccountController.validate({
      username: username,
      email: email,
      currentPassword: currentPassword,
      newPassword: newPassword,
      confirmPassword: confirmPassword,
      weight: weight,
      height: height,
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSaving(true);

    const cleanUsername = username.trim();
    const cleanEmail = email.trim();

    let newHeight = 0;
    if (height.trim() !== '') {
      newHeight = Number(height);
    } else if (user && user.height) {
      newHeight = user.height;
    }

    let newWeight = 0;
    if (weight.trim() !== '') {
      newWeight = Number(weight);
    } else if (user && user.weight) {
      newWeight = user.weight;
    }

    let accountId = 'local-user';
    if (user && user.id) {
      accountId = user.id;
    }

    // Updated User object to pass back to ProfileScreen.tsx
    const updatedUser = new User({
      id: accountId,
      email: cleanEmail,
      name: cleanUsername,
      gender: user?.gender,
      age: user?.age,
      height: newHeight || user?.height,
      weight: newWeight || user?.weight,
      fitnessGoal: user?.fitnessGoal,
      activityLevel: user?.activityLevel,
      pdpaAccepted: user ? user.pdpaAccepted : true,
      pdpaAcceptedAt: user?.pdpaAcceptedAt,
      authProvider: user?.authProvider || 'email',
    });

    function goBackToProfile() {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      if (navigation?.navigate) {
        navigation.navigate('Profile', { user: updatedUser });
      } else {
        navigation?.goBack?.();
      }
    }

    try {
      const ok = await updateAccountController.updateAccount(
        accountId,
        cleanUsername,
        cleanEmail,
        getDobFromAge(user?.age),
        getGenderCode(user?.gender),
        newHeight,
        newWeight,
        'registered_user',
        currentPassword || undefined,
        newPassword || undefined,
      );

      if (ok) {
        Alert.alert('Success', 'Account updated successfully.', [
          { text: 'OK', onPress: goBackToProfile },
        ]);
      } else {
        Alert.alert(
          'Update Failed',
          'Could not update account. The username or email may already be in use.',
        );
      }
    } catch (err) {
      if (err instanceof ApiError) {
        // Real error returned by Flask backend (e.g. 400 / 404 / 409)
        Alert.alert('Update Failed', err.message || 'Could not update account.');
      } else {
        // Flask backend is offline, so save changes locally for this session
        Alert.alert('Saved Locally', 'Account details updated for this session.', [
          { text: 'OK', onPress: goBackToProfile },
        ]);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation?.goBack?.()}
          hitSlop={10}
          style={styles.backBtn}
          accessibilityLabel="Back"
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Update Account</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.label}>Username</Text>
        <TextInput
          style={[styles.input, errors.username && styles.inputError]}
          value={username}
          onChangeText={(text) => {
            setUsername(text);
            clearError('username');
          }}
          placeholder="Enter username"
        />
        {errors.username ? <Text style={styles.errorText}>{errors.username}</Text> : null}

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={[styles.input, errors.email && styles.inputError]}
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            clearError('email');
          }}
          placeholder="Enter email"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}

        <Text style={styles.sectionDivider}>Change Password (Optional)</Text>

        <Text style={styles.label}>Current Password</Text>
        <TextInput
          style={[styles.input, errors.currentPassword && styles.inputError]}
          value={currentPassword}
          onChangeText={(text) => {
            setCurrentPassword(text);
            clearError('currentPassword');
          }}
          placeholder="Enter current password"
          secureTextEntry
        />
        {errors.currentPassword ? (
          <Text style={styles.errorText}>{errors.currentPassword}</Text>
        ) : null}

        <Text style={styles.label}>New Password</Text>
        <TextInput
          style={[styles.input, errors.newPassword && styles.inputError]}
          value={newPassword}
          onChangeText={(text) => {
            setNewPassword(text);
            clearError('newPassword');
          }}
          placeholder="Min 8 chars, letters & numbers"
          secureTextEntry
        />
        {errors.newPassword ? <Text style={styles.errorText}>{errors.newPassword}</Text> : null}

        <Text style={styles.label}>Confirm New Password</Text>
        <TextInput
          style={[styles.input, errors.confirmPassword && styles.inputError]}
          value={confirmPassword}
          onChangeText={(text) => {
            setConfirmPassword(text);
            clearError('confirmPassword');
          }}
          placeholder="Re-enter new password"
          secureTextEntry
        />
        {errors.confirmPassword ? (
          <Text style={styles.errorText}>{errors.confirmPassword}</Text>
        ) : null}

        <Text style={styles.sectionDivider}>Physical Metrics</Text>

        <Text style={styles.label}>Weight (kg)</Text>
        <TextInput
          style={[styles.input, errors.weight && styles.inputError]}
          value={weight}
          onChangeText={(text) => {
            setWeight(text);
            clearError('weight');
          }}
          placeholder="e.g. 70 (25 - 350)"
          keyboardType="numeric"
        />
        {errors.weight ? <Text style={styles.errorText}>{errors.weight}</Text> : null}

        <Text style={styles.label}>Height (cm)</Text>
        <TextInput
          style={[styles.input, errors.height && styles.inputError]}
          value={height}
          onChangeText={(text) => {
            setHeight(text);
            clearError('height');
          }}
          placeholder="e.g. 175 (80 - 260)"
          keyboardType="numeric"
        />
        {errors.height ? <Text style={styles.errorText}>{errors.height}</Text> : null}

        <Pressable
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          onPress={submitUpdateAccount}
          disabled={saving}
        >
          <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 12,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  content: {
    padding: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.text,
  },
  inputError: {
    borderColor: '#DC2626',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    marginTop: 4,
  },
  sectionDivider: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginTop: 22,
    marginBottom: 4,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  saveBtn: {
    marginTop: 24,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
