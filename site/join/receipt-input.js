// Accept copied receipt files without weakening server-side authentication.
export function parseReceipt(value) {
  const text = String(value ?? '').trim();
  const compact = text.replace(/\s/g, '').toLowerCase();
  if (/^[a-f0-9]{48}$/.test(compact)) return compact;
  const matches = [...text.matchAll(/(?:^|[^a-zA-Z0-9])([a-fA-F0-9]{48})(?![a-zA-Z0-9])/g)];
  const keys = [...new Set(matches.map(match => match[1].toLowerCase()))];
  if (keys.length === 1) return keys[0];
  if (keys.length > 1) throw Error('粘贴了多个登录码，请只保留你自己的那个。');
  if (/^[a-f0-9]{24}$/.test(compact)) throw Error('这是入队码，不能用来登录。请填写自己的 48 位登录码；找不到就点“忘了登录码？”。');
  if (/^[a-f0-9]{64}$/.test(compact)) throw Error('这个码不能用来登录。请填写报名时保存的 48 位登录码，或联系工作人员补发。');
  throw Error('登录码不完整，应为 48 位。可以直接粘贴下载文件里的全部内容；没保存就点“忘了登录码？”，先不要重新报名。');
}
