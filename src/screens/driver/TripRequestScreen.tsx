/**
 * Maelezo kamili ya ombi — kubali au kataa na uthibitisho.
 */
import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {CustomButton} from '../../components/CustomButton';
import {MapComponent} from '../../components/MapComponent';
import {STRINGS} from '../../constants/strings';
import {globalStyles} from '../../styles/globalStyles';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import {DAR_ES_SALAAM} from '../../constants/config';
import type {LatLng} from '../../types/location';
import type {DriverStackParamList} from '../../navigation/DriverNavigator';
import {
  acceptTrip,
  fetchTripRequests,
  rejectTrip,
  type DriverTripRequest,
} from '../../api/drivers';
import {getTrip} from '../../api/trips';
import {getApiErrorMessage, isNetworkError} from '../../api/apiClient';
import {getServiceLabel, getVehicleLabel} from '../../utils/serviceLabels';
import {parseCoord} from '../../utils/tripStatus';

type Props = NativeStackScreenProps<DriverStackParamList, 'TripRequest'>;

const DEMO_TRIP: DriverTripRequest = {
  id: 'demo-req-1',
  status: 'searching',
  service_type: 'personal_ride',
  vehicle_type: 'bajaji',
  pickup_address: 'Kinondoni, Dar es Salaam',
  dropoff_address: 'Posta, Dar es Salaam',
  distance_km: 5.2,
  estimated_fare: 7400,
  customer_name: 'Amina Juma',
  customer_phone_masked: '2557***890',
};

