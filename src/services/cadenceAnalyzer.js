// Cadence Analyzer Service - Comprehensive Roster Analysis
// Provides AI-powered strategic recommendations based on Sleeper league data

import { getAllPlayers } from './sleeperAPI';

export class CadenceAnalyzer {
  
  /**
   * Run comprehensive team analysis
   * @param {Object} userTeam - User's roster and team data
   * @param {Object} leagueData - Complete league information
   * @returns {Object} Complete analysis report
   */
  static async runFullAnalysis(userTeam, leagueData) {
    try {
      // Collect all necessary data
      const analysisData = await this.collectAnalysisData(userTeam, leagueData);
      
      // Run all analysis components
      const analysis = {
        overallGrade: await this.calculateOverallGrade(analysisData),
        rosterHealth: await this.analyzeRosterHealth(analysisData),
        leagueContext: await this.analyzeLeagueContext(analysisData),
        strategicRecommendations: await this.generateStrategicRecommendations(analysisData),
        immediateActions: await this.identifyImmediateActions(analysisData),
        playerSpotlight: await this.analyzePlayerSpotlight(analysisData),
        metadata: {
          analysisDate: new Date(),
          leagueName: leagueData.league?.name,
          teamName: userTeam.roster?.metadata?.team_name || 'Your Team',
          week: this.getCurrentWeek()
        }
      };

      // Generate AI summary after all analysis is complete
      analysis.aiSummary = await this.generateAISummary(analysis, analysisData);
      
      return this.formatAnalysisReport(analysis);
    } catch (error) {
      console.error('Analysis error:', error);
      return this.generateFallbackAnalysis(userTeam, leagueData);
    }
  }

  /**
   * Collect comprehensive team data for analysis
   */
  static async collectAnalysisData(userTeam, leagueData) {
    const allPlayers = await getAllPlayers();
    
    return {
      userRoster: userTeam.roster,
      userRecord: this.calculateRecord(userTeam.roster, leagueData.leagueRosters),
      leagueSettings: leagueData.league,
      leagueStandings: this.calculateStandings(leagueData.leagueRosters),
      availablePlayers: leagueData.availablePlayers,
      allLeagueRosters: leagueData.leagueRosters,
      allPlayers: allPlayers,
      currentWeek: this.getCurrentWeek(),
      seasonWeek: this.getCurrentWeek()
    };
  }

  /**
   * Calculate overall team grade (A+ to F)
   */
  static async calculateOverallGrade(data) {
    const scores = {
      rosterStrength: this.scoreRosterStrength(data),
      depthQuality: this.scoreDepthQuality(data),
      recordContext: this.scoreRecordContext(data),
      leaguePosition: this.scoreLeaguePosition(data)
    };
    
    const averageScore = Object.values(scores).reduce((a, b) => a + b, 0) / 4;
    
    let grade, description;
    if (averageScore >= 90) {
      grade = 'A+';
      description = 'Championship Favorite';
    } else if (averageScore >= 85) {
      grade = 'A';
      description = 'Championship Contender';
    } else if (averageScore >= 80) {
      grade = 'A-';
      description = 'Strong Playoff Team';
    } else if (averageScore >= 75) {
      grade = 'B+';
      description = 'Playoff Contender';
    } else if (averageScore >= 70) {
      grade = 'B';
      description = 'Playoff Bubble';
    } else if (averageScore >= 65) {
      grade = 'B-';
      description = 'Needs Improvement';
    } else if (averageScore >= 60) {
      grade = 'C+';
      description = 'Mediocre Team';
    } else if (averageScore >= 55) {
      grade = 'C';
      description = 'Struggling Team';
    } else if (averageScore >= 50) {
      grade = 'C-';
      description = 'Poor Performance';
    } else if (averageScore >= 45) {
      grade = 'D';
      description = 'Rebuild Candidate';
    } else {
      grade = 'F';
      description = 'Rebuild Mode';
    }
    
    return {
      grade,
      description,
      score: Math.round(averageScore),
      breakdown: scores
    };
  }

