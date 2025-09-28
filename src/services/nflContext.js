// Dynamic NFL Season Context Helper
// Automatically calculates current week and season context

// Season configuration - update once per season
const NFL_SEASON_CONFIG = {
  year: 2025,
  seasonStartDate: '2025-09-04', // Thursday of Week 1
  playoffStartWeek: 15,
  championshipWeek: 17,
  regularSeasonWeeks: 18
};

/**
 * Calculate current NFL week based on date
 * @param {Date} currentDate - Current date (defaults to today)
 * @returns {Object} Week information
 */
export const getCurrentNFLWeek = (currentDate = new Date()) => {
  const seasonStart = new Date(NFL_SEASON_CONFIG.seasonStartDate);
  const diffTime = currentDate.getTime() - seasonStart.getTime();
  const diffWeeks = Math.floor(diffTime / (7 * 24 * 60 * 60 * 1000));
  
  // Calculate current week (1-18 for regular season)
  const currentWeek = Math.max(1, Math.min(diffWeeks + 1, NFL_SEASON_CONFIG.regularSeasonWeeks));
  const completedWeeks = Math.max(0, currentWeek - 1);
  
  // Determine season phase
  let phase, phaseDescription;
  if (currentWeek <= 4) {
    phase = 'early';
    phaseDescription = 'Early regular season';
  } else if (currentWeek <= 10) {
    phase = 'mid';
    phaseDescription = 'Mid-season';
  } else if (currentWeek < NFL_SEASON_CONFIG.playoffStartWeek) {
    phase = 'late';
    phaseDescription = 'Late regular season / playoff race';
  } else if (currentWeek < NFL_SEASON_CONFIG.championshipWeek) {
    phase = 'playoffs';
    phaseDescription = 'Playoff season';
  } else {
    phase = 'championship';
    phaseDescription = 'Championship week';
  }

  return {
    currentWeek,
    completedWeeks,
    phase,
    phaseDescription,
    year: NFL_SEASON_CONFIG.year,
    isPlayoffs: currentWeek >= NFL_SEASON_CONFIG.playoffStartWeek,
    weeksRemaining: NFL_SEASON_CONFIG.regularSeasonWeeks - currentWeek,
    playoffWeeks: `${NFL_SEASON_CONFIG.playoffStartWeek}-${NFL_SEASON_CONFIG.championshipWeek}`
  };
};

/**
 * Generate dynamic NFL context string for AI prompts
 * @param {Date} currentDate - Current date (defaults to today)
 * @returns {string} Formatted context string
 */
export const generateNFLContext = (currentDate = new Date()) => {
  const weekInfo = getCurrentNFLWeek(currentDate);
  
  return `CURRENT NFL CONTEXT (${weekInfo.year} Season):
- Current Date: ${currentDate.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  })}
- Current Week: Week ${weekInfo.currentWeek} (about to start)
- Season Status: ${weekInfo.phaseDescription}, ${weekInfo.completedWeeks} weeks of data available
- Key Context: Use only ${weekInfo.year} NFL season data, rosters, injuries, and performance trends
- Focus on: Current week matchups, recent usage trends, ${weekInfo.year} injury reports, and ${weekInfo.phase} season trends
- Phase: ${weekInfo.phaseDescription}${weekInfo.isPlayoffs ? ' - Focus on championship implications' : ''}
- Playoff Schedule: Weeks ${weekInfo.playoffWeeks}
- Avoid: References to previous seasons unless comparing to current ${weekInfo.year} performance`;
};

/**
 * Get week-specific analysis context
 * @param {Date} currentDate - Current date (defaults to today)
 * @returns {Object} Analysis context
 */
export const getAnalysisContext = (currentDate = new Date()) => {
  const weekInfo = getCurrentNFLWeek(currentDate);
  
  return {
    ...weekInfo,
    dataAvailable: `${weekInfo.completedWeeks} weeks of ${weekInfo.year} performance data`,
    focusAreas: weekInfo.isPlayoffs 
      ? ['Championship matchups', 'Playoff schedules', 'Must-win scenarios']
      : ['Weekly matchups', 'Usage trends', 'Injury reports', 'Breakout players'],
    timeHorizon: weekInfo.isPlayoffs 
      ? 'Championship run (1-3 weeks)'
      : `Rest of season (${weekInfo.weeksRemaining} weeks remaining)`,
    strategy: weekInfo.phase === 'early' 
      ? 'Season-long value and trend identification'
      : weekInfo.phase === 'mid'
      ? 'Trade deadline moves and roster optimization'  
      : weekInfo.phase === 'late'
      ? 'Playoff positioning and must-win matchups'
      : 'Championship-or-bust decisions'
  };
};

/**
 * Generate start/sit specific context
 * @param {Date} currentDate - Current date (defaults to today)
 * @returns {string} Start/sit context string
 */
