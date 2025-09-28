// Sleeper Fantasy Football API Service
// Base URL for Sleeper API
const SLEEPER_BASE_URL = 'https://api.sleeper.app/v1';

// Cache for storing API responses to reduce API calls
const cache = {
  players: { data: null, timestamp: null },
  userLeagues: new Map(),
  leagueRosters: new Map(),
  leagueUsers: new Map(),
};

// Cache duration in milliseconds
const CACHE_DURATION = {
  PLAYERS: 24 * 60 * 60 * 1000, // 24 hours
  ROSTERS: 60 * 60 * 1000, // 1 hour
  USER_DATA: 30 * 60 * 1000, // 30 minutes
};

// Rate limiting helper
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 60; // 60ms between requests (1000 requests/minute max)

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const makeRequest = async (url) => {
  // Rate limiting
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;
  if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
    await delay(MIN_REQUEST_INTERVAL - timeSinceLastRequest);
  }
  lastRequestTime = Date.now();

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Sleeper API request failed:', error);
    throw error;
  }
};

// Check if cached data is still valid
const isCacheValid = (timestamp, duration) => {
  return timestamp && (Date.now() - timestamp < duration);
};

// Get user by username
export const getUserByUsername = async (username) => {
  if (!username || username.trim() === '') {
    throw new Error('Username is required');
  }

  const cacheKey = `user_${username.toLowerCase()}`;
  const cached = cache.userLeagues.get(cacheKey);
  
  if (cached && isCacheValid(cached.timestamp, CACHE_DURATION.USER_DATA)) {
    return cached.data.user;
  }

  try {
    const userData = await makeRequest(`${SLEEPER_BASE_URL}/user/${username}`);
    
    if (!userData) {
      throw new Error('User not found');
    }

    // Cache the user data
    cache.userLeagues.set(cacheKey, {
      data: { user: userData },
      timestamp: Date.now()
    });

    return userData;
  } catch (error) {
    if (error.message.includes('status: 404')) {
      throw new Error('Username not found. Please check spelling and try again.');
    }
    throw new Error('Failed to fetch user data. Please check your connection and try again.');
  }
};

// Get user's leagues for a specific sport and season
export const getUserLeagues = async (userId, sport = 'nfl', season = '2025') => {
  if (!userId) {
    throw new Error('User ID is required');
  }

  const cacheKey = `leagues_${userId}_${sport}_${season}`;
  const cached = cache.userLeagues.get(cacheKey);
  
  if (cached && isCacheValid(cached.timestamp, CACHE_DURATION.USER_DATA)) {
    return cached.data;
  }

  try {
    const leagues = await makeRequest(`${SLEEPER_BASE_URL}/user/${userId}/leagues/${sport}/${season}`);
    
    if (!leagues || leagues.length === 0) {
      return [];
    }

    // Cache the leagues data
    cache.userLeagues.set(cacheKey, {
      data: leagues,
      timestamp: Date.now()
    });

    return leagues;
  } catch (error) {
    throw new Error('Failed to fetch user leagues. Please try again.');
  }
};

// Get all rosters for a league
export const getLeagueRosters = async (leagueId) => {
  if (!leagueId) {
    throw new Error('League ID is required');
  }

  const cached = cache.leagueRosters.get(leagueId);
  
  if (cached && isCacheValid(cached.timestamp, CACHE_DURATION.ROSTERS)) {
    return cached.data;
  }

  try {
    const rosters = await makeRequest(`${SLEEPER_BASE_URL}/league/${leagueId}/rosters`);
    
    if (!rosters) {
      throw new Error('Failed to fetch league rosters');
    }

    // Cache the rosters data
    cache.leagueRosters.set(leagueId, {
      data: rosters,
      timestamp: Date.now()
    });

    return rosters;
  } catch (error) {
    throw new Error('Failed to fetch league rosters. Please try again.');
  }
};

// Get all users in a league
export const getLeagueUsers = async (leagueId) => {
  if (!leagueId) {
    throw new Error('League ID is required');
  }

  const cached = cache.leagueUsers.get(leagueId);
  
  if (cached && isCacheValid(cached.timestamp, CACHE_DURATION.USER_DATA)) {
    return cached.data;
  }

  try {
    const users = await makeRequest(`${SLEEPER_BASE_URL}/league/${leagueId}/users`);
    
    if (!users) {
      throw new Error('Failed to fetch league users');
    }

    // Cache the users data
    cache.leagueUsers.set(leagueId, {
      data: users,
      timestamp: Date.now()
    });

    return users;
  } catch (error) {
    throw new Error('Failed to fetch league users. Please try again.');
  }
};

