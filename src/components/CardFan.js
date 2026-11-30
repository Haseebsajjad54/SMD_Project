import React from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import PlayingCard from './PlayingCard';
import styles from '../presentation/styles';

export default function CardFan({ cards, onPlayCard, isPlayable = () => false, disabled = false }) {
  const { width } = useWindowDimensions();
  const cardWidth = 56;
  const availableWidth = Math.max(230, width - 66);
  const step = cards.length > 1
    ? Math.min(cardWidth, Math.max(19, (availableWidth - cardWidth) / (cards.length - 1)))
    : cardWidth;

  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fanRow}>
    {cards.map((card, index) => {
      const progress = cards.length > 1 ? index / (cards.length - 1) : 0.5;
      const angle = -20 + progress * 40;
      const lift = Math.sin(progress * Math.PI) * -13;
      const canPlay = !disabled && isPlayable(card);
      return <View key={card.id} style={[styles.fanSlot, {
        zIndex: index + 1,
        marginLeft: index === 0 ? 0 : step - cardWidth,
        transform: [{ translateY: lift }, { rotate: `${angle}deg` }],
      }]}>
        <PlayingCard card={card} fan disabled={!canPlay} onPress={() => onPlayCard?.(card.id)} />
      </View>;
    })}
  </ScrollView>;
}
