import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const backend=process.env.ZSC_TEST_BACKEND_ROOT;
if(!backend)throw Error('Set ZSC_TEST_BACKEND_ROOT to the isolated v14 source checkout. No production data is used.');
const {default:worker}=await import(pathToFileURL(path.join(backend,'dist/server/index.js')));
const {createLocalDb,migrate}=await import(pathToFileURL(path.join(backend,'local-d1.mjs')));
import {createReceiptSession} from '../../site/join/receipt-session.js';
import {createLoginRequest} from '../../site/join/login-request.js';
const memory=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}};
test('v14 Worker + same-code return login, all three routes, remembered and non-remembered',async t=>{
 const db=createLocalDb();t.after(()=>db.close());await migrate(db);
 const codes=Object.fromEntries(['captain','member','solo'].map(r=>[r,randomBytes(24).toString('hex')]));
 let writes=0;const reads=[];
 async function api(action,key,payload){
  if(action==='enroll')writes++;else reads.push(action);
  const r=await worker.fetch(new Request('https://entry.test/api/registration/'+action,{method:'POST',headers:{Origin:'https://shengjunqi.github.io','Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify(payload)}),{DB:db});
  assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),'https://shengjunqi.github.io');return r.json();
 }
 const profile={school:'仅本地测试',year:'大一',age:20,region:'微信区',gameId:'test-only',rank:'星耀',score:'1000',primary:'打野'};
 const captain=await api('enroll',codes.captain,{route:'captain',name:'本地队长',contact:'test-only',teamName:'本地测试队',profile,recruitment:{incomplete:true,open:true}});
 const expected={captain};
 for(const route of ['member','solo'])expected[route]=await api('enroll',codes[route],{route,name:'本地'+route,contact:'test-only',profile,joinCode:captain.joinCode});
 for(const route of ['captain','member','solo'])for(const remember of [false,true]){
  const tab=memory(),device=memory();createReceiptSession(tab,device).save(codes[route],true,remember);
  let shown=0;
  const view={start(){},show(state,key){shown++;assert.equal(key,codes[route]);assert.equal(state.id,expected[route].id);assert.equal(state.teamId,expected[route].teamId);assert.equal(state.captain,route==='captain');},success(){},failure(m){assert.fail(m);},finish(){}};
  // Refresh retains session; a closed tab loses it unless the user opted in.
  assert.equal(await createLoginRequest(api,view)(createReceiptSession(tab,device).load().key,true),true);
  const reopened=createReceiptSession(memory(),device).load();assert.equal(Boolean(reopened),remember);
  assert.equal(await createLoginRequest(api,view)(reopened?.key||codes[route],!!reopened),true);
  // Separate manual original-code login, never enrollment.
  assert.equal(await createLoginRequest(api,view)(codes[route]),true);assert.equal(shown,3);
 }
 assert.equal(writes,3);assert.equal(reads.length,18);assert.ok(reads.every(x=>x==='state'));
 assert.equal(await db.prepare('SELECT COUNT(*) n FROM entrants').first('n'),3);
 assert.equal(await db.prepare('SELECT COUNT(*) n FROM teams').first('n'),1);
});
