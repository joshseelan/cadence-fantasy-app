import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';
import { theme } from '../theme';
import { useApp } from '../context/AppContext';
import { getChatResponse, analyzeRosterImage } from '../services/openai';

const ChatScreen = () => {
  const navigation = useNavigation();
  const {
    messages,
    isLoading,
    addMessage,
    setLoading,
    setRosterContext,
    rosterContext,
    sleeperConnected,
    sleeperUser,
    sleeperLeague,
    userRoster,
    leagueRosters,
    availablePlayers,
  } = useApp();
  
  const [inputText, setInputText] = useState('');
  const flatListRef = useRef(null);

  // Scroll to bottom when messages update
  useEffect(() => {
    if (messages.length > 0) {
      flatListRef.current?.scrollToEnd({ animated: true });
    }
  }, [messages]);

  // Send text message
  const sendMessage = async () => {
    // Require Sleeper connection before chatting
    if (!sleeperConnected || !sleeperLeague) {
      Alert.alert(
        'Connect Required', 
        'Please connect your Sleeper account first to get personalized fantasy advice.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Connect Now', onPress: () => navigation.navigate('Connect') }
        ]
      );
      return;
    }

    if (!inputText.trim() || isLoading) return;

    const userMessage = {
      id: Date.now().toString(),
      text: inputText.trim(),
      isUser: true,
      timestamp: new Date(),
    };

    addMessage(userMessage);
    setInputText('');
    setLoading(true);

    try {
      // Create Sleeper context for AI
      const sleeperContext = {
        user: sleeperUser,
        league: sleeperLeague,
        roster: userRoster,
        allRosters: leagueRosters,
      };

      const response = await getChatResponse(
        [...messages, userMessage].map(msg => ({
          role: msg.isUser ? 'user' : 'assistant',
          content: msg.text,
        })),
        rosterContext,
        sleeperContext
      );

      const aiMessage = {
        id: (Date.now() + 1).toString(),
        text: response,
        isUser: false,
        timestamp: new Date(),
      };

      addMessage(aiMessage);
    } catch (error) {
      Alert.alert('Error', 'Failed to get AI response. Please try again.');
      console.error('Chat error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Upload and analyze roster image
  const uploadRosterImage = async () => {
    // Require Sleeper connection before image upload
    if (!sleeperConnected || !sleeperLeague) {
      Alert.alert(
        'Connect Required', 
        'Please connect your Sleeper account first to get personalized roster analysis.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Connect Now', onPress: () => navigation.navigate('Connect') }
        ]
      );
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled) {
        setLoading(true);

        const userMessage = {
          id: Date.now().toString(),
          text: '📸 Roster screenshot uploaded',
          isUser: true,
          timestamp: new Date(),
          hasImage: true,
        };

        addMessage(userMessage);

        try {
          const analysis = await analyzeRosterImage(result.assets[0].base64);
          setRosterContext(analysis);

          const aiMessage = {
            id: (Date.now() + 1).toString(),
            text: analysis,
            isUser: false,
            timestamp: new Date(),
          };

          addMessage(aiMessage);
        } catch (error) {
          Alert.alert('Error', 'Failed to analyze roster image. Please try again.');
          console.error('Image analysis error:', error);
        } finally {
          setLoading(false);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to access camera roll.');
      console.error('Image picker error:', error);
    }
  };

  const handleConnectSleeper = () => {
    navigation.navigate('Connect');
  };

  const renderMessage = ({ item }) => (
    <View style={[styles.messageContainer, item.isUser && styles.userMessageContainer]}>
      {item.isUser ? (
        <LinearGradient
          colors={['#8B5CF6', '#6D28D9']}
          style={styles.userBubble}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={styles.userMessageText}>{item.text}</Text>
        </LinearGradient>
      ) : (
        <View style={styles.aiBubble}>
          <Text style={styles.aiMessageText}>{item.text}</Text>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#000000', '#1A1A1A']}
        style={styles.background}
      >
        <KeyboardAvoidingView
          style={styles.keyboardView}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {messages.length === 0 ? (
            <View style={styles.welcomeContainer}>
              <Image
                source={require('../../assets/cadencepng.png')}
                style={styles.welcomeLogo}
                resizeMode="contain"
              />
              <Text style={styles.welcomeTitle}>Welcome to Cadence</Text>
              <Text style={styles.welcomeSubtitle}>Your AI Fantasy Football Analyst</Text>
              
              {sleeperConnected && sleeperLeague ? (
                <View style={styles.connectionStatus}>
                  <Text style={styles.connectedText}>✅ Connected to {sleeperLeague.name}</Text>
                  <Text style={styles.connectedSubtext}>Start chatting to get personalized advice based on your actual roster and league data</Text>
                </View>
              ) : (
                <View style={styles.connectionStatus}>
                  <Text style={styles.disconnectedText}>🔗 Connect your Sleeper account</Text>
                  <Text style={styles.disconnectedSubtext}>For personalized fantasy advice using your real team</Text>
                  
                  <TouchableOpacity 
                    style={styles.connectButton}
                    onPress={handleConnectSleeper}
                  >
                    <LinearGradient
                      colors={[theme.colors.purple, theme.colors.purple + 'CC']}
                      style={styles.connectButtonGradient}
                    >
                      <Text style={styles.connectButtonText}>Connect Sleeper Account</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ) : (
            <FlatList
              ref={flatListRef}
              data={messages}
              renderItem={renderMessage}
              keyExtractor={(item) => item.id}
              style={styles.messagesList}
              showsVerticalScrollIndicator={false}
            />
          )}

          {sleeperConnected && sleeperLeague ? (
            <View style={styles.inputContainer}>
              <TouchableOpacity
                style={styles.imageButton}
                onPress={uploadRosterImage}
                disabled={isLoading}
              >
                <Text style={styles.imageButtonText}>📸</Text>
              </TouchableOpacity>
              
              <TextInput
                style={styles.textInput}
                value={inputText}
                onChangeText={setInputText}
                placeholder="Ask about your fantasy team..."
                placeholderTextColor={theme.colors.gray500}
                multiline
                maxLength={500}
                editable={!isLoading}
              />
              
              <TouchableOpacity
                style={[styles.sendButton, (!inputText.trim() || isLoading) && styles.sendButtonDisabled]}
                onPress={sendMessage}
                disabled={!inputText.trim() || isLoading}
              >
                <Text style={styles.sendButtonText}>
                  {isLoading ? '⏳' : '➤'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.connectRequiredContainer}>
              <Text style={styles.connectRequiredText}>
                🔒 Connect your Sleeper account to unlock all features
              </Text>
            </View>
          )}
        </KeyboardAvoidingView>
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
  keyboardView: {
    flex: 1,
  },
  welcomeContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  welcomeLogo: {
    width: 120,
    height: 120,
    marginBottom: 32,
  },
  welcomeTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: theme.colors.white,
    marginBottom: 8,
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: theme.colors.gray400,
    marginBottom: 20,
  },
  connectionStatus: {
    backgroundColor: theme.colors.gray800,
    padding: 16,
    borderRadius: 12,
    marginBottom: 30,
    alignItems: 'center',
  },
  connectedText: {
    color: theme.colors.purple,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  connectedSubtext: {
    color: theme.colors.gray300,
    fontSize: 14,
    textAlign: 'center',
  },
  disconnectedText: {
    color: theme.colors.gray400,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  disconnectedSubtext: {
    color: theme.colors.gray400,
    fontSize: 14,
    textAlign: 'center',
  },
  connectButton: {
    marginTop: 20,
    borderRadius: 12,
    overflow: 'hidden',
  },
  connectButtonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  connectButtonText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  messagesList: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  messageContainer: {
    marginBottom: 16,
    alignItems: 'flex-start',
  },
  userMessageContainer: {
    alignItems: 'flex-end',
  },
  userBubble: {
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 16,
    maxWidth: '80%',
  },
  userMessageText: {
    color: theme.colors.white,
    fontSize: 16,
  },
  aiBubble: {
    backgroundColor: theme.colors.gray800,
    borderColor: theme.colors.purple,
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 16,
    maxWidth: '80%',
  },
  aiMessageText: {
    color: theme.colors.white,
    fontSize: 16,
    lineHeight: 22,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 16,
    backgroundColor: theme.colors.gray900,
    borderTopColor: theme.colors.gray700,
    borderTopWidth: 1,
  },
  imageButton: {
    backgroundColor: theme.colors.purple,
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  imageButtonText: {
    fontSize: 20,
  },
  textInput: {
    flex: 1,
    backgroundColor: theme.colors.gray800,
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 16,
    color: theme.colors.white,
    fontSize: 16,
    maxHeight: 100,
    marginRight: 12,
  },
  sendButton: {
    backgroundColor: theme.colors.purple,
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: theme.colors.gray600,
  },
  sendButtonText: {
    fontSize: 18,
    color: theme.colors.white,
  },
  connectRequiredContainer: {
    padding: 16,
    backgroundColor: theme.colors.gray900,
    borderTopColor: theme.colors.gray700,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  connectRequiredText: {
    color: theme.colors.gray400,
    fontSize: 14,
    textAlign: 'center',
  },
});

export default ChatScreen;