  /**
   * Analyze roster health across all positions
   */
  static async analyzeRosterHealth(data) {
    const positions = ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'];
    const analysis = {};
    
    positions.forEach(pos => {
      const positionPlayers = this.getPlayersAtPosition(data.userRoster, pos, data.allPlayers);
      analysis[pos] = {
        strength: this.evaluatePositionStrength(positionPlayers, pos),
        depth: this.evaluatePositionDepth(positionPlayers, pos),
        concerns: this.identifyPositionConcerns(positionPlayers, pos),
        recommendations: this.getPositionRecommendations(positionPlayers, pos)
      };
    });
    
    // Additional roster analysis
    analysis.overall = {
      depthChart: this.evaluateDepthChart(data),
      byeWeekCoverage: this.analyzeBuyeWeekCoverage(data),
      injuryRisk: this.assessInjuryRisk(data),
      ageProfile: this.analyzeAgeProfile(data)
    };
    
    return analysis;
  }

  /**
   * Analyze league context and strategy
   */
  static async analyzeLeagueContext(data) {
    const record = data.userRecord;
    const leagueSize = data.leagueSettings?.total_rosters || 12;
    const isPlayoffs = data.currentWeek >= 15;
    
    let strategy, timeline, focus;
    
    if (record.wins >= Math.floor(leagueSize * 0.6)) {
      strategy = 'Win Now';
      timeline = 'Immediate (1-2 weeks)';
      focus = 'Playoff preparation and championship push';
    } else if (record.wins >= Math.floor(leagueSize * 0.4)) {
      strategy = 'Playoff Push';
      timeline = 'Short-term (3-4 weeks)';
      focus = 'Secure playoff position';
    } else {
      strategy = 'Build for Future';
      timeline = 'Long-term (next season)';
      focus = 'Asset accumulation and young talent';
    }
    
    return {
      currentRecord: record,
      leaguePosition: this.calculateLeaguePosition(data),
      playoffOdds: this.calculatePlayoffOdds(data),
      strategy,
      timeline,
      focus,
      leagueFormat: this.determineLeagueFormat(data.leagueSettings),
      scoringSystem: this.analyzeScoringSystem(data.leagueSettings)
    };
  }

  /**
   * Generate strategic recommendations
   */
  static async generateStrategicRecommendations(data) {
    const context = await this.analyzeLeagueContext(data);
    
    return {
      immediate: this.getImmediateRecommendations(data, context),
      mediumTerm: this.getMediumTermRecommendations(data, context),
      longTerm: this.getLongTermRecommendations(data, context),
      tradeTargets: this.identifyTradeTargets(data, context),
      waiverPriorities: this.identifyWaiverPriorities(data, context)
    };
  }

  /**
   * Identify immediate actions for next 1-2 weeks
   */
  static async identifyImmediateActions(data) {
    return {
      lineupChanges: this.suggestLineupChanges(data),
      waiverPickups: this.prioritizeWaiverPickups(data),
      tradeCandidates: this.identifyTradeCandidates(data),
      dropCandidates: this.identifyDropCandidates(this.getAllRosterPlayers(data.userRoster, data.allPlayers), data),
      injuryHandcuffs: this.suggestHandcuffs(data)
    };
  }

  /**
   * Analyze player spotlight categories
   */
  static async analyzePlayerSpotlight(data) {
    const allRosterPlayers = this.getAllRosterPlayers(data.userRoster, data.allPlayers);
    
    return {
      stars: this.identifyStarPlayers(allRosterPlayers),
      tradeAssets: this.identifyTradeAssets(allRosterPlayers, data),
      depthPieces: this.identifyDepthPieces(allRosterPlayers),
      dropCandidates: this.identifyDropCandidates(allRosterPlayers, data),
      emergingTalent: this.identifyEmergingTalent(allRosterPlayers),
      injuryConcerns: this.identifyInjuryConcerns(allRosterPlayers),
      sellHigh: this.identifySellHighCandidates(allRosterPlayers, data),
      holdPlayers: this.identifyHoldPlayers(allRosterPlayers, data)
    };
  }

