import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StatusBar, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import TopBar from './components/TopBar';
import AuthPage from './pages/AuthPage';
import GamePage from './pages/GamePage';
import HistoryPage from './pages/HistoryPage';
import useFirebaseAuth from './domain/auth/useFirebaseAuth';
import { signOutUser } from './domain/auth/firebaseAuth';
import { firebaseConfigured } from './domain/firebase/firebaseClient';
import { useMatchHistory } from './domain/history/useMatchHistory';
import useRangGame from './domain/rang/useRangGame';
import { COLORS } from './presentation/theme';
import styles from './presentation/styles';

function SignedInApp({ user }) {
  const [screen, setScreen] = useState('game');
  const game = useRangGame();
  const { history, saveResult, clearHistory, syncStatus } = useMatchHistory(user?.uid || null);

  useEffect(() => {
    if (game.game.phase === 'result') saveResult(game.game);
  }, [game.game.phase]);

  return <>
    <TopBar screen={screen} onNavigate={setScreen} />
    {screen === 'history'
      ? <HistoryPage history={history} onClear={clearHistory} syncStatus={syncStatus} user={user} onSignOut={user ? signOutUser : undefined} />
      : <GamePage {...game} />}
  </>;
}

function AuthLoading() {
  return <View style={styles.authLoading}><ActivityIndicator size="large" color="#d4a85f" /><Text style={styles.authDescription}>Checking your account…</Text></View>;
}

function AppContent() {
  const insets = useSafeAreaInsets();
  const { user, loading } = useFirebaseAuth();
  const [localMode, setLocalMode] = useState(false);

  const safeAreaStyle = {
    // Android can report a zero top inset in edge-to-edge mode. Keep the whole
    // header's touch area clear of the status icons and camera cutout anyway.
    paddingTop: Platform.OS === 'android'
      ? Math.max(insets.top, (StatusBar.currentHeight || 24) + 16)
      : insets.top,
    paddingBottom: insets.bottom,
  };

  return <View style={[styles.safe, safeAreaStyle]}>
      <StatusBar barStyle="light-content" backgroundColor={Platform.OS === 'android' ? 'transparent' : COLORS.background}
        translucent={Platform.OS === 'android'} />
      {localMode
        ? <SignedInApp key="local-mode" user={null} />
        : !firebaseConfigured
          ? <AuthPage configured={false} onContinueLocal={() => setLocalMode(true)} />
          : loading ? <AuthLoading /> : !user || user.isAnonymous
            ? <AuthPage guestSession={Boolean(user?.isAnonymous)} />
            : <SignedInApp key={user.uid} user={user} />}
  </View>;
}

export default function App() {
  return <SafeAreaProvider><AppContent /></SafeAreaProvider>;
}
