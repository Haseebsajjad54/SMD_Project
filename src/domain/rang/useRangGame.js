import { useEffect, useMemo, useState } from 'react';
import { PLAYER_NAMES } from '../../data/gameConfig';
import { addMessages, aiTakeTurn, canFollow, canRevealTrump, chooseAiBid, chooseAiTrump, mustDiscard, newDeal, resolveTrick, playCard, revealTrump, sortHand, teamOf } from './rangEngine';

export default function useRangGame() {
  const [game, setGame] = useState(() => newDeal());
  const [totals, setTotals] = useState([0, 0]);
  const [dealsPlayed, setDealsPlayed] = useState(0);
  const [contractStats, setContractStats] = useState([{ bids: 0, made: 0 }, { bids: 0, made: 0 }]);
  const [resultHandled, setResultHandled] = useState(false);

  useEffect(() => {
    if (game.phase !== 'preview') return undefined;
    const timer = setTimeout(() => {
      setGame((state) => state.phase === 'preview' ? { ...state, phase: 'bidding' } : state);
    }, 5000);
    return () => clearTimeout(timer);
  }, [game.phase, game.dealId]);

  useEffect(() => {
    if (game.phase !== 'bidding' || game.bidTurn === 0) return undefined;
    const timer = setTimeout(() => submitAiBid(game), 650);
    return () => clearTimeout(timer);
  }, [game.phase, game.bidTurn, game.bids.length]);

  useEffect(() => {
    if (game.phase === 'result' && !resultHandled) {
      setTotals((old) => old.map((score, index) => score + game.trickWins[index]));
      setDealsPlayed((old) => old + 1);
      const biddingTeam = teamOf(game.bidder);
      setContractStats((old) => old.map((stats, team) => team === biddingTeam
        ? { bids: stats.bids + 1, made: stats.made + (game.won ? 1 : 0) }
        : stats));
      setResultHandled(true);
    }
    if (game.phase === 'bidding') setResultHandled(false);
  }, [game.phase]);

  useEffect(() => {
    if (!game.trickComplete) return undefined;
    const timer = setTimeout(() => setGame((state) => resolveTrick(state)), 900);
    return () => clearTimeout(timer);
  }, [game.trickComplete]);

  useEffect(() => {
    if (game.phase !== 'playing' || game.currentPlayer == null || game.currentPlayer === 0) return undefined;
    const player = game.currentPlayer;
    // The bot decides on the latest state, so a reveal that just happened is taken into account.
    const timer = setTimeout(() => setGame((state) => aiTakeTurn(state, player)), 600);
    return () => clearTimeout(timer);
  }, [game.phase, game.currentPlayer, game.trick, game.trump]);

  const hand = game.hands[0];
  const playableCards = useMemo(() => {
    if (game.phase !== 'playing' || game.currentPlayer !== 0) return new Set();
    if (!game.trick.length) return new Set(hand.map((card) => card.id));
    const leadSuit = game.trick[0].card.suit;
    const mustFollow = canFollow(hand, leadSuit);
    return new Set(hand.filter((card) => !mustFollow || card.suit === leadSuit).map((card) => card.id));
  }, [hand, game.phase, game.currentPlayer, game.trick]);

  function recordBid(state, player, amount) {
    const bids = [...state.bids, { player, amount }];
    const raised = amount > state.bid;
    const highBidder = raised ? player : state.highBidder;
    const bid = raised ? amount : state.bid;
    const note = `${PLAYER_NAMES[player]} ${amount ? `bid ${amount}` : 'passed'}.`;
    if (bids.length < 4) {
      setGame(addMessages({ ...state, bids, bid, highBidder, bidTurn: (player + 1) % 4 }, note));
      return;
    }
    const winner = highBidder != null ? { player: highBidder, amount: bid } : { player: (state.dealer + 1) % 4, amount: 8 };
    const updated = addMessages({ ...state, bids, highBidder: winner.player, bidder: winner.player, bid: winner.amount, bidTurn: null },
      `${PLAYER_NAMES[winner.player]} ${highBidder != null ? 'wins the bid' : 'takes the bid by default (all passed)'} at ${winner.amount}.`, note);
    if (winner.player === 0) setGame({ ...updated, phase: 'trump' });
    else startPlay(updated, chooseAiTrump(state.hands[winner.player]));
  }

  function submitAiBid(state) {
    const player = state.bidTurn;
    const amount = chooseAiBid(state.hands[player]);
    recordBid(state, player, amount > state.bid ? amount : 0);
  }

  function startPlay(state, trump) {
    const hands = state.hands.map((cards) => [...cards]);
    const undealt = [...state.undealt];
    for (let count = 0; count < 8; count += 1) {
      for (let player = 0; player < 4; player += 1) hands[player].push(undealt.pop());
    }
    setGame(addMessages({ ...state, hands: hands.map(sortHand), undealt, trump: null, trumpHidden: trump, revealedBy: null, phase: 'playing',
      currentPlayer: state.bidder, trick: [], trickComplete: false, trickNo: 0, trickWins: [0, 0], waitingPile: 0, lastTrickWinner: null, tricks: [] },
    `${PLAYER_NAMES[state.bidder]} chose a hidden rang and leads.`));
  }

  return {
    game, hand, totals, dealsPlayed, contractStats, playableCards,
    canRevealRang: canRevealTrump(game, 0),
    mustDiscard: game.phase === 'playing' && game.currentPlayer === 0 && mustDiscard(game, 0),
    submitHumanBid: (amount) => recordBid(game, 0, amount),
    chooseTrump: (suit) => startPlay(game, suit),
    playHumanCard: (cardId) => setGame((state) => playCard(state, 0, cardId)),
    revealTrump: () => setGame((state) => revealTrump(state, 0)),
    dealNextHand: () => setGame(newDeal((game.dealer + 1) % 4)),
    // Abandons the current hand (it is not saved to history) and clears the session scores.
    restartGame: () => {
      setTotals([0, 0]);
      setDealsPlayed(0);
      setContractStats([{ bids: 0, made: 0 }, { bids: 0, made: 0 }]);
      setResultHandled(false);
      setGame(newDeal());
    },
  };
}