  // Helper methods for calculations
  static scoreRosterStrength(data) {
    // Mock scoring - in production would use advanced player valuations
    const starters = data.userRoster?.starters?.length || 0;
    const totalPlayers = data.userRoster?.players?.length || 0;
    return Math.min(90, (starters / 9) * 50 + (totalPlayers / 16) * 40);
  }

  static scoreDepthQuality(data) {
    const totalPlayers = data.userRoster?.players?.length || 0;
    return Math.min(90, (totalPlayers / 16) * 100);
  }

  static scoreRecordContext(data) {
    const wins = data.userRecord?.wins || 0;
    const games = (data.userRecord?.wins || 0) + (data.userRecord?.losses || 0);
    const winPct = games > 0 ? wins / games : 0.5;
    return winPct * 100;
  }

  static scoreLeaguePosition(data) {
    // Mock calculation - would use actual standings
    return 75;
  }

  static calculateRecord(userRoster, allRosters) {
    // Use actual record from Sleeper roster data
    if (userRoster && userRoster.settings) {
      return {
        wins: userRoster.settings.wins || 0,
        losses: userRoster.settings.losses || 0,
        ties: userRoster.settings.ties || 0
      };
    }
    
    // Fallback if roster data doesn't have settings
    console.warn('No roster settings found, using fallback record calculation');
    return {
      wins: 0,
      losses: 0,
      ties: 0
    };
  }

  static calculateStandings(allRosters) {
    // Mock standings - would calculate from actual data
    return allRosters?.map((roster, index) => ({
      teamId: roster.roster_id,
      wins: Math.floor(Math.random() * 8) + 2,
      losses: Math.floor(Math.random() * 6) + 2,
      rank: index + 1
    })) || [];
  }

  static getCurrentWeek() {
    // Mock current week - in production would get from API or calculate
    return 10;
  }

  static getPlayersAtPosition(roster, position, allPlayers) {
    if (!roster?.players || !allPlayers) return [];
    
    return roster.players
      .map(playerId => allPlayers[playerId])
      .filter(player => player?.position === position)
      .filter(Boolean);
  }

  static getAllRosterPlayers(roster, allPlayers) {
    if (!roster?.players || !allPlayers) return [];
    
    return roster.players
      .map(playerId => ({
        playerId,
        ...allPlayers[playerId],
        isStarter: roster.starters?.includes(playerId) || false
      }))
      .filter(player => player.position);
  }

  // Helper method to group players by position
  static groupPlayersByPosition(players) {
    const grouped = {};
    players.forEach(player => {
      if (!grouped[player.position]) {
        grouped[player.position] = [];
      }
      grouped[player.position].push(player);
    });
    return grouped;
  }

  // Mock implementations for analysis components
  static evaluatePositionStrength(players, position) {
    if (players.length === 0) return 'Poor';
    if (players.length >= 3) return 'Excellent';
    if (players.length >= 2) return 'Good';
    return 'Needs Depth';
  }

  static evaluatePositionDepth(players, position) {
    return players.length >= 2 ? 'Adequate' : 'Shallow';
  }

  static identifyPositionConcerns(players, position) {
    const concerns = [];
    if (players.length === 0) concerns.push(`No ${position} on roster`);
    if (players.length === 1) concerns.push(`Only one ${position} - injury risk`);
    return concerns;
  }

  static getPositionRecommendations(players, position) {
    if (players.length === 0) return [`Target ${position} immediately via trade or waivers`];
    if (players.length === 1) return [`Add ${position} depth for insurance`];
    return [`${position} position looks solid`];
  }

  static evaluateDepthChart(data) {
    return 'Balanced roster with good starter/bench ratio';
  }

  static analyzeBuyeWeekCoverage(data) {
    return 'Monitor bye weeks 6-11 for potential gaps';
  }

  static assessInjuryRisk(data) {
    return 'Medium risk - consider handcuffs for key players';
  }

  static analyzeAgeProfile(data) {
    return 'Balanced mix of veterans and emerging talent';
  }

