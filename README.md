# 🏈 Cadence AI - Fantasy Football Assistant

An AI-powered React Native app for fantasy football management, featuring personalized advice, lineup optimization, trade analysis, and waiver wire recommendations.

![Cadence Logo](assets/cadencepng.png)

## ✨ Features

- **🤖 AI Chat Assistant** - Get personalized fantasy football advice
- **📊 Lineup Optimizer** - AI-powered starting lineup recommendations with elite player protection
- **🔄 Trade Analyzer** - Comprehensive trade evaluation with value analysis
- **📈 Waiver Wire Assistant** - League-specific FAAB recommendations for available players
- **🔗 Sleeper Integration** - Connect your Sleeper account for real roster data
- **🧠 Advanced AI Analysis** - Powered by OpenAI GPT-4 with current NFL context

## 🚀 Getting Started

### Prerequisites

- Node.js 16+
- npm or yarn
- Expo CLI (`npm install -g @expo/cli`)
- OpenAI API key

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/[your-username]/cadence-fantasy-app.git
   cd cadence-fantasy-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**

   Create a `.env` file in the root directory:
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   ```

4. **Start the development server**
   ```bash
   npm start
   ```

5. **Run on your device**
   - Install the Expo Go app on your phone
   - Scan the QR code from the terminal/browser
   - Or run `npm run ios` / `npm run android` for simulators

## 🔧 Configuration

### OpenAI API Key
1. Get your API key from [OpenAI](https://platform.openai.com/api-keys)
2. Add it to your `.env` file (never commit this file!)

### Sleeper Account (Optional)
- Connect your Sleeper account within the app for personalized roster analysis
- No additional setup required

## 📱 Usage

1. **Connect Sleeper Account** - Link your fantasy league for personalized analysis
2. **Chat with AI** - Ask questions about your team, matchups, or general fantasy advice
3. **Optimize Lineup** - Get AI recommendations for your starting lineup
4. **Analyze Trades** - Evaluate trade proposals with detailed breakdowns
5. **Waiver Wire** - Get FAAB recommendations for available players in your league

## 🛠 Tech Stack

- **React Native** - Cross-platform mobile development
- **Expo** - Development platform and deployment
- **OpenAI GPT-4** - AI-powered analysis and recommendations
- **Sleeper API** - Fantasy football data integration
- **React Navigation** - Navigation and routing

## 🤝 Contributing

We welcome contributions! Here's how you can help:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow the existing code style
- Add comments for complex logic
- Test your changes thoroughly
- Update documentation as needed

## 📊 App Structure

```
src/
├── components/          # Reusable UI components
├── context/            # React Context providers
├── navigation/         # Navigation configuration
├── screens/           # Main app screens
├── services/          # API services (OpenAI, Sleeper)
└── theme/            # Styling and theme
```

## 🔒 Privacy & Security

- Your OpenAI API key is stored locally and never shared
- Sleeper account data is only used for analysis within the app
- No personal data is stored on external servers

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- OpenAI for providing the GPT-4 API
- Sleeper for their fantasy football API
- The React Native and Expo communities

## 📞 Support

For questions, issues, or feedback:
- Open an issue on GitHub
- Join our community discussions

---

**Made with ❤️ for fantasy football enthusiasts**

*Cadence AI provides recommendations based on available data and analysis. Always consider your own research, injury reports, and gut instincts. The final decisions are yours to make. Use this as guidance, not gospel.*