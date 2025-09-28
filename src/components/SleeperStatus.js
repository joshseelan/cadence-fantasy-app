import React, { useContext } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppContext, useApp } from '../context/AppContext';
import { theme } from '../theme';

const SleeperStatus = ({ navigation: navProp }) => {
  const { sleeperConnected, sleeperUser, sleeperLeague, disconnectSleeper } = useApp();
  const navigation = useNavigation();

  if (!sleeperConnected) {
    return (
      <TouchableOpacity
        style={styles.connectButton}
        onPress={() => {
          console.log('Connect button pressed');
          try {
            navigation.navigate('Connect');
          } catch (error) {
            console.error('Navigation error:', error);
          }
        }}
      >
        <Text style={styles.connectText}>Connect Sleeper</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.connectedContainer}>
      <View style={styles.statusBadge}>
        <Text style={styles.statusText}>Connected</Text>
      </View>
      <Text style={styles.leagueText} numberOfLines={1}>
        {sleeperLeague?.name || 'Unknown League'}
      </Text>
      <TouchableOpacity
        style={styles.disconnectButton}
        onPress={disconnectSleeper}
      >
        <Text style={styles.disconnectText}>×</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  connectButton: {
    backgroundColor: theme.colors.purple,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.purple,
    minWidth: 100,
  },
  connectText: {
    color: theme.colors.white,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  connectedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.gray800,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    maxWidth: 200,
  },
  statusBadge: {
    backgroundColor: theme.colors.purple,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginRight: 6,
  },
  statusText: {
    color: theme.colors.white,
    fontSize: 10,
    fontWeight: '600',
  },
  leagueText: {
    color: theme.colors.white,
    fontSize: 12,
    flex: 1,
    marginRight: 6,
  },
  disconnectButton: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: theme.colors.gray600,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disconnectText: {
    color: theme.colors.white,
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default SleeperStatus;