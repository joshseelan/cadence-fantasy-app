import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, Image } from 'react-native';
import { theme } from '../theme';
import SleeperStatus from '../components/SleeperStatus';

// Import screens
import ChatScreen from '../screens/ChatScreen';
import StartSitScreen from '../screens/StartSitScreen';
import TradeScreen from '../screens/TradeScreen';
import CadenceAnalyzerScreen from '../screens/CadenceAnalyzerScreen';
import SleeperConnectionScreen from '../screens/SleeperConnectionScreen';

const Tab = createBottomTabNavigator();

// Custom header logo component
const HeaderLogo = ({ title }) => (
  <View style={styles.headerLogoContainer}>
    <Image
      source={require('../../assets/cadencepng.png')}
      style={styles.headerLogo}
      resizeMode="contain"
    />
    <Text style={styles.headerTitle}>{title}</Text>
  </View>
);

// Custom tab bar icon component
const TabIcon = ({ name, focused }) => (
  <View style={[styles.tabIcon, focused && styles.tabIconFocused]}>
    <Text style={[styles.tabIconText, focused && styles.tabIconTextFocused]}>
      {name === 'Chat' && '💬'}
      {name === 'My Team' && '🏈'}
      {name === 'Trade' && '🔄'}
      {name === 'Analyzer' && '🧠'}
      {name === 'Connect' && '🔗'}
    </Text>
  </View>
);

const AppNavigator = () => {
  const navigationTheme = {
    dark: true,
    colors: {
      primary: theme.colors.purple,
      background: theme.colors.black,
      card: theme.colors.gray900,
      text: theme.colors.white,
      border: theme.colors.gray700,
      notification: theme.colors.purple,
    },
    fonts: {
      regular: {
        fontFamily: 'System',
        fontWeight: 'normal',
      },
      medium: {
        fontFamily: 'System',
        fontWeight: '500',
      },
      bold: {
        fontFamily: 'System',
        fontWeight: '600',
      },
      heavy: {
        fontFamily: 'System',
        fontWeight: '700',
      },
    },
  };

  return (
    <NavigationContainer theme={navigationTheme}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused }) => (
            <TabIcon name={route.name} focused={focused} />
          ),
          tabBarActiveTintColor: theme.colors.purple,
          tabBarInactiveTintColor: theme.colors.gray500,
          tabBarStyle: {
            backgroundColor: theme.colors.black,
            borderTopColor: theme.colors.gray700,
            borderTopWidth: 1,
            height: 80,
            paddingBottom: 20,
            paddingTop: 10,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontFamily: 'System',
            fontWeight: 'normal',
          },
          headerShown: true,
          headerStyle: {
            backgroundColor: theme.colors.black,
            borderBottomColor: theme.colors.gray700,
          },
          headerTintColor: theme.colors.white,
        })}
      >
        <Tab.Screen
          name="Chat"
          component={ChatScreen}
          options={({ navigation }) => ({
            headerTitle: () => <HeaderLogo title="Cadence AI" />,
            headerTitleAlign: 'center',
            headerRight: () => <SleeperStatus navigation={navigation} />,
          })}
        />
        <Tab.Screen
          name="My Team"
          component={StartSitScreen}
          options={({ navigation }) => ({
            headerTitle: () => <HeaderLogo title="My Team" />,
            headerTitleAlign: 'center',
            headerRight: () => <SleeperStatus navigation={navigation} />,
          })}
        />
        <Tab.Screen
          name="Trade"
          component={TradeScreen}
          options={{
            headerTitle: () => <HeaderLogo title="Trade Analyzer" />,
            headerTitleAlign: 'center',
          }}
        />
        <Tab.Screen
          name="Analyzer"
          component={CadenceAnalyzerScreen}
          options={({ navigation }) => ({
            headerTitle: () => <HeaderLogo title="Cadence Analyzer" />,
            headerTitleAlign: 'center',
            headerRight: () => <SleeperStatus navigation={navigation} />,
          })}
        />
        <Tab.Screen
          name="Connect"
          component={SleeperConnectionScreen}
          options={{
            headerTitle: () => <HeaderLogo title="Connect Sleeper" />,
            headerTitleAlign: 'center',
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  headerLogoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLogo: {
    width: 24,
    height: 24,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.white,
  },
  tabIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  tabIconFocused: {
    backgroundColor: `${theme.colors.purple}20`,
  },
  tabIconText: {
    fontSize: 20,
  },
  tabIconTextFocused: {
    transform: [{ scale: 1.1 }],
  },
});

export default AppNavigator;