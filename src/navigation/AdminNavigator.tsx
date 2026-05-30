/**
 * Urambazaji wa msimamizi — dashibodi, KYC, usimamizi.
 */
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {AdminDashboard} from '../screens/admin/AdminDashboard';
import {DriversManagement} from '../screens/admin/DriversManagement';
import {PendingDriversScreen} from '../screens/admin/PendingDriversScreen';
import {TripsManagement} from '../screens/admin/TripsManagement';
import {SupportTickets} from '../screens/admin/SupportTickets';
import {ReportsScreen} from '../screens/admin/ReportsScreen';
import {COLORS} from '../styles/colors';

export type AdminStackParamList = {
  AdminDashboard: undefined;
  PendingDrivers: undefined;
  DriversManagement: undefined;
  TripsManagement: undefined;
  SupportTickets: undefined;
  Reports: undefined;
};

const Stack = createNativeStackNavigator<AdminStackParamList>();

export const AdminNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName="AdminDashboard"
      screenOptions={{
        headerShown: false,
        contentStyle: {backgroundColor: COLORS.background},
        animation: 'slide_from_right',
      }}>
      <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
      <Stack.Screen name="PendingDrivers" component={PendingDriversScreen} />
      <Stack.Screen name="DriversManagement" component={DriversManagement} />
      <Stack.Screen name="TripsManagement" component={TripsManagement} />
      <Stack.Screen name="SupportTickets" component={SupportTickets} />
      <Stack.Screen name="Reports" component={ReportsScreen} />
    </Stack.Navigator>
  );
};
