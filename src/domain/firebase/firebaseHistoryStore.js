import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from './firebaseClient';

function userMatchesCollection(uid) {
  if (!auth?.currentUser || auth.currentUser.uid !== uid) {
    throw new Error('A matching signed-in Firebase user is required.');
  }
  return collection(db, 'users', uid, 'matches');
}

export async function loadCloudHistory(uid) {
  const matches = userMatchesCollection(uid);
  const result = await getDocs(query(matches, orderBy('date', 'desc'), limit(100)));
  return result.docs.map((match) => ({ ...match.data(), id: match.id }));
}

export async function saveCloudResult(uid, result) {
  const matches = userMatchesCollection(uid);
  await setDoc(doc(matches, result.id), result);
}

export async function clearCloudHistory(uid) {
  const matches = userMatchesCollection(uid);
  let result;
  do {
    result = await getDocs(query(matches, limit(100)));
    await Promise.all(result.docs.map((match) => deleteDoc(match.ref)));
  } while (result.size === 100);
}
