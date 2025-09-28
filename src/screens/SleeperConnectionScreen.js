import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from '../context/AppContext';
import { getUserByUsername, getUserLeagues, getUserRoster, getLeagueRosters, getLeagueUsers } from '../services/sleeperAPI';
import { theme } from '../theme';

const SleeperConnectionScreen = ({ navigation }) => {
  const { setSleeperUser, setSleeperLeague, setUserRoster, setLeagueRosters } = useApp();
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('username'); // 'username' | 'leagues'
  const [userData, setUserData] = useState(null);
  const [leagues, setLeagues] = useState([]);

  const handleUsernameSubmit = async () => {
    if (!username.trim()) {
      Alert.alert('Error', 'Please enter your Sleeper username');
      return;
    }

    setLoading(true);
    try {
      // Get user data
      const user = await getUserByUsername(username.trim());
      setUserData(user);

      // Get user's leagues
      const userLeagues = await getUserLeagues(user.user_id);
      
      if (userLeagues.length === 0) {
        Alert.alert(
          'No Leagues Found',
          'No active leagues found for this user in the current season. Please make sure you have joined a league or try a different username.'
        );
        setLoading(false);
        return;
      }

      setLeagues(userLeagues);
      setStep('leagues');
    } catch (error) {
      Alert.alert('Connection Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLeagueSelect = async (league) => {
    setLoading(true);
    try {
      // Store user in context
      setSleeperUser(userData);

      // Fetch user roster, league data, and league users
      const [userRoster, leagueRosters, leagueUsers] = await Promise.all([
        getUserRoster(league.league_id, userData.user_id),
        getLeagueRosters(league.league_id),
        getLeagueUsers(league.league_id)
      ]);

      // Create enhanced league object with users
      const enhancedLeague = {
        ...league,
        users: leagueUsers
      };

      // Store enhanced league and roster data in context
      setSleeperLeague(enhancedLeague);
      setUserRoster(userRoster);
      setLeagueRosters(leagueRosters);

      // Navigate back to main app
      navigation.navigate('Chat');
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to connect to league. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderUsernameStep = () => (
    <View style={styles.stepContainer}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Connect Your Sleeper Account</Text>
        <Text style={styles.headerSubtitle}>
          Enter your Sleeper username to get personalized fantasy advice
        </Text>
      </View>

      <View style={styles.card}>
        <LinearGradient
          colors={[theme.colors.gray800, theme.colors.gray900]}
          style={styles.cardGradient}
        >
          <Text style={styles.inputLabel}>Sleeper Username</Text>
          <TextInput
            style={styles.textInput}
            value={username}
            onChangeText={setUsername}
            placeholder="Enter your username"
            placeholderTextColor={theme.colors.gray400}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={handleUsernameSubmit}
            editable={!loading}
          />

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleUsernameSubmit}
            disabled={loading}
          >
            <LinearGradient
              colors={[theme.colors.purple, theme.colors.purple + '80']}
              style={styles.buttonGradient}
            >
              {loading ? (
                <ActivityIndicator color={theme.colors.white} />
              ) : (
                <Text style={styles.buttonText}>Connect Account</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </LinearGradient>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Why Connect?</Text>
        <Text style={styles.infoText}>
          • Get AI advice based on your actual roster{'\n'}
          • Analyze real matchups and league settings{'\n'}
          • See available waiver wire players{'\n'}
          • Trade suggestions with actual league mates
        </Text>
      </View>
    </View>
  );

  const renderLeagueStep = () => (
    <View style={styles.stepContainer}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Select Your League</Text>
        <Text style={styles.headerSubtitle}>
          Choose which league you'd like to get advice for
        </Text>
      </View>

      <ScrollView style={styles.leagueList} showsVerticalScrollIndicator={false}>
        {leagues.map((league) => (
          <TouchableOpacity
            key={league.league_id}
            style={styles.leagueCard}
            onPress={() => handleLeagueSelect(league)}
            disabled={loading}
          >
            <LinearGradient
              colors={[theme.colors.gray800, theme.colors.gray900]}
              style={styles.leagueCardGradient}
            >
              <View style={styles.leagueInfo}>
                <Text style={styles.leagueName}>{league.name}</Text>
                <View style={styles.leagueDetails}>
                  <Text style={styles.leagueDetail}>
                    {league.total_rosters} teams
                  </Text>
                  <Text style={styles.leagueDetail}>•</Text>
                  <Text style={styles.leagueDetail}>
                    {league.settings?.playoff_teams || 'N/A'} playoff spots
                  </Text>
                  <Text style={styles.leagueDetail}>•</Text>
                  <Text style={styles.leagueDetail}>
                    {league.scoring_settings?.pass_td ? 'Custom' : 'Standard'} scoring
                  </Text>
                </View>
                <Text style={styles.leagueStatus}>
                  Status: {league.status === 'in_season' ? 'Active' : league.status}
                </Text>
              </View>
              <View style={styles.leagueArrow}>
                <Text style={styles.arrowText}>→</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => setStep('username')}
        disabled={loading}
      >
        <Text style={styles.backButtonText}>← Back to Username</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.background}>
        <LinearGradient
          colors={[theme.colors.black, theme.colors.gray900]}
          style={styles.backgroundGradient}
        >
          {step === 'username' ? renderUsernameStep() : renderLeagueStep()}
        </LinearGradient>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.black,
  },
  background: {
    flex: 1,
  },
  backgroundGradient: {
    flex: 1,
  },
  stepContainer: {
    flex: 1,
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
    marginTop: 40,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: theme.colors.white,
    textAlign: 'center',
    marginBottom: 10,
  },
  headerSubtitle: {
    fontSize: 16,
    color: theme.colors.gray300,
    textAlign: 'center',
    lineHeight: 22,
  },
  card: {
    marginBottom: 30,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: theme.colors.purple,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  cardGradient: {
    padding: 24,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.white,
    marginBottom: 12,
  },
  textInput: {
    backgroundColor: theme.colors.gray700,
    color: theme.colors.white,
    fontSize: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: theme.colors.gray600,
    marginBottom: 24,
  },
  button: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  buttonText: {
    color: theme.colors.white,
    fontSize: 18,
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: theme.colors.gray800 + '80',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.purple + '30',
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.purple,
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: theme.colors.gray300,
    lineHeight: 20,
  },
  leagueList: {
    flex: 1,
  },
  leagueCard: {
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  leagueCardGradient: {
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  leagueInfo: {
    flex: 1,
  },
  leagueName: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.white,
    marginBottom: 8,
  },
  leagueDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  leagueDetail: {
    fontSize: 14,
    color: theme.colors.gray400,
    marginRight: 8,
  },
  leagueStatus: {
    fontSize: 14,
    color: theme.colors.purple,
    fontWeight: '500',
  },
  leagueArrow: {
    marginLeft: 16,
  },
  arrowText: {
    fontSize: 20,
    color: theme.colors.purple,
    fontWeight: 'bold',
  },
  backButton: {
    marginTop: 20,
    padding: 16,
    alignItems: 'center',
  },
  backButtonText: {
    color: theme.colors.gray400,
    fontSize: 16,
  },
});

export default SleeperConnectionScreen;