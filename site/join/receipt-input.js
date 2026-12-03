// Accept copied receipt files without weakening server-side authentication.
export function parseReceipt(value) {
  const text = String(value ?? '').trim();
  const compact = text.replace(/\s/g, '').toLowerCase();
  if (/^[a-f0-9]{48}$/.test(compact)) return compact;
  const matches = [...text.matchAll(/(?:^|[^a-zA-Z0-9])([a-fA-F0-9]{48})(?![a-zA-Z0-9])/g)];
  const keys = [...new Set(matches.map(match => match[1].toLowerCase()))];
  if (keys.length === 1) return keys[0];
  if (keys.length > 1) throw Error('粘贴内容中有多份回执，请只保留你自己的那一份。');
  if (/^[a-f0-9]{24}$/.test(compact)) throw Error('这是队员入队码，不能登录队长账号。请使用自己的48位私人报名回执；丢失后联系赛务补发。');
  if (/^[a-f0-9]{64}$/.test(compact)) throw Error('这不是可登录的私人回执。请使用报名时保存的48位回执，或联系赛务补发。');
  throw Error('未找到完整的48位私人回执。可以粘贴回执文件全文；如果没保存，请点下方“找回登录”，不要重复报名。');
}
