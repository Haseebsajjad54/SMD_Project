import React from 'react';
import { Text, View } from 'react-native';
import styles from '../presentation/styles';

export default function RulesSummary() {
  return <View style={styles.rulesBox}><Text style={styles.sectionLabel}>HOW TO PLAY</Text>
    <Text style={styles.ruleText}>Bid 8–13 tricks with your partner. Follow suit when possible; highest led suit wins until Rang is revealed.</Text>
    <Text style={styles.ruleText}>If you can't follow suit you may reveal Rang on your turn, or discard without revealing. The bidder can reveal at any time.</Text>
    <Text style={styles.ruleText}>Rang beats every other suit. After reveal, tricks collect when the same player wins two in a row.</Text>
  </View>;
}
