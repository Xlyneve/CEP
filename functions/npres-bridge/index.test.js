const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

async function run({verified=true, google='same', disabled=false, origin='https://cepx-f9d2a.firebaseapp.com', bearer='valid'}={}) {
  const email='xeve06@gmail.com';
  const ctx={exports:{},process:{env:{GCLOUD_PROJECT:'cepx-f9d2a'}},require(name){
    if(name==='firebase-functions/v2/https') return {onRequest:(_,fn)=>fn};
    if(name==='firebase-admin/app') return {initializeApp:opts=>opts?.projectId||'target'};
    if(name==='firebase-admin/auth') return {getAuth:project=>project==='cepx-f9d2a'?{
      async verifyIdToken(token,checkRevoked){
        assert.equal(checkRevoked,true);
        if(token!=='valid') throw Error();
        return {email,email_verified:verified,firebase:{sign_in_provider:'google.com',identities:{'google.com':['same']}}};
      }
    }:{
      getUserByEmail:async()=>({uid:'original',emailVerified:true,disabled,providerData:[{providerId:'google.com',uid:google}]}),
      createCustomToken:async uid=>'session-'+uid
    }};
  }};
  vm.runInNewContext(fs.readFileSync(__dirname+'/index.js','utf8'),ctx);
  return ctx.exports.npresSession({method:'POST',get:key=>key==='Origin'?origin:'Bearer '+bearer},
    {set(){},sendStatus:n=>n,json:data=>data.token});
}
test('uses existing prescribing UID for matching Google identity',async()=>assert.equal(await run(),'session-original'));
test('rejects invalid token',async()=>assert.equal(await run({bearer:'invalid'}),401));
for (const options of [{verified:false},{google:'different'},{disabled:true},{origin:'https://example.org'}])
  test('rejects '+JSON.stringify(options),async()=>assert.equal(await run(options),403));
