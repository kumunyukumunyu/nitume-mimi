/**
 * Urambazaji wa mteja — skrini kuu, uthibitishaji, safari, malipo, ukadiriaji.
 */
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {HomeScreen} from '../screens/customer/HomeScreen';
import {LoginScreen} from '../screens/customer/LoginScreen';
import {RegisterScreen} from '../screens/customer/RegisterScreen';
import {TripTracking} from '../screens/customer/TripTracking';
import {PaymentScreen} from '../screens/customer/PaymentScreen';
import {RatingScreen} from '../screens/customer/RatingScreen';
import {COLORS} from '../styles/colors';

export type CustomerStackParamList = {
  Home: undefined;
  Login: undefined;
  Register: undefined;
  TripTracking: {tripId: string};
  Payment: {tripId: string; amount: number};
  Rating: {tripId: string};
};

const Stack = createNativeStackNavigator<CustomerStackParamList>();

const screenOptions = {
  headerShown: false as const,
  contentStyle: {backgroundColor: COLORS.background},
  animation: 'slide_from_right' as const,
};

export const CustomerNavigator: React.FC = () => {
  return (
    <Stack.Navigator initialRouteName="Home" screenOptions={screenOptions}>
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{animation: 'none'}}
      />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen
        name="TripTracking"
        component={TripTracking}
        options={{gestureEnabled: false}}
      />
      <Stack.Screen name="Payment" component={PaymentScreen} />
      <Stack.Screen name="Rating" component={RatingScreen} />
    </Stack.Navigator>
  );
};
