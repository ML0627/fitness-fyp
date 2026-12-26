// Native Google Maps component (react-native-maps) for RecordScreen.
// Displays the user's live GPS location and draws their workout route polyline in real time.
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Polyline, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import { colors } from '../../theme/colors';

export type LatLng = {
  latitude: number;
  longitude: number;
};

export interface LiveMapViewProps {
  currentLocation: LatLng | null;
  routeCoords: LatLng[];
  permissionStatus: 'loading' | 'granted' | 'denied';
  isTracking: boolean;
  onRequestPermission: () => void;
  fullBleed?: boolean; // When true, expands map edge-to-edge to fill the RecordScreen stage
}

const DEFAULT_REGION: Region = {
  latitude: 1.3521,
  longitude: 103.8198,
  latitudeDelta: 0.01,
  longitudeDelta: 0.01,
};

export default function LiveMapView({
  currentLocation,
  routeCoords,
  permissionStatus,
  isTracking,
  onRequestPermission,
  fullBleed = false,
}: LiveMapViewProps) {
  const mapRef = useRef<MapView | null>(null);
  const hasCenteredRef = useRef(false);

  useEffect(() => {
    if (!currentLocation || !mapRef.current) return;
    if (!hasCenteredRef.current || isTracking) {
      hasCenteredRef.current = true;
      mapRef.current.animateToRegion(
        {
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        },
        500,
      );
    }
  }, [currentLocation, isTracking]);

  function handleRecenter() {
    if (!currentLocation || !mapRef.current) return;
    mapRef.current.animateToRegion(
      {
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      },
      400,
    );
  }

  const statusText =
    permissionStatus === 'denied'
      ? 'Location off'
      : currentLocation
      ? isTracking
        ? 'GPS Tracking'
        : 'GPS Ready'
      : 'Locating GPS...';

  return (
    <View style={[styles.container, fullBleed && styles.containerFullBleed]}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={
          currentLocation
            ? {
                latitude: currentLocation.latitude,
                longitude: currentLocation.longitude,
                latitudeDelta: 0.005,
                longitudeDelta: 0.005,
              }
            : DEFAULT_REGION
        }
        showsUserLocation={permissionStatus === 'granted'}
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
      >
        {routeCoords.length > 1 ? (
          <Polyline
            coordinates={routeCoords}
            strokeColor="#175CD3"
            strokeWidth={5}
          />
        ) : null}
      </MapView>

      {/* Top-left GPS status pill */}
      <View style={styles.statusPill}>
        <View
          style={[
            styles.statusDot,
            permissionStatus === 'denied'
              ? styles.dotOff
              : currentLocation
              ? styles.dotActive
              : styles.dotWaiting,
          ]}
        />
        <Text style={styles.statusText}>{statusText}</Text>
      </View>

      {/* Top-right Recenter / Enable GPS button */}
      {permissionStatus === 'denied' ? (
        <Pressable style={styles.enableBtn} onPress={onRequestPermission}>
          <Ionicons name="navigate-outline" size={14} color="#FFFFFF" />
          <Text style={styles.enableBtnText}>Enable GPS</Text>
        </Pressable>
      ) : currentLocation ? (
        <Pressable
          style={styles.recenterBtn}
          onPress={handleRecenter}
          accessibilityLabel="Recenter map"
        >
          <Ionicons name="locate" size={18} color={colors.text} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 220,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#E5E7EB',
    position: 'relative',
  },
  containerFullBleed: {
    flex: 1,
    height: undefined,
    borderRadius: 0,
    borderWidth: 0,
  },
  map: {
    flex: 1,
  },
  statusPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    backgroundColor: '#12B76A',
  },
  dotWaiting: {
    backgroundColor: '#F59E0B',
  },
  dotOff: {
    backgroundColor: '#F04438',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text,
  },
  recenterBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  enableBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  enableBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});
