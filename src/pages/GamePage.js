import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SUITS, cardLabel, teamOf } from '../domain/rang/rangEngine';
import { PLAYER_NAMES, SUIT_NAMES, TEAM_NAMES } from '../data/gameConfig';
import PlayingCard from '../components/PlayingCard';
import CardFan from '../components/CardFan';
import PlayerSeat from '../components/PlayerSeat';
import RulesSummary from '../components/RulesSummary';
import styles from '../presentation/styles';

function TrickCard({ player, trick, position }) {
  const played = trick.find((play) => play.player === player);
  return <View style={[styles.trickSlot, styles[position]]}>
    {played ? <><PlayingCard card={played.card} small /><Text style={styles.playedBy}>{PLAYER_NAMES[player]}</Text></>
      : <View style={styles.slotEmpty}><Text style={styles.slotText}>{trick.length === 0 && player === 2 ? 'LEAD' : '·'}</Text></View>}
  </View>;
}

// Two-step restart so a stray tap can't wipe the session.
function RestartControl({ onRestart }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return <Pressable style={styles.restartButton} onPress={() => setConfirming(true)}><Text style={styles.restartText}>↻ RESTART</Text></Pressable>;
  }
  return <View style={styles.restartConfirm}>
    <Text style={styles.mutedSmall}>Reset scores and deal again?</Text>
    <View style={styles.restartChoices}>
      <Pressable style={[styles.restartButton, styles.restartYes]} onPress={() => { setConfirming(false); onRestart(); }}><Text style={styles.restartYesText}>YES</Text></Pressable>
      <Pressable style={styles.restartButton} onPress={() => setConfirming(false)}><Text style={styles.restartText}>NO</Text></Pressable>
    </View>
  </View>;
}

function Scoreboard({ totals, dealsPlayed, contractStats, onRestart }) {
  return <View style={styles.scoreStrip}>
    <View><Text style={styles.sectionLabel}>SESSION · {dealsPlayed} HAND{dealsPlayed === 1 ? '' : 'S'}</Text>
      <Text style={styles.scoreline}>{totals[0]} <Text style={styles.scoreDivider}>—</Text> {totals[1]}</Text>
      <RestartControl onRestart={onRestart} /></View>
    <View style={styles.scoreRight}>
      <Text style={styles.teamLabel}>{TEAM_NAMES[0].toUpperCase()}</Text>
      <Text style={styles.mutedSmall}>Bids {contractStats[0].bids} · Made {contractStats[0].made}</Text>
      <Text style={[styles.teamLabel, styles.opponentTeamLabel]}>{TEAM_NAMES[1].toUpperCase()}</Text>
      <Text style={styles.mutedSmall}>Bids {contractStats[1].bids} · Made {contractStats[1].made}</Text>
    </View>
  </View>;
}

function TrickTable({ game }) {
  return <View style={styles.tableArea}>
    {[2, 1, 3].map((player) => <PlayerSeat key={player} player={player} cards={game.hands[player]?.length ?? 0}
      currentPlayer={game.currentPlayer} bidder={game.bidder} bid={game.bid}
      position={player === 2 ? 'topSeat' : player === 1 ? 'leftSeat' : 'rightSeat'} />)}
    <View style={styles.table}>
      <View style={styles.tableGlow} />
      <Text style={styles.tableCaption}>{game.phase === 'preview' ? 'REVIEW YOUR HAND' : game.phase === 'bidding' ? 'BID CALL' : game.phase === 'trump' ? 'CHOOSE YOUR SUIT' : 'CURRENT TRICK'}</Text>
      <View style={styles.trickGrid}>
        <TrickCard player={2} trick={game.trick} position="trickTop" />
        <TrickCard player={1} trick={game.trick} position="trickLeft" />
        <TrickCard player={3} trick={game.trick} position="trickRight" />
        <TrickCard player={0} trick={game.trick} position="trickBottom" />
      </View>
      {!!game.trump && <Text style={styles.rangOnTable}>RANG REVEALED · {game.trump}</Text>}
    </View>
  </View>;
}

function BidPanel({ game, onBid }) {
  return <View style={styles.panel}><Text style={styles.panelTitle}>YOUR BID</Text>
    <View style={styles.bidChoices}>{[0, 8, 9, 10, 11, 12, 13].map((amount) => {
      const unavailable = amount > 0 && amount <= game.bid;
      return <Pressable key={amount} disabled={unavailable} onPress={() => onBid(amount)} style={[styles.bidChoice, !amount && styles.passChoice, unavailable && styles.cardDisabled]}><Text style={styles.bidChoiceText}>{amount || 'PASS'}</Text></Pressable>;
    })}</View>
  </View>;
}

function TrumpPanel({ onChooseTrump }) {
  const color = (suit) => suit === '\u2665' || suit === '\u2666' ? '#d44d58' : '#17242a';
  return <View style={styles.panel}><Text style={styles.panelTitle}>HIDDEN RANG</Text>
    <View style={styles.suitChoices}>{SUITS.map((suit) => <Pressable key={suit} onPress={() => onChooseTrump(suit)} style={styles.suitChoice}>
      <Text style={[styles.suitChoiceText, { color: color(suit) }]}>{suit}</Text><Text style={styles.suitChoiceName}>{SUIT_NAMES[suit]}</Text>
    </Pressable>)}</View>
  </View>;
}

function ResultPanel({ game, onDealNext }) {
  return <View style={styles.panel}><Text style={styles.panelTitle}>{game.won ? 'NICE CONTRACT' : 'THEY HELD YOU OFF'}</Text>
    <Text style={styles.ruleText}>{game.trickWins[teamOf(game.bidder)]} tricks taken against a bid of {game.bid}. Deal again to play a new hand.</Text>
    <Pressable style={styles.primaryButton} onPress={onDealNext}><Text style={styles.primaryText}>DEAL NEXT HAND ↗</Text></Pressable>
  </View>;
}

function PlayerHand({ game, hand, playableCards, onPlayCard, mustDiscard }) {
  return <View style={styles.handPanel}>
    <View style={styles.handHeading}><Text style={styles.panelTitle}>YOUR HAND</Text><Text style={styles.mutedSmall}>{hand.length} CARDS · {game.trickComplete ? 'TRICK COMPLETE' : game.currentPlayer === 0 ? 'YOUR TURN' : `${PLAYER_NAMES[game.currentPlayer]}'S TURN`}</Text></View>
    {mustDiscard && <Text style={styles.discardHint}>
      {game.trump ? `No ${game.trick[0].card.suit} in your hand. Play a rang card (${game.trump}) to cut, or any other card to discard.`
        : `No ${game.trick[0].card.suit} in your hand. Tap REVEAL RANG to reveal it first, or play any card as a discard. A discard cannot win the trick.`}
    </Text>}
    <CardFan cards={hand} isPlayable={(card) => playableCards.has(card.id)} onPlayCard={onPlayCard} />
    {!playableCards.size && game.currentPlayer === 0 && <Text style={styles.mutedSmall}>Waiting for the next play…</Text>}
  </View>;
}

// Always-visible summary: who holds the contract (or the current high bid) and how many tricks each team has.
function HandStatus({ game }) {
  const bidding = game.phase === 'preview' || game.phase === 'bidding';
  const bidderLine = bidding
    ? game.highBidder != null
      ? `High bid · ${PLAYER_NAMES[game.highBidder]} (${TEAM_NAMES[teamOf(game.highBidder)]}) · ${game.bid}`
      : 'High bid · none yet'
    : `Bidder · ${PLAYER_NAMES[game.bidder]} (${TEAM_NAMES[teamOf(game.bidder)]}) · needs ${game.bid}`;
  const rangLine = bidding ? null
    : game.trump ? `Rang ${game.trump} · revealed by ${PLAYER_NAMES[game.revealedBy] ?? '—'}`
      : game.phase === 'trump' ? 'Rang · being chosen'
        : game.bidder === 0 && game.trumpHidden ? `Rang ${game.trumpHidden} · hidden (only you know)` : 'Rang · hidden';
  const showTricks = game.phase === 'playing' || game.phase === 'result';
  const bidTeam = game.bidder != null ? teamOf(game.bidder) : null;
  return <View style={styles.statusStrip}>
    <Text style={styles.statusBidder}>{bidderLine}</Text>
    {!!rangLine && <Text style={styles.statusRang}>{rangLine}</Text>}
    {showTricks && <View style={styles.statusTricks}>
      {[0, 1].map((team) => <View key={team} style={styles.statusTeam}>
        <Text style={[styles.teamLabel, team === 1 && styles.statusTeamB]}>{team === 0 ? 'TEAM A' : 'TEAM B'}{team === bidTeam ? ' · BID' : ''}</Text>
        <Text style={styles.statusCount}>{game.trickWins[team]}</Text>
        <Text style={styles.mutedSmall}>{TEAM_NAMES[team]} · {team === bidTeam ? `needs ${game.bid}` : 'defending'}</Text>
      </View>)}
      <View style={styles.statusTeam}>
        <Text style={styles.teamLabel}>PILE</Text>
        <Text style={styles.statusCount}>{game.waitingPile}</Text>
        <Text style={styles.mutedSmall}>{game.trump ? 'win 2 in a row' : 'starts after reveal'}</Text>
      </View>
    </View>}
  </View>;
}

function TrickRow({ trick }) {
  const outcome = !trick.collected ? `to pile (${trick.pile})`
    : trick.rangRevealed ? `collected ${trick.collected}` : '+1';
  return <View style={styles.historyRow}>
    <Text style={styles.historyNo}>{trick.number}</Text>
    <View style={styles.historyPlays}>
      {trick.plays.map((play) => <Text key={play.player} style={[styles.historyPlay, play.player === trick.winner && styles.historyWinner]}>
        {PLAYER_NAMES[play.player]} {cardLabel(play.card)}
      </Text>)}
    </View>
    <Text style={styles.historyOutcome}>{PLAYER_NAMES[trick.winner]} · {outcome}</Text>
  </View>;
}

const HISTORY_VIEWS = [['tricks', 'TRICKS'], ['log', 'ALL EVENTS']];

// Full, scrollable history of the hand: a per-trick table and the complete event log (newest first).
function HandHistory({ game }) {
  const [view, setView] = useState('tricks');
  const tricks = [...game.tricks].reverse();
  return <View style={styles.logPanel}>
    <View style={styles.historyHeader}>
      <Text style={styles.sectionLabel}>HAND HISTORY</Text>
      <View style={styles.historyTabs}>{HISTORY_VIEWS.map(([key, label]) =>
        <Pressable key={key} onPress={() => setView(key)} style={[styles.historyTab, view === key && styles.historyTabActive]}>
          <Text style={[styles.historyTabText, view === key && styles.historyTabTextActive]}>
            {label} ({key === 'tricks' ? game.tricks.length : game.messages.length})
          </Text>
        </Pressable>)}</View>
    </View>
    <ScrollView style={styles.historyScroll} nestedScrollEnabled>
      {view === 'log'
        ? game.messages.map((message, index) => <Text key={game.messages.length - index} style={styles.logText}>• {message}</Text>)
        : tricks.length ? tricks.map((trick) => <TrickRow key={trick.number} trick={trick} />)
          : <Text style={styles.logText}>No tricks played yet.</Text>}
    </ScrollView>
  </View>;
}

function BidTracker({ game }) {
  const callFor = (player) => game.bids.find((call) => call.player === player);
  const callLabel = (player) => {
    const call = callFor(player);
    if (call) return call.amount ? `Bid ${call.amount}` : 'Pass';
    return game.phase === 'bidding' && game.bidTurn === player ? 'Your turn' : 'Waiting';
  };
  return <View style={styles.bidTracker}>
    <Text style={styles.sectionLabel}>THIS HAND · BIDS</Text>
    <View style={styles.bidTeams}>
      <View style={styles.bidTeamColumn}><Text style={styles.teamLabel}>TEAM A · {TEAM_NAMES[0].toUpperCase()}</Text>
        {[0, 2].map((player) => <View key={player} style={styles.bidRow}><Text style={styles.bidPlayer}>{PLAYER_NAMES[player]}</Text><Text style={styles.bidValue}>{callLabel(player)}</Text></View>)}</View>
      <View style={styles.bidTeamColumn}><Text style={styles.opponentTeamLabel}>TEAM B · {TEAM_NAMES[1].toUpperCase()}</Text>
        {[1, 3].map((player) => <View key={player} style={styles.bidRow}><Text style={styles.bidPlayer}>{PLAYER_NAMES[player]}</Text><Text style={styles.bidValue}>{callLabel(player)}</Text></View>)}</View>
    </View>
    {game.bidder != null && <Text style={styles.contractCallout}>CONTRACT · {PLAYER_NAMES[game.bidder]} bid {game.bid} {game.phase === 'result' ? game.won ? '· MADE' : '· MISSED' : '· IN PLAY'}</Text>}
  </View>;
}

export default function GamePage({ game, hand, totals, dealsPlayed, contractStats, playableCards, canRevealRang, mustDiscard, submitHumanBid, chooseTrump, playHumanCard, revealTrump, dealNextHand, restartGame }) {
  const phaseLabel = game.phase === 'preview' ? 'REVIEW YOUR CARDS' : game.phase === 'bidding' ? 'BIDDING' : game.phase === 'trump' ? 'CHOOSE THE RANG'
    : game.phase === 'result' ? 'HAND COMPLETE' : `TRICK ${game.trickNo + 1} OF 13`;
  const phaseInfo = game.phase === 'preview' ? 'Take 5 seconds to review your first five cards.'
    : game.phase === 'playing' ? game.trump ? `Rang revealed · ${game.trump}` : 'Rang is hidden'
    : game.phase === 'bidding' ? `${PLAYER_NAMES[game.bidTurn]}'s turn · current high ${game.bid > 7 ? game.bid : '—'}`
      : game.phase === 'result' ? `${game.won ? 'Contract made' : 'Contract missed'} · ${game.trickWins[0]} : ${game.trickWins[1]}` : 'Pick a suit for your hidden trump';
  return <ScrollView contentContainerStyle={styles.page}>
    <Scoreboard totals={totals} dealsPlayed={dealsPlayed} contractStats={contractStats} onRestart={restartGame} />
    <View style={styles.bidBar}><View><Text style={styles.phaseLabel}>{phaseLabel}</Text><Text style={styles.phaseSub}>{phaseInfo}</Text></View>
      {canRevealRang && <Pressable style={[styles.revealButton, mustDiscard && styles.revealButtonUrgent]} onPress={revealTrump}><Text style={styles.revealText}>REVEAL RANG</Text></Pressable>}
    </View>
    <HandStatus game={game} />
    <TrickTable game={game} />
    <BidTracker game={game} />
    {['preview', 'bidding', 'trump'].includes(game.phase) && <View style={styles.panel}>
      <Text style={styles.panelTitle}>{game.phase === 'preview' ? 'REVIEW YOUR FIRST FIVE' : game.phase === 'trump' ? 'YOUR FIRST FIVE · PICK YOUR RANG' : 'YOUR FIRST FIVE'}</Text>
      <CardFan cards={hand} disabled />
    </View>}
    {game.phase === 'bidding' && game.bidTurn === 0 && <BidPanel game={game} onBid={submitHumanBid} />}
    {game.phase === 'trump' && <TrumpPanel onChooseTrump={chooseTrump} />}
    {game.phase === 'result' && <ResultPanel game={game} onDealNext={dealNextHand} />}
    {game.phase === 'playing' && <PlayerHand game={game} hand={hand} playableCards={playableCards} onPlayCard={playHumanCard} mustDiscard={mustDiscard} />}
    <HandHistory game={game} />
    <RulesSummary />
    <Text style={styles.footer}>RANG · A FOUR PLAYER TRICK TAKING GAME</Text>
  </ScrollView>;
}
