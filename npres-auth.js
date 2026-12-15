import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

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
import { getFirestore, doc, collection, getDocFromServer, getDocsFromServer, runTransaction } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyC1a4YDhJ3LAlqxIs9u5LrZ64Dp--jbIYM",
  authDomain: "nurse-prescribing-notes.firebaseapp.com",
  projectId: "nurse-prescribing-notes",
  storageBucket: "nurse-prescribing-notes.firebasestorage.app",
  messagingSenderId: "12133511320",
  appId: "1:12133511320:web:114f6eb1c28ea2813b20ed",
  measurementId: "G-540TZ8HK1G",
};


export async function prepareTransfer(destination, table, notes) {
  const app = getApps().find(candidate => candidate.name === 'nurse-prescribing') ||
    initializeApp(firebaseConfig, 'nurse-prescribing');
  const auth = getAuth(app);
  await auth.authStateReady();
  return async () => {
    if (!auth.currentUser) await signInPrescribing(auth);
    else await approved(auth, auth.currentUser);
    const source = getFirestore(app);
    const [meds, panel] = await Promise.all([
      getDocFromServer(doc(source, 'medications', 'medTable')),
      getDocFromServer(doc(source, 'personalNotes', 'notesPanel'))
    ]);
    const data = meds.data() || {};
    if (!Array.isArray(data.rows)) {
      const legacy = await getDocsFromServer(collection(source, 'medications'));
      data.rows = legacy.docs.flatMap(item => {
        const row = item.data();
        if (Array.isArray(row.rows)) return row.rows;
        return row.medication || row.title || row.firstLine || row.dosage || row.notes ? [row] : [];
      });
      if (!data.rows.length) throw Error('No medication list found in the original NPress database.');
    }
    const panelData = panel.exists() ? panel.data() : { notes: [] };
    if (!Array.isArray(panelData.notes)) throw Error('Unrecognized notes format. Transfer stopped.');
    await runTransaction(destination, async tx => {
      const existing = await Promise.all([tx.get(table), tx.get(notes)]);
      if (existing.some(item => item.exists())) throw Error('CEP already has NPress data. Reload the page.');
      tx.set(table, data);
      tx.set(notes, panelData);
    });
  };
}
