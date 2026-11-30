import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { authErrorMessage, signInUser, signUpUser } from '../domain/auth/firebaseAuth';
import { COLORS } from '../presentation/theme';
import styles from '../presentation/styles';

export default function AuthPage({ guestSession = false, configured = true, onContinueLocal }) {
  const [mode, setMode] = useState('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const signingUp = mode === 'signup';

  async function submit() {
    setError('');
    if (!configured) {
      setError('Firebase is not connected yet. Add your Firebase app config to .env, then restart Expo.');
      return;
    }
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    if (signingUp && displayName.trim().length < 2) {
      setError('Enter a name with at least 2 characters.');
      return;
    }
    if (signingUp && password.length < 6) {
      setError('Choose a password with at least 6 characters.');
      return;
    }
    if (signingUp && password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      if (signingUp) await signUpUser(displayName, email, password);
      else await signInUser(email, password);
    } catch (authError) {
      setError(authErrorMessage(authError));
    } finally {
      setBusy(false);
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  return <KeyboardAvoidingView style={styles.authRoot} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView contentContainerStyle={styles.authContent} keyboardShouldPersistTaps="handled">
      <View style={styles.authBrand}><Text style={styles.authLogo}>RANG<Text style={styles.brandDot}>.</Text></Text><Text style={styles.subtitle}>PARTNERSHIP CARD TABLE</Text></View>
      <View style={styles.authCard}>
        <Text style={styles.authEyebrow}>{signingUp ? 'CREATE YOUR PLAYER ID' : 'WELCOME BACK'}</Text>
        <Text style={styles.authTitle}>{signingUp ? 'Create account' : 'Sign in'}</Text>
        <Text style={styles.authDescription}>Your account keeps your hand history connected to you.</Text>

        {signingUp && <TextInput value={displayName} onChangeText={setDisplayName} placeholder="Display name" placeholderTextColor="#778581"
          autoCapitalize="words" autoCorrect={false} editable={!busy} returnKeyType="next" style={styles.authInput} />}
        <TextInput value={email} onChangeText={setEmail} placeholder="Email address" placeholderTextColor="#778581"
          autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress"
          editable={!busy} returnKeyType="next" style={styles.authInput} />
        <TextInput value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor="#778581"
          secureTextEntry textContentType={signingUp ? 'newPassword' : 'password'} editable={!busy}
          returnKeyType={signingUp ? 'next' : 'done'} onSubmitEditing={!signingUp ? submit : undefined} style={styles.authInput} />
        {signingUp && <TextInput value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Confirm password"
          placeholderTextColor="#778581" secureTextEntry textContentType="newPassword" editable={!busy}
          returnKeyType="done" onSubmitEditing={submit} style={styles.authInput} />}

        {!!error && <Text accessibilityRole="alert" style={styles.authError}>{error}</Text>}
        <Pressable disabled={busy} onPress={submit} style={[styles.authSubmit, busy && styles.cardDisabled]}>
          {busy ? <ActivityIndicator color={COLORS.background} /> : <Text style={styles.authSubmitText}>{signingUp ? 'CREATE ACCOUNT' : 'SIGN IN'}</Text>}
        </Pressable>
        {!configured && <Text style={styles.guestNote}>Firebase Email/Password sign-in will work after project configuration.</Text>}
        {guestSession && <Text style={styles.guestNote}>Creating an account will link this guest session, keeping its existing cloud history.</Text>}
        <View style={styles.authSwitch}>
          <Text style={styles.authSwitchText}>{signingUp ? 'Already registered?' : 'New to Rang?'}</Text>
          <Pressable disabled={busy} onPress={() => switchMode(signingUp ? 'login' : 'signup')}>
            <Text style={styles.authSwitchAction}>{signingUp ? ' Sign in' : ' Create account'}</Text>
          </Pressable>
        </View>
      </View>
      {!configured && <Pressable style={styles.localModeButton} onPress={onContinueLocal}><Text style={styles.authSwitchAction}>CONTINUE IN LOCAL MODE</Text></Pressable>}
      <Text style={styles.authFootnote}>Email and password are managed by Firebase Authentication.</Text>
    </ScrollView>
  </KeyboardAvoidingView>;
}
