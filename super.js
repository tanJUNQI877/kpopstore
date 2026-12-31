/* Super Admin 专用界面：独立写的一套（分页式），功能包含 admin 全部 + 账号、记录、重置。 */
(function SuperConsole() {
  if (Store.current()?.role !== "super") { location.replace("login.html"); return }
  const el = id => document.getElementById(id);
  const catalog = [["c", "alb", "小卡 / 专辑卡"], ["c", "pob", "小卡 / 特典卡"], ["a", "mini", "专辑 / 迷你"], ["a", "full", "专辑 / 正规"], ["l", "stick", "手灯"], ["l", "acc", "手灯配件"], ["m", "key", "周边 / 挂件"], ["m", "plush", "周边 / 玩偶"], ["s", "sleeve", "收纳 / 卡套"], ["s", "binder", "收纳 / 卡册"]];
  const boys = ["BTS", "SEVENTEEN", "Stray Kids", "ENHYPEN", "TXT"], girls = ["BLACKPINK", "BABYMONSTER", "TWICE", "aespa", "IVE", "LE SSERAFIM"];
  const orderStates = ["待付款", "已付款", "已寄出"];
  const pages = { goods: "商品", upload: "上架", orders: "订单", staff: "账号", history: "操作记录", system: "系统" };
  let page = "goods", note = "";

  function compress(file) {
    return createImageBitmap(file).then(bmp => {
      const scale = Math.min(1, 500 / Math.max(bmp.width, bmp.height));
      const cv = Object.assign(document.createElement("canvas"), { width: bmp.width * scale, height: bmp.height * scale });
      cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
      return cv.toDataURL("image/jpeg", .8);
    });
  }
  const views = {
    goods: () => Store.products().map((g, n) => g[13] ? "" : `<form class="row" data-item="${n}">${g[11] ? `<img class="t" src="${g[11]}" alt="">` : `<span class="t"></span>`}<b>${g[12] || (catalog.find(c => c[1] === g[10]) || [])[2] + " " + g[0]}<br><small>${g[1] || "不分团体"}</small></b>
      <input name="cost" type="number" step="0.01" min="0.01" value="${g[2]}" aria-label="价格"><input name="qty" type="number" min="0" value="${g[3]}" aria-label="库存"><button value="keep">保存</button><button value="hide" class="ghost">下架</button></form>`).join("") || "<p>请先打开一次商店首页载入示例商品。</p>",
    upload: () => `<form id="sx-new"><select name="kind">${catalog.map((c, n) => `<option value="${n}">${c[2]}</option>`).join("")}</select><select name="team"><option value="">不分团体</option>${[...boys, ...girls].map(t => `<option>${t}</option>`).join("")}</select><input name="title" placeholder="商品名称" required><input name="cost" type="number" step="0.01" min="0.01" placeholder="价格 RM" required><input name="qty" type="number" min="0" placeholder="库存" required><label>照片 <input name="pic" type="file" accept="image/*"></label><button>上架</button></form>`,
    orders: () => Store.orders().map(o => `<div class="row"><b>#${o.id} ${o.user} · RM ${o.total.toFixed(2)}<br><small>${o.items}<br>${o.name} · ${o.phone} · ${o.addr}</small></b><select data-bill="${o.id}">${orderStates.map((s, n) => `<option value="${n}" ${n === o.st ? "selected" : ""}>${s}</option>`).join("")}</select></div>`).join("") || "<p>还没有订单。</p>",
    staff: () => `<form id="sx-staff"><input name="login" placeholder="新 admin 用户名" required><button>添加 admin</button></form><small>模拟版密码固定 demo123。</small>` + Store.users().map(a => `<div class="row ${a.on ? "" : "off"}"><b>${a.u}<br><small>${a.role}</small></b>${a.role === "super" ? "" : `<button class="ghost" data-flip="${a.u}">${a.on ? "停用" : "启用"}</button>`}</div>`).join(""),
    history: () => Store.read("log", []).map(h => `<div class="row"><b>${h.text}<br><small>${h.who} · ${h.t}</small></b></div>`).join("") || "<p>还没有记录。</p>",
    system: () => `<p>清除本浏览器里的全部模拟数据（商品、订单、账号）。</p><button id="sx-reset">重置演示</button>`
  };
  function paint() {
    el("sx-nav").innerHTML = Object.entries(pages).map(([k, v]) => `<button data-page="${k}" class="${k === page ? "" : "ghost"}">${v}</button>`).join("");
    el("sx-view").innerHTML = `<div class="card"><p role="status">${note}</p>${views[page]()}</div>`;
    note = "";
  }
  el("sx-nav").addEventListener("click", ev => { const k = ev.target.dataset.page; if (k) { page = k; paint() } });
  el("sx-view").addEventListener("submit", async ev => {
    ev.preventDefault();
    const form = ev.target, data = new FormData(form);
    if (form.dataset.item !== undefined) {
      const n = +form.dataset.item, hide = ev.submitter.value === "hide";
      if (hide && !confirm("确定下架？")) return;
      Store.update("products", [], l => { if (hide) l[n][13] = true; else { l[n][2] = +data.get("cost"); l[n][3] = Math.floor(+data.get("qty")) } });
      Store.log((hide ? "下架" : "修改") + "商品 #" + n); note = "已更新。";
    } else if (form.id === "sx-new") {
      let pic = "";
      try { if (data.get("pic").size) pic = await compress(data.get("pic")) } catch (err) { note = "这张图片读不了。"; return paint() }
      const [kind, sub] = catalog[data.get("kind")], team = data.get("team"), title = Store.clean(data.get("title"));
      if (!title) { note = "请填写名称。"; return paint() }
      const saved = Store.update("products", [], l => l.push(["N" + l.length, team, +data.get("cost"), Math.floor(+data.get("qty")), "#d9ccff", "#ffc2da", "♥", boys.includes(team) ? "b" : girls.includes(team) ? "g" : "", kind, "new", sub, pic, title, false]));
      if (saved) { Store.log("上架 " + title); note = "已上架。" } else note = "浏览器空间满了。";
    } else if (form.id === "sx-staff") {
      const login = Store.clean(data.get("login")).toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(login) || Store.users().some(a => a.u === login)) note = "用户名不合格或已存在。";
      else { Store.update("users", Store.users(), l => l.push({ u: login, p: "demo123", role: "admin", on: true })); Store.log("添加 admin " + login); note = "已添加。" }
    }
    paint();
  });
  el("sx-view").addEventListener("change", ev => { const id = +ev.target.dataset.bill; if (!id) return; Store.update("orders", [], l => l.find(o => o.id === id).st = +ev.target.value); Store.log("订单 #" + id + " → " + orderStates[ev.target.value]) });
  el("sx-view").addEventListener("click", ev => {
    const who = ev.target.dataset.flip;
    if (who) { Store.update("users", Store.users(), l => { const a = l.find(a => a.u === who); a.on = !a.on }); Store.log("切换账号 " + who); paint() }
    if (ev.target.id === "sx-reset" && confirm("清除全部模拟数据？")) { Store.reset(); location.href = "login.html" }
  });
  el("sx-out").onclick = ev => { ev.preventDefault(); Store.logout(); location.href = "login.html" };
  paint();
})();
