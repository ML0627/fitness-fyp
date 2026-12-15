// Reusable primary button used across Welcome, Auth, Club, and Modal screens
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import { colors } from '../../theme/colors';

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'solid' | 'outline';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export default function PrimaryButton(props: PrimaryButtonProps) {
  const label = props.label;
  const onPress = props.onPress;
  const variant = props.variant || 'solid';
  const disabled = props.disabled === true;
  const customStyle = props.style;

  const isOutline = variant === 'outline';
  let textStyle = [styles.label, styles.solidLabel];
  if (isOutline) {
    textStyle = [styles.label, styles.outlineLabel];
  }

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => {
        const list: any[] = [styles.base];
        if (isOutline) {
          list.push(styles.outline);
        } else {
          list.push(styles.solid);
        }

        if (pressed && !disabled) {
          if (isOutline) {
            list.push(styles.outlinePressed);
          } else {
            list.push(styles.solidPressed);
          }
        }

        if (disabled) {
          list.push(styles.disabled);
        }

        if (customStyle) {
          list.push(customStyle);
        }
        return list;
      }}
    >
      <Text style={textStyle}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  solid: {
    backgroundColor: colors.primary,
  },
  solidPressed: {
    backgroundColor: colors.primaryPressed,
  },
  outline: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  outlinePressed: {
    backgroundColor: colors.primarySoft,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
  },
  solidLabel: {
    color: '#FFFFFF',
  },
  outlineLabel: {
    color: colors.primary,
  },
  disabled: {
    opacity: 0.6,
  },
});