  static calculateLeaguePosition(data) {
    return Math.floor(Math.random() * 12) + 1;
  }

  static calculatePlayoffOdds(data) {
    return Math.floor(Math.random() * 100);
  }

  static determineLeagueFormat(settings) {
    return settings?.type === 'dynasty' ? 'Dynasty' : 'Redraft';
  }

  static analyzeScoringSystem(settings) {
    return settings?.scoring_system || 'PPR';
  }

  static getImmediateRecommendations(data, context) {
    const allRosterPlayers = this.getAllRosterPlayers(data.userRoster, data.allPlayers);
    const starters = allRosterPlayers.filter(p => p.isStarter);
    const bench = allRosterPlayers.filter(p => !p.isStarter);
    
    const recommendations = [];
    
    // Analyze specific position needs
    const positionGroups = this.groupPlayersByPosition(allRosterPlayers);
    
    // Position-specific recommendations
    Object.entries(positionGroups).forEach(([position, players]) => {
      if (players.length === 0) {
        recommendations.push(`🚨 URGENT: Target a ${position} immediately - you have none rostered`);
      } else if (players.length === 1 && ['RB', 'WR'].includes(position)) {
        recommendations.push(`⚠️ Add ${position} depth - only ${players[0].first_name} ${players[0].last_name} at position`);
      }
    });
    
    // Strategy-specific recommendations
    if (context.strategy === 'Win Now') {
      // Add veteran upgrade suggestions
      if (bench.length >= 3) {
        const benchAssets = bench.slice(0, 2);
        recommendations.push(`💪 Package ${benchAssets.map(p => p.first_name + ' ' + p.last_name).join(' + ')} for a proven starter upgrade`);
      }
      recommendations.push('🎯 Target players with favorable playoff schedules (Weeks 15-17)');
      recommendations.push('🔄 Consider selling rookie upside for immediate production');
    } else if (context.strategy === 'Playoff Push') {
      recommendations.push('📈 Look for 2-for-1 trades to consolidate talent into better starters');
      recommendations.push('🎯 Target players trending up in targets/carries over last 3 weeks');
      if (positionGroups.RB?.length >= 3) {
        recommendations.push(`💎 Consider trading RB depth (you have ${positionGroups.RB.length} RBs) for WR upgrade`);
      }
    } else {
      // Rebuild mode
      const veterans = allRosterPlayers.filter(p => (p.years_exp || 0) >= 5);
      if (veterans.length > 0) {
        recommendations.push(`📊 Shop veteran ${veterans[0].first_name} ${veterans[0].last_name} for young talent or picks`);
      }
      recommendations.push('🌱 Target emerging rookies and 2nd-year players on waivers');
      recommendations.push('📅 Focus on players 25 and under for long-term value');
    }
    
    return recommendations.slice(0, 4); // Limit to 4 most important
  }

  static getMediumTermRecommendations(data, context) {
    return [
      'Monitor player usage trends',
      'Evaluate keeper/dynasty value',
      'Plan for next season needs'
    ];
  }

  static getLongTermRecommendations(data, context) {
    return [
      'Build sustainable winning foundation',
      'Target young players with upside',
      'Plan draft strategy for next year'
    ];
  }

  static identifyTradeTargets(data, context) {
    const allRosterPlayers = this.getAllRosterPlayers(data.userRoster, data.allPlayers);
    const positionGroups = this.groupPlayersByPosition(allRosterPlayers);
    const targets = [];
    
    // Identify position needs and suggest specific targets
    if (!positionGroups.QB || positionGroups.QB.length < 2) {
      targets.push('🎯 Target: Backup QB with starter upside (Geno Smith, Gardner Minshew type)');
    }
    
    if (!positionGroups.RB || positionGroups.RB.length < 3) {
      targets.push('🏃‍♂️ Target: RB handcuffs or committee backs getting goal-line work');
    }
    
    if (!positionGroups.WR || positionGroups.WR.length < 4) {
      targets.push('📡 Target: High-target share WRs on struggling offenses (buy-low candidates)');
    }
    
    if (!positionGroups.TE || positionGroups.TE.length < 2) {
      targets.push('🎣 Target: TE with red zone usage trending up');
    }
    
    // Strategy-specific targets
    if (context.strategy === 'Win Now') {
      targets.push('🔥 Target: Proven veterans on teams fighting for playoffs');
      targets.push('📊 Target: Players with easiest remaining schedules');
    } else if (context.strategy === 'Playoff Push') {
      targets.push('⚡ Target: Players with increasing snap counts/usage');
      targets.push('🎯 Target: Boom/bust players with high ceilings');
    } else {
      targets.push('🌱 Target: Rookies showing flashes (buy before breakout)');
      targets.push('💎 Target: 2nd-year players in expanded roles');
    }
    
    return targets.slice(0, 4);
  }

