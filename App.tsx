/**
 * NITUME MIMI — Kiingilio kikuu cha programu.
 *
 * APP_ROLE (src/config/appRole.ts):
 * - customer → CustomerNavigator
 * - driver   → DriverNavigator (Gate → Registration → Status → Verified Tabs)
 * - admin    → AdminNavigator (PendingDrivers KYC review)
 */
import React from 'react';
import {StatusBar, View, StyleSheet} from 'react-native';
import {
  DefaultTheme,
  NavigationContainer,
  type Theme,
} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {CustomerNavigator} from './src/navigation/CustomerNavigator';
import {DriverNavigator} from './src/navigation/DriverNavigator';
import {AdminNavigator} from './src/navigation/AdminNavigator';
import {AppBootstrap} from './src/components/AppBootstrap';
import {AppVersionBanner} from './src/components/AppVersionBanner';
import {APP_ROLE} from './src/config/appRole';
import {COLORS} from './src/styles/colors';

const navigationTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: COLORS.primary,
    background: COLORS.background,
    card: COLORS.white,
    text: COLORS.text,
    border: COLORS.border,
    notification: COLORS.secondary,
  },
};

function App(): React.JSX.Element {
  const Navigator =
    APP_ROLE === 'driver'
      ? DriverNavigator
      : APP_ROLE === 'admin'
        ? AdminNavigator
        : CustomerNavigator;

  return (
    <GestureHandlerRootView style={styles.root}>
      <AppBootstrap>
        <SafeAreaView style={styles.safe} edges={['top']}>
          <StatusBar
            barStyle="light-content"
            backgroundColor={COLORS.primary}
          />
          <AppVersionBanner role={APP_ROLE} />
          <View style={styles.nav}>
            <NavigationContainer key={APP_ROLE} theme={navigationTheme}>
              <Navigator />
            </NavigationContainer>
          </View>
        </SafeAreaView>
      </AppBootstrap>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  safe: {flex: 1, backgroundColor: COLORS.background},
  nav: {flex: 1},
});

export default App;
