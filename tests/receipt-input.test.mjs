import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseReceipt} from '../site/join/receipt-input.js';

const key = '0123456789abcdef'.repeat(3);
test('accepts original, uppercase, wrapped and downloaded-file receipts', () => {
  for (const value of [key, '  '+key.toUpperCase()+'\n', key.slice(0,24)+'\n'+key.slice(24),
    '宗师杯 S2 · 私人报名回执（请勿公开）\n选手\n队名\n'+key+'\n登录：https://shengjunqi.github.io/zongshi-cup-site/join/#account']) {
    assert.equal(parseReceipt(value),key);
  }
});
test('does not mistake invitation codes or database hashes for a receipt', () => {
  assert.throws(()=>parseReceipt('a'.repeat(24)),/入队码/);
  assert.throws(()=>parseReceipt('a'.repeat(64)),/不能用来登录/);
  for (const invalid of ['', 'a'.repeat(47), 'a'.repeat(49), 'x'+key, key+'g']) {
    assert.throws(()=>parseReceipt(invalid),/登录码不完整/);
  }
});
test('refuses ambiguous receipts instead of logging in as a different entrant', () => {
  assert.throws(()=>parseReceipt(key+'\n'+'b'.repeat(48)),/多个登录码/);
  assert.equal(parseReceipt(key+'\n'+key),key);
});