export const TripRequestScreen: React.FC<Props> = ({navigation, route}) => {
  const {requestId} = route.params;
  const [countdown, setCountdown] = useState(30);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [trip, setTrip] = useState<DriverTripRequest | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (requestId.startsWith('demo')) {
        if (mounted) {
          setTrip({...DEMO_TRIP, id: requestId});
          setLoading(false);
        }
        return;
      }
      try {
        const list = await fetchTripRequests();
        const found = list.find(r => r.id === requestId);
        if (found && mounted) {
          setTrip(found);
        } else {
          const detail = await getTrip(requestId);
          if (mounted) {
            setTrip({
              id: detail.id,
              status: detail.status,
              service_type: detail.service_type,
              vehicle_type: detail.vehicle_type,
              pickup_address: detail.pickup_address,
              dropoff_address: detail.dropoff_address,
              distance_km: detail.distance_km,
              estimated_fare: detail.estimated_fare,
              customer_name: detail.customer_name ?? 'Mteja',
              customer_phone_masked:
                detail.customer_phone_masked ?? '07** *** ***',
            });
          }
        }
      } catch (err) {
        if (mounted && isNetworkError(err)) {
          setTrip({...DEMO_TRIP, id: requestId});
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [requestId]);

  useEffect(() => {
    const t = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) {
          clearInterval(t);
          navigation.goBack();
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [navigation]);

  const pickupCoord: LatLng | null = trip
    ? {
        latitude:
          parseCoord(trip.pickup_latitude) ?? DAR_ES_SALAAM.latitude - 0.01,
        longitude:
          parseCoord(trip.pickup_longitude) ?? DAR_ES_SALAAM.longitude - 0.01,
      }
    : null;

  const dropoffCoord: LatLng | null = trip
    ? {
        latitude:
          parseCoord(trip.dropoff_latitude) ?? DAR_ES_SALAAM.latitude + 0.01,
        longitude:
          parseCoord(trip.dropoff_longitude) ?? DAR_ES_SALAAM.longitude + 0.01,
      }
    : null;

  const confirmAccept = () => {
    Alert.alert(STRINGS.driver.acceptRequest, STRINGS.driver.confirmAccept, [
      {text: STRINGS.driver.no, style: 'cancel'},
      {
        text: STRINGS.driver.yes,
        onPress: async () => {
          setSubmitting(true);
          try {
            if (!requestId.startsWith('demo')) {
              await acceptTrip(requestId);
            }
            navigation.replace('ActiveTrip', {tripId: requestId});
          } catch (err) {
            Alert.alert(
              STRINGS.appName,
              getApiErrorMessage(err, 'Imeshindikana kukubali.'),
            );
          } finally {
            setSubmitting(false);
          }
        },
      },
    ]);
  };

  const confirmReject = () => {
    Alert.alert(STRINGS.driver.rejectRequest, STRINGS.driver.confirmReject, [
      {text: STRINGS.driver.no, style: 'cancel'},
      {
        text: STRINGS.driver.yes,
        style: 'destructive',
        onPress: async () => {
          setSubmitting(true);
          try {
            if (!requestId.startsWith('demo')) {
              await rejectTrip(requestId);
            }
            navigation.goBack();
          } catch (err) {
            Alert.alert(
              STRINGS.appName,
              getApiErrorMessage(err, 'Imeshindikana kukataa.'),
            );
          } finally {
            setSubmitting(false);
          }
        },
      },
    ]);
  };

  if (loading || !trip) {
    return (
      <SafeAreaView style={[globalStyles.container, styles.centered]}>
        <ActivityIndicator size="large" color={COLORS.secondary} />
        <Text style={styles.loadingText}>Inapakia ombi...</Text>
      </SafeAreaView>
    );
  }

  const km =
    typeof trip.distance_km === 'string'
      ? parseFloat(trip.distance_km)
      : trip.distance_km;

  return (
    <SafeAreaView style={globalStyles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>← Rudi</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Ombi Jipya</Text>
        <Text style={styles.timer}>{countdown}s</Text>
      </View>

      <MapComponent
        height={200}
        pickup={pickupCoord}
        dropoff={dropoffCoord}
        showRoute={Boolean(pickupCoord && dropoffCoord)}
        routeCalculatedLabel="Njia ya safari"
      />

      <View style={styles.card}>
        <Text style={styles.id}>#{trip.id.slice(0, 12)}</Text>
        <View style={styles.row}>
          <Text style={styles.dotGreen}>●</Text>
          <Text style={styles.location}>{trip.pickup_address}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.dotBlue}>●</Text>
          <Text style={styles.location}>{trip.dropoff_address}</Text>
        </View>
        <Text style={styles.meta}>
          {trip.customer_name} • {trip.customer_phone_masked}
        </Text>
        <Text style={styles.fare}>
          TZS {trip.estimated_fare.toLocaleString('sw-TZ')}
        </Text>
        <Text style={styles.hint}>
          {km} km • {getServiceLabel(trip.service_type)} •{' '}
          {getVehicleLabel(trip.vehicle_type)}
        </Text>
      </View>

      <View style={styles.actions}>
        <CustomButton
          title={STRINGS.driver.acceptRequest}
          onPress={confirmAccept}
          loading={submitting}
          disabled={submitting}
        />
        <CustomButton
          title={STRINGS.driver.rejectRequest}
          variant="outline"
          onPress={confirmReject}
          disabled={submitting}
          style={styles.reject}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  centered: {alignItems: 'center', justifyContent: 'center'},
  loadingText: {
    marginTop: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
  },
  back: {color: COLORS.primary, fontWeight: '700', fontSize: 14},
  title: {fontSize: 22, fontWeight: '800', color: COLORS.primary},
  timer: {
    fontSize: theme.fontSize.lg,
    fontWeight: '800',
    color: COLORS.error,
  },
  card: {
    margin: theme.spacing.md,
    backgroundColor: COLORS.white,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    borderTopWidth: 4,
    borderTopColor: COLORS.secondary,
    ...theme.shadow.card,
  },
  id: {color: COLORS.textSecondary, marginBottom: theme.spacing.sm},
  row: {flexDirection: 'row', alignItems: 'center', marginBottom: 8},
  dotGreen: {color: COLORS.secondary, marginRight: 8, fontSize: 14},
  dotBlue: {color: COLORS.primary, marginRight: 8, fontSize: 14},
  location: {fontSize: theme.fontSize.md, fontWeight: '600', color: COLORS.text, flex: 1},
  meta: {color: COLORS.textSecondary, marginTop: theme.spacing.sm, fontWeight: '600'},
  fare: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.secondary,
    marginTop: theme.spacing.md,
  },
  hint: {color: COLORS.primary, marginTop: 4, fontWeight: '600'},
  actions: {padding: theme.spacing.md, paddingTop: 0},
  reject: {marginTop: theme.spacing.sm},
});