// Get all NFL players (cached for 24 hours due to large dataset)
export const getAllPlayers = async () => {
  if (cache.players.data && isCacheValid(cache.players.timestamp, CACHE_DURATION.PLAYERS)) {
    return cache.players.data;
  }

  try {
    const players = await makeRequest(`${SLEEPER_BASE_URL}/players/nfl`);
    
    if (!players) {
      throw new Error('Failed to fetch players database');
    }

    // Cache the players data
    cache.players = {
      data: players,
      timestamp: Date.now()
    };

    return players;
  } catch (error) {
    throw new Error('Failed to fetch players database. Please try again.');
  }
};

// Get specific user's roster in a league
export const getUserRoster = async (leagueId, userId) => {
  if (!leagueId || !userId) {
    throw new Error('League ID and User ID are required');
  }

  try {
    const rosters = await getLeagueRosters(leagueId);
    const userRoster = rosters.find(roster => roster.owner_id === userId);
    
    if (!userRoster) {
      throw new Error('User roster not found in this league');
    }

    return userRoster;
  } catch (error) {
    throw error;
  }
};

// Calculate available players on waiver wire
export const getAvailablePlayers = async (leagueId) => {
  if (!leagueId) {
    throw new Error('League ID is required');
  }

  try {
    const [allPlayers, rosters] = await Promise.all([
      getAllPlayers(),
      getLeagueRosters(leagueId)
    ]);

    // Get all rostered player IDs
    const rosteredPlayerIds = new Set();
    rosters.forEach(roster => {
      if (roster.players) {
        roster.players.forEach(playerId => rosteredPlayerIds.add(playerId));
      }
    });

    // Filter out rostered players to get available players
    const availablePlayers = {};
    Object.keys(allPlayers).forEach(playerId => {
      if (!rosteredPlayerIds.has(playerId)) {
        const player = allPlayers[playerId];
        // Only include active NFL players
        if (player && player.active && player.fantasy_positions && player.fantasy_positions.length > 0) {
          availablePlayers[playerId] = player;
        }
      }
    });

    return availablePlayers;
  } catch (error) {
    throw new Error('Failed to calculate available players. Please try again.');
  }
};

// Get league settings and scoring
export const getLeagueSettings = async (leagueId) => {
  if (!leagueId) {
    throw new Error('League ID is required');
  }

  try {
    const league = await makeRequest(`${SLEEPER_BASE_URL}/league/${leagueId}`);
    
    if (!league) {
      throw new Error('Failed to fetch league settings');
    }

    return {
      name: league.name,
      scoring_settings: league.scoring_settings,
      roster_positions: league.roster_positions,
      settings: league.settings,
      season: league.season,
      status: league.status
    };
  } catch (error) {
    throw new Error('Failed to fetch league settings. Please try again.');
  }
};

// Helper function to get player details with roster context
export const getPlayerWithDetails = async (playerId, leagueId = null) => {
  try {
    const allPlayers = await getAllPlayers();
    const player = allPlayers[playerId];
    
    if (!player) {
      return null;
    }

    // Add roster context if league provided
    let rosterContext = null;
    if (leagueId) {
      try {
        const rosters = await getLeagueRosters(leagueId);
        const owningRoster = rosters.find(roster => 
          roster.players && roster.players.includes(playerId)
        );
        if (owningRoster) {
          rosterContext = {
            isRostered: true,
            ownerId: owningRoster.owner_id,
            isStarter: owningRoster.starters && owningRoster.starters.includes(playerId)
          };
        } else {
          rosterContext = { isRostered: false };
        }
      } catch (error) {
        // If roster context fails, just return player without context
        console.warn('Failed to get roster context for player:', error);
      }
    }

    return {
      ...player,
      rosterContext
    };
  } catch (error) {
    throw new Error('Failed to get player details. Please try again.');
  }
};

// Clear cache (useful for debugging or forced refresh)
export const clearCache = () => {
  cache.players = { data: null, timestamp: null };
  cache.userLeagues.clear();
  cache.leagueRosters.clear();
  cache.leagueUsers.clear();
};

// Get cache status (useful for debugging)
export const getCacheStatus = () => {
  return {
    players: {
      cached: !!cache.players.data,
      age: cache.players.timestamp ? Date.now() - cache.players.timestamp : null
    },
    userLeagues: cache.userLeagues.size,
    leagueRosters: cache.leagueRosters.size,
    leagueUsers: cache.leagueUsers.size
  };
};