import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createReceiptSession,receiptStorageName} from '../site/join/receipt-session.js';
const memory=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}};
const key='a'.repeat(48), other='b'.repeat(48);
test('existing session is retained; remembering is explicit and supports reopening',()=>{
 const tab=memory(),device=memory();tab.setItem(receiptStorageName,JSON.stringify({key,confirmed:true}));
 const session=createReceiptSession(tab,device,()=>1000);
 assert.deepEqual(session.load(),{key,confirmed:true,remembered:false});
 assert.equal(createReceiptSession(memory(),device,()=>1000).load(),null);
 session.save(key,true,true);
 assert.equal(createReceiptSession(memory(),device,()=>1001).load().key,key);
 session.save(other,true,false);
 assert.equal(createReceiptSession(memory(),device,()=>1001).load(),null);
 assert.equal(session.load().key,other);
 session.clear();assert.equal(session.load(),null);
});
test('expired, malformed, unavailable storage never silently creates an account',()=>{
 const tab=memory(),device=memory();const session=createReceiptSession(tab,device,()=>0);
 session.save(key,true,true);
 assert.equal(createReceiptSession(memory(),device,()=>31*86400000).load(),null);
 const bad={getItem(){throw Error()},setItem(){throw Error()},removeItem(){throw Error()}};
 assert.equal(createReceiptSession(bad,bad).load(),null);
 assert.equal(createReceiptSession(bad,bad).save(key,true,true),false);
 tab.setItem(receiptStorageName,'{invalid');assert.equal(session.load(),null);
});
