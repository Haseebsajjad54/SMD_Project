import React from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { PLAYER_NAMES } from '../data/gameConfig';
import styles from '../presentation/styles';

const SYNC_LABELS = {
  checking: 'Checking storage…',
  local: 'Device storage · Firebase is not configured',
  syncing: 'Syncing with Firebase…',
  connected: 'Firebase synced',
  offline: 'Offline · saved on this device',
};

export default function HistoryPage({ history, onClear, syncStatus, user, onSignOut }) {
  const confirmClear = () => Alert.alert('Clear history?', 'This removes saved match results from this device.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Clear', style: 'destructive', onPress: onClear },
  ]);
  return <ScrollView contentContainerStyle={styles.historyPage}>
    <Text style={styles.pageTitle}>Past hands</Text>
    <Text style={styles.pageSub}>{history.length} recorded · {SYNC_LABELS[syncStatus] || 'Device storage'}</Text>
    {user && <View style={styles.accountCard}>
      <View style={styles.accountCopy}><Text style={styles.sectionLabel}>SIGNED IN</Text>
        <Text style={styles.accountName}>{user.displayName || user.email}</Text>
        {user.displayName && <Text style={styles.muted}>{user.email}</Text>}
      </View>
      <Pressable style={styles.signOutButton} onPress={onSignOut}><Text style={styles.signOutText}>SIGN OUT</Text></Pressable>
    </View>}
    {!history.length && <View style={styles.empty}><Text style={styles.emptyTitle}>No hands yet</Text><Text style={styles.muted}>Finish your first deal and it will appear here.</Text></View>}
    {history.map((item) => <View key={item.id} style={styles.historyCard}>
      <View style={styles.historyTop}><Text style={styles.historyOutcome}>{item.won ? 'CONTRACT MADE' : 'CONTRACT MISSED'}</Text><Text style={styles.historyDate}>{new Date(item.date).toLocaleDateString()}</Text></View>
      <Text style={styles.historyDetail}>{PLAYER_NAMES[item.bidderIndex] ?? item.bidder} bid {item.bid} · Rang {item.trump}</Text>
      <Text style={styles.historyScore}>{item.tricks[0]} : {item.tricks[1]} tricks</Text>
    </View>)}
    {!!history.length && <Pressable style={styles.secondaryButton} onPress={confirmClear}><Text style={styles.secondaryText}>CLEAR HISTORY</Text></Pressable>}
  </ScrollView>;
}
