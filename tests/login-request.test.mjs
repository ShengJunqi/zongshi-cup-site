import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLoginRequest } from '../site/join/login-request.js';
import { createReceiptSession } from '../site/join/receipt-session.js';
const key='a'.repeat(48);
const memory=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}};
function fixture(api,show=()=>{}) {
 const events=[];
 const login=createLoginRequest(api,{
  start:a=>events.push(['start',a]),show,
  success:a=>events.push(['success',a]),
  failure:(message,a)=>events.push(['failure',message,a]),finish:()=>events.push(['finish']),
 });
 return {login,events};
}
test('same original code works across refresh, close/reopen and manual login, with either remember choice',async()=>{
 for(const remember of [false,true]){
  const device=memory(),tab=memory(),session=createReceiptSession(tab,device);
  session.save(key,true,remember);
  const calls=[];
  const api=async(action,k,payload)=>{calls.push({action,k,payload});return {id:'isolated',name:'测试选手'};};
  const show=(state,k)=>{assert.equal(state.name,'测试选手');assert.equal(k,key);};
  const refresh=createReceiptSession(tab,device).load();
  assert.equal(await fixture(api,show).login(refresh.key,true),true);
  const reopened=createReceiptSession(memory(),device).load();
  assert.equal(Boolean(reopened),remember);
  assert.equal(await fixture(api,show).login(reopened?.key||key,Boolean(reopened)),true);
  assert.equal(await fixture(api,show).login(key),true);
  assert.equal(calls.length,3);
  assert.ok(calls.every(c=>c.action==='state'&&c.k===key));
 }
});
test('pending login has feedback, rejects duplicate clicks and finishes after success',async()=>{
 let resolve;let calls=0;
 const {login,events}=fixture(()=>{calls++;return new Promise(r=>resolve=r);});
 const first=login(key);
 assert.deepEqual(events,[['start',false]]);
 assert.equal(await login(key),false);assert.equal(calls,1);
 resolve({});assert.equal(await first,true);
 assert.deepEqual(events,[['start',false],['success',false],['finish']]);
});
test('failed auto restoration retains session and original code for a read-only manual retry',async()=>{
 const tab=memory(),device=memory(),session=createReceiptSession(tab,device);session.save(key,true,true);
 const calls=[];
 const {login,events}=fixture(async(action,k)=>{calls.push([action,k]);if(calls.length===1)throw Error('暂时无法读取你的报名');return {};});
 assert.equal(await login(session.load().key,true),false);
 assert.equal(session.load().key,key);assert.equal(session.load().confirmed,true);
 assert.deepEqual(events[1],['failure','暂时无法读取你的报名',true]);
 assert.equal(await login(key),true);
 assert.deepEqual(calls,[['state',key],['state',key]]);
});
test('rendering error is distinguished from authentication failure and always releases the button',async()=>{
 const {login,events}=fixture(async()=>({}),()=>{throw Error('technical DOM exception');});
 assert.equal(await login(key),false);
 assert.match(events[1][1],/报名已找到，但页面没有显示完整/);
 assert.deepEqual(events.at(-1),['finish']);
});
