# Rang — React Native / Expo

A four-player Rang trick-taking card game. The player sits on Team A with a bot partner, against two bot opponents. The original website also offers 502; this project implements Rang and does not include voice or chat.

## Run the app

1. Install Node.js 22.13 or newer.
2. In this folder, run `npm install`.
3. Run `npm start` and open the project in Expo Go, or use `npm run android` / `npm run ios` with the matching device tooling.

Expo Go must support this project's Expo SDK version. If your installed Expo Go reports a version mismatch, update Expo Go or use an SDK version it supports.

## Play flow

1. The dealer gives each of four seats five cards. Bidding starts clockwise after the dealer. Each seat passes or bids 8–13; all-pass defaults to 8 for the first seat after the dealer.
2. The bidder chooses a hidden rang (trump). The remaining eight cards are dealt to each seat.
3. The bidder leads. Players must follow the led suit when able. While rang is hidden, the highest card in the led suit wins. A player who cannot follow suit may reveal the rang on their turn, or just discard without revealing (a discard cannot win the trick). The bidder can reveal it at any time. A rang card only counts as trump if it was played after the reveal.
4. Once revealed, rang beats any other suit. Before reveal, each trick is counted as soon as it is won. After reveal, won tricks collect when the same player wins two tricks consecutively.
5. At the end of 13 tricks, the bidding team succeeds if it has taken at least its contract. Deal the next hand to continue; dealer rotates. Hand results are saved locally and shown in History.

The four seats are arranged as in Rang: seats 0 and 2 form a team, and seats 1 and 3 form the other. Aces are high.

## Source map

- `App.js` is the Expo entry point; it loads `src/App.js`.
- `src/pages/GamePage.js` and `src/pages/HistoryPage.js` define the two screens.
- `src/pages/AuthPage.js` provides email/password sign-in and account creation.
- `src/components/` contains reusable UI pieces such as cards, player seats, and the top bar.
- `src/data/gameConfig.js` stores player labels, suit names, and the history storage key.
- `src/domain/rang/rangEngine.js` contains deck, legal play, AI choices, trick winner, rang reveal, scoring, and contract rules.
- `src/domain/rang/useRangGame.js` coordinates bidding and bot turns for the screen.
- `src/domain/history/useMatchHistory.js` manages the local cache and sync status for hand history.
- `src/domain/auth/` handles Firebase Auth state, registration, sign-in, and sign-out.
- `src/domain/firebase/` initializes Firebase and reads/writes each signed-in user's hand history.
- `firestore.rules` restricts each account to its own hand records by Firebase UID.
- `src/presentation/` contains shared colors and React Native styles.
- `app.json` contains the Expo app identity and device presentation settings.
- `package.json` lists Expo / React Native dependencies and run scripts; `package-lock.json` locks their resolved versions.

## Notes

Hand history is cached locally with AsyncStorage and syncs to a Firestore path scoped to the signed-in user's Firebase UID. To connect your project:

1. Create a Firebase project, register a **Web app** in it, and create a Cloud Firestore database.
2. In Firebase Authentication, enable **Email/Password** sign-in. Keep **Anonymous** enabled only if you want an existing guest session to be linked into a new account.
3. Copy `.env.example` to `.env` and fill in the Firebase Web app configuration values.
4. Publish `firestore.rules` in the Firebase Console under Firestore Database → Rules.
5. Restart Expo with `npx expo start -c` so it picks up the environment variables. Create an account or sign in, then open History to check sync status.

When signing up from an existing anonymous session, the app links the email credential to that same Firebase UID so its cloud history remains available. Firebase's client configuration belongs in `.env`; never put a service-account key in a mobile app. Firestore rules limit each signed-in account to its own records. Without Firebase config, the login/signup UI remains visible and offers local-only play.

Rule reference: [SuitSaga Arena — Rang Rules](https://502-game.vercel.app/rang-rules).
