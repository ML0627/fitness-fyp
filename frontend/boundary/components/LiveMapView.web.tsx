// Web fallback for LiveMapView so npm run web does not import native-only react-native-maps.
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import type { LatLng, LiveMapViewProps } from './LiveMapView';

export type { LatLng, LiveMapViewProps };

export default function LiveMapView({
  currentLocation,
  fullBleed = false,
}: LiveMapViewProps) {
  return (
    <View style={[styles.container, fullBleed && styles.containerFullBleed]}>
      <Ionicons name="map-outline" size={28} color={colors.textMuted} />
      <Text style={styles.title}>Google Maps</Text>
      <Text style={styles.sub}>
        {currentLocation
          ? `${currentLocation.latitude.toFixed(5)}, ${currentLocation.longitude.toFixed(5)}`
          : 'Open on Android / iOS to view the interactive Google Map.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 220,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 6,
  },
  containerFullBleed: {
    flex: 1,
    height: undefined,
    borderRadius: 0,
    borderWidth: 0,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  sub: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
