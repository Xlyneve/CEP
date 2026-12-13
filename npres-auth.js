import {GoogleAuthProvider, signInWithPopup, reauthenticateWithPopup, reauthenticateWithRedirect, getRedirectResult, signInWithCredential, signOut} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
const returnKey='cep-npres-auth-return-v1';
const allowedEmail='xeve06@gmail.com';
async function approved(auth,user){
  if(!user?.emailVerified||String(user.email||'').toLowerCase()!==allowedEmail){
    await signOut(auth);
    throw new Error('This Google account is not authorized.');
  }
}
async function connect(auth,result){
  const token=GoogleAuthProvider.credentialFromResult(result)?.accessToken;
  if(!token)throw new Error('Google did not return a sign-in credential. Please try again.');
  const signedIn=await signInWithCredential(auth,GoogleAuthProvider.credential(null,token));
  await approved(auth,signedIn.user);
}
export async function signInPrescribing(auth,hasUnsavedEdits=false){
  const provider=new GoogleAuthProvider();
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(!ios){const result=await signInWithPopup(auth,provider);await approved(auth,result.user);return true;}
  await window.CEP_AUTH_READY;
  const primary=window.CEP_FIREBASE_AUTH;
  if(!primary?.currentUser)throw new Error('Please sign in to Xlyneve first, then reopen NPress.');
  await approved(primary,primary.currentUser);
  if(primary.config?.authDomain===location.host){
    if(hasUnsavedEdits)throw new Error('Save or copy your unfinished edits before signing in again.');
    // Only a timestamp is kept: no notes, medication data or credentials.
    sessionStorage.setItem(returnKey,String(Date.now()));
    try{await reauthenticateWithRedirect(primary.currentUser,provider);}catch(error){sessionStorage.removeItem(returnKey);throw error;}
    return false;
  }
  await connect(auth,await reauthenticateWithPopup(primary.currentUser,provider));
  return true;
}
export async function finishPrescribingSignIn(auth){
  const pending=sessionStorage.getItem(returnKey);
  if(!pending)return;
  sessionStorage.removeItem(returnKey);
  if(!Number.isFinite(Number(pending))||Date.now()-Number(pending)>600000||Number(pending)>Date.now())return;
  await window.CEP_AUTH_READY;
  const primary=window.CEP_FIREBASE_AUTH;
  if(!primary?.currentUser)throw new Error('Please sign in to Xlyneve again.');
  await approved(primary,primary.currentUser);
  const result=await getRedirectResult(primary);
  if(!result)throw new Error('Google sign-in was not completed. Please try again.');
  await connect(auth,result);
}
