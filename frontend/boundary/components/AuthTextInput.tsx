// Reusable labeled text input used by LoginScreen.tsx and SignUpScreen.tsx
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { colors } from '../../theme/colors';

type AuthTextInputProps = TextInputProps & {
  label: string;
  error?: string;
  isPassword?: boolean;
};

export default function AuthTextInput({
  label,
  error,
  isPassword = false,
  style,
  ...props
}: AuthTextInputProps) {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const rowStyles: any[] = [styles.inputRow];
  if (focused) {
    rowStyles.push(styles.inputRowFocused);
  }
  if (error) {
    rowStyles.push(styles.inputRowError);
  }

  function handleTogglePassword() {
    if (showPassword) {
      setShowPassword(false);
    } else {
      setShowPassword(true);
    }
  }

  let eyeIcon: 'eye-off-outline' | 'eye-outline' = 'eye-outline';
  let eyeLabel = 'Show password';
  if (showPassword) {
    eyeIcon = 'eye-off-outline';
    eyeLabel = 'Hide password';
  }

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View style={rowStyles}>
        <TextInput
          {...props}
          style={[styles.input, style]}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={isPassword && !showPassword}
          onFocus={(event) => {
            setFocused(true);
            if (props.onFocus) {
              props.onFocus(event);
            }
          }}
          onBlur={(event) => {
            setFocused(false);
            if (props.onBlur) {
              props.onBlur(event);
            }
          }}
        />
        {isPassword ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={eyeLabel}
            hitSlop={8}
            onPress={handleTogglePassword}
            style={styles.toggle}
          >
            <Ionicons name={eyeIcon} size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  inputRow: {
    minHeight: 52,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputRowFocused: {
    borderColor: colors.borderFocus,
  },
  inputRowError: {
    borderColor: colors.danger,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    paddingVertical: 12,
  },
  toggle: {
    paddingLeft: 8,
    paddingVertical: 8,
  },
  error: {
    fontSize: 13,
    color: colors.danger,
  },
});
