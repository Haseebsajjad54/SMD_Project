import { PLAYER_NAMES, TEAM_NAMES } from '../../data/gameConfig';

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

// Messages are kept newest-first and never truncated, so the whole hand's
// history stays available to the UI.
export function addMessages(state, ...messages) {
  return { ...state, messages: [...messages, ...state.messages] };
}

export function newDeal(dealer = 0) {
  const deck = shuffle(makeDeck());
  const hands = [[], [], [], []];
  for (let round = 0; round < 5; round += 1) {
    for (let offset = 1; offset <= 4; offset += 1) {
      hands[(dealer + offset) % 4].push(deck.pop());
    }
  }
  return { dealId: `${Date.now()}-${Math.random()}`, dealer, hands: hands.map(sortHand), undealt: deck, bidTurn: (dealer + 1) % 4, bids: [], highBidder: null, bidder: null, bid: 7,
    trump: null, trumpHidden: null, revealedBy: null, phase: 'preview', currentPlayer: null, trick: [], trickComplete: false, trickNo: 0,
    trickWins: [0, 0], waitingPile: 0, lastTrickWinner: null, tricks: [],
    messages: [`${PLAYER_NAMES[dealer]} dealt five cards each. Bidding starts with ${PLAYER_NAMES[(dealer + 1) % 4]}.`] };
}

export function teamOf(player) { return player % 2; }
export function canFollow(hand, suit) { return hand.some((card) => card.suit === suit); }
export function cardLabel(card) { return `${card.rank}${card.suit}`; }

/** True when `player` holds no card of the suit led to the current trick. */
export function mustDiscard(state, player) {
  return state.trick.length > 0 && !canFollow(state.hands[player], state.trick[0].card.suit);
}

// A rang card only acts as trump if the rang was already revealed when it was
// played. An off-suit card discarded while the rang was hidden cannot later
// turn into a trump because someone revealed it further round the trick.
function playScore(play, leadSuit, trump) {
  const { suit, rank } = play.card;
  if (trump && suit === trump && (suit === leadSuit || play.afterReveal)) return 100 + RANK_VALUE[rank];
  return suit === leadSuit ? RANK_VALUE[rank] : -1;
}

