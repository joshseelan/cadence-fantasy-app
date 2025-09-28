import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  SafeAreaView,
  ScrollView,
  TextInput,
  Modal,
  ActivityIndicator,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '../theme';
import { useApp } from '../context/AppContext';
import { analyzeStartSit, optimizeLineup, analyzeWaiverTargets } from '../services/openai';
import { getAllPlayers, getLeagueRosters } from '../services/sleeperAPI';

const StartSitScreen = () => {
  const {
    startSitPlayers,
    startSitAnalysis,
    updateStartSitPlayers,
    setStartSitAnalysis,
    isLoading,
    setLoading,
    sleeperConnected,
    sleeperUser,
    sleeperLeague,
    userRoster,
  } = useApp();

  const [userRosterPlayers, setUserRosterPlayers] = useState([]);
  const [availablePlayers, setAvailablePlayers] = useState([]);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [showPlayerModal, setShowPlayerModal] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [filteredPlayers, setFilteredPlayers] = useState([]);
  const [selectedPosition, setSelectedPosition] = useState('ALL');

  // Screen mode state
  const [screenMode, setScreenMode] = useState('analyze'); // 'analyze', 'optimize', or 'waivers'
  const [lineupOptimization, setLineupOptimization] = useState(null);
  const [optimizingLineup, setOptimizingLineup] = useState(false);

  // Waiver wire state
  const [waiverAnalysis, setWaiverAnalysis] = useState(null);
  const [analyzingWaivers, setAnalyzingWaivers] = useState(false);

  const positions = ['ALL', 'QB', 'RB', 'WR', 'TE', 'K', 'DEF'];

  // Fetch user roster players
  const fetchUserRoster = async () => {
    if (!sleeperConnected || !userRoster || !userRoster.players) return;
    
    setLoadingRoster(true);
    try {
      const allPlayers = await getAllPlayers();
      const players = userRoster.players.map(playerId => {
        const player = allPlayers[playerId];
        if (!player) return null;
        
        return {
          id: playerId,
          name: `${player.first_name} ${player.last_name}`,
          position: player.position,
          team: player.team,
          isStarter: userRoster.starters && userRoster.starters.includes(playerId),
          player_data: player
        };
      }).filter(Boolean);
      
      setUserRosterPlayers(players);
      
      // Also set available players for manual search
      const availablePlayersList = Object.keys(allPlayers)
        .map(playerId => ({
          id: playerId,
          name: `${allPlayers[playerId].first_name} ${allPlayers[playerId].last_name}`,
          position: allPlayers[playerId].position,
          team: allPlayers[playerId].team,
          player_data: allPlayers[playerId]
        }))
        .filter(player => 
          player.player_data.active && 
          player.player_data.fantasy_positions &&
          player.player_data.fantasy_positions.length > 0
        )
        .sort((a, b) => a.name.localeCompare(b.name));
      
      setAvailablePlayers(availablePlayersList);
      setFilteredPlayers(availablePlayersList);
    } catch (error) {
      console.error('Failed to fetch user roster:', error);
      Alert.alert('Error', 'Failed to load roster data');
    } finally {
      setLoadingRoster(false);
    }
  };

  // Load roster data when connected
  useEffect(() => {
    if (sleeperConnected && sleeperLeague && userRoster) {
      fetchUserRoster();
    }
  }, [sleeperConnected, sleeperLeague, userRoster]);

  // Filter players based on search and position
  useEffect(() => {
    let filtered = availablePlayers;
    
    if (selectedPosition !== 'ALL') {
      filtered = filtered.filter(player => player.position === selectedPosition);
    }
    
    if (searchText.length >= 2) {
      filtered = filtered.filter(player =>
        player.name.toLowerCase().includes(searchText.toLowerCase()) ||
        player.team?.toLowerCase().includes(searchText.toLowerCase())
      );
    }
    
    setFilteredPlayers(filtered.slice(0, 50)); // Limit to 50 results
  }, [searchText, selectedPosition, availablePlayers]);

  // Add player to start/sit analysis
  const addPlayer = (player) => {
    const alreadyAdded = startSitPlayers.some(p => p.id === player.id);
    
    if (alreadyAdded) {
      Alert.alert('Already Added', `${player.name} is already in your analysis.`);
      return;
    }

    if (startSitPlayers.length >= 8) {
      Alert.alert('Limit Reached', 'You can analyze up to 8 players at once.');
      return;
    }

    const newPlayer = {
      id: player.id,
      name: player.name,
      position: player.position,
      team: player.team,
      isStarter: player.isStarter || false
    };

    updateStartSitPlayers([...startSitPlayers, newPlayer]);
    setShowPlayerModal(false);
    setSearchText('');
  };

  // Remove player from analysis
  const removePlayer = (playerId) => {
    updateStartSitPlayers(startSitPlayers.filter(p => p.id !== playerId));
    
    // Clear analysis if no players left
    if (startSitPlayers.length <= 1) {
      setStartSitAnalysis(null);
    }
  };

  // Add roster player quickly
  const addRosterPlayer = (player) => {
    addPlayer(player);
  };

  // Run start/sit analysis
  const runAnalysis = async () => {
    if (startSitPlayers.length === 0) {
      Alert.alert('No Players', 'Please add some players to analyze.');
      return;
    }

    setLoading(true);
    try {
      const analysis = await analyzeStartSit(startSitPlayers);
      setStartSitAnalysis(analysis);
    } catch (error) {
      Alert.alert('Error', 'Failed to analyze players. Please try again.');
      console.error('Start/Sit analysis error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Clear all players and analysis
  const clearAll = () => {
    updateStartSitPlayers([]);
    setStartSitAnalysis(null);
  };

  // Run lineup optimization
  const runLineupOptimization = async () => {
    if (!sleeperConnected || !userRoster || !sleeperLeague) {
      Alert.alert('Connection Required', 'Please connect your Sleeper account to optimize your lineup.');
      return;
    }

    setOptimizingLineup(true);
    try {
      const allPlayers = await getAllPlayers();
      const optimization = await optimizeLineup(userRoster, allPlayers, sleeperLeague);
      setLineupOptimization(optimization);
    } catch (error) {
      Alert.alert('Error', 'Failed to optimize lineup. Please try again.');
      console.error('Lineup optimization error:', error);
    } finally {
      setOptimizingLineup(false);
    }
  };

  // Run waiver wire analysis
  const runWaiverAnalysis = async () => {
    if (!sleeperConnected || !userRoster || !sleeperLeague) {
      Alert.alert('Connection Required', 'Please connect your Sleeper account to analyze waiver targets.');
      return;
    }

    setAnalyzingWaivers(true);
    try {
      const allPlayers = await getAllPlayers();
      const leagueRosters = await getLeagueRosters(sleeperLeague.league_id);
      const analysis = await analyzeWaiverTargets(userRoster, allPlayers, sleeperLeague, leagueRosters);
      setWaiverAnalysis(analysis);
    } catch (error) {
      Alert.alert('Error', 'Failed to analyze waiver wire. Please try again.');
      console.error('Waiver wire analysis error:', error);
    } finally {
      setAnalyzingWaivers(false);
    }
  };

  // Get confidence color
  const getConfidenceColor = (confidence) => {
    if (confidence >= 8) return theme.colors.success;
    if (confidence >= 6) return theme.colors.warning;
    return theme.colors.error;
  };

  // Get recommendation color
  const getRecommendationColor = (recommendation) => {
    if (recommendation === 'Start') return theme.colors.success;
    if (recommendation === 'Consider') return theme.colors.warning;
    return theme.colors.error;
  };

  // Render player card in analysis list
  const renderAnalysisPlayer = ({ item }) => (
    <View style={styles.analysisPlayerCard}>
      <View style={styles.playerInfo}>
        <Text style={styles.playerName}>
          {item.name} {item.isStarter && '⭐'}
        </Text>
        <Text style={styles.playerPosition}>{item.position} - {item.team}</Text>
      </View>
      <TouchableOpacity
        style={styles.removeButton}
        onPress={() => removePlayer(item.id)}
      >
        <Text style={styles.removeButtonText}>✕</Text>
      </TouchableOpacity>
    </View>
  );

  // Render available player in modal
  const renderAvailablePlayer = ({ item }) => (
    <TouchableOpacity 
      style={styles.availablePlayerCard}
      onPress={() => addPlayer(item)}
    >
      <View style={styles.availablePlayerInfo}>
        <Text style={styles.availablePlayerName}>{item.name}</Text>
        <Text style={styles.availablePlayerDetails}>
          {item.position} - {item.team}
        </Text>
      </View>
      <View style={styles.addIcon}>
        <Text style={styles.addIconText}>+</Text>
      </View>
    </TouchableOpacity>
  );

  // Render analysis result
  const renderAnalysisResult = ({ item }) => (
    <View style={styles.resultCard}>
      <View style={styles.resultHeader}>
        <Text style={styles.resultPlayerName}>{item.player}</Text>
        <View style={styles.confidenceContainer}>
          <Text style={styles.confidenceLabel}>Confidence</Text>
          <Text style={[
            styles.confidenceScore,
            { color: getConfidenceColor(item.confidence) }
          ]}>
            {item.confidence}/10
          </Text>
        </View>
      </View>
      
      <View style={styles.recommendationContainer}>
        <Text style={[
          styles.recommendation,
          { color: getRecommendationColor(item.recommendation) }
        ]}>
          {item.recommendation}
        </Text>
      </View>
      
      <Text style={styles.reasoning}>{item.reasoning}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#000000', '#1A1A1A']} style={styles.background}>
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.titleContainer}>
              <Image
                source={require('../../assets/cadencepng.png')}
                style={styles.titleLogo}
                resizeMode="contain"
              />
              <Text style={styles.title}>My Team</Text>
            </View>
            <Text style={styles.subtitle}>AI-powered team management and optimization</Text>
          </View>

          {/* Mode Toggle */}
          <View style={styles.modeToggleContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modeToggleScroll}>
              <TouchableOpacity
                style={[styles.modeToggle, screenMode === 'analyze' && styles.activeModeToggle]}
                onPress={() => setScreenMode('analyze')}
              >
                <Text style={[styles.modeToggleText, screenMode === 'analyze' && styles.activeModeToggleText]}>
                  Analyze Players
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeToggle, screenMode === 'optimize' && styles.activeModeToggle]}
                onPress={() => setScreenMode('optimize')}
              >
                <Text style={[styles.modeToggleText, screenMode === 'optimize' && styles.activeModeToggleText]}>
                  Optimize Lineup
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeToggle, screenMode === 'waivers' && styles.activeModeToggle]}
                onPress={() => setScreenMode('waivers')}
              >
                <Text style={[styles.modeToggleText, screenMode === 'waivers' && styles.activeModeToggleText]}>
                  Waiver Wire
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>

          {screenMode === 'analyze' ? (
            <>
              {/* Quick Add from Roster */}
              {sleeperConnected && sleeperLeague && userRosterPlayers.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Quick Add from Your Roster</Text>
                    <TouchableOpacity onPress={fetchUserRoster} disabled={loadingRoster}>
                      <Text style={styles.refreshText}>
                        {loadingRoster ? 'Loading...' : '🔄'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.rosterContainer}>
                    {/* Starters Column */}
                    <View style={styles.rosterColumn}>
                      <Text style={styles.rosterColumnTitle}>Starters</Text>
                      <View style={styles.rosterColumnContent}>
                    {userRosterPlayers
                      .filter(player => player.isStarter)
                      .map(player => (
                        <TouchableOpacity 
                          key={player.id}
                          style={styles.verticalPlayerCard}
                          onPress={() => addRosterPlayer(player)}
                        >
                          <View style={styles.verticalPlayerInfo}>
                            <Text style={styles.verticalPlayerName}>{player.name}</Text>
                            <Text style={styles.verticalPlayerDetails}>
                              {player.position} - {player.team}
                            </Text>
                          </View>
                          <View style={styles.addIcon}>
                            <Text style={styles.addIconText}>+</Text>
                          </View>
                        </TouchableOpacity>
                      ))
                    }
                    {userRosterPlayers.filter(player => player.isStarter).length === 0 && (
                      <Text style={styles.emptyColumnText}>No starters found</Text>
                    )}
                  </View>
                </View>

                {/* Bench Column */}
                <View style={styles.rosterColumn}>
                  <Text style={styles.rosterColumnTitle}>Bench</Text>
                  <View style={styles.rosterColumnContent}>
                    {userRosterPlayers
                      .filter(player => !player.isStarter)
                      .map(player => (
                        <TouchableOpacity 
                          key={player.id}
                          style={[styles.verticalPlayerCard, styles.benchCard]}
                          onPress={() => addRosterPlayer(player)}
                        >
                          <View style={styles.verticalPlayerInfo}>
                            <Text style={styles.verticalPlayerName}>{player.name}</Text>
                            <Text style={styles.verticalPlayerDetails}>
                              {player.position} - {player.team}
                            </Text>
                          </View>
                          <View style={styles.addIcon}>
                            <Text style={styles.addIconText}>+</Text>
                          </View>
                        </TouchableOpacity>
                      ))
                    }
                    {userRosterPlayers.filter(player => !player.isStarter).length === 0 && (
                      <Text style={styles.emptyColumnText}>No bench players</Text>
                    )}
                      </View>
                    </View>
                  </View>
                </View>
              )}

              {/* Add Players Section */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Players to Analyze ({startSitPlayers.length}/8)</Text>
                  <View style={styles.headerButtons}>
                    {startSitPlayers.length > 0 && (
                      <TouchableOpacity onPress={clearAll}>
                        <Text style={styles.clearText}>Clear All</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={styles.addButton}
                      onPress={() => setShowPlayerModal(true)}
                    >
                      <Text style={styles.addButtonText}>+ Add Player</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {startSitPlayers.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>No players added yet</Text>
                    <Text style={styles.emptySubtext}>
                      {sleeperConnected
                        ? 'Add players from your roster above or search all players'
                        : 'Connect your Sleeper account or manually add players'}
                    </Text>
                  </View>
                ) : (
                  <FlatList
                    data={startSitPlayers}
                    renderItem={renderAnalysisPlayer}
                    keyExtractor={(item) => item.id}
                    scrollEnabled={false}
                  />
                )}

                {startSitPlayers.length > 0 && (
                  <TouchableOpacity
                    style={[styles.analyzeButton, isLoading && styles.analyzeButtonDisabled]}
                    onPress={runAnalysis}
                    disabled={isLoading}
                  >
                    <Text style={styles.analyzeButtonText}>
                      {isLoading ? 'Analyzing Players...' : 'Analyze Start/Sit'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Analysis Results */}
              {startSitAnalysis && startSitAnalysis.analysis && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>AI Analysis Results</Text>

                  <FlatList
                    data={startSitAnalysis.analysis}
                    renderItem={renderAnalysisResult}
                    keyExtractor={(item, index) => `result_${index}`}
                    scrollEnabled={false}
                  />
                </View>
              )}
            </>
          ) : screenMode === 'optimize' ? (
            // Lineup Optimizer Mode
            <View style={styles.optimizerSection}>
              <View style={styles.optimizerHeader}>
                <Text style={styles.sectionTitle}>AI Lineup Optimizer</Text>
                <Text style={styles.optimizerSubtitle}>
                  Get the optimal starting lineup for your roster
                </Text>
              </View>

              {!sleeperConnected ? (
                <View style={styles.connectionRequired}>
                  <Text style={styles.connectionRequiredText}>
                    Connect your Sleeper account to optimize your lineup
                  </Text>
                </View>
              ) : (
                <>
                  <TouchableOpacity
                    style={[styles.optimizeButton, optimizingLineup && styles.optimizeButtonDisabled]}
                    onPress={runLineupOptimization}
                    disabled={optimizingLineup}
                  >
                    <Text style={styles.optimizeButtonText}>
                      {optimizingLineup ? 'Optimizing Lineup...' : 'Optimize My Lineup'}
                    </Text>
                  </TouchableOpacity>

                  {optimizingLineup && (
                    <View style={styles.loadingContainer}>
                      <ActivityIndicator size="large" color={theme.colors.purple} />
                      <Text style={styles.loadingText}>Analyzing your roster...</Text>
                      <Text style={styles.loadingSubtext}>Considering matchups, trends, and injury reports</Text>
                    </View>
                  )}

                  {!optimizingLineup && lineupOptimization && (
                    <View style={styles.optimizationResults}>
                      <Text style={styles.resultsTitle}>Optimal Lineup</Text>

                      {/* Lineup Display */}
                      <View style={styles.lineupGrid}>
                        {Object.entries(lineupOptimization.optimalLineup).map(([position, playerName]) => (
                          <View key={position} style={styles.lineupPosition}>
                            <Text style={styles.lineupPositionLabel}>{position}</Text>
                            <Text style={styles.lineupPlayerName}>{playerName}</Text>
                          </View>
                        ))}
                      </View>

                      {/* Changes Recommended */}
                      {lineupOptimization.changes && lineupOptimization.changes.length > 0 && (
                        <View style={styles.changesSection}>
                          <Text style={styles.changesTitle}>Recommended Changes</Text>
                          {lineupOptimization.changes.map((change, index) => (
                            <View key={index} style={styles.changeCard}>
                              <View style={styles.changeHeader}>
                                <Text style={styles.changePosition}>{change.position}</Text>
                                <Text style={styles.changeArrow}>→</Text>
                              </View>
                              <Text style={styles.changeSwap}>
                                <Text style={styles.changeOut}>{change.currentStarter}</Text>
                                {' → '}
                                <Text style={styles.changeIn}>{change.recommendation}</Text>
                              </Text>
                              <Text style={styles.changeReasoning}>{change.reasoning}</Text>
                            </View>
                          ))}
                        </View>
                      )}

                      {/* Summary */}
                      <View style={styles.summarySection}>
                        <Text style={styles.summaryTitle}>Analysis Summary</Text>
                        <Text style={styles.summaryText}>{lineupOptimization.summary}</Text>
                      </View>

                      {/* Disclaimer */}
                      <View style={styles.disclaimerSection}>
                        <Text style={styles.disclaimerTitle}>⚠️ Important Disclaimer</Text>
                        <Text style={styles.disclaimerText}>
                          Cadence AI provides recommendations based on available data and analysis.
                          Always consider your own research, injury reports, and gut instincts.
                          The final lineup decisions are yours to make. Use this as guidance, not gospel.
                        </Text>
                      </View>
                    </View>
                  )}
                </>
              )}
            </View>
          ) : (
            // Waiver Wire Assistant Mode
            <View style={styles.waiverSection}>
              <View style={styles.waiverHeader}>
                <Text style={styles.sectionTitle}>Waiver Wire Assistant</Text>
                <Text style={styles.waiverSubtitle}>
                  Get personalized waiver targets with FAAB recommendations
                </Text>
              </View>

              {!sleeperConnected ? (
                <View style={styles.connectionRequired}>
                  <Text style={styles.connectionRequiredText}>
                    Connect your Sleeper account to analyze waiver wire opportunities
                  </Text>
                </View>
              ) : (
                <>
                  <TouchableOpacity
                    style={[styles.analyzeWaiversButton, analyzingWaivers && styles.analyzeWaiversButtonDisabled]}
                    onPress={runWaiverAnalysis}
                    disabled={analyzingWaivers}
                  >
                    <Text style={styles.analyzeWaiversButtonText}>
                      {analyzingWaivers ? 'Analyzing Waiver Wire...' : 'Analyze Waiver Targets'}
                    </Text>
                  </TouchableOpacity>

                  {analyzingWaivers && (
                    <View style={styles.loadingContainer}>
                      <ActivityIndicator size="large" color={theme.colors.purple} />
                      <Text style={styles.loadingText}>Analyzing waiver wire...</Text>
                      <Text style={styles.loadingSubtext}>Finding the best available targets for your roster</Text>
                    </View>
                  )}

                  {!analyzingWaivers && waiverAnalysis && (
                    <View style={styles.waiverResults}>
                      <Text style={styles.resultsTitle}>Recommended Targets</Text>

                      {/* Waiver Targets */}
                      {waiverAnalysis.targets && waiverAnalysis.targets.map((target, index) => (
                        <View key={index} style={styles.waiverTargetCard}>
                          <View style={styles.targetHeader}>
                            <View style={styles.targetInfo}>
                              <Text style={styles.targetName}>{target.name}</Text>
                              <Text style={styles.targetDetails}>{target.position} - {target.team}</Text>
                            </View>
                            <View style={styles.faabContainer}>
                              <Text style={styles.faabLabel}>FAAB</Text>
                              <Text style={styles.faabValue}>{target.faabPercentage}</Text>
                              <Text style={[styles.priorityTag, {
                                backgroundColor: target.priority === 'High' ? theme.colors.error :
                                                target.priority === 'Medium' ? theme.colors.warning :
                                                theme.colors.info
                              }]}>
                                {target.priority}
                              </Text>
                            </View>
                          </View>
                          <Text style={styles.targetReasoning}>{target.reasoning}</Text>
                          <Text style={styles.targetOutlook}>{target.outlook}</Text>
                        </View>
                      ))}

                      {/* Summary */}
                      <View style={styles.waiverSummarySection}>
                        <Text style={styles.summaryTitle}>Strategy Summary</Text>
                        <Text style={styles.summaryText}>{waiverAnalysis.summary}</Text>
                      </View>

                      {/* FAAB Tip */}
                      <View style={styles.faabTipSection}>
                        <Text style={styles.faabTipTitle}>💰 FAAB Management</Text>
                        <Text style={styles.faabTipText}>{waiverAnalysis.faabBudgetTip}</Text>
                      </View>
                    </View>
                  )}
                </>
              )}
            </View>
          )}

        </ScrollView>

        {/* Player Search Modal */}
        <Modal
          visible={showPlayerModal}
          animationType="slide"
          presentationStyle="pageSheet"
        >
          <SafeAreaView style={styles.modalContainer}>
            <LinearGradient colors={['#000000', '#1A1A1A']} style={styles.modalBackground}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Add Player</Text>
                <TouchableOpacity onPress={() => setShowPlayerModal(false)}>
                  <Text style={styles.closeButton}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Position Filter */}
              <View style={styles.positionFilter}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {positions.map(position => (
                    <TouchableOpacity
                      key={position}
                      style={[
                        styles.positionButton,
                        selectedPosition === position && styles.selectedPosition
                      ]}
                      onPress={() => setSelectedPosition(position)}
                    >
                      <Text style={[
                        styles.positionButtonText,
                        selectedPosition === position && styles.selectedPositionText
                      ]}>
                        {position}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {/* Search Input */}
              <TextInput
                style={styles.searchInput}
                value={searchText}
                onChangeText={setSearchText}
                placeholder="Search players..."
                placeholderTextColor={theme.colors.gray500}
              />

              {/* Player List */}
              <FlatList
                data={filteredPlayers}
                renderItem={renderAvailablePlayer}
                keyExtractor={(item) => item.id}
                style={styles.playerList}
              />
            </LinearGradient>
          </SafeAreaView>
        </Modal>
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
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  titleLogo: {
    width: 28,
    height: 28,
    marginRight: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.white,
  },
  subtitle: {
    fontSize: 14,
    color: theme.colors.gray400,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.white,
  },
  refreshText: {
    color: theme.colors.purple,
    fontSize: 14,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  clearText: {
    color: theme.colors.purple,
    fontSize: 14,
  },
  addButton: {
    backgroundColor: theme.colors.purple,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  addButtonText: {
    color: theme.colors.white,
    fontSize: 12,
    fontWeight: 'bold',
  },
  rosterContainer: {
    flexDirection: 'row',
    gap: 16,
    minHeight: 200,
  },
  rosterColumn: {
    flex: 1,
    backgroundColor: theme.colors.gray800,
    borderRadius: 12,
    padding: 12,
  },
  rosterColumnTitle: {
    color: theme.colors.purple,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  rosterColumnContent: {
    flex: 1,
  },
  verticalPlayerCard: {
    backgroundColor: theme.colors.gray700,
    borderColor: theme.colors.purple,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  benchCard: {
    borderColor: theme.colors.gray600,
    backgroundColor: theme.colors.gray800,
  },
  verticalPlayerInfo: {
    flex: 1,
  },
  verticalPlayerName: {
    color: theme.colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  verticalPlayerDetails: {
    color: theme.colors.gray400,
    fontSize: 12,
    marginTop: 2,
  },
  emptyColumnText: {
    color: theme.colors.gray500,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 20,
    fontStyle: 'italic',
  },
  addIcon: {
    backgroundColor: theme.colors.purple,
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addIconText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyState: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    color: theme.colors.gray400,
    fontSize: 16,
    marginBottom: 4,
  },
  emptySubtext: {
    color: theme.colors.gray500,
    fontSize: 14,
    textAlign: 'center',
  },
  analysisPlayerCard: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  playerPosition: {
    color: theme.colors.gray400,
    fontSize: 14,
    marginTop: 2,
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
    fontSize: 14,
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
  resultCard: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  resultPlayerName: {
    color: theme.colors.white,
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  confidenceContainer: {
    alignItems: 'center',
  },
  confidenceLabel: {
    color: theme.colors.gray400,
    fontSize: 12,
  },
  confidenceScore: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  recommendationContainer: {
    marginBottom: 12,
  },
  recommendation: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  reasoning: {
    color: theme.colors.gray300,
    fontSize: 14,
    lineHeight: 20,
  },
  // Modal styles
  modalContainer: {
    flex: 1,
  },
  modalBackground: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.gray700,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.white,
  },
  closeButton: {
    fontSize: 20,
    color: theme.colors.gray400,
  },
  positionFilter: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  positionButton: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginRight: 8,
  },
  selectedPosition: {
    backgroundColor: theme.colors.purple,
  },
  positionButtonText: {
    color: theme.colors.gray400,
    fontSize: 14,
    fontWeight: '500',
  },
  selectedPositionText: {
    color: theme.colors.white,
  },
  searchInput: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    color: theme.colors.white,
    fontSize: 16,
    marginHorizontal: 20,
    marginBottom: 16,
  },
  playerList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  availablePlayerCard: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  availablePlayerInfo: {
    flex: 1,
  },
  availablePlayerName: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  availablePlayerDetails: {
    color: theme.colors.gray400,
    fontSize: 14,
    marginTop: 2,
  },

  // Mode Toggle Styles
  modeToggleContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  modeToggleScroll: {
    gap: 12,
  },
  modeToggle: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: 'center',
    minWidth: 120,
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

  // Lineup Optimizer Styles
  optimizerSection: {
    paddingHorizontal: 20,
  },
  optimizerHeader: {
    marginBottom: 20,
    alignItems: 'center',
  },
  optimizerSubtitle: {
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
  optimizeButton: {
    backgroundColor: theme.colors.purple,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  optimizeButtonDisabled: {
    backgroundColor: theme.colors.gray600,
  },
  optimizeButtonText: {
    color: theme.colors.white,
    fontSize: 16,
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
  optimizationResults: {
    marginTop: 20,
  },
  resultsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginBottom: 16,
    textAlign: 'center',
  },
  lineupGrid: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  lineupPosition: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.gray700,
  },
  lineupPositionLabel: {
    color: theme.colors.purple,
    fontSize: 16,
    fontWeight: 'bold',
    minWidth: 60,
  },
  lineupPlayerName: {
    color: theme.colors.white,
    fontSize: 16,
    flex: 1,
    textAlign: 'right',
  },
  changesSection: {
    marginBottom: 20,
  },
  changesTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginBottom: 12,
  },
  changeCard: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.warning,
  },
  changeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  changePosition: {
    color: theme.colors.purple,
    fontSize: 14,
    fontWeight: 'bold',
  },
  changeArrow: {
    color: theme.colors.gray400,
    fontSize: 14,
    marginLeft: 8,
  },
  changeSwap: {
    fontSize: 14,
    marginBottom: 6,
  },
  changeOut: {
    color: theme.colors.error,
    textDecorationLine: 'line-through',
  },
  changeIn: {
    color: theme.colors.success,
    fontWeight: 'bold',
  },
  changeReasoning: {
    color: theme.colors.gray300,
    fontSize: 12,
    lineHeight: 16,
  },
  summarySection: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 12,
    padding: 16,
  },
  summaryTitle: {
    color: theme.colors.purple,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  summaryText: {
    color: theme.colors.gray300,
    fontSize: 14,
    lineHeight: 20,
  },
  disclaimerSection: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.warning,
  },
  disclaimerTitle: {
    color: theme.colors.warning,
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  disclaimerText: {
    color: theme.colors.gray300,
    fontSize: 12,
    lineHeight: 16,
    fontStyle: 'italic',
  },

  // Waiver Wire Styles
  waiverSection: {
    paddingHorizontal: 20,
  },
  waiverHeader: {
    marginBottom: 20,
    alignItems: 'center',
  },
  waiverSubtitle: {
    fontSize: 14,
    color: theme.colors.gray400,
    textAlign: 'center',
    marginTop: 8,
  },
  analyzeWaiversButton: {
    backgroundColor: theme.colors.purple,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  analyzeWaiversButtonDisabled: {
    backgroundColor: theme.colors.gray600,
  },
  analyzeWaiversButtonText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  waiverResults: {
    marginTop: 20,
  },
  waiverTargetCard: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.purple,
  },
  targetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  targetInfo: {
    flex: 1,
  },
  targetName: {
    color: theme.colors.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
  targetDetails: {
    color: theme.colors.gray400,
    fontSize: 14,
    marginTop: 2,
  },
  faabContainer: {
    alignItems: 'center',
    minWidth: 80,
  },
  faabLabel: {
    color: theme.colors.gray400,
    fontSize: 12,
  },
  faabValue: {
    color: theme.colors.success,
    fontSize: 16,
    fontWeight: 'bold',
    marginVertical: 2,
  },
  priorityTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    fontSize: 10,
    fontWeight: 'bold',
    color: theme.colors.white,
  },
  targetReasoning: {
    color: theme.colors.gray300,
    fontSize: 14,
    lineHeight: 18,
    marginBottom: 8,
  },
  targetOutlook: {
    color: theme.colors.gray400,
    fontSize: 12,
    fontStyle: 'italic',
  },
  waiverSummarySection: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
  },
  faabTipSection: {
    backgroundColor: theme.colors.gray800,
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.warning,
  },
  faabTipTitle: {
    color: theme.colors.warning,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  faabTipText: {
    color: theme.colors.gray300,
    fontSize: 14,
    lineHeight: 18,
  },
});

export default StartSitScreen;