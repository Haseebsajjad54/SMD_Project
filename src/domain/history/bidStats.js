import { PLAYER_NAMES } from '../../data/gameConfig';

export function getBidStats(history) {
  const stats = [
    { bids: 0, made: 0 },
    { bids: 0, made: 0 },
  ];

  history.forEach((record) => {
    const player = Number.isInteger(record.bidderIndex)
      ? record.bidderIndex
      : PLAYER_NAMES.indexOf(record.bidder);
    if (player < 0) return;

    const team = player % 2;
    stats[team].bids += 1;
    if (record.won) stats[team].made += 1;
  });

  return stats;
}
