import { useEffect, useMemo, useState } from 'react';
import { PLAYER_NAMES } from '../../data/gameConfig';
import { canFollow, chooseAiBid, chooseAiCard, chooseAiTrump, newDeal, playCard, resolveTrick, revealAndContinue, sortHand, teamOf } from './rangEngine';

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
  }, [game.phase, game.dealer]);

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
    const timer = setTimeout(() => {
      const player = game.currentPlayer;
      const hand = game.hands[player];
      const cannotFollow = game.trick.length > 0 && !canFollow(hand, game.trick[0].card.suit);
      const partner = (player + 2) % 4;
      const partnerWinning = game.trick.some((play) => play.player === partner && play.player === game.trick.at(-1)?.player);
      const card = chooseAiCard(hand, game.trick, game.trump, partnerWinning);
      setGame((state) => {
        const ready = cannotFollow && !state.trump ? revealAndContinue(state) : state;
        return playCard(ready, player, card.id);
      });
    }, 600);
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
    if (bids.length < 4) {
      setGame({ ...state, bids, bid: Math.max(state.bid, amount), bidTurn: (player + 1) % 4,
        messages: [`${PLAYER_NAMES[player]} ${amount ? `bid ${amount}` : 'passed'}.`, ...state.messages].slice(0, 8) });
      return;
    }
    const validBids = bids.filter((item) => item.amount > 0).sort((a, b) => b.amount - a.amount);
    const winner = validBids[0] || { player: (state.dealer + 1) % 4, amount: 8 };
    const updated = { ...state, bids, bidder: winner.player, bid: winner.amount, bidTurn: null,
      messages: [`${PLAYER_NAMES[winner.player]} wins the bid at ${winner.amount}.`, ...state.messages].slice(0, 8) };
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
    setGame({ ...state, hands: hands.map(sortHand), undealt, trump: null, trumpHidden: trump, phase: 'playing', currentPlayer: state.bidder,
      trick: [], trickComplete: false, trickNo: 0, trickWins: [0, 0], waitingPile: 0, lastTrickWinner: null,
      messages: [`${PLAYER_NAMES[state.bidder]} leads. The rang is hidden.`, ...state.messages].slice(0, 8) });
  }

  return {
    game, hand, totals, dealsPlayed, contractStats, playableCards,
    submitHumanBid: (amount) => recordBid(game, 0, amount),
    chooseTrump: (suit) => startPlay(game, suit),
    playHumanCard: (cardId) => setGame((state) => playCard(state, 0, cardId)),
    revealTrump: () => setGame((state) => revealAndContinue(state)),
    dealNextHand: () => setGame(newDeal((game.dealer + 1) % 4)),
  };
}
