import { getAuth, signInWithCustomToken, GoogleAuthProvider, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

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
  const result = await signInWithPopup(auth, provider);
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

const bridgeEnabled = false;

export async function prescribingDatabase(status) {
  const app = getApps().find(candidate => candidate.name === 'nurse-prescribing') ||
    initializeApp(firebaseConfig, 'nurse-prescribing');
  const auth = getAuth(app);
  await auth.authStateReady();
  const primary = window.CEP_FIREBASE_AUTH.currentUser;
  if (!primary) throw Error('Please reopen CEP and sign in.');
  if (!auth.currentUser) {
    try {
      if (!bridgeEnabled) throw Error('Bridge pending deployment');
      const idToken = await primary.getIdToken();
      const response = await fetch('https://us-central1-nurse-prescribing-notes.cloudfunctions.net/npresSession', {
        method: 'POST', headers: { Authorization: 'Bearer ' + idToken },
        cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12000)
      });
      if (!response.ok) throw Error('NPress session unavailable');
      const { token } = await response.json();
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
