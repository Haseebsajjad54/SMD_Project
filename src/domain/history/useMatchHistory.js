import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HISTORY_STORAGE_KEY, PLAYER_NAMES } from '../../data/gameConfig';
import { clearCloudHistory, loadCloudHistory, saveCloudResult } from '../firebase/firebaseHistoryStore';
import { firebaseConfigured } from '../firebase/firebaseClient';

export function useMatchHistory(userId = null) {
  const [history, setHistory] = useState([]);
  const [syncStatus, setSyncStatus] = useState('checking');
  const historyRef = useRef([]);
  const storageKey = userId ? `${HISTORY_STORAGE_KEY}.${userId}` : HISTORY_STORAGE_KEY;
  const cloudEnabled = firebaseConfigured && Boolean(userId);

  const commitHistory = useCallback(async (items) => {
    historyRef.current = items;
    setHistory(items);
    try {
      await AsyncStorage.setItem(storageKey, JSON.stringify(items));
    } catch (_) {
      // Keep this session usable if the device cache cannot be written.
    }
  }, [storageKey]);

  useEffect(() => {
    let active = true;

    async function initializeHistory() {
      let localHistory = [];
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        if (raw) {
          localHistory = JSON.parse(raw).map((entry) => ({
            ...entry,
            bidderIndex: Number.isInteger(entry.bidderIndex) ? entry.bidderIndex : PLAYER_NAMES.indexOf(entry.bidder),
          }));
        }
      } catch (_) {
        localHistory = [];
      }
      if (!active) return;
      historyRef.current = localHistory;
      setHistory(localHistory);

      if (!cloudEnabled) {
        setSyncStatus('local');
        return;
      }

      setSyncStatus('syncing');
      try {
        const cloudHistory = await loadCloudHistory(userId);
        const cloudIds = new Set(cloudHistory.map((entry) => entry.id));
        const localOnly = localHistory.filter((entry) => !cloudIds.has(entry.id));
        await Promise.all(localOnly.map((entry) => saveCloudResult(userId, entry)));
        const merged = new Map(localHistory.map((entry) => [entry.id, entry]));
        cloudHistory.forEach((entry) => merged.set(entry.id, entry));
        const combined = [...merged.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 100);
        if (active) {
          await commitHistory(combined);
          setSyncStatus('connected');
        }
      } catch (_) {
        if (active) setSyncStatus('offline');
      }
    }

    initializeHistory();
    return () => { active = false; };
  }, [commitHistory, storageKey, cloudEnabled, userId]);

  const saveResult = useCallback(async (game) => {
    const result = { id: `${Date.now()}-${Math.random()}`, date: new Date().toISOString(), bid: game.bid,
      bidder: PLAYER_NAMES[game.bidder], bidderIndex: game.bidder, trump: game.trump || game.trumpHidden,
      tricks: [...game.trickWins], won: game.won };
    const next = [result, ...historyRef.current].slice(0, 100);
    await commitHistory(next);
    if (!cloudEnabled) return;
    setSyncStatus('syncing');
    try {
      await saveCloudResult(userId, result);
      setSyncStatus('connected');
    } catch (_) {
      setSyncStatus('offline');
    }
  }, [commitHistory, cloudEnabled, userId]);

  const clearHistory = useCallback(async () => {
    let cloudCleared = true;
    if (cloudEnabled) {
      setSyncStatus('syncing');
      try {
        await clearCloudHistory(userId);
      } catch (_) {
        cloudCleared = false;
      }
    }
    historyRef.current = [];
    setHistory([]);
    await AsyncStorage.removeItem(storageKey).catch(() => {});
    setSyncStatus(!cloudEnabled ? 'local' : cloudCleared ? 'connected' : 'offline');
  }, [storageKey, cloudEnabled, userId]);

  return { history, saveResult, clearHistory, syncStatus };
}
