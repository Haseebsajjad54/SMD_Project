export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const RANK_VALUE = Object.fromEntries(RANKS.map((rank, index) => [rank, index]));
export const TEAMS = [[0, 2], [1, 3]];

export function makeDeck() {
  return SUITS.flatMap((suit) => RANKS.map((rank) => ({ id: `${rank}${suit}`, rank, suit })));
}

export function sortHand(hand) {
  return [...hand].sort((a, b) => SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit)
    || RANK_VALUE[b.rank] - RANK_VALUE[a.rank]);
}

export function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function newDeal(dealer = 0) {
  const deck = shuffle(makeDeck());
  const hands = [[], [], [], []];
  for (let round = 0; round < 5; round += 1) {
    for (let offset = 1; offset <= 4; offset += 1) {
      hands[(dealer + offset) % 4].push(deck.pop());
    }
  }
  return { dealer, hands: hands.map(sortHand), undealt: deck, bidTurn: (dealer + 1) % 4, bids: [], bidder: null, bid: 7,
    trump: null, trumpHidden: null, phase: 'preview', currentPlayer: null, trick: [], trickComplete: false, trickNo: 0,
    trickWins: [0, 0], waitingPile: 0, lastTrickWinner: null, messages: ['Five cards dealt. Bidding starts.'] };
}

export function teamOf(player) { return player % 2; }
export function canFollow(hand, suit) { return hand.some((card) => card.suit === suit); }

export function winningPlayer(trick, trump) {
  if (!trick.length) return null;
  const leadSuit = trick[0].card.suit;
  return trick.reduce((best, play) => {
    const score = (entry) => (trump && entry.card.suit === trump ? 100 + RANK_VALUE[entry.card.rank]
      : entry.card.suit === leadSuit ? RANK_VALUE[entry.card.rank] : -1);
    return score(play) > score(best) ? play : best;
  }).player;
}

export function chooseAiBid(hand) {
  const strength = hand.reduce((sum, card) => sum + ({ A: 1.6, K: 0.9, Q: 0.45, J: 0.2 }[card.rank] || 0), 0);
  const longest = Math.max(...SUITS.map((suit) => hand.filter((card) => card.suit === suit).length));
  return Math.min(13, Math.max(7, Math.floor(7 + strength + Math.max(0, longest - 2) * 0.55)));
}

export function chooseAiTrump(hand) {
  return SUITS.map((suit) => ({ suit, cards: hand.filter((card) => card.suit === suit) }))
    .sort((a, b) => b.cards.length - a.cards.length || b.cards.reduce((s, c) => s + RANK_VALUE[c.rank], 0) - a.cards.reduce((s, c) => s + RANK_VALUE[c.rank], 0))[0].suit;
}

export function chooseAiCard(hand, trick, trump, partnerWinning) {
  const leadSuit = trick[0]?.card.suit;
  const follow = leadSuit ? hand.filter((card) => card.suit === leadSuit) : hand;
  const legal = follow.length ? follow : hand;
  const sorted = [...legal].sort((a, b) => RANK_VALUE[a.rank] - RANK_VALUE[b.rank]);
  if (!trick.length) return sorted.at(-1);
  const winner = winningPlayer(trick, trump);
  const winningCard = trick.find((play) => play.player === winner).card;
  const score = (card) => (trump && card.suit === trump ? 100 + RANK_VALUE[card.rank]
    : card.suit === leadSuit ? RANK_VALUE[card.rank] : -1);
  const canBeat = (card) => score(card) > score(winningCard);
  const beaters = sorted.filter(canBeat);
  if (partnerWinning) return sorted[0];
  return beaters.length ? beaters[0] : sorted[0];
}

export function revealTrump(state, reason) {
  if (state.trump || !state.trumpHidden) return state;
  return { ...state, trump: state.trumpHidden, messages: [`Rang revealed: ${state.trumpHidden} (${reason}).`, ...state.messages].slice(0, 8) };
}

export function resolveTrick(state) {
  if (!state.trickComplete || state.trick.length !== 4) return state;
  const winner = winningPlayer(state.trick, state.trump);
  const next = { ...state, trick: [], trickComplete: false, trickNo: state.trickNo + 1, currentPlayer: winner,
    messages: [`Player ${winner + 1} won trick ${state.trickNo + 1}.`, ...state.messages].slice(0, 8) };
  if (state.trump) {
    next.waitingPile += 1;
    if (state.lastTrickWinner === winner) {
      next.trickWins[teamOf(winner)] += next.waitingPile;
      next.waitingPile = 0;
      next.messages = [`${teamOf(winner) === 0 ? 'Your team' : 'Opponents'} collected ${state.waitingPile + 1} tricks.`, ...next.messages].slice(0, 8);
    }
    next.lastTrickWinner = winner;
  } else next.trickWins[teamOf(winner)] += 1;
  if (next.trickNo === 13) {
    // Any uncollected post-reveal tricks stay out of both totals, per the table rule.
    next.phase = 'result';
    next.currentPlayer = null;
    next.won = next.trickWins[teamOf(next.bidder)] >= next.bid;
    next.messages = [next.won ? 'Contract made!' : 'Contract missed.', ...next.messages].slice(0, 8);
  }
  return next;
}

export function playCard(state, player, cardId) {
  if (state.phase !== 'playing' || state.currentPlayer !== player) return state;
  const hand = state.hands[player];
  const card = hand.find((item) => item.id === cardId);
  if (!card) return state;
  if (state.trick.length && canFollow(hand, state.trick[0].card.suit) && card.suit !== state.trick[0].card.suit) return state;
  let next = { ...state, hands: state.hands.map((items, i) => i === player ? items.filter((item) => item.id !== cardId) : items) };
  if (state.trick.length && card.suit !== state.trick[0].card.suit && !state.trump) next = revealTrump(next, 'a player could not follow suit');
  next.trick = [...next.trick, { player, card }];
  next.messages = [`Player ${player + 1} played ${card.rank}${card.suit}.`, ...next.messages].slice(0, 8);
  if (next.trick.length === 4) return { ...next, trickComplete: true, currentPlayer: null };
  next.currentPlayer = (player + 1) % 4;
  return next;
}

export function revealAndContinue(state) { return revealTrump(state, 'the bidder chose to reveal it'); }
