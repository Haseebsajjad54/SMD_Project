import React from 'react';
import { Pressable, Text, View } from 'react-native';
import styles from '../presentation/styles';

export default function TopBar({ screen, onNavigate }) {
  return <View style={styles.header}>
    <View><Text style={styles.brand}>RANG<Text style={styles.brandDot}>.</Text></Text><Text style={styles.subtitle}>PARTNERSHIP CARD TABLE</Text></View>
    <View style={styles.headerActions}>
      <Pressable style={[styles.navButton, screen === 'game' && styles.navActive]} onPress={() => onNavigate('game')}><Text style={styles.navText}>TABLE</Text></Pressable>
      <Pressable style={[styles.navButton, screen === 'history' && styles.navActive]} onPress={() => onNavigate('history')}><Text style={styles.navText}>HISTORY</Text></Pressable>
    </View>
  </View>;
}
