import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Alert,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '../theme';
import { useApp } from '../context/AppContext';
import { CadenceAnalyzer } from '../services/cadenceAnalyzer';

const { width } = Dimensions.get('window');

const CadenceAnalyzerScreen = ({ navigation }) => {
  const {
    sleeperConnected,
    sleeperUser,
    sleeperLeague,
    userRoster,
    leagueRosters,
    availablePlayers,
    analysis,
    setAnalysis,
    isAnalyzing,
    setIsAnalyzing,
  } = useApp();

  const [analysisStep, setAnalysisStep] = useState('');

  // Run analysis on component mount or when triggered
  const runAnalysis = async () => {
    if (!sleeperConnected || !userRoster) {
      Alert.alert(
        'Connect Sleeper Required',
        'Please connect your Sleeper account first to run the Cadence Analysis.',
        [{ text: 'Go to Connect', onPress: () => navigation.navigate('Connect') }]
      );
      return;
    }

    setIsAnalyzing(true);
    setAnalysisStep('Collecting team data...');

    try {
      // Simulate progressive analysis steps
      const steps = [
        'Analyzing roster strength...',
        'Evaluating position depth...',
        'Checking league context...',
        'Generating recommendations...',
        'Calculating strategic moves...',
        'Finalizing analysis...'
      ];

      for (let i = 0; i < steps.length; i++) {
        setAnalysisStep(steps[i]);
        await new Promise(resolve => setTimeout(resolve, 800));
      }

      // Run the actual analysis
      const userTeam = { roster: userRoster };
      const leagueData = {
        league: sleeperLeague,
        leagueRosters,
        availablePlayers
      };

      const analysisResult = await CadenceAnalyzer.runFullAnalysis(userTeam, leagueData);
      setAnalysis(analysisResult);
      setAnalysisStep('');
    } catch (error) {
      console.error('Analysis failed:', error);
      Alert.alert('Analysis Failed', 'Unable to complete analysis. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Auto-run analysis if we have data but no analysis
  useEffect(() => {
    if (sleeperConnected && userRoster && !analysis && !isAnalyzing) {
      runAnalysis();
    }
  }, [sleeperConnected, userRoster]);

  const renderLoadingState = () => (
    <View style={styles.loadingContainer}>
      <LinearGradient
        colors={[theme.colors.purple + '20', theme.colors.purple + '10']}
        style={styles.loadingCard}
      >
        <ActivityIndicator size="large" color={theme.colors.purple} />
        <Text style={styles.loadingTitle}>Running Cadence Analysis</Text>
        <Text style={styles.loadingStep}>{analysisStep}</Text>
        <View style={styles.progressBar}>
          <LinearGradient
            colors={[theme.colors.purple, theme.colors.purple + '80']}
            style={styles.progressFill}
          />
        </View>
      </LinearGradient>
    </View>
  );

  const renderGradeCard = () => (
    <LinearGradient
      colors={[theme.colors.purple + '30', theme.colors.purple + '15']}
      style={styles.gradeCard}
    >
      <View style={styles.gradeHeader}>
        <Text style={styles.gradeLetterLarge}>{analysis.summary.grade}</Text>
        <View style={styles.gradeInfo}>
          <Text style={styles.gradeDescription}>{analysis.summary.description}</Text>
          <Text style={styles.gradeScore}>Score: {analysis.summary.score}/100</Text>
        </View>
      </View>
      <Text style={styles.gradeFocus}>Focus: {analysis.summary.primaryFocus}</Text>
    </LinearGradient>
  );

  const renderActionItems = () => (
    <View style={styles.sectionContainer}>
      <Text style={styles.sectionTitle}>🎯 Priority Actions</Text>
      {analysis.actionItems.map((action, index) => (
        <LinearGradient
          key={index}
          colors={[theme.colors.purple + '20', theme.colors.purple + '10']}
          style={styles.actionCard}
        >
          <View style={styles.actionNumber}>
            <Text style={styles.actionNumberText}>{index + 1}</Text>
          </View>
          <Text style={styles.actionText}>{action}</Text>
        </LinearGradient>
      ))}
    </View>
  );

  const getPositionTrafficLightColor = (strength) => {
    switch (strength) {
      case 'Excellent':
      case 'Strong':
        return '#10B981'; // Green
      case 'Good':
      case 'Solid':
        return '#10B981'; // Green
      case 'Fair':
      case 'Average':
        return '#F59E0B'; // Orange/Yellow
      case 'Weak':
      case 'Poor':
        return '#EF4444'; // Red
      case 'Needs Depth':
        return '#F59E0B'; // Orange/Yellow
      default:
        return '#8B5CF6'; // Purple fallback
    }
  };

  const renderPositionAnalysis = () => {
    const positions = ['QB', 'RB', 'WR', 'TE'];
    
    return (
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>📊 Position Analysis</Text>
        <View style={styles.positionGrid}>
          {positions.map((pos) => {
            const posData = analysis.detailed.rosterHealth[pos];
            const strengthColor = getPositionTrafficLightColor(posData?.strength || 'Good');
            
            return (
              <LinearGradient
                key={pos}
                colors={[strengthColor + '20', strengthColor + '10']}
                style={[styles.positionCard, { borderColor: strengthColor + '40' }]}
              >
                <View style={styles.positionHeader}>
                  <Text style={styles.positionTitle}>{pos}</Text>
                  <View style={[styles.trafficLight, { backgroundColor: strengthColor }]} />
                </View>
                <Text style={[styles.positionStrength, { color: strengthColor }]}>
                  {posData?.strength || 'Good'}
                </Text>
                <Text style={styles.positionDepth}>
                  Depth: {posData?.depth || 'Adequate'}
                </Text>
                {posData?.concerns?.length > 0 && (
                  <Text style={styles.positionConcerns}>
                    ⚠️ {posData.concerns[0]}
                  </Text>
                )}
              </LinearGradient>
            );
          })}
        </View>
      </View>
    );
  };

  const renderPlayerSpotlight = () => {
    const spotlight = analysis.detailed.playerSpotlight;
    
    return (
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>⭐ Player Spotlight</Text>
        
        {/* Stars */}
        {spotlight?.stars?.length > 0 && (
          <View style={styles.spotlightSection}>
            <Text style={styles.spotlightCategory}>🌟 Your Stars</Text>
            {spotlight.stars.slice(0, 3).map((player, index) => (
              <LinearGradient
                key={index}
                colors={['#10B981' + '20', '#10B981' + '10']}
                style={styles.playerCard}
              >
                <Text style={styles.playerName}>
                  {player.first_name} {player.last_name}
                </Text>
                <Text style={styles.playerInfo}>
                  {player.position} - {player.team}
                </Text>
                {player.reason && (
                  <Text style={styles.playerReason}>
                    {player.reason}
                  </Text>
                )}
              </LinearGradient>
            ))}
          </View>
        )}

        {/* Trade Assets */}
        {spotlight?.tradeAssets?.length > 0 && (
          <View style={styles.spotlightSection}>
            <Text style={styles.spotlightCategory}>💎 Trade Assets</Text>
            {spotlight.tradeAssets.slice(0, 2).map((player, index) => (
              <LinearGradient
                key={index}
                colors={[theme.colors.purple + '20', theme.colors.purple + '10']}
                style={styles.playerCard}
              >
                <Text style={styles.playerName}>
                  {player.first_name} {player.last_name}
                </Text>
                <Text style={styles.playerInfo}>
                  {player.position} - {player.team}
                </Text>
                {player.reason && (
                  <Text style={styles.playerReason}>
                    {player.reason}
                  </Text>
                )}
              </LinearGradient>
            ))}
          </View>
        )}

        {/* Sell High Candidates */}
        {spotlight?.sellHigh?.length > 0 && (
          <View style={styles.spotlightSection}>
            <Text style={styles.spotlightCategory}>📈 Sell High</Text>
            {spotlight.sellHigh.slice(0, 2).map((player, index) => (
              <LinearGradient
                key={index}
                colors={['#F59E0B' + '20', '#F59E0B' + '10']}
                style={styles.playerCard}
              >
                <Text style={styles.playerName}>
                  {player.first_name} {player.last_name}
                </Text>
                <Text style={styles.playerInfo}>
                  {player.position} - {player.team}
                </Text>
                {player.reason && (
                  <Text style={styles.playerReason}>
                    {player.reason}
                  </Text>
                )}
              </LinearGradient>
            ))}
          </View>
        )}

        {/* Hold Players */}
        {spotlight?.holdPlayers?.length > 0 && (
          <View style={styles.spotlightSection}>
            <Text style={styles.spotlightCategory}>💎 Hold Tight</Text>
            {spotlight.holdPlayers.slice(0, 2).map((player, index) => (
              <LinearGradient
                key={index}
                colors={['#3B82F6' + '20', '#3B82F6' + '10']}
                style={styles.playerCard}
              >
                <Text style={styles.playerName}>
                  {player.first_name} {player.last_name}
                </Text>
                <Text style={styles.playerInfo}>
                  {player.position} - {player.team}
                </Text>
                {player.reason && (
                  <Text style={styles.playerReason}>
                    {player.reason}
                  </Text>
                )}
              </LinearGradient>
            ))}
          </View>
        )}

        {/* Drop Candidates */}
        {spotlight?.dropCandidates?.length > 0 && (
          <View style={styles.spotlightSection}>
            <Text style={styles.spotlightCategory}>💨 Drop Candidates</Text>
            {spotlight.dropCandidates.slice(0, 3).map((player, index) => (
              <LinearGradient
                key={index}
                colors={['#EF4444' + '20', '#EF4444' + '10']}
                style={styles.playerCard}
              >
                <Text style={styles.playerName}>
                  {player.first_name} {player.last_name}
                </Text>
                <Text style={styles.playerInfo}>
                  {player.position} - {player.team}
                </Text>
                {player.reason && (
                  <Text style={styles.playerReason}>
                    {player.reason}
                  </Text>
                )}
              </LinearGradient>
            ))}
          </View>
        )}
      </View>
    );
  };

  const renderStrategicRecommendations = () => {
    const recs = analysis.detailed.strategicRecommendations;
    
    return (
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>🧠 Strategic Recommendations</Text>
        
        <LinearGradient
          colors={[theme.colors.purple + '15', theme.colors.purple + '08']}
          style={styles.strategyCard}
        >
          <Text style={styles.strategyTitle}>Immediate Actions (1-2 weeks)</Text>
          {recs?.immediate?.slice(0, 3).map((rec, index) => (
            <Text key={index} style={styles.strategyItem}>• {rec}</Text>
          ))}
        </LinearGradient>

        <LinearGradient
          colors={['#F59E0B' + '15', '#F59E0B' + '08']}
          style={styles.strategyCard}
        >
          <Text style={styles.strategyTitle}>Medium-term Focus</Text>
          {recs?.mediumTerm?.slice(0, 2).map((rec, index) => (
            <Text key={index} style={styles.strategyItem}>• {rec}</Text>
          ))}
        </LinearGradient>
      </View>
    );
  };

  const renderAnalysisMetadata = () => (
    <View style={styles.metadataContainer}>
      <Text style={styles.metadataText}>
        Analysis for {analysis.detailed.metadata?.teamName || 'Your Team'}
      </Text>
      <Text style={styles.metadataText}>
        League: {analysis.detailed.metadata?.leagueName || 'Connected League'}
      </Text>
      <Text style={styles.metadataText}>
        Confidence: {analysis.confidence}% • Updated: {new Date(analysis.lastUpdated).toLocaleDateString()}
      </Text>
    </View>
  );

  const renderAISummary = () => (
    <View style={styles.sectionContainer}>
      <Text style={styles.sectionTitle}>🤖 Cadence AI Assessment</Text>
      <LinearGradient
        colors={[theme.colors.purple + '15', theme.colors.purple + '08']}
        style={styles.aiSummaryCard}
      >
        <Text style={styles.aiSummaryText}>
          {analysis.detailed.aiSummary?.text || 'AI assessment generating...'}
        </Text>
        
        {analysis.detailed.aiSummary?.keyInsights && (
          <View style={styles.keyInsightsContainer}>
            <Text style={styles.keyInsightsTitle}>Key Insights:</Text>
            {analysis.detailed.aiSummary.keyInsights.map((insight, index) => (
              <Text key={index} style={styles.keyInsightItem}>
                • {insight}
              </Text>
            ))}
          </View>
        )}
      </LinearGradient>
    </View>
  );

  const renderAnalysisResults = () => (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {renderGradeCard()}
      {renderAISummary()}
      {renderActionItems()}
      {renderPositionAnalysis()}
      {renderPlayerSpotlight()}
      {renderStrategicRecommendations()}
      {renderAnalysisMetadata()}
      
      <TouchableOpacity style={styles.refreshButton} onPress={runAnalysis}>
        <LinearGradient
          colors={[theme.colors.purple, theme.colors.purple + '80']}
          style={styles.refreshButtonGradient}
        >
          <Text style={styles.refreshButtonText}>🔄 Refresh Analysis</Text>
        </LinearGradient>
      </TouchableOpacity>
      
      <View style={styles.bottomSpacer} />
    </ScrollView>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <LinearGradient
        colors={[theme.colors.purple + '20', theme.colors.purple + '10']}
        style={styles.emptyCard}
      >
        <Text style={styles.emptyTitle}>🚀 Ready for Analysis</Text>
        <Text style={styles.emptyDescription}>
          Connect your Sleeper account to get AI-powered insights about your fantasy team.
        </Text>
        <TouchableOpacity style={styles.connectButton} onPress={() => navigation.navigate('Connect')}>
          <LinearGradient
            colors={[theme.colors.purple, theme.colors.purple + '80']}
            style={styles.connectButtonGradient}
          >
            <Text style={styles.connectButtonText}>Connect Sleeper</Text>
          </LinearGradient>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      {isAnalyzing && renderLoadingState()}
      {!isAnalyzing && analysis && renderAnalysisResults()}
      {!isAnalyzing && !analysis && !sleeperConnected && renderEmptyState()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.black,
  },
  container: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingCard: {
    padding: 30,
    borderRadius: 16,
    alignItems: 'center',
    width: width - 40,
  },
  loadingTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginTop: 16,
    marginBottom: 8,
  },
  loadingStep: {
    fontSize: 14,
    color: theme.colors.gray300,
    marginBottom: 20,
    textAlign: 'center',
  },
  progressBar: {
    width: '100%',
    height: 4,
    backgroundColor: theme.colors.gray700,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    width: '60%',
    borderRadius: 2,
  },
  gradeCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: theme.colors.purple + '30',
  },
  gradeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  gradeLetterLarge: {
    fontSize: 48,
    fontWeight: 'bold',
    color: theme.colors.purple,
    marginRight: 20,
  },
  gradeInfo: {
    flex: 1,
  },
  gradeDescription: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginBottom: 4,
  },
  gradeScore: {
    fontSize: 14,
    color: theme.colors.gray300,
  },
  gradeFocus: {
    fontSize: 14,
    color: theme.colors.gray300,
    fontStyle: 'italic',
  },
  sectionContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginBottom: 12,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: theme.colors.purple + '20',
  },
  actionNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.purple,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  actionNumberText: {
    color: theme.colors.white,
    fontWeight: 'bold',
    fontSize: 12,
  },
  actionText: {
    flex: 1,
    color: theme.colors.white,
    fontSize: 14,
  },
  positionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  positionCard: {
    width: (width - 48) / 2,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: theme.colors.gray700,
  },
  positionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  positionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.white,
  },
  trafficLight: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  positionStrength: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  positionDepth: {
    fontSize: 12,
    color: theme.colors.gray300,
    marginBottom: 2,
  },
  positionConcerns: {
    fontSize: 11,
    color: '#EF4444',
    fontStyle: 'italic',
  },
  spotlightSection: {
    marginBottom: 16,
  },
  spotlightCategory: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginBottom: 8,
  },
  playerCard: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: theme.colors.gray700,
  },
  playerName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.white,
  },
  playerInfo: {
    fontSize: 12,
    color: theme.colors.gray300,
  },
  playerReason: {
    fontSize: 11,
    color: theme.colors.gray400,
    fontStyle: 'italic',
    marginTop: 2,
  },
  strategyCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.gray700,
  },
  strategyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginBottom: 8,
  },
  strategyItem: {
    fontSize: 14,
    color: theme.colors.gray300,
    marginBottom: 4,
  },
  metadataContainer: {
    padding: 16,
    backgroundColor: theme.colors.gray900,
    borderRadius: 8,
    marginBottom: 16,
  },
  metadataText: {
    fontSize: 12,
    color: theme.colors.gray400,
    marginBottom: 2,
  },
  refreshButton: {
    marginBottom: 16,
  },
  refreshButtonGradient: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  refreshButtonText: {
    color: theme.colors.white,
    fontWeight: 'bold',
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyCard: {
    padding: 30,
    borderRadius: 16,
    alignItems: 'center',
    width: width - 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginBottom: 12,
  },
  emptyDescription: {
    fontSize: 16,
    color: theme.colors.gray300,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  connectButton: {
    width: '100%',
  },
  connectButtonGradient: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  connectButtonText: {
    color: theme.colors.white,
    fontWeight: 'bold',
    fontSize: 16,
  },
  aiSummaryCard: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.purple + '30',
  },
  aiSummaryText: {
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.white,
    marginBottom: 16,
  },
  keyInsightsContainer: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.purple + '20',
    paddingTop: 16,
  },
  keyInsightsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.purple,
    marginBottom: 8,
  },
  keyInsightItem: {
    fontSize: 13,
    color: theme.colors.gray300,
    marginBottom: 4,
  },
  bottomSpacer: {
    height: 100,
  },
});

export default CadenceAnalyzerScreen;