  static identifyWaiverPriorities(data, context) {
    return [
      'Emerging rookies getting opportunities',
      'Handcuffs for injured stars',
      'Defense/ST with good matchups'
    ];
  }

  static suggestLineupChanges(data) {
    return ['Review flex options based on matchups'];
  }

  static prioritizeWaiverPickups(data) {
    return ['Target players with increasing snap counts'];
  }

  static identifyTradeCandidates(data) {
    return ['Package depth players for starter upgrade'];
  }

  static suggestHandcuffs(data) {
    return ['Consider handcuffs for your RB1/RB2'];
  }

  static identifyStarPlayers(players) {
    return players.filter(p => p.isStarter).slice(0, 3);
  }

  static identifyTradeAssets(players, data) {
    return players.filter(p => !p.isStarter).slice(0, 3);
  }

  static identifyDepthPieces(players) {
    return players.filter(p => !p.isStarter).slice(3, 6);
  }

  static identifyDropCandidates(players, data) {
    const dropCandidates = [];
    
    // Identify players with limited upside
    const benchPlayers = players.filter(p => !p.isStarter);
    
    // Low-value positions that can be streamed
    const kickers = benchPlayers.filter(p => p.position === 'K');
    const defenses = benchPlayers.filter(p => p.position === 'DEF');
    
    if (kickers.length > 1) {
      dropCandidates.push({
        ...kickers[1],
        reason: 'Extra kicker - can stream position'
      });
    }
    
    if (defenses.length > 1) {
      dropCandidates.push({
        ...defenses[1],
        reason: 'Extra defense - stream based on matchups'
      });
    }
    
    // Identify veterans with declining usage
    const oldBenchPlayers = benchPlayers.filter(p => (p.years_exp || 0) >= 6);
    if (oldBenchPlayers.length > 0) {
      dropCandidates.push({
        ...oldBenchPlayers[0],
        reason: 'Aging bench player - limited upside'
      });
    }
    
    // IR/Injured players blocking roster spots
    const injuredPlayers = players.filter(p => p.injury_status && p.injury_status !== 'Healthy');
    if (injuredPlayers.length > 0) {
      dropCandidates.push({
        ...injuredPlayers[0],
        reason: 'Injured player - consider dropping for healthy option'
      });
    }
    
    return dropCandidates.slice(0, 3);
  }

  static identifyEmergingTalent(players) {
    return players.filter(p => p.years_exp <= 2).slice(0, 2);
  }

  static identifyInjuryConcerns(players) {
    return players.filter(p => p.injury_status !== null).slice(0, 2);
  }

  static identifySellHighCandidates(players, data) {
    const sellHigh = [];
    
    // Players with high perceived value but potential regression
    const veteranWRs = players.filter(p => p.position === 'WR' && (p.years_exp || 0) >= 7);
    const veteranRBs = players.filter(p => p.position === 'RB' && (p.years_exp || 0) >= 6);
    
    if (veteranWRs.length > 0) {
      sellHigh.push({
        ...veteranWRs[0],
        reason: 'Veteran WR - value may decline with age'
      });
    }
    
    if (veteranRBs.length > 0) {
      sellHigh.push({
        ...veteranRBs[0],
        reason: 'Aging RB - sell before workload decreases'
      });
    }
    
    // Players on bad teams who might lose value
    const playersOnBadTeams = players.filter(p => 
      ['CHI', 'CAR', 'NYG', 'NE'].includes(p.team) // Example struggling teams
    );
    
    if (playersOnBadTeams.length > 0 && sellHigh.length < 2) {
      sellHigh.push({
        ...playersOnBadTeams[0],
        reason: 'Poor team context - limited scoring opportunities'
      });
    }
    
    return sellHigh.slice(0, 2);
  }

  static identifyHoldPlayers(players, data) {
    const holdPlayers = [];
    
    // Young players with upside
    const youngTalent = players.filter(p => (p.years_exp || 0) <= 3 && p.isStarter);
    
    // Players likely to improve
    const emergingPlayers = players.filter(p => 
      (p.years_exp || 0) === 2 && ['WR', 'RB', 'TE'].includes(p.position)
    );
    
    if (youngTalent.length > 0) {
      holdPlayers.push({
        ...youngTalent[0],
        reason: 'Young starter with room to grow'
      });
    }
    
    if (emergingPlayers.length > 0 && holdPlayers.length < 2) {
      holdPlayers.push({
        ...emergingPlayers[0],
        reason: '2nd year breakout candidate'
      });
    }
    
    // Fill with starters if needed
    const remainingStarters = players.filter(p => 
      p.isStarter && !holdPlayers.some(hp => hp.playerId === p.playerId)
    );
    
    while (holdPlayers.length < 2 && remainingStarters.length > 0) {
      const player = remainingStarters.shift();
      holdPlayers.push({
        ...player,
        reason: 'Core starter - reliable production'
      });
    }
    
    return holdPlayers.slice(0, 2);
  }

  /**
   * Generate AI-powered summary of team assessment
   */
  static async generateAISummary(analysis, data) {
    const grade = analysis.overallGrade.grade;
    const strategy = analysis.leagueContext.strategy;
    const record = analysis.leagueContext.currentRecord;
    const teamName = analysis.metadata.teamName;
    const leagueName = analysis.metadata.leagueName;
    
    // Identify key strengths and weaknesses
    const positions = ['QB', 'RB', 'WR', 'TE'];
    const strengths = positions.filter(pos => 
      analysis.rosterHealth[pos]?.strength === 'Excellent' || 
      analysis.rosterHealth[pos]?.strength === 'Good'
    );
    const weaknesses = positions.filter(pos => 
      analysis.rosterHealth[pos]?.strength === 'Poor' || 
      analysis.rosterHealth[pos]?.strength === 'Weak' ||
      analysis.rosterHealth[pos]?.strength === 'Needs Depth'
    );
    
    const allRosterPlayers = this.getAllRosterPlayers(data.userRoster, data.allPlayers);
    const starters = allRosterPlayers.filter(p => p.isStarter);
    const bench = allRosterPlayers.filter(p => !p.isStarter);
    
    // Generate contextual summary based on team situation
    let summaryText = '';
    
    // Opening assessment
    if (grade === 'A+' || grade === 'A') {
      summaryText += `🏆 ${teamName} is a championship-caliber team with elite talent across the roster. `;
    } else if (grade === 'A-' || grade === 'B+') {
      summaryText += `💪 ${teamName} is a strong contender with solid production and good depth. `;
    } else if (grade === 'B' || grade === 'B-') {
      summaryText += `⚖️ ${teamName} has a balanced roster with room for strategic improvements. `;
    } else if (grade === 'C+' || grade === 'C') {
      summaryText += `🔧 ${teamName} needs key upgrades to compete effectively this season. `;
    } else {
      summaryText += `🚧 ${teamName} is in rebuild mode and should focus on long-term value. `;
    }
    
    // Record context
    const totalGames = record.wins + record.losses;
    const winPercentage = totalGames > 0 ? (record.wins / totalGames * 100).toFixed(0) : 50;
    
    if (record.wins >= 6) {
      summaryText += `Your ${record.wins}-${record.losses} record (${winPercentage}% win rate) positions you well for a playoff run. `;
    } else if (record.wins >= 4) {
      summaryText += `At ${record.wins}-${record.losses} (${winPercentage}% win rate), you're in the playoff hunt but need consistent wins. `;
    } else {
      summaryText += `Your ${record.wins}-${record.losses} record suggests focusing on future value over short-term fixes. `;
    }
    
    // Position strength analysis
    if (strengths.length >= 3) {
      summaryText += `Your roster excels at ${strengths.slice(0, 2).join(' and ')}, providing a solid foundation. `;
    } else if (strengths.length >= 1) {
      summaryText += `${strengths[0]} is your strongest position group. `;
    }
    
    if (weaknesses.length >= 2) {
      summaryText += `However, ${weaknesses.join(' and ')} need immediate attention through trades or waivers. `;
    } else if (weaknesses.length === 1) {
      summaryText += `Your ${weaknesses[0]} position could use an upgrade. `;
    }
    
    // Strategic direction
    if (strategy === 'Win Now') {
      summaryText += `🎯 Focus on acquiring proven veterans who can contribute immediately in the playoffs. `;
      
      if (bench.length >= 4) {
        summaryText += `Consider packaging your deep bench for a starter upgrade. `;
      }
      
      summaryText += `Target players with favorable schedules in weeks 15-17 for your championship push.`;
      
    } else if (strategy === 'Playoff Push') {
      summaryText += `📈 Make strategic moves to secure your playoff spot. `;
      
      if (starters.length >= 8) {
        summaryText += `Your starting lineup is competitive - focus on adding depth and addressing bye week concerns. `;
      }
      
      summaryText += `Look for buy-low opportunities on players with increasing usage trends.`;
      
    } else {
      summaryText += `🌱 Build for the future by targeting young talent and draft capital. `;
      
      const veterans = allRosterPlayers.filter(p => (p.years_exp || 0) >= 6);
      if (veterans.length >= 2) {
        summaryText += `Trade your veterans while they still have value to accelerate your rebuild. `;
      }
      
      summaryText += `Focus on players 25 and under who can grow with your team.`;
    }
    
    return {
      text: summaryText.trim(),
      confidence: analysis.overallGrade.score,
      keyInsights: [
        `${grade} Overall Grade (${analysis.overallGrade.score}/100)`,
        `${strategy} Strategy Recommended`,
        `Strongest: ${strengths.join(', ') || 'Balanced roster'}`,
        `Focus Area: ${weaknesses.join(', ') || 'Maintain current strength'}`
      ]
    };
  }

  /**
   * Format the complete analysis report
   */
  static formatAnalysisReport(analysis) {
    return {
      summary: {
        grade: analysis.overallGrade.grade,
        description: analysis.overallGrade.description,
        score: analysis.overallGrade.score,
        primaryFocus: analysis.leagueContext.focus
      },
      detailed: {
        ...analysis,
        aiSummary: analysis.aiSummary // Properly nest AI summary under detailed
      },
      actionItems: [
        ...analysis.immediateActions.lineupChanges,
        ...analysis.immediateActions.waiverPickups,
        ...analysis.immediateActions.tradeCandidates.slice(0, 2)
      ],
      confidence: 85, // Mock confidence score
      lastUpdated: new Date()
    };
  }

  /**
   * Generate fallback analysis if main analysis fails
   */
  static generateFallbackAnalysis(userTeam, leagueData) {
    return {
      summary: {
        grade: 'B',
        description: 'Analysis Incomplete',
        score: 75,
        primaryFocus: 'Continue building your team'
      },
      detailed: {
        overallGrade: { grade: 'B', description: 'Analysis Incomplete', score: 75 },
        rosterHealth: { overall: { message: 'Unable to complete full analysis' } },
        leagueContext: { strategy: 'Balanced Approach' },
        strategicRecommendations: { immediate: ['Monitor waiver wire', 'Evaluate trade opportunities'] }
      },
      actionItems: ['Refresh Sleeper connection', 'Try analysis again'],
      confidence: 60,
      lastUpdated: new Date(),
      error: true
    };
  }
}

export default CadenceAnalyzer;