export function winningPlayer(trick, trump) {
  if (!trick.length) return null;
  const leadSuit = trick[0].card.suit;
  return trick.reduce((best, play) => (playScore(play, leadSuit, trump) > playScore(best, leadSuit, trump) ? play : best)).player;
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

/**
 * `keepSuit` is a suit the bot would rather not throw away (the bidder's own
 * hidden rang), so discards come from other suits first.
 */
export function chooseAiCard(hand, trick, trump, partnerWinning, keepSuit = null) {
  const leadSuit = trick[0]?.card.suit;
  const follow = leadSuit ? hand.filter((card) => card.suit === leadSuit) : hand;
  const legal = follow.length ? follow : hand;
  const byRank = (a, b) => RANK_VALUE[a.rank] - RANK_VALUE[b.rank];
  const rankSorted = [...legal].sort(byRank);
  if (!trick.length) return rankSorted.at(-1);
  const isProtected = (card) => Number(card.suit === trump || card.suit === keepSuit);
  const cheapestFirst = [...legal].sort((a, b) => isProtected(a) - isProtected(b) || byRank(a, b));
  if (partnerWinning) return cheapestFirst[0];
  const winner = winningPlayer(trick, trump);
  const winningScore = playScore(trick.find((play) => play.player === winner), leadSuit, trump);
  const beaters = rankSorted.filter((card) => playScore({ card, afterReveal: Boolean(trump) }, leadSuit, trump) > winningScore);
  return beaters[0] ?? cheapestFirst[0];
}

/** The bidder may reveal at any time; anyone else only on their turn when they cannot follow suit. */
export function canRevealTrump(state, player) {
  if (state.phase !== 'playing' || state.trump || !state.trumpHidden) return false;
  if (player === state.bidder) return true;
  return state.currentPlayer === player && !state.trickComplete && mustDiscard(state, player);
}

export function revealTrump(state, player) {
  if (!canRevealTrump(state, player)) return state;
  const reason = state.currentPlayer === player && mustDiscard(state, player)
    ? `could not follow ${state.trick[0].card.suit}` : 'bidder chose to reveal';
  return addMessages({ ...state, trump: state.trumpHidden, revealedBy: player },
    `${PLAYER_NAMES[player]} revealed the rang: ${state.trumpHidden} (${reason}).`);
}

export function resolveTrick(state) {
  if (!state.trickComplete || state.trick.length !== 4) return state;
  const winner = winningPlayer(state.trick, state.trump);
  const team = teamOf(winner);
  const number = state.trickNo + 1;
  // Copy the counters: React may run this updater twice in development, so it must not mutate `state`.
  const trickWins = [...state.trickWins];
  let { waitingPile, lastTrickWinner } = state;
  let collected = null;
  const notes = [`${PLAYER_NAMES[winner]} won trick ${number}.`];
  if (state.trump) {
    // After the reveal, tricks wait in a pile until one player wins two in a row.
    // A collection resets the streak, so the next collection needs two fresh wins.
    waitingPile += 1;
    if (lastTrickWinner === winner) {
      collected = waitingPile;
      trickWins[team] += waitingPile;
      notes.unshift(`${TEAM_NAMES[team]} collected ${waitingPile} trick${waitingPile === 1 ? '' : 's'}.`);
      waitingPile = 0;
      lastTrickWinner = null;
    } else {
      lastTrickWinner = winner;
    }
  } else {
    // While the rang is hidden, every trick counts for its winner straight away.
    collected = 1;
    trickWins[team] += 1;
  }
  let next = addMessages({ ...state, trick: [], trickComplete: false, trickNo: number, currentPlayer: winner,
    trickWins, waitingPile, lastTrickWinner,
    tricks: [...state.tricks, { number, plays: state.trick, winner, collected, pile: waitingPile, rangRevealed: Boolean(state.trump) }] },
  ...notes);
  if (number === 13) {
    // Any uncollected post-reveal tricks stay out of both totals, per the table rule.
    const bidTeam = teamOf(state.bidder);
    const won = trickWins[bidTeam] >= state.bid;
    const leftover = waitingPile ? ` ${waitingPile} uncollected trick${waitingPile === 1 ? '' : 's'} went to nobody.` : '';
    next = addMessages({ ...next, phase: 'result', currentPlayer: null, won },
      `${won ? 'Contract made' : 'Contract missed'}: ${TEAM_NAMES[bidTeam]} took ${trickWins[bidTeam]} of ${state.bid}.${leftover}`);
  }
  return next;
}

export function playCard(state, player, cardId) {
  if (state.phase !== 'playing' || state.trickComplete || state.currentPlayer !== player) return state;
  const hand = state.hands[player];
  const card = hand.find((item) => item.id === cardId);
  if (!card) return state;
  const leadSuit = state.trick[0]?.card.suit;
  if (leadSuit && canFollow(hand, leadSuit) && card.suit !== leadSuit) return state;
  // Playing off-suit never reveals the rang by itself; revealing is a separate choice (see revealTrump).
  const offSuit = Boolean(leadSuit) && card.suit !== leadSuit;
  const note = !offSuit ? '' : state.trump && card.suit === state.trump ? ' (trumped)' : ' (off-suit)';
  const trick = [...state.trick, { player, card, afterReveal: Boolean(state.trump) }];
  const hands = state.hands.map((items, i) => (i === player ? items.filter((item) => item.id !== cardId) : items));
  const next = addMessages({ ...state, trick, hands }, `${PLAYER_NAMES[player]} played ${cardLabel(card)}${note}.`);
  if (trick.length === 4) return { ...next, trickComplete: true, currentPlayer: null };
  return { ...next, currentPlayer: (player + 1) % 4 };
}

/**
 * A bot that cannot follow suit decides whether to reveal. Defenders reveal to
 * cut in with trumps; the bidder reveals only when holding rang; the bidder's
 * partner (who does not know the rang) keeps it hidden. No one reveals when
 * their partner is already winning the trick.
 */
export function shouldAiReveal(state, player) {
  if (!canRevealTrump(state, player) || !mustDiscard(state, player)) return false;
  if (winningPlayer(state.trick, state.trump) === (player + 2) % 4) return false;
  if (player === state.bidder) return state.hands[player].some((card) => card.suit === state.trumpHidden);
  return teamOf(player) !== teamOf(state.bidder);
}

export function aiTakeTurn(state, player) {
  if (state.phase !== 'playing' || state.trickComplete || state.currentPlayer !== player) return state;
  const ready = shouldAiReveal(state, player) ? revealTrump(state, player) : state;
  const partnerWinning = ready.trick.length > 0 && winningPlayer(ready.trick, ready.trump) === (player + 2) % 4;
  const keepSuit = !ready.trump && player === ready.bidder ? ready.trumpHidden : null;
  const card = chooseAiCard(ready.hands[player], ready.trick, ready.trump, partnerWinning, keepSuit);
  return playCard(ready, player, card.id);
}
