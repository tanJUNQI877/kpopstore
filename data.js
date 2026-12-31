/* 共用数据层（只管读写，不管界面）。模拟用：数据只存在本浏览器，不安全。 */
const Store = (() => {
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem("sj_" + k)) ?? d } catch (e) { return d } };
  const write = (k, v) => { try { localStorage.setItem("sj_" + k, JSON.stringify(v)); return true } catch (e) { return false } };
  const clean = s => String(s ?? "").replace(/[<>"'&`]/g, "").trim().slice(0, 80);
  const DEMO = [
    { u: "customer", p: "demo123", role: "customer", on: true },
    { u: "admin", p: "demo123", role: "admin", on: true },
    { u: "super", p: "demo123", role: "super", on: true }];
  const users = () => read("users", DEMO);
  const current = () => users().find(x => x.u === read("session", "") && x.on) || null;
  // 每次写入前重新读取最新数据，避免 admin 和 super 互相覆盖
  const update = (k, d, fn) => { const v = read(k, d); fn(v); return write(k, v) };
  const log = text => update("log", [], l => { l.unshift({ t: new Date().toLocaleString(), who: current()?.u || "-", text: clean(text) }); l.length = Math.min(l.length, 100) });
  return {
    clean, users, current, log, update, read,
    products: seed => read("products", null) || (seed && write("products", seed), seed || []),
    orders: () => read("orders", []),
    login(u, p) { const x = users().find(x => x.u === u && x.p === p && x.on); if (x) write("session", x.u); return x || null },
    logout: () => write("session", ""),
    register(u) {
      u = clean(u).toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(u) || users().some(x => x.u === u)) return false;
      update("users", DEMO, l => l.push({ u, p: "demo123", role: "customer", on: true }));
      return write("session", u);
    },
    reset: () => Object.keys(localStorage).filter(k => k.startsWith("sj_")).forEach(k => localStorage.removeItem(k))
  };
})();
