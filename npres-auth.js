import { GoogleAuthProvider, signInWithPopup, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

const allowedEmail = 'xeve06@gmail.com';

async function approved(auth, user) {
  if (!user?.emailVerified || String(user.email || '').toLowerCase() !== allowedEmail) {
    await signOut(auth);
    throw new Error('This Google account is not authorized.');
  }
}

export async function signInPrescribing(auth) {
  // Open from the tap itself. Google credentials issued for CEP cannot sign in to NPress.
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ login_hint: allowedEmail });
  const result = await signInWithPopup(auth, provider);
  await approved(auth, result.user);
}

export async function restorePrescribingSession(auth) {
  await auth.authStateReady();
  if (auth.currentUser) await approved(auth, auth.currentUser);
}
