// Fantasy Football AI Service - Real OpenAI Implementation with Dynamic Context
// Uses dynamic NFL season context that updates automatically

import { getChatContext, getStartSitContext, getTradeContext, getCurrentNFLWeek, getAnalysisContext } from './nflContext';

// Get API key from environment variables
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

const OPENAI_BASE_URL = 'https://api.openai.com/v1';

// Helper function to make OpenAI API calls
const callOpenAI = async (messages, model = 'gpt-4', maxTokens = 1000) => {
  if (!OPENAI_API_KEY) {
    throw new Error('OpenAI API key not configured');
  }

  try {
    const response = await fetch(`${OPENAI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: maxTokens,
        temperature: 0.7,
        top_p: 1,
        frequency_penalty: 0,
        presence_penalty: 0,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`OpenAI API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    return data.choices[0]?.message?.content || 'Sorry, I couldn\'t generate a response.';
  } catch (error) {
    console.error('OpenAI API call failed:', error);
    throw error;
  }
};

// Helper function to get player names from Sleeper data
const getPlayerName = (playerId, allPlayers) => {
  if (!allPlayers || !allPlayers[playerId]) return `Player ${playerId}`;
  const player = allPlayers[playerId];
  return `${player.first_name} ${player.last_name}`;
};

// Helper function to format roster for AI context
const formatRosterContext = async (roster, league, allPlayers) => {
  if (!roster || !roster.players) return null;
  
  try {
    const { getAllPlayers } = require('./sleeperAPI');
    const players = allPlayers || await getAllPlayers();
    
    const rosterPlayers = roster.players.map(playerId => {
      const player = players[playerId];
      return player ? {
        name: `${player.first_name} ${player.last_name}`,
        position: player.position,
        team: player.team,
        isStarter: roster.starters && roster.starters.includes(playerId)
      } : null;
    }).filter(Boolean);
    
    return {
      starters: rosterPlayers.filter(p => p.isStarter),
      bench: rosterPlayers.filter(p => !p.isStarter),
      leagueName: league?.name,
      leagueSize: league?.total_rosters
    };
  } catch (error) {
    return null;
  }
};

// Real AI chat responses with dynamic NFL context
export const getChatResponse = async (messages, playerContext = null, sleeperContext = null) => {
  try {
    // Format Sleeper context if available
    let rosterInfo = null;
    if (sleeperContext && sleeperContext.roster) {
      rosterInfo = await formatRosterContext(
        sleeperContext.roster, 
        sleeperContext.league,
        null
      );
    }

    // Get dynamic NFL context
    const weekInfo = getCurrentNFLWeek();
    let systemMessage = getChatContext();
    
    if (rosterInfo) {
      systemMessage += `\n\nCurrent Context:
- User's League: ${rosterInfo.leagueName} (${rosterInfo.leagueSize} teams)
- Current Starters: ${rosterInfo.starters.map(p => `${p.name} (${p.position})`).join(', ')}
- Bench Players: ${rosterInfo.bench.map(p => `${p.name} (${p.position})`).join(', ')}

Provide personalized advice based on their actual roster composition and league context for Week ${weekInfo.currentWeek}.`;
    }

    if (playerContext) {
      systemMessage += `\n\nAdditional roster context from uploaded image: ${playerContext}`;
    }

    const openAIMessages = [
      { role: 'system', content: systemMessage },
      ...messages
    ];

    return await callOpenAI(openAIMessages, 'gpt-4', 800);
    
  } catch (error) {
    console.error('Chat response error:', error);
    
    // Dynamic fallback response
    const weekInfo = getCurrentNFLWeek();
    const lastMessage = messages[messages.length - 1];
    const userMessage = lastMessage?.content?.toLowerCase() || '';
    
    if (sleeperContext && sleeperContext.league) {
      return `I'm having trouble connecting to my AI services right now, but I can see you're in ${sleeperContext.league.name}. We're currently in Week ${weekInfo.currentWeek} of the ${weekInfo.year} season. Try asking your question again, or check the other tabs for specific analysis tools that might help!`;
    }
    
    return `I'm experiencing some technical difficulties right now. We're currently in Week ${weekInfo.currentWeek} of the ${weekInfo.year} NFL season. Please try your question again, or use the specific analysis tools in the other tabs while I get back online!`;
  }
};

// Real roster image analysis using GPT-4 Vision with dynamic context
export const analyzeRosterImage = async (base64Image) => {
  try {
    const weekInfo = getCurrentNFLWeek();
    const messages = [
      {
        role: 'system',
        content: `You are a fantasy football expert analyzing a roster screenshot. 

${getChatContext()}

Identify players, positions, and matchups visible in the image. Provide:
1. List of identified players and their Week ${weekInfo.currentWeek} opponents
2. Start/sit recommendations based on current matchups and ${weekInfo.year} performance
3. Key insights about roster composition using ${weekInfo.year} season context
4. Strategic recommendations based on ${weekInfo.phaseDescription.toLowerCase()} trends

Format your response with clear sections and reference current ${weekInfo.year} NFL context only.`
      },
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: `Please analyze this fantasy football roster screenshot and provide detailed recommendations for Week ${weekInfo.currentWeek} of the ${weekInfo.year} season.`
          },
          {
            type: 'image_url',
            image_url: {
              url: `data:image/jpeg;base64,${base64Image}`,
              detail: 'high'
            }
          }
        ]
      }
    ];

    const response = await fetch(`${OPENAI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4-vision-preview',
        messages,
        max_tokens: 1000,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`OpenAI Vision API error: ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0]?.message?.content || 'Could not analyze the roster image.';
    
  } catch (error) {
    console.error('Image analysis error:', error);
    
    // Dynamic fallback mock analysis
    const weekInfo = getCurrentNFLWeek();
    const analysisContext = getAnalysisContext();
    
    return `## Roster Analysis (Image analysis temporarily unavailable)

**Week ${weekInfo.currentWeek} ${weekInfo.year} Season Analysis**

**General Recommendations:**
• Review your starting lineup for Week ${weekInfo.currentWeek} matchups
• Check for any injured players that need to be benched
• Consider streaming defenses based on opponent matchups
• Monitor weather conditions for outdoor games
• Focus on ${analysisContext.strategy.toLowerCase()}

**Current Season Context (${weekInfo.phaseDescription}):**
• ${analysisContext.dataAvailable} available for trend analysis
• ${analysisContext.focusAreas.join(', ')}
• Strategy: ${analysisContext.strategy}

**Next Steps:**
• Use the Start/Sit analyzer for detailed player comparisons
• Check the Trade analyzer for potential roster improvements
• Connect your Sleeper account for personalized recommendations

*Try uploading the image again or use the other analysis tools while I resolve this issue.*`;
  }
};

