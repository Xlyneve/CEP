'use strict';
const { onRequest } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const cep = initializeApp({projectId: 'cepx-f9d2a'});
const target = initializeApp({
  projectId: 'nurse-prescribing-notes',
  serviceAccountId: 'npres-signer@nurse-prescribing-notes.iam.gserviceaccount.com'
}, 'prescribing');
const account = 'xeve06@gmail.com';
const origins = ['https://cepx-f9d2a.firebaseapp.com','https://cepx-f9d2a.web.app','https://xlyneve.github.io'];

exports.npresSession = onRequest({
  region: 'us-central1', cors: origins, invoker: 'public', maxInstances: 1, timeoutSeconds: 30,
  serviceAccount: 'npres-session@cepx-f9d2a.iam.gserviceaccount.com'
}, async (req, res) => {
  res.set('Cache-Control','no-store');
  if (process.env.GCLOUD_PROJECT !== 'cepx-f9d2a') return res.sendStatus(503);
  if (req.method !== 'POST' || !origins.includes(req.get('Origin'))) return res.sendStatus(403);
  const match = /^Bearer (\S+)$/.exec(req.get('Authorization') || '');
  if (!match) return res.sendStatus(401);
  let identity;
  try {
    identity = await getAuth(cep).verifyIdToken(match[1], true);
  } catch (error) {
    console.warn('CEP verification failed', error.code);
    return res.sendStatus(401);
  }
  if (identity.email !== account || identity.email_verified !== true ||
      identity.firebase?.sign_in_provider !== 'google.com') return res.sendStatus(403);
  try {
    const auth = getAuth(target);
    const user = await auth.getUserByEmail(account);
    const google = user.providerData.find(p => p.providerId === 'google.com');
    if (!user.emailVerified || user.disabled || !google?.uid ||
        !identity.firebase.identities?.['google.com']?.includes(google.uid)) return res.sendStatus(403);
    const token = await auth.createCustomToken(user.uid);
    return res.json({token});
  } catch (error) {
    console.warn('NPress authentication failed', error.code);
    return res.sendStatus(503);
  }
});
