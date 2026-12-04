import { test } from 'node:test';
import assert from 'node:assert/strict';
import { submitOrRecover, submissionError } from '../site/join/submission-request.js';

const key = 'a'.repeat(48);
const data = { route:'captain', teamName:'隔离测试队' };
const state = { id:'p'+'1'.repeat(24), profile:{}, captain:true };
const missing = () => Object.assign(Error('没有找到报名'), {status:404});

test('first submission waits for the saved record; an unresolved write cannot report success', async () => {
  let resolve, completed = false;
  const calls=[];
  const promise=submitOrRecover((...args)=>{calls.push(args);return new Promise(r=>{resolve=r;});}, key, data)
    .then(value=>{completed=true;return value;});
  await Promise.resolve();
  assert.equal(completed,false);
  assert.deepEqual(calls,[['enroll',key,data]]);
  resolve(state);
  assert.equal(await promise,state);
});

test('lost success response is recovered by reading; no second registration is written', async () => {
  const calls=[];
  const api=async(action,k,payload)=>{
    calls.push([action,k,payload]);
    if(action==='enroll')throw new TypeError('response lost after save');
    return state;
  };
  await assert.rejects(submitOrRecover(api,key,data),/response lost/);
  assert.equal(await submitOrRecover(api,key,data,{hadReceipt:true}),state);
  assert.deepEqual(calls.map(c=>c[0]),['enroll','state']);
  assert.ok(calls.every(c=>c[1]===key));
});

test('uncertain lookup never submits; only an explicit not-found allows the same-key retry', async () => {
  const calls=[];
  await assert.rejects(submitOrRecover(async action=>{calls.push(action);throw Error('network');},key,data,{hadReceipt:true}),/network/);
  assert.deepEqual(calls,['state']);
  calls.length=0;
  const result=await submitOrRecover(async(action,k)=>{calls.push([action,k]);if(action==='state')throw missing();return state;},key,data,{hadReceipt:true});
  assert.equal(result,state);
  assert.deepEqual(calls,[['state',key],['enroll',key]]);
});

test('editing an existing record still saves; it is not mistaken for a duplicate signup', async () => {
  const calls=[];
  await submitOrRecover(async(...args)=>{calls.push(args);return state;},key,data,{hadReceipt:true,editing:true});
  assert.deepEqual(calls,[['enroll',key,data]]);
});

test('network and server errors remain unknown; explicit validation errors retain their explanation',()=>{
  for(const error of [Error('network'),Object.assign(Error('internal'),{status:503})]) {
    assert.equal(submissionError(error).kind,'unconfirmed');
    assert.match(submissionError(error).title,/待确认/);
    assert.doesNotMatch(submissionError(error).detail,/报名失败|报名成功了/);
    assert.match(submissionError(error,true).title,/修改结果/);
  }
  const validation=Object.assign(Error('请填写学校'),{status:400});
  assert.deepEqual(submissionError(validation),{kind:'needs-attention',title:'这次提交没有完成',detail:'请填写学校'});
});