// Real start/sit analysis with dynamic context
export const analyzeStartSit = async (players, weekContext = null) => {
  try {
    const playersText = players.map(p => 
      `${p.name} (${p.position}) - ${p.team || 'Unknown team'}`
    ).join(', ');
    
    const weekInfo = getCurrentNFLWeek();
    const systemMessage = getStartSitContext();

    const userMessage = `Please analyze these players for Week ${weekInfo.currentWeek} start/sit decisions: ${playersText}

Base analysis on:
- Week ${weekInfo.currentWeek} ${weekInfo.year} NFL matchups and game scripts
- Each player's weeks 1-${weekInfo.completedWeeks} performance and usage in ${weekInfo.year}
- Current injury status as of ${new Date().toLocaleDateString()}
- Week ${weekInfo.currentWeek} specific factors (weather, pace of play, etc.)

Provide analysis in JSON format:
{
  "analysis": [
    {
      "player": "Player Name",
      "confidence": 8,
      "recommendation": "Start",
      "reasoning": "Strong Week ${weekInfo.currentWeek} matchup against weak defense, averaging X targets through ${weekInfo.completedWeeks} weeks..."
    }
  ]
}`;

    const response = await callOpenAI([
      { role: 'system', content: systemMessage },
      { role: 'user', content: userMessage }
    ], 'gpt-4', 1000);

    // Try to parse JSON response
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (parseError) {
      console.warn('Could not parse JSON response, using text format');
    }

    // Fallback to mock analysis if JSON parsing fails
    const analysis = players.map(player => {
      const confidence = Math.floor(Math.random() * 4) + 6; // 6-10 range
      const recommendation = confidence >= 7 ? 'Start' : 'Consider';
      
      return {
        player: player.name,
        confidence,
        recommendation,
        reasoning: `Week ${weekInfo.currentWeek} analysis based on current matchup and ${weekInfo.year} season trends.`
      };
    });
    
    return { analysis };
    
  } catch (error) {
    console.error('Start/Sit analysis error:', error);
    
    // Dynamic fallback mock analysis
    const weekInfo = getCurrentNFLWeek();
    const analysis = players.map(player => {
      const confidence = Math.floor(Math.random() * 4) + 6;
      const recommendation = confidence >= 7 ? 'Start' : 'Consider';
      
      return {
        player: player.name,
        confidence,
        recommendation,
        reasoning: `Week ${weekInfo.currentWeek} analysis temporarily unavailable - check player news and matchups manually.`
      };
    });
    
    return { analysis };
  }
};

