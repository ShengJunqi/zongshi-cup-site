export const receiptStorageName = "zongshi-cup-site:s2:private-entry";
const deviceStorageName = receiptStorageName + ":device";
const lifetime = 30 * 24 * 60 * 60 * 1000;
const valid = value => value && /^[a-f0-9]{48}$/.test(value.key);
function read(storage, key) { try { return JSON.parse(storage.getItem(key)); } catch { return null; } }
function remove(storage, key) { try { storage.removeItem(key); } catch { /* Manual receipt login remains usable. */ } }
export function createReceiptSession(session, device, now = Date.now) {
  return {
    load() {
      const tab = read(session, receiptStorageName);
      const persisted = read(device, deviceStorageName);
      const usable = valid(persisted) && Number.isFinite(persisted.expiresAt) && persisted.expiresAt > now();
      if (persisted && !usable) remove(device, deviceStorageName);
      if (valid(tab)) return {...tab, remembered: Boolean(usable && persisted.key === tab.key)};
      return usable ? {...persisted, remembered:true} : null;
    },
    save(key, confirmed, rememberDevice) {
      const record = {key, confirmed:confirmed === true};
      if (!valid(record)) return this.clear();
      try { session.setItem(receiptStorageName, JSON.stringify(record)); } catch { /* May be disabled. */ }
      if (!rememberDevice) { remove(device, deviceStorageName); return false; }
      try {
        device.setItem(deviceStorageName, JSON.stringify({...record, expiresAt:now()+lifetime}));
        return true;
      } catch { return false; }
    },
    clear() { remove(session, receiptStorageName); remove(device, deviceStorageName); return false; }
  };
}
