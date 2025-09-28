import React, { createContext, useContext, useReducer } from 'react';

// App state context for managing conversation history and app data
const AppContext = createContext();

const initialState = {
  // Chat state
  messages: [],
  isLoading: false,
  
  // Roster context from image uploads
  rosterContext: null,
  
  // Start/Sit analysis data
  startSitPlayers: [],
  startSitAnalysis: null,
  
  // Trade analysis data
  tradeYourPlayers: [],
  tradeTheirPlayers: [],
  tradeAnalysis: null,
  
  // Cadence Analyzer state
  analysis: null,
  isAnalyzing: false,
  
  // Sleeper integration state
  sleeperUser: null,
  sleeperLeague: null,
  userRoster: null,
  leagueRosters: null,
  availablePlayers: null,
  sleeperConnected: false,
  
  // UI state
  activeScreen: 'Chat',
  imageModalVisible: false,
};

const appReducer = (state, action) => {
  switch (action.type) {
    case 'ADD_MESSAGE':
      return {
        ...state,
        messages: [...state.messages, action.payload],
      };
    
    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload,
      };
    
    case 'SET_ROSTER_CONTEXT':
      return {
        ...state,
        rosterContext: action.payload,
      };
    
    case 'UPDATE_START_SIT_PLAYERS':
      return {
        ...state,
        startSitPlayers: action.payload,
      };
    
    case 'SET_START_SIT_ANALYSIS':
      return {
        ...state,
        startSitAnalysis: action.payload,
      };
    
    case 'UPDATE_TRADE_YOUR_PLAYERS':
      return {
        ...state,
        tradeYourPlayers: action.payload,
      };
    
    case 'UPDATE_TRADE_THEIR_PLAYERS':
      return {
        ...state,
        tradeTheirPlayers: action.payload,
      };
    
    case 'SET_TRADE_ANALYSIS':
      return {
        ...state,
        tradeAnalysis: action.payload,
      };
    
    case 'SET_ANALYSIS':
      return {
        ...state,
        analysis: action.payload,
      };
    
    case 'SET_IS_ANALYZING':
      return {
        ...state,
        isAnalyzing: action.payload,
      };
    
    case 'SET_ACTIVE_SCREEN':
      return {
        ...state,
        activeScreen: action.payload,
      };
    
    case 'SET_IMAGE_MODAL_VISIBLE':
      return {
        ...state,
        imageModalVisible: action.payload,
      };
    
    case 'SET_SLEEPER_USER':
      return {
        ...state,
        sleeperUser: action.payload,
        sleeperConnected: !!action.payload,
      };
    
    case 'SET_SLEEPER_LEAGUE':
      return {
        ...state,
        sleeperLeague: action.payload,
      };
    
    case 'SET_USER_ROSTER':
      return {
        ...state,
        userRoster: action.payload,
      };
    
    case 'SET_LEAGUE_ROSTERS':
      return {
        ...state,
        leagueRosters: action.payload,
      };
    
    case 'SET_AVAILABLE_PLAYERS':
      return {
        ...state,
        availablePlayers: action.payload,
      };
    
    case 'DISCONNECT_SLEEPER':
      return {
        ...state,
        sleeperUser: null,
        sleeperLeague: null,
        userRoster: null,
        leagueRosters: null,
        availablePlayers: null,
        sleeperConnected: false,
      };
    
    case 'CLEAR_MESSAGES':
      return {
        ...state,
        messages: [],
        rosterContext: null,
      };
    
    default:
      return state;
  }
};

export const AppProvider = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);
  
  // Action creators
  const addMessage = (message) => {
    dispatch({ type: 'ADD_MESSAGE', payload: message });
  };
  
  const setLoading = (loading) => {
    dispatch({ type: 'SET_LOADING', payload: loading });
  };
  
  const setRosterContext = (context) => {
    dispatch({ type: 'SET_ROSTER_CONTEXT', payload: context });
  };
  
  const updateStartSitPlayers = (players) => {
    dispatch({ type: 'UPDATE_START_SIT_PLAYERS', payload: players });
  };
  
  const setStartSitAnalysis = (analysis) => {
    dispatch({ type: 'SET_START_SIT_ANALYSIS', payload: analysis });
  };
  
  const updateTradeYourPlayers = (players) => {
    dispatch({ type: 'UPDATE_TRADE_YOUR_PLAYERS', payload: players });
  };
  
  const updateTradeTheirPlayers = (players) => {
    dispatch({ type: 'UPDATE_TRADE_THEIR_PLAYERS', payload: players });
  };
  
  const setTradeAnalysis = (analysis) => {
    dispatch({ type: 'SET_TRADE_ANALYSIS', payload: analysis });
  };
  
  const setAnalysis = (analysis) => {
    dispatch({ type: 'SET_ANALYSIS', payload: analysis });
  };
  
  const setIsAnalyzing = (analyzing) => {
    dispatch({ type: 'SET_IS_ANALYZING', payload: analyzing });
  };
  
  const setActiveScreen = (screen) => {
    dispatch({ type: 'SET_ACTIVE_SCREEN', payload: screen });
  };
  
  const setImageModalVisible = (visible) => {
    dispatch({ type: 'SET_IMAGE_MODAL_VISIBLE', payload: visible });
  };
  
  const clearMessages = () => {
    dispatch({ type: 'CLEAR_MESSAGES' });
  };
  
  const setSleeperUser = (user) => {
    dispatch({ type: 'SET_SLEEPER_USER', payload: user });
  };
  
  const setSleeperLeague = (league) => {
    dispatch({ type: 'SET_SLEEPER_LEAGUE', payload: league });
  };
  
  const setUserRoster = (roster) => {
    dispatch({ type: 'SET_USER_ROSTER', payload: roster });
  };
  
  const setLeagueRosters = (rosters) => {
    dispatch({ type: 'SET_LEAGUE_ROSTERS', payload: rosters });
  };
  
  const setAvailablePlayers = (players) => {
    dispatch({ type: 'SET_AVAILABLE_PLAYERS', payload: players });
  };
  
  const disconnectSleeper = () => {
    dispatch({ type: 'DISCONNECT_SLEEPER' });
  };
  
  const value = {
    ...state,
    addMessage,
    setLoading,
    setRosterContext,
    updateStartSitPlayers,
    setStartSitAnalysis,
    updateTradeYourPlayers,
    updateTradeTheirPlayers,
    setTradeAnalysis,
    setAnalysis,
    setIsAnalyzing,
    setActiveScreen,
    setImageModalVisible,
    clearMessages,
    setSleeperUser,
    setSleeperLeague,
    setUserRoster,
    setLeagueRosters,
    setAvailablePlayers,
    disconnectSleeper,
  };
  
  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};