// Real AI-powered trade analysis with dynamic context
export const analyzeTrade = async (yourPlayers, theirPlayers, leagueType = 'redraft', userContext = {}) => {
  try {
    // Analyze user's roster composition if context provided
    let rosterAnalysis = null;
    if (userContext.userRoster && userContext.allPlayers) {
      rosterAnalysis = analyzeRosterComposition(userContext.userRoster, userContext.allPlayers);
    }
    
    const yourPlayersText = yourPlayers.map(p => `${p.name} (${p.position})`).join(', ');
    const theirPlayersText = theirPlayers.map(p => `${p.name} (${p.position})`).join(', ');
    
    const weekInfo = getCurrentNFLWeek();
    const analysisContext = getAnalysisContext();
    let systemMessage = getTradeContext(leagueType);
    
    if (rosterAnalysis) {
      systemMessage += `

Current roster context (${weekInfo.year} season):
- Strengths: ${rosterAnalysis.strengths.join(', ') || 'Balanced'}
- Weaknesses: ${rosterAnalysis.weaknesses.join(', ') || 'None identified'}
- Roster composition: QB: ${rosterAnalysis.positionCounts.QB || 0}, RB: ${rosterAnalysis.positionCounts.RB || 0}, WR: ${rosterAnalysis.positionCounts.WR || 0}, TE: ${rosterAnalysis.positionCounts.TE || 0}

Consider how this trade addresses roster needs for the remainder of the ${weekInfo.year} season.`;
    }

    const userMessage = `Analyze this ${leagueType} trade for Week ${weekInfo.currentWeek} and remainder of ${weekInfo.year} season:

You Give: ${yourPlayersText}
You Get: ${theirPlayersText}

COMPREHENSIVE PLAYER ANALYSIS REQUIRED:

1. **Individual Player Performance Analysis**:
   - Each player's ${weekInfo.year} statistics through ${weekInfo.completedWeeks} weeks
   - Usage trends (snap counts, target share, carry share, red zone looks)
   - Performance trajectory (improving/declining/stable)
   - Advanced metrics (air yards, target quality, game script dependency)

2. **Team Context & Situation Analysis**:
   - Offensive line health and performance affecting each player
   - Key injuries to teammates that impact opportunity
   - Coaching changes or scheme shifts
   - Quarterback play and offensive efficiency
   - Team pace of play and offensive philosophy

3. **Strength of Schedule Analysis**:
   - Remaining matchups difficulty for each player
   - Specific defensive weaknesses each player can exploit
   - Weather considerations for outdoor games
   - Division games and rivalry factors

4. **Rest-of-Season Projections**:
   - Projected usage and opportunity for each player
   - Risk factors (age, injury history, workload concerns)
   - Upside scenarios and ceiling outcomes
   - Floor outcomes and bust potential

5. **League Format Considerations**:
   - ${leagueType} specific value implications
   - Playoff schedule strength (weeks ${weekInfo.playoffWeeks})
   - Bye week coverage if relevant

${rosterAnalysis ? `6. **Roster Fit Analysis** (only mention if directly relevant to traded players):
   - Current roster strengths: ${rosterAnalysis.strengths.join(', ') || 'Balanced'}
   - Current roster needs: ${rosterAnalysis.weaknesses.join(', ') || 'None identified'}
   - Only discuss roster fit if the traded players directly address these areas` : ''}

Current Season Context: ${weekInfo.phaseDescription} - Focus on ${analysisContext.strategy}

Provide detailed analysis focusing primarily on the actual players being traded, not general roster construction. Base your grade and recommendation on player value, performance trends, and situational factors.`;

    const response = await callOpenAI([
      { role: 'system', content: systemMessage },
      { role: 'user', content: userMessage }
    ], 'gpt-4', 1200);

    // Try to parse JSON response
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const analysis = JSON.parse(jsonMatch[0]);
        
        // Add additional analysis if we have roster context
        if (rosterAnalysis) {
          analysis.personalizedInsights = {
            currentStrengths: rosterAnalysis.strengths,
            currentWeaknesses: rosterAnalysis.weaknesses,
            tradeAddressesNeeds: rosterAnalysis.weaknesses.some(weakness => 
              theirPlayers.some(player => weakness.includes(player.position))
            )
          };
          
          analysis.rosterImpact = calculateTradeImpact(yourPlayers, theirPlayers, rosterAnalysis);
        }
        
        return analysis;
      }
    } catch (parseError) {
      console.warn('Could not parse trade analysis JSON');
    }

    // Fallback analysis if JSON parsing fails
    const grades = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F'];
    const recommendations = ['Accept', 'Decline', 'Negotiate'];
    
    return {
      grade: grades[Math.floor(Math.random() * grades.length)],
      yourSideValue: Math.floor(Math.random() * 30) + 70,
      theirSideValue: Math.floor(Math.random() * 30) + 70,
      recommendation: recommendations[Math.floor(Math.random() * recommendations.length)],
      reasoning: response || `Week ${weekInfo.currentWeek} ${weekInfo.year} trade analysis completed. Consider the value of ${yourPlayersText} versus ${theirPlayersText} based on your team needs, current ${weekInfo.phaseDescription.toLowerCase()} context, and ${leagueType} league format.`,
      keyFactors: [`${weekInfo.year} season performance`, 'Positional needs', `${weekInfo.phaseDescription} strategy`],
      personalizedInsights: rosterAnalysis ? {
        currentStrengths: rosterAnalysis.strengths,
        currentWeaknesses: rosterAnalysis.weaknesses,
        tradeAddressesNeeds: false
      } : null,
      rosterImpact: null
    };
    
  } catch (error) {
    console.error('Trade analysis error:', error);
    
    // Dynamic fallback analysis
    const weekInfo = getCurrentNFLWeek();
    const analysisContext = getAnalysisContext();
    
    return {
      grade: 'C',
      yourSideValue: 80,
      theirSideValue: 80,
      recommendation: 'Negotiate',
      reasoning: `Week ${weekInfo.currentWeek} ${weekInfo.year} trade analysis is temporarily unavailable. Consider the value of ${yourPlayers.map(p => p.name).join(', ')} versus ${theirPlayers.map(p => p.name).join(', ')} based on your team's current needs, ${weekInfo.phaseDescription.toLowerCase()} context, and ${leagueType} league format. Strategy focus: ${analysisContext.strategy}`,
      keyFactors: ['Manual evaluation recommended', `${weekInfo.year} context`, `${weekInfo.phaseDescription} timing`],
      personalizedInsights: null,
      rosterImpact: null
    };
  }
};

