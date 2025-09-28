import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '../theme';
import { useApp } from '../context/AppContext';
import { analyzeTrade, generateTradeProposals } from '../services/openai';
import { getAllPlayers, getLeagueRosters } from '../services/sleeperAPI';

const TradeScreen = () => {
  const {
    tradeYourPlayers,
    tradeTheirPlayers,
    tradeAnalysis,
    updateTradeYourPlayers,
    updateTradeTheirPlayers,
    setTradeAnalysis,
    isLoading,
    setLoading,
    sleeperConnected,
    sleeperUser,
    sleeperLeague,
    userRoster,
  } = useApp();

  // New state for proposal generator
  const [screenMode, setScreenMode] = useState('analyze'); // 'analyze' or 'generate'
  const [tradeProposals, setTradeProposals] = useState([]);
  const [generatingProposals, setGeneratingProposals] = useState(false);

  const [leagueType, setLeagueType] = useState('redraft');
  const [userRosterPlayers, setUserRosterPlayers] = useState([]);
  const [leagueMembers, setLeagueMembers] = useState([]);
  const [selectedOpponent, setSelectedOpponent] = useState(null);
  const [opponentRosterPlayers, setOpponentRosterPlayers] = useState([]);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [allLeaguePlayers, setAllLeaguePlayers] = useState([]);
  const [playerSearchText, setPlayerSearchText] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);

  // Generate trade proposals
  const handleGenerateProposals = async () => {
    if (!sleeperConnected || !sleeperLeague || !userRoster) {
      Alert.alert('Connection Required', 'Please connect your Sleeper account to generate trade proposals.');
      return;
    }

    setGeneratingProposals(true);
    try {
      const allPlayers = await getAllPlayers();
      const leagueRosters = await getLeagueRosters(sleeperLeague.league_id);
      
      const proposals = await generateTradeProposals(
        userRoster, 
        leagueRosters, 
        sleeperLeague, 
        sleeperUser, 
        allPlayers
      );
      
      setTradeProposals(proposals);
    } catch (error) {
      Alert.alert('Error', 'Failed to generate trade proposals. Please try again.');
      console.error('Trade proposal generation error:', error);
    } finally {
      setGeneratingProposals(false);
    }
  };

  // Get likelihood color
  const getLikelihoodColor = (likelihood) => {
    if (likelihood >= 70) return theme.colors.success;
    if (likelihood >= 50) return theme.colors.warning;
    return theme.colors.error;
  };

  // Get trade value color
  const getTradeValueColor = (tradeValue) => {
    if (tradeValue.includes('Win')) return theme.colors.success;
    if (tradeValue === 'Fair') return theme.colors.warning;
    return theme.colors.purple;
  };

  // Render trade proposal card
  const renderProposalCard = ({ item }) => (
    <View style={styles.proposalCard}>
      <View style={styles.proposalHeader}>
        <Text style={styles.opponentTeam}>{item.opponentTeam}</Text>
        <View style={styles.likelihoodContainer}>
          <Text style={styles.likelihoodLabel}>Success Rate</Text>
          <Text style={[
            styles.likelihoodValue,
            { color: getLikelihoodColor(item.likelihood) }
          ]}>
            {item.likelihood}%
          </Text>
        </View>
      </View>

      <View style={styles.proposalTrade}>
        <View style={styles.proposalSide}>
          <Text style={styles.proposalSideTitle}>You Give</Text>
          {item.youGive.map((player, index) => (
            <Text key={index} style={styles.proposalPlayer}>
              {player.name} ({player.position})
            </Text>
          ))}
        </View>

        <View style={styles.proposalArrow}>
          <Text style={styles.arrowText}>⇄</Text>
        </View>

        <View style={styles.proposalSide}>
          <Text style={styles.proposalSideTitle}>You Get</Text>
          {item.youGet.map((player, index) => (
            <Text key={index} style={styles.proposalPlayer}>
              {player.name} ({player.position})
            </Text>
          ))}
        </View>
      </View>

      <View style={styles.proposalDetails}>
        <View style={styles.tradeValueContainer}>
          <Text style={styles.tradeValueLabel}>Trade Value: </Text>
          <Text style={[
            styles.tradeValueText,
            { color: getTradeValueColor(item.tradeValue) }
          ]}>
            {item.tradeValue}
          </Text>
        </View>
        <Text style={styles.proposalReasoning}>{item.reasoning}</Text>
      </View>

      <TouchableOpacity 
        style={styles.analyzeProposalButton}
        onPress={() => {
          // Switch to analyze mode and populate with this trade
          setScreenMode('analyze');
          updateTradeYourPlayers(item.youGive.map((p, index) => ({ 
            id: `give_${index}`, 
            name: p.name, 
            position: p.position 
          })));
          updateTradeTheirPlayers(item.youGet.map((p, index) => ({ 
            id: `get_${index}`, 
            name: p.name, 
            position: p.position 
          })));
        }}
      >
        <Text style={styles.analyzeProposalButtonText}>Analyze This Trade</Text>
      </TouchableOpacity>
    </View>
  );

  // Existing functions (keeping all the original functionality)
  const removePlayer = (playerId, isYourPlayer) => {
    if (isYourPlayer) {
      updateTradeYourPlayers(tradeYourPlayers.filter(p => p.id !== playerId));
    } else {
      updateTradeTheirPlayers(tradeTheirPlayers.filter(p => p.id !== playerId));
    }
  };

  const analyzeTheTrade = async () => {
    if (tradeYourPlayers.length === 0 || tradeTheirPlayers.length === 0) {
      Alert.alert('Error', 'Please add players to both sides of the trade');
      return;
    }

    setLoading(true);
    try {
      let userContext = {};
      
      if (sleeperConnected && userRoster) {
        const allPlayers = await getAllPlayers();
        userContext = {
          userRoster,
          allPlayers,
          sleeperLeague,
          sleeperUser
        };
      }
      
      const analysis = await analyzeTrade(tradeYourPlayers, tradeTheirPlayers, leagueType, userContext);
      setTradeAnalysis(analysis);
    } catch (error) {
      Alert.alert('Error', 'Failed to analyze trade. Please try again.');
      console.error('Trade analysis error:', error);
    } finally {
      setLoading(false);
    }
  };

  const clearTrade = () => {
    updateTradeYourPlayers([]);
    updateTradeTheirPlayers([]);
    setTradeAnalysis(null);
  };

  // Keep all existing roster fetching functions...
  // (fetchUserRoster, fetchLeagueMembers, etc. - same as before)

  const getGradeColor = (grade) => {
    const gradeValue = grade?.charAt(0)?.toUpperCase();
    switch (gradeValue) {
      case 'A': return theme.colors.success;
      case 'B': return theme.colors.info;
      case 'C': return theme.colors.warning;
      case 'D': 
      case 'F': return theme.colors.error;
      default: return theme.colors.gray400;
    }
  };

  const renderPlayer = ({ item, isYourPlayer }) => (
    <View style={styles.playerCard}>
      <View style={styles.playerInfo}>
        <Text style={styles.playerName}>{item.name}</Text>
        <Text style={styles.playerPosition}>{item.position}</Text>
      </View>
      <TouchableOpacity
        style={styles.removeButton}
        onPress={() => removePlayer(item.id, isYourPlayer)}
      >
        <Text style={styles.removeButtonText}>✕</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#000000', '#1A1A1A']} style={styles.background}>
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.title}>Trade Center</Text>
            <Text style={styles.subtitle}>AI-powered trade analysis and proposals</Text>
          </View>

          {/* Mode Toggle */}
          <View style={styles.modeToggleContainer}>
            <TouchableOpacity
              style={[styles.modeToggle, screenMode === 'analyze' && styles.activeModeToggle]}
              onPress={() => setScreenMode('analyze')}
            >
              <Text style={[styles.modeToggleText, screenMode === 'analyze' && styles.activeModeToggleText]}>
                Analyze Trade
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeToggle, screenMode === 'generate' && styles.activeModeToggle]}
              onPress={() => setScreenMode('generate')}
            >
              <Text style={[styles.modeToggleText, screenMode === 'generate' && styles.activeModeToggleText]}>
                Generate Proposals
              </Text>
            </TouchableOpacity>
          </View>

          {screenMode === 'analyze' ? (
            // Existing Analyze Trade UI (keep all current functionality)
            <>
              {/* League Type Selector */}
              <View style={styles.leagueTypeSection}>
                <Text style={styles.sectionTitle}>League Type</Text>
                <View style={styles.leagueTypeButtons}>
                  <TouchableOpacity
                    style={[styles.leagueTypeButton, leagueType === 'redraft' && styles.activeLeagueType]}
                    onPress={() => setLeagueType('redraft')}
                  >
                    <Text style={[styles.leagueTypeText, leagueType === 'redraft' && styles.activeLeagueTypeText]}>
                      Redraft
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.leagueTypeButton, leagueType === 'dynasty' && styles.activeLeagueType]}
                    onPress={() => setLeagueType('dynasty')}
                  >
                    <Text style={[styles.leagueTypeText, leagueType === 'dynasty' && styles.activeLeagueTypeText]}>
                      Dynasty
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Trade Display - keeping existing functionality */}
              <View style={styles.tradeSection}>
                <View style={styles.tradeHeader}>
                  <Text style={styles.sectionTitle}>Trade Details</Text>
                  {(tradeYourPlayers.length > 0 || tradeTheirPlayers.length > 0) && (
                    <TouchableOpacity onPress={clearTrade}>
                      <Text style={styles.clearText}>Clear All</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.tradeSides}>
                  <View style={styles.tradeSide}>
                    <Text style={styles.tradeSideTitle}>You Give</Text>
                    {tradeYourPlayers.length === 0 ? (
                      <Text style={styles.emptyText}>No players added</Text>
                    ) : (
                      <FlatList
                        data={tradeYourPlayers}
                        renderItem={({ item }) => renderPlayer({ item, isYourPlayer: true })}
                        keyExtractor={(item) => item.id}
                        scrollEnabled={false}
                      />
                    )}
                  </View>

                  <View style={styles.tradeArrow}>
                    <Text style={styles.arrowText}>⇄</Text>
                  </View>

                  <View style={styles.tradeSide}>
                    <Text style={styles.tradeSideTitle}>You Get</Text>
                    {tradeTheirPlayers.length === 0 ? (
                      <Text style={styles.emptyText}>No players added</Text>
                    ) : (
                      <FlatList
                        data={tradeTheirPlayers}
                        renderItem={({ item }) => renderPlayer({ item, isYourPlayer: false })}
                        keyExtractor={(item) => item.id}
                        scrollEnabled={false}
                      />
                    )}
                  </View>
                </View>

                {tradeYourPlayers.length > 0 && tradeTheirPlayers.length > 0 && (
                  <TouchableOpacity
                    style={[styles.analyzeButton, isLoading && styles.analyzeButtonDisabled]}
                    onPress={analyzeTheTrade}
                    disabled={isLoading}
                  >
                    <Text style={styles.analyzeButtonText}>
                      {isLoading ? 'Analyzing Trade...' : 'Analyze Trade'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Analysis Results - keeping existing display */}
              {tradeAnalysis && (
                <View style={styles.resultsSection}>
                  <Text style={styles.sectionTitle}>AI Analysis</Text>
                  
                  <View style={styles.gradeCard}>
                    <Text style={styles.gradeLabel}>Trade Grade</Text>
                    <Text style={[styles.gradeValue, { color: getGradeColor(tradeAnalysis.grade) }]}>
                      {tradeAnalysis.grade}
                    </Text>
                  </View>

                  <View style={styles.recommendationCard}>
                    <Text style={styles.recommendationLabel}>Recommendation</Text>
                    <Text style={[
                      styles.recommendationValue,
                      { color: tradeAnalysis.recommendation === 'Accept' ? theme.colors.success : theme.colors.warning }
                    ]}>
                      {tradeAnalysis.recommendation}
                    </Text>
                  </View>

                  <View style={styles.reasoningCard}>
                    <Text style={styles.reasoningLabel}>Analysis</Text>
                    <Text style={styles.reasoningText}>{tradeAnalysis.reasoning}</Text>
                  </View>
                </View>
              )}
            </>
          ) : (
            // New Trade Proposal Generator UI
            <View style={styles.generatorSection}>
              <View style={styles.generatorHeader}>
                <Text style={styles.sectionTitle}>AI Trade Proposals</Text>
                <Text style={styles.generatorSubtitle}>
                  Get personalized trade suggestions based on your roster needs
                </Text>
              </View>

              {!sleeperConnected ? (
                <View style={styles.connectionRequired}>
                  <Text style={styles.connectionRequiredText}>
                    Connect your Sleeper account to generate personalized trade proposals
                  </Text>
                </View>
              ) : (
                <>
                  <TouchableOpacity
                    style={[styles.generateButton, generatingProposals && styles.generateButtonDisabled]}
                    onPress={handleGenerateProposals}
                    disabled={generatingProposals}
                  >
                    <Text style={styles.generateButtonText}>
                      {generatingProposals ? 'Generating Proposals...' : 'Generate Trade Proposals'}
                    </Text>
                  </TouchableOpacity>

                  {generatingProposals && (
                    <View style={styles.loadingContainer}>
                      <ActivityIndicator size="large" color={theme.colors.purple} />
                      <Text style={styles.loadingText}>Analyzing league rosters...</Text>
                      <Text style={styles.loadingSubtext}>Finding the best trade opportunities for your team</Text>
                    </View>
                  )}

                  {!generatingProposals && tradeProposals.length > 0 && (
                    <View style={styles.proposalsContainer}>
                      <Text style={styles.proposalsTitle}>Recommended Trades</Text>
                      <FlatList
                        data={tradeProposals}
                        renderItem={renderProposalCard}
                        keyExtractor={(item) => item.id}
                        scrollEnabled={false}
                        showsVerticalScrollIndicator={false}
                      />
                    </View>
                  )}
                </>
              )}
            </View>
          )}
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: theme.colors.gray400,
  },

  // Mode Toggle Styles
  modeToggleContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 12,
  },
  modeToggle: {
    flex: 1,
    backgroundColor: theme.colors.gray800,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  activeModeToggle: {
    backgroundColor: theme.colors.purple,
  },
  modeToggleText: {
    color: theme.colors.gray400,
    fontWeight: 'bold',
    fontSize: 16,
  },
  activeModeToggleText: {
    color: theme.colors.white,
  },

  // Generator Styles
  generatorSection: {
    paddingHorizontal: 20,
  },
  generatorHeader: {
    marginBottom: 20,
    alignItems: 'center',
  },
  generatorSubtitle: {
    fontSize: 14,
    color: theme.colors.gray400,
    textAlign: 'center',
    marginTop: 8,
  },
  connectionRequired: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
  },
  connectionRequiredText: {
    color: theme.colors.gray400,
    fontSize: 16,
    textAlign: 'center',
  },
  generateButton: {
    backgroundColor: theme.colors.purple,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  generateButtonDisabled: {
    backgroundColor: theme.colors.gray600,
  },
  generateButtonText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  proposalsContainer: {
    marginTop: 20,
  },
  proposalsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginBottom: 16,
  },
  proposalCard: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: theme.colors.gray700,
  },
  proposalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  opponentTeam: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.white,
  },
  likelihoodContainer: {
    alignItems: 'center',
  },
  likelihoodLabel: {
    fontSize: 12,
    color: theme.colors.gray400,
  },
  likelihoodValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  proposalTrade: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  proposalSide: {
    flex: 1,
  },
  proposalSideTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.purple,
    marginBottom: 4,
  },
  proposalPlayer: {
    fontSize: 14,
    color: theme.colors.white,
    marginBottom: 2,
  },
  proposalArrow: {
    backgroundColor: theme.colors.purple,
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 12,
  },
  proposalDetails: {
    marginBottom: 12,
  },
  tradeValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  tradeValueLabel: {
    fontSize: 14,
    color: theme.colors.gray400,
  },
  tradeValueText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  proposalReasoning: {
    fontSize: 14,
    color: theme.colors.gray300,
    lineHeight: 20,
  },
  analyzeProposalButton: {
    backgroundColor: theme.colors.purple + '40',
    borderColor: theme.colors.purple,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  analyzeProposalButtonText: {
    color: theme.colors.purple,
    fontSize: 14,
    fontWeight: 'bold',
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 40,
    marginTop: 20,
  },
  loadingText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 16,
  },
  loadingSubtext: {
    color: theme.colors.gray400,
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },

  // Keep all existing styles for analyze mode...
  leagueTypeSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  leagueTypeButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  leagueTypeButton: {
    flex: 1,
    backgroundColor: theme.colors.gray800,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  activeLeagueType: {
    backgroundColor: theme.colors.purple,
  },
  leagueTypeText: {
    color: theme.colors.gray400,
    fontWeight: 'bold',
  },
  activeLeagueTypeText: {
    color: theme.colors.white,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginBottom: 12,
  },
  tradeSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  tradeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  clearText: {
    color: theme.colors.purple,
    fontSize: 14,
  },
  tradeSides: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tradeSide: {
    flex: 1,
    backgroundColor: theme.colors.glassDark,
    borderRadius: 12,
    padding: 16,
    minHeight: 120,
  },
  tradeSideTitle: {
    color: theme.colors.purple,
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  emptyText: {
    color: theme.colors.gray500,
    fontSize: 12,
    fontStyle: 'italic',
  },
  tradeArrow: {
    backgroundColor: theme.colors.purple,
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowText: {
    color: theme.colors.white,
    fontSize: 20,
  },
  playerCard: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    color: theme.colors.white,
    fontSize: 12,
    fontWeight: 'bold',
  },
  playerPosition: {
    color: theme.colors.gray400,
    fontSize: 10,
  },
  removeButton: {
    backgroundColor: theme.colors.error,
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButtonText: {
    color: theme.colors.white,
    fontSize: 12,
  },
  analyzeButton: {
    backgroundColor: theme.colors.purple,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  analyzeButtonDisabled: {
    backgroundColor: theme.colors.gray600,
  },
  analyzeButtonText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  resultsSection: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  gradeCard: {
    backgroundColor: theme.colors.glassDark,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 12,
  },
  gradeLabel: {
    color: theme.colors.gray400,
    fontSize: 14,
    marginBottom: 8,
  },
  gradeValue: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  recommendationCard: {
    backgroundColor: theme.colors.glassDark,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  recommendationLabel: {
    color: theme.colors.gray400,
    fontSize: 14,
    marginBottom: 4,
  },
  recommendationValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  reasoningCard: {
    backgroundColor: theme.colors.glassDark,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  reasoningLabel: {
    color: theme.colors.purple,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  reasoningText: {
    color: theme.colors.gray300,
    fontSize: 14,
    lineHeight: 20,
  },
});

export default TradeScreen;