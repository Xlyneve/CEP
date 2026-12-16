import { initializeAuth, inMemoryPersistence, signInWithCustomToken, GoogleAuthProvider, signInWithPopup, browserPopupRedirectResolver, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

const allowedEmail = 'xeve06@gmail.com';

async function approved(auth, user) {
  if (!user?.emailVerified || String(user.email || '').toLowerCase() !== allowedEmail) {
    await signOut(auth);
    throw new Error('This Google account is not authorized.');
  }
}

async function signInPrescribing(auth) {
  // Open from the tap itself. Google credentials issued for CEP cannot sign in to NPress.
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ login_hint: allowedEmail });
  const result = await signInWithPopup(auth, provider, browserPopupRedirectResolver);
  await approved(auth, result.user);
}


import { initializeApp, getApps } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyC1a4YDhJ3LAlqxIs9u5LrZ64Dp--jbIYM",
  authDomain: "nurse-prescribing-notes.firebaseapp.com",
  projectId: "nurse-prescribing-notes",
  storageBucket: "nurse-prescribing-notes.firebasestorage.app",
  messagingSenderId: "12133511320",
  appId: "1:12133511320:web:114f6eb1c28ea2813b20ed",
  measurementId: "G-540TZ8HK1G",
};

async function requestSession(primary, status) {
  const idToken = await primary.getIdToken();
  for (const delay of [0, 1200, 3200]) {
    if (delay) {
      status.textContent = 'Reconnecting to CEP…';
      await new Promise(resolve => setTimeout(resolve, delay));
    }
    if (window.CEP_FIREBASE_AUTH.currentUser?.uid !== primary.uid) throw Error('CEP session changed.');
    let response;
    try {
      response = await fetch('https://us-central1-cepx-f9d2a.cloudfunctions.net/npresSession', {
        method: 'POST', headers: { Authorization: 'Bearer ' + idToken },
        cache: 'no-store', redirect: 'error', credentials: 'omit',
        referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000)
      });
    } catch (error) {
      // A throttled cross-origin preflight surfaces as a network error.
      if (error.name === 'TypeError' && navigator.onLine) continue;
      throw error;
    }
    if (response.ok) return response.json();
    if (![429, 502, 503, 504].includes(response.status)) break;
  }
  throw Error('NPress session unavailable');
}

export async function prescribingDatabase(status) {
  const app = getApps().find(candidate => candidate.name === 'nurse-prescribing') ||
    initializeApp(firebaseConfig, 'nurse-prescribing');
  // Keep the NPress session scoped to this page. CEP remains the persistent login.
  const auth = initializeAuth(app, { persistence: inMemoryPersistence });
  await auth.authStateReady();
  const primary = window.CEP_FIREBASE_AUTH.currentUser;
  if (!primary) throw Error('Please reopen CEP and sign in.');
  if (!auth.currentUser) {
    try {
      const { token } = await requestSession(primary, status);
      await signInWithCustomToken(auth, token);
    } catch {
      status.textContent = 'Automatic sign-in unavailable. ';
      const button = document.createElement('button');
      button.textContent = 'Sign in to NPress with Google';
      status.append(button);
      await new Promise(resolve => {
        button.onclick = async () => {
          button.disabled = true;
          try {
            await signInPrescribing(auth);
            resolve();
          } catch (error) {
            status.firstChild.textContent = error.message + ' ';
            button.disabled = false;
          }
        };
      });
    }
  }
  await approved(auth, auth.currentUser);
  if (window.CEP_FIREBASE_AUTH.currentUser?.uid !== primary.uid) throw Error('CEP session changed.');
  status.textContent = 'Loading medication data…';
  return getFirestore(app);
}