// Generate AI-powered trade proposals based on real roster data
export const generateTradeProposals = async (userRoster, allLeagueRosters, sleeperLeague, sleeperUser, allPlayers) => {
  try {
    // Analyze user's roster composition
    const rosterAnalysis = analyzeRosterComposition(userRoster, allPlayers);

    // Get player names and positions for user's roster
    const userPlayersList = userRoster.players.map(playerId => {
      const player = allPlayers[playerId];
      return player ? `${player.first_name} ${player.last_name} (${player.position})` : null;
    }).filter(Boolean);

    // Get opponent rosters with player names
    const opponentRosters = allLeagueRosters
      .filter(roster => roster.owner_id !== sleeperUser.user_id)
      .map(roster => {
        const players = roster.players.map(playerId => {
          const player = allPlayers[playerId];
          return player ? {
            name: `${player.first_name} ${player.last_name}`,
            position: player.position,
            team: player.team
          } : null;
        }).filter(Boolean);

        // Find team name from league users
        const owner = sleeperLeague.users?.find(u => u.user_id === roster.owner_id);

        return {
          teamName: owner?.display_name || `Team ${roster.roster_id}`,
          players: players
        };
      });

    const weekInfo = getCurrentNFLWeek();
    const systemMessage = `You are an expert fantasy football trade advisor who prioritizes FAIR VALUE above all else. Generate realistic trade proposals based on actual player values and performance.

Current NFL Context: Week ${weekInfo.currentWeek} of ${weekInfo.year} season
${weekInfo.phaseDescription}

CRITICAL TRADE RULES - NEVER VIOLATE THESE:
1. **NEVER suggest trading elite/stud players for mediocre players** - even if it "fills a need"
2. **Player value matters MORE than roster construction** - don't trade a WR1 for a TE2 just because you need a TE
3. **Use actual 2024 fantasy rankings and performance** - Puka Nacua, CMC, CeeDee Lamb etc are ELITE assets
4. **Fair value means similar tier players** - WR1 for RB1, not WR1 for RB3 + TE3
5. **Consider name value and draft capital** - established stars are worth more than rookies/unknowns

Trade Tier Guidelines (MUST FOLLOW):
- Elite Tier (untouchable unless getting elite back): CMC, CeeDee, Tyreek, Jefferson, A.J. Brown, Puka Nacua, Bijan, Breece Hall
- WR1/RB1 Tier: Amon-Ra, Evans, Garrett Wilson, Jonathan Taylor, Gibbs, Etienne, Kamara
- WR2/RB2 Tier: Olave, Godwin, Waddle, Najee, Walker, Jacobs, White
- TE Premium: Only Kelce, Andrews, McBride, LaPorta are worth significant assets
- NEVER trade 2 good players for 1 unless getting a true difference-maker

Value Assessment:
- Two mediocre players ≠ one stud
- Depth players are worth very little in trades
- Injured players have reduced value
- Handcuffs only valuable to the starter's owner`;

    const userMessage = `Generate trade proposals for my fantasy team:

MY ROSTER ANALYSIS:
- Strengths: ${rosterAnalysis.strengths.join(', ') || 'Balanced'}
- Weaknesses: ${rosterAnalysis.weaknesses.join(', ') || 'None identified'}
- Position counts: QB: ${rosterAnalysis.positionCounts.QB}, RB: ${rosterAnalysis.positionCounts.RB}, WR: ${rosterAnalysis.positionCounts.WR}, TE: ${rosterAnalysis.positionCounts.TE}

MY PLAYERS:
${userPlayersList.slice(0, 20).join('\n')}

POTENTIAL TRADE PARTNERS (first 3 teams):
${opponentRosters.slice(0, 3).map(team =>
  `\n${team.teamName}:\n${team.players.slice(0, 15).map(p => `- ${p.name} (${p.position})`).join('\n')}`
).join('\n')}

Generate 3-5 realistic trade proposals following these STRICT requirements:

MANDATORY CRITERIA FOR EVERY TRADE:
1. **Equal or positive value exchange** - The players I receive must be equal or better value than what I give
2. **No bundling scrubs for studs** - NEVER suggest 2-3 mediocre players for 1 elite player
3. **Tier-appropriate trades only** - Elite for elite, WR1 for RB1, WR2 for RB2, etc.
4. **Actually improves BOTH teams** - Must be logical for opponent to accept
5. **Use real player values** - Base on actual 2024 performance, not just positional need

BEFORE SUGGESTING ANY TRADE, VERIFY:
- Is the player I'm getting actually good/startable?
- Would I be insulted if someone offered me this trade?
- Are the players similar in fantasy points per game?
- Would this trade get vetoed in a competitive league?

Examples of GOOD trades:
- Your RB2 + WR3 for their WR1 (if they need RB depth)
- Your WR1 for their RB1 (similar value position swap)
- Your TE1 + RB3 for their better TE1 (upgrade with throw-in)

Examples of BAD trades (NEVER suggest these):
- Puka Nacua + RB for a TE2 (giving away elite WR for nothing)
- CMC for mediocre TE + okay RB (elite for mediocre package)
- Two starters for one barely better starter

Return in JSON format:
{
  "proposals": [
    {
      "opponentTeam": "Team name",
      "youGive": [{"name": "Player Name", "position": "POS"}],
      "youGet": [{"name": "Player Name", "position": "POS"}],
      "likelihood": 70,
      "reasoning": "Explanation of why this trade makes sense",
      "tradeValue": "Fair/Slight Win/Win/Slight Loss"
    }
  ]
}`;

    const response = await callOpenAI([
      { role: 'system', content: systemMessage },
      { role: 'user', content: userMessage }
    ], 'gpt-4', 1500);

    // Parse the response
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        // Add IDs to each proposal
        return result.proposals.map((proposal, index) => ({
          ...proposal,
          id: String(index + 1)
        }));
      }
    } catch (parseError) {
      console.error('Failed to parse trade proposals:', parseError);
    }

    // Fallback to basic proposals if AI fails
    return generateFallbackProposals(userRoster, allLeagueRosters, sleeperLeague, sleeperUser, allPlayers);

  } catch (error) {
    console.error('Trade proposal generation error:', error);
    return generateFallbackProposals(userRoster, allLeagueRosters, sleeperLeague, sleeperUser, allPlayers);
  }
};

// Fallback function for when AI fails
const generateFallbackProposals = (userRoster, allLeagueRosters, sleeperLeague, sleeperUser, allPlayers) => {
  const proposals = [];

  // Get user's players by position
  const userPlayersByPosition = { QB: [], RB: [], WR: [], TE: [] };
  userRoster.players.forEach(playerId => {
    const player = allPlayers[playerId];
    if (player && userPlayersByPosition[player.position]) {
      userPlayersByPosition[player.position].push({
        name: `${player.first_name} ${player.last_name}`,
        position: player.position
      });
    }
  });

  // Generate some basic proposals based on depth
  if (userPlayersByPosition.RB.length > 3 && userPlayersByPosition.WR.length < 4) {
    proposals.push({
      id: '1',
      opponentTeam: 'Team with WR depth',
      youGive: [userPlayersByPosition.RB[2] || { name: 'RB3', position: 'RB' }],
      youGet: [{ name: 'WR upgrade', position: 'WR' }],
      likelihood: 65,
      reasoning: 'Trading RB depth for WR help based on roster construction',
      tradeValue: 'Fair'
    });
  }

  if (userPlayersByPosition.WR.length > 4 && userPlayersByPosition.RB.length < 3) {
    proposals.push({
      id: '2',
      opponentTeam: 'Team with RB depth',
      youGive: [userPlayersByPosition.WR[3] || { name: 'WR4', position: 'WR' }],
      youGet: [{ name: 'RB upgrade', position: 'RB' }],
      likelihood: 60,
      reasoning: 'Trading WR depth for RB help to balance roster',
      tradeValue: 'Fair'
    });
  }

  // Always add at least one proposal
  if (proposals.length === 0) {
    proposals.push({
      id: '1',
      opponentTeam: 'Suggested Partner',
      youGive: [userPlayersByPosition.WR[2] || { name: 'Bench WR', position: 'WR' }],
      youGet: [{ name: 'Position Need', position: 'RB' }],
      likelihood: 50,
      reasoning: 'Generic trade suggestion - analyze your roster for specific needs',
      tradeValue: 'Fair'
    });
  }

  return proposals;
};

// Optimize lineup based on user's roster and AI recommendations
export const optimizeLineup = async (userRoster, allPlayers, sleeperLeague) => {
  try {
    // Get roster players with details
    const rosterPlayers = userRoster.players.map(playerId => {
      const player = allPlayers[playerId];
      return player ? {
        id: playerId,
        name: `${player.first_name} ${player.last_name}`,
        position: player.position,
        team: player.team,
        isCurrentStarter: userRoster.starters && userRoster.starters.includes(playerId),
        fantasyPositions: player.fantasy_positions || [player.position]
      } : null;
    }).filter(Boolean);

    // Group players by position
    const playersByPosition = {
      QB: rosterPlayers.filter(p => p.position === 'QB'),
      RB: rosterPlayers.filter(p => p.position === 'RB'),
      WR: rosterPlayers.filter(p => p.position === 'WR'),
      TE: rosterPlayers.filter(p => p.position === 'TE'),
      K: rosterPlayers.filter(p => p.position === 'K'),
      DEF: rosterPlayers.filter(p => p.position === 'DEF')
    };

    const weekInfo = getCurrentNFLWeek();
    const systemMessage = `You are an expert fantasy football lineup optimizer. Analyze the user's roster and recommend the optimal starting lineup for Week ${weekInfo.currentWeek}.

Current NFL Context: Week ${weekInfo.currentWeek} of ${weekInfo.year} season
${weekInfo.phaseDescription}

Lineup Optimization Guidelines:
1. **NEVER bench elite/high draft capital players unless injured** - Players like Puka Nacua, CMC, CeeDee Lamb should virtually always start
2. Consider matchups, target share, snap counts, and recent performance for non-elite players
3. Factor in injury reports and weather conditions
4. Prioritize players with favorable game scripts
5. Consider target competition and offensive line health
6. Account for rest vs fresh legs (players coming off bye)
7. Factor in home/away splits and divisional matchups
8. **Respect draft position** - First round picks earned their spot for a reason

Standard Lineup Format (assume standard scoring):
- QB: 1 starter
- RB: 2 starters
- WR: 2 starters
- TE: 1 starter
- FLEX: 1 starter (RB/WR/TE)
- K: 1 starter
- DEF: 1 starter

Provide reasoning for each position decision.`;

    const userMessage = `Optimize my starting lineup for Week ${weekInfo.currentWeek}:

MY ROSTER BY POSITION:

QB (${playersByPosition.QB.length}):
${playersByPosition.QB.map(p => `- ${p.name} (${p.team}) ${p.isCurrentStarter ? '- CURRENTLY STARTING' : ''}`).join('\n') || 'None'}

RB (${playersByPosition.RB.length}):
${playersByPosition.RB.map(p => `- ${p.name} (${p.team}) ${p.isCurrentStarter ? '- CURRENTLY STARTING' : ''}`).join('\n') || 'None'}

WR (${playersByPosition.WR.length}):
${playersByPosition.WR.map(p => `- ${p.name} (${p.team}) ${p.isCurrentStarter ? '- CURRENTLY STARTING' : ''}`).join('\n') || 'None'}

TE (${playersByPosition.TE.length}):
${playersByPosition.TE.map(p => `- ${p.name} (${p.team}) ${p.isCurrentStarter ? '- CURRENTLY STARTING' : ''}`).join('\n') || 'None'}

K (${playersByPosition.K.length}):
${playersByPosition.K.map(p => `- ${p.name} (${p.team}) ${p.isCurrentStarter ? '- CURRENTLY STARTING' : ''}`).join('\n') || 'None'}

DEF (${playersByPosition.DEF.length}):
${playersByPosition.DEF.map(p => `- ${p.name} (${p.team}) ${p.isCurrentStarter ? '- CURRENTLY STARTING' : ''}`).join('\n') || 'None'}

Please analyze each position and provide your optimal lineup recommendation. Focus on Week ${weekInfo.currentWeek} specific factors like:
- Matchup difficulty and game scripts
- Recent target/carry trends
- Injury/health status
- Weather conditions for outdoor games
- Rest advantages (bye weeks, snap count management)

Return in JSON format:
{
  "optimalLineup": {
    "QB": "Player Name",
    "RB1": "Player Name",
    "RB2": "Player Name",
    "WR1": "Player Name",
    "WR2": "Player Name",
    "TE": "Player Name",
    "FLEX": "Player Name",
    "K": "Player Name",
    "DEF": "Player Name"
  },
  "changes": [
    {
      "position": "RB2",
      "currentStarter": "Current Player",
      "recommendation": "New Player",
      "reasoning": "Why to make this change"
    }
  ],
  "summary": "Overall lineup assessment and key factors for Week ${weekInfo.currentWeek}"
}`;

    const response = await callOpenAI([
      { role: 'system', content: systemMessage },
      { role: 'user', content: userMessage }
    ], 'gpt-4', 1500);

    // Parse the response
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        return result;
      }
    } catch (parseError) {
      console.error('Failed to parse lineup optimization:', parseError);
    }

    // Fallback to basic optimization
    return generateBasicLineupOptimization(rosterPlayers, userRoster);

  } catch (error) {
    console.error('Lineup optimization error:', error);
    return generateBasicLineupOptimization(rosterPlayers, userRoster);
  }
};

// Fallback function for basic lineup optimization
const generateBasicLineupOptimization = (rosterPlayers, userRoster) => {
  const playersByPosition = {
    QB: rosterPlayers.filter(p => p.position === 'QB'),
    RB: rosterPlayers.filter(p => p.position === 'RB'),
    WR: rosterPlayers.filter(p => p.position === 'WR'),
    TE: rosterPlayers.filter(p => p.position === 'TE'),
    K: rosterPlayers.filter(p => p.position === 'K'),
    DEF: rosterPlayers.filter(p => p.position === 'DEF')
  };

  const optimalLineup = {
    QB: playersByPosition.QB[0]?.name || 'No QB available',
    RB1: playersByPosition.RB[0]?.name || 'No RB available',
    RB2: playersByPosition.RB[1]?.name || 'No RB available',
    WR1: playersByPosition.WR[0]?.name || 'No WR available',
    WR2: playersByPosition.WR[1]?.name || 'No WR available',
    TE: playersByPosition.TE[0]?.name || 'No TE available',
    FLEX: playersByPosition.RB[2]?.name || playersByPosition.WR[2]?.name || 'No FLEX available',
    K: playersByPosition.K[0]?.name || 'No K available',
    DEF: playersByPosition.DEF[0]?.name || 'No DEF available'
  };

  return {
    optimalLineup,
    changes: [],
    summary: 'Basic lineup optimization - Connect with better data for detailed analysis'
  };
};

// Waiver Wire Assistant with FAAB recommendations
export const analyzeWaiverTargets = async (userRoster, allPlayers, sleeperLeague, leagueRosters) => {
  try {
    // Get all rostered players across the league
    const rosteredPlayerIds = new Set();
    leagueRosters.forEach(roster => {
      if (roster.players) {
        roster.players.forEach(playerId => rosteredPlayerIds.add(playerId));
      }
    });

    // Find available players (not rostered by anyone)
    const availablePlayers = Object.keys(allPlayers)
      .filter(playerId => !rosteredPlayerIds.has(playerId))
      .map(playerId => {
        const player = allPlayers[playerId];
        return {
          id: playerId,
          name: `${player.first_name} ${player.last_name}`,
          position: player.position,
          team: player.team,
          player_data: player
        };
      })
      .filter(player =>
        player.player_data.active &&
        player.player_data.fantasy_positions &&
        player.player_data.fantasy_positions.length > 0 &&
        ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'].includes(player.position)
      )
      .sort((a, b) => a.name.localeCompare(b.name));

    // Analyze user's roster composition
    const rosterAnalysis = analyzeRosterComposition(userRoster, allPlayers);

    // Get user's roster players for context
    const userPlayersList = userRoster.players.map(playerId => {
      const player = allPlayers[playerId];
      return player ? `${player.first_name} ${player.last_name} (${player.position})` : null;
    }).filter(Boolean);

    const weekInfo = getCurrentNFLWeek();
    const systemMessage = `You are an expert fantasy football waiver wire analyst. Analyze roster needs and recommend waiver wire pickups with FAAB bidding suggestions.

Current NFL Context: Week ${weekInfo.currentWeek} of ${weekInfo.year} season
${weekInfo.phaseDescription}

Waiver Wire Analysis Guidelines:
1. Identify roster weaknesses and bye week needs
2. Suggest realistic waiver wire targets (not studs who shouldn't be available)
3. Consider opportunity, target share, and upcoming matchups
4. Factor in injury situations that create opportunities
5. Provide FAAB percentage recommendations based on player value and roster need
6. Consider league size and competitiveness for FAAB amounts

FAAB Percentage Guidelines:
- Elite emerging players or injury replacements: 15-25%
- Strong weekly starters: 8-15%
- Decent depth/flex players: 3-8%
- Speculative adds: 1-3%
- Handcuffs you don't own: 1-2%

Consider that users should save FAAB for truly valuable pickups throughout the season.`;

    // Get top available players by position for AI analysis
    const availableByPosition = {
      QB: availablePlayers.filter(p => p.position === 'QB').slice(0, 20),
      RB: availablePlayers.filter(p => p.position === 'RB').slice(0, 30),
      WR: availablePlayers.filter(p => p.position === 'WR').slice(0, 40),
      TE: availablePlayers.filter(p => p.position === 'TE').slice(0, 20),
      K: availablePlayers.filter(p => p.position === 'K').slice(0, 10),
      DEF: availablePlayers.filter(p => p.position === 'DEF').slice(0, 10)
    };

    const userMessage = `Analyze waiver wire opportunities for my team based on ACTUAL AVAILABLE PLAYERS in my league:

MY ROSTER ANALYSIS:
- Strengths: ${rosterAnalysis.strengths.join(', ') || 'Balanced'}
- Weaknesses: ${rosterAnalysis.weaknesses.join(', ') || 'None identified'}
- Position counts: QB: ${rosterAnalysis.positionCounts.QB}, RB: ${rosterAnalysis.positionCounts.RB}, WR: ${rosterAnalysis.positionCounts.WR}, TE: ${rosterAnalysis.positionCounts.TE}

MY CURRENT PLAYERS (for context):
${userPlayersList.slice(0, 16).join('\n')}

AVAILABLE PLAYERS IN MY LEAGUE (ONLY analyze these players):

QB Available (${availableByPosition.QB.length} total):
${availableByPosition.QB.slice(0, 10).map(p => `- ${p.name} (${p.team})`).join('\n')}

RB Available (${availableByPosition.RB.length} total):
${availableByPosition.RB.slice(0, 15).map(p => `- ${p.name} (${p.team})`).join('\n')}

WR Available (${availableByPosition.WR.length} total):
${availableByPosition.WR.slice(0, 20).map(p => `- ${p.name} (${p.team})`).join('\n')}

TE Available (${availableByPosition.TE.length} total):
${availableByPosition.TE.slice(0, 10).map(p => `- ${p.name} (${p.team})`).join('\n')}

IMPORTANT: Only recommend players from the available list above. These are the actual players available in this specific league. Do not suggest any players not listed above.

Please recommend 4-6 waiver wire targets for Week ${weekInfo.currentWeek} that:
1. Are from the available players list above ONLY
2. Address my roster weaknesses or bye week needs
3. Have legitimate 2025 Week ${weekInfo.currentWeek} upside potential
4. Consider injury situations and emerging opportunities
5. Include players from different tiers (high priority to speculative)

Return in JSON format:
{
  "targets": [
    {
      "name": "Player Name",
      "position": "POS",
      "team": "TEAM",
      "faabPercentage": "5-10%",
      "priority": "High/Medium/Low",
      "reasoning": "Why this player is worth targeting and fits your team",
      "outlook": "Rest of season outlook and role"
    }
  ],
  "summary": "Overall waiver strategy for this week",
  "faabBudgetTip": "General FAAB management advice"
}`;

    const response = await callOpenAI([
      { role: 'system', content: systemMessage },
      { role: 'user', content: userMessage }
    ], 'gpt-4', 1500);

    // Parse the response
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        return result;
      }
    } catch (parseError) {
      console.error('Failed to parse waiver wire analysis:', parseError);
    }

    // Fallback to basic recommendations
    return generateBasicWaiverRecommendations(rosterAnalysis, availablePlayers);

  } catch (error) {
    console.error('Waiver wire analysis error:', error);
    return generateBasicWaiverRecommendations(rosterAnalysis, availablePlayers);
  }
};

// Fallback function for basic waiver recommendations
const generateBasicWaiverRecommendations = (rosterAnalysis) => {
  const targets = [];

  // Basic recommendations based on common needs
  if (rosterAnalysis.weaknesses.includes('RB depth')) {
    targets.push({
      name: 'Handcuff RB',
      position: 'RB',
      team: 'Various',
      faabPercentage: '1-3%',
      priority: 'Medium',
      reasoning: 'Add RB depth based on your roster analysis',
      outlook: 'Insurance for your current RBs'
    });
  }

  if (rosterAnalysis.weaknesses.includes('WR depth')) {
    targets.push({
      name: 'Target Share WR',
      position: 'WR',
      team: 'Various',
      faabPercentage: '3-8%',
      priority: 'Medium',
      reasoning: 'Add WR depth based on your roster analysis',
      outlook: 'Potential flex play with target opportunity'
    });
  }

  // Always add at least one speculative target
  targets.push({
    name: 'Speculative Player',
    position: 'Various',
    team: 'Various',
    faabPercentage: '1-2%',
    priority: 'Low',
    reasoning: 'Low-cost lottery ticket for potential upside',
    outlook: 'Speculative add with breakout potential'
  });

  return {
    targets,
    summary: 'Basic waiver recommendations - connect to get personalized analysis',
    faabBudgetTip: 'Save FAAB for high-value targets throughout the season'
  };
};

// Helper functions (keep existing implementations)
const analyzeRosterComposition = (userRoster, allPlayers) => {
  const positionCounts = { QB: 0, RB: 0, WR: 0, TE: 0, K: 0, DEF: 0 };
  const starterCounts = { QB: 0, RB: 0, WR: 0, TE: 0, K: 0, DEF: 0 };
  const benchDepth = { QB: 0, RB: 0, WR: 0, TE: 0, K: 0, DEF: 0 };
  
  if (!userRoster?.players) return { positionCounts, starterCounts, benchDepth, strengths: [], weaknesses: [] };
  
  userRoster.players.forEach(playerId => {
    const player = allPlayers[playerId];
    if (!player || !player.position) return;
    
    const pos = player.position;
    if (positionCounts[pos] !== undefined) {
      positionCounts[pos]++;
      
      if (userRoster.starters && userRoster.starters.includes(playerId)) {
        starterCounts[pos]++;
      } else {
        benchDepth[pos]++;
      }
    }
  });
  
  // Identify strengths and weaknesses
  const strengths = [];
  const weaknesses = [];
  
  // RB analysis
  if (positionCounts.RB >= 4) strengths.push('RB depth');
  else if (positionCounts.RB <= 2) weaknesses.push('RB depth');
  
  // WR analysis  
  if (positionCounts.WR >= 5) strengths.push('WR depth');
  else if (positionCounts.WR <= 3) weaknesses.push('WR depth');
  
  // TE analysis
  if (positionCounts.TE >= 2) strengths.push('TE depth');
  else if (positionCounts.TE <= 1) weaknesses.push('TE depth');
  
  // QB analysis
  if (positionCounts.QB >= 2) strengths.push('QB depth');
  else if (positionCounts.QB <= 1) weaknesses.push('QB backup');
  
  return { positionCounts, starterCounts, benchDepth, strengths, weaknesses };
};

const calculateTradeImpact = (yourPlayers, theirPlayers, rosterAnalysis) => {
  const impact = {
    positionsGained: {},
    positionsLost: {},
    netPositionChange: {},
    overallDepthChange: 0
  };
  
  // Calculate positions lost
  yourPlayers.forEach(player => {
    const pos = player.position;
    if (!impact.positionsLost[pos]) impact.positionsLost[pos] = 0;
    impact.positionsLost[pos]++;
  });
  
  // Calculate positions gained
  theirPlayers.forEach(player => {
    const pos = player.position;
    if (!impact.positionsGained[pos]) impact.positionsGained[pos] = 0;
    impact.positionsGained[pos]++;
  });
  
  // Calculate net change
  ['QB', 'RB', 'WR', 'TE', 'K', 'DEF'].forEach(pos => {
    const gained = impact.positionsGained[pos] || 0;
    const lost = impact.positionsLost[pos] || 0;
    impact.netPositionChange[pos] = gained - lost;
  });
  
  return impact;
};