export const getStartSitContext = (currentDate = new Date()) => {
  const weekInfo = getCurrentNFLWeek(currentDate);
  const context = getAnalysisContext(currentDate);
  
  return `You are a fantasy football expert providing start/sit analysis for the ${weekInfo.year} NFL season.

${generateNFLContext(currentDate)}

For each player, provide:
1. Confidence score (1-10, where 10 = must start, 1 = must sit)
2. Start or Sit recommendation  
3. Brief reasoning focused on Week ${weekInfo.currentWeek} matchups, ${weekInfo.year} usage trends, and current injury status

Consider current NFL Week ${weekInfo.currentWeek} matchups, ${weekInfo.year} injury reports, weather forecasts, and player trends from weeks 1-${weekInfo.completedWeeks} only.

Analysis Strategy: ${context.strategy}`;
};

/**
 * Generate trade analysis specific context
 * @param {string} leagueType - League type (redraft/dynasty)
 * @param {Date} currentDate - Current date (defaults to today)
 * @returns {string} Trade analysis context string
 */
export const getTradeContext = (leagueType = 'redraft', currentDate = new Date()) => {
  const weekInfo = getCurrentNFLWeek(currentDate);
  const context = getAnalysisContext(currentDate);
  
  return `You are an expert fantasy football trade analyzer specializing in comprehensive player evaluation.

${generateNFLContext(currentDate)}

ANALYSIS FRAMEWORK - Prioritize in this order:

1. **PLAYER PERFORMANCE ANALYSIS** (Primary Focus - 60% of analysis):
   - Current ${weekInfo.year} statistics and efficiency metrics
   - Usage trends: snap counts, target/touch share, red zone opportunities
   - Performance trajectory: trending up/down/stable through weeks 1-${weekInfo.completedWeeks}
   - Advanced metrics: air yards, target quality, yards after contact, etc.

2. **TEAM SITUATION ANALYSIS** (25% of analysis):
   - Offensive line health and pass protection affecting skill players
   - Key teammate injuries creating opportunity or reducing efficiency
   - Coaching changes, scheme fits, and play-calling tendencies
   - Quarterback play quality and offensive system efficiency
   - Game script tendencies and team pace of play

3. **SCHEDULE & MATCHUP ANALYSIS** (10% of analysis):
   - Strength of remaining schedule for each player
   - Specific upcoming matchups and defensive vulnerabilities
   - Playoff schedule analysis (weeks ${weekInfo.playoffWeeks})
   - Weather factors for relevant games

4. **LEAGUE FORMAT CONSIDERATIONS** (5% of analysis):
   - ${leagueType} specific implications
   - Keeper/dynasty value if applicable
   - Scoring system considerations

IMPORTANT: Only mention roster construction/team needs if the traded players directly address those specific positions. Don't force roster fit analysis into every trade.

Analysis Strategy: ${context.strategy}
Time Horizon: ${context.timeHorizon}

Provide analysis in JSON format with detailed reasoning focused on the actual players involved:
{
  "grade": "A-",
  "yourSideValue": 85,
  "theirSideValue": 92,
  "recommendation": "Accept",
  "reasoning": "Detailed player-focused explanation...",
  "keyFactors": ["Player-specific factor 1", "Player-specific factor 2", "Player-specific factor 3"]
}`;
};

/**
 * Generate chat context for general AI responses
 * @param {Date} currentDate - Current date (defaults to today)  
 * @returns {string} Chat context string
 */
export const getChatContext = (currentDate = new Date()) => {
  const weekInfo = getCurrentNFLWeek(currentDate);
  const context = getAnalysisContext(currentDate);
  
  return `You are Cadence, an expert fantasy football AI analyst. You provide strategic, data-driven advice with a confident but friendly tone. Use fantasy football terminology naturally and give specific, actionable recommendations.

${generateNFLContext(currentDate)}

Current Focus Areas: ${context.focusAreas.join(', ')}
Recommended Strategy: ${context.strategy}`;
};

// Example usage and testing
export const testContextGeneration = () => {
  console.log('=== Current NFL Week Info ===');
  console.log(getCurrentNFLWeek());
  
  console.log('\n=== Generated NFL Context ===');
  console.log(generateNFLContext());
  
  console.log('\n=== Analysis Context ===');
  console.log(getAnalysisContext());
  
  // Test with different dates
  const week1Date = new Date('2025-09-04');
  const week10Date = new Date('2025-11-06');
  const playoffDate = new Date('2025-12-18');
  
  console.log('\n=== Week 1 Context ===');
  console.log(getCurrentNFLWeek(week1Date));
  
  console.log('\n=== Week 10 Context ===');
  console.log(getCurrentNFLWeek(week10Date));
  
  console.log('\n=== Playoff Context ===');
  console.log(getCurrentNFLWeek(playoffDate));
};

// Helper to update season config (use once per year)
export const updateSeasonConfig = (year, seasonStartDate) => {
  NFL_SEASON_CONFIG.year = year;
  NFL_SEASON_CONFIG.seasonStartDate = seasonStartDate;
  console.log(`Updated to ${year} season starting ${seasonStartDate}`);
};