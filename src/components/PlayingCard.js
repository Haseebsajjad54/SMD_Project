import React from 'react';
import { Pressable, Text } from 'react-native';
import { colorForSuit } from '../presentation/theme';
import styles from '../presentation/styles';

export default function PlayingCard({ card, onPress, disabled = false, small = false, fan = false }) {
  return <Pressable disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.card, fan && styles.fanCard, small && styles.smallCard, disabled && styles.cardDisabled, pressed && styles.cardPressed]}>
    <Text style={[styles.cardRank, { color: colorForSuit(card.suit) }, small && styles.smallRank]}>{card.rank}</Text>
    <Text style={[styles.cardSuit, { color: colorForSuit(card.suit) }, fan && styles.fanSuit, small && styles.smallSuit]}>{card.suit}</Text>
  </Pressable>;
}
