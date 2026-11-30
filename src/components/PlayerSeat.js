import React from 'react';
import { Text, View } from 'react-native';
import { PLAYER_NAMES } from '../data/gameConfig';
import styles from '../presentation/styles';

export default function PlayerSeat({ player, cards, currentPlayer, bidder, bid, position }) {
  const avatar = player === 0 ? '●' : PLAYER_NAMES[player][0];
  return <View style={[styles.seat, styles[position], currentPlayer === player && styles.activeSeat]}>
    <View style={styles.seatAvatar}><Text style={styles.avatarText}>{avatar}</Text></View>
    <View><Text style={styles.seatName}>{PLAYER_NAMES[player]}{player === 0 ? ' (you)' : ''}</Text>
      <Text style={styles.seatMeta}>{cards} cards · Team {player % 2 ? 'B' : 'A'}</Text></View>
    {bidder === player && <Text style={styles.bidTag}>BID {bid}</Text>}
  </View>;
}
