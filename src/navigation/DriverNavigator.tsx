/**
 * Urambazaji wa dereva — mtiririko: Gate → Registration → Status → Verified Tabs.
 * DriverVerifiedGuard inazuia DriverTabs bila is_verified = true.
 */
import React from 'react';
import {Text} from 'react-native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {DriverVerifiedGuard} from '../components/DriverVerifiedGuard';
import {DriverGateScreen} from '../screens/driver/DriverGateScreen';
import {DriverRegistrationScreen} from '../screens/driver/DriverRegistrationScreen';
import {DriverApplicationStatusScreen} from '../screens/driver/DriverApplicationStatusScreen';
import {DriverHomeScreen} from '../screens/driver/DriverHomeScreen';
import {TripRequestScreen} from '../screens/driver/TripRequestScreen';
import {ActiveTripScreen} from '../screens/driver/ActiveTripScreen';
import {EarningsScreen} from '../screens/driver/EarningsScreen';
import {DriverProfileScreen} from '../screens/driver/DriverProfileScreen';
import {COLORS} from '../styles/colors';
import {STRINGS} from '../constants/strings';

export type DriverTabParamList = {
  DriverHomeTab: undefined;
  EarningsTab: undefined;
  ProfileTab: undefined;
};

export type DriverStackParamList = {
  DriverGate: undefined;
  DriverRegistration: undefined;
  DriverApplicationStatus: {phone: string};
  DriverTabs: undefined;
  TripRequest: {requestId: string};
  ActiveTrip: {tripId: string};
};

const Tab = createBottomTabNavigator<DriverTabParamList>();
const Stack = createNativeStackNavigator<DriverStackParamList>();

function DriverTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.secondary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 8,
          paddingTop: 8,
          elevation: 12,
        },
        tabBarLabelStyle: {fontWeight: '700', fontSize: 11},
      }}>
      <Tab.Screen
        name="DriverHomeTab"
        component={DriverHomeScreen}
        options={{
          tabBarLabel: STRINGS.driver.tabHome,
          tabBarIcon: ({color}) => (
            <Text style={{fontSize: 20, color}}>🏠</Text>
          ),
        }}
      />
      <Tab.Screen
        name="EarningsTab"
        component={EarningsScreen}
        options={{
          tabBarLabel: STRINGS.driver.tabEarnings,
          tabBarIcon: ({color}) => (
            <Text style={{fontSize: 20, color}}>💰</Text>
          ),
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={DriverProfileScreen}
        options={{
          tabBarLabel: STRINGS.driver.tabProfile,
          tabBarIcon: ({color}) => (
            <Text style={{fontSize: 20, color}}>👤</Text>
          ),
        }}
      />
    </Tab.Navigator>
  );
}

function VerifiedDriverTabs() {
  return (
    <DriverVerifiedGuard>
      <DriverTabNavigator />
    </DriverVerifiedGuard>
  );
}

export const DriverNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName="DriverGate"
      screenOptions={{
        headerShown: false,
        contentStyle: {backgroundColor: COLORS.background},
        animation: 'slide_from_right',
      }}>
      <Stack.Screen
        name="DriverGate"
        component={DriverGateScreen}
        options={{animation: 'fade'}}
      />
      <Stack.Screen
        name="DriverRegistration"
        component={DriverRegistrationScreen}
        options={{gestureEnabled: false}}
      />
      <Stack.Screen
        name="DriverApplicationStatus"
        component={DriverApplicationStatusScreen}
        options={{gestureEnabled: false}}
      />
      <Stack.Screen
        name="DriverTabs"
        component={VerifiedDriverTabs}
        options={{gestureEnabled: false, animation: 'fade_from_bottom'}}
      />
      <Stack.Screen
        name="TripRequest"
        component={TripRequestScreen}
        options={{presentation: 'modal', animation: 'slide_from_bottom'}}
      />
      <Stack.Screen
        name="ActiveTrip"
        component={ActiveTripScreen}
        options={{gestureEnabled: false}}
      />
    </Stack.Navigator>
  );
};
