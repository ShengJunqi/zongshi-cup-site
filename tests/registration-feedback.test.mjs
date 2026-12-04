import {test} from 'node:test';
import assert from 'node:assert/strict';
import {teamApi} from '../site/join/registration-api.js';

test('unconfirmed requests explain the current action without retrying or losing HTTP errors', async () => {
  const original=globalThis.fetch;
  let calls=0;
  try {
    globalThis.fetch=async()=>{calls++;throw new TypeError('Failed to fetch');};
    for(const [action,payload,pattern] of [
      ['enroll',{},/暂时无法确认报名是否成功/],
      ['state',{},/暂时无法读取你的报名/],
      ['invite',{},/暂时无法确认邀请是否发出/],
      ['conversation',{message:'测试留言'},/暂时无法确认留言是否发送成功/],
      ['conversation',{},/暂时加载不了留言/],
    ]) {
      const before=calls;
      await assert.rejects(teamApi(action,'a'.repeat(48),payload),error=>{
        assert.match(error.message,pattern);
        assert.doesNotMatch(error.message,/报名失败|收件服务|查询码/);
        return true;
      });
      assert.equal(calls,before+1,'a wording change must not retry a write');
    }
    globalThis.fetch=async()=>new Response('<html>Unavailable</html>',{status:503,headers:{'Content-Type':'text/html'}});
    await assert.rejects(teamApi('enroll','a'.repeat(48),{}),/暂时无法确认报名是否成功/);
    globalThis.fetch=async()=>Response.json({error:'服务器内部错误'},{status:503});
    await assert.rejects(teamApi('state','a'.repeat(48),{}),error=>error.status===503&&error.message.includes('暂时无法读取你的报名'));
    globalThis.fetch=async()=>Response.json({error:'没有找到这个登录码对应的报名。'},{status:404});
    await assert.rejects(teamApi('state','a'.repeat(48),{}),error=>error.status===404&&error.message==='没有找到这个登录码对应的报名。');
  } finally {globalThis.fetch=original;}
});
