/* Admin 专用界面。全部函数封在这个作用域里，不和 super.js 共享。 */
(() => {
  if (Store.current()?.role !== "admin") { location.replace("login.html"); return }
  const $ = id => document.getElementById(id);
  const TYPES = { c: ["小卡", { alb: "专辑卡", pob: "特典卡" }], a: ["专辑", { mini: "迷你专辑", full: "正规专辑" }], l: ["手灯", { stick: "手灯", acc: "手灯配件" }], m: ["周边", { key: "挂件", plush: "玩偶" }], s: ["卡片收纳", { sleeve: "卡套", binder: "卡册" }] };
  const GROUPS = { BTS: "b", SEVENTEEN: "b", "Stray Kids": "b", ENHYPEN: "b", TXT: "b", BLACKPINK: "g", BABYMONSTER: "g", TWICE: "g", aespa: "g", IVE: "g", "LE SSERAFIM": "g" };
  const STATUS = ["待付款", "已付款", "已寄出"];
  const opts = o => Object.entries(o).map(([v, n]) => `<option value="${v}">${n}</option>`).join("");
  $("type").innerHTML = opts(Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [k, v[0]])));
  const fillSub = () => $("sub").innerHTML = opts(TYPES[$("type").value][1]);
  $("type").onchange = fillSub; fillSub();
  $("grp").innerHTML = `<option value="">不分团体</option>` + Object.keys(GROUPS).map(g => `<option>${g}</option>`).join("");

  const shrink = file => new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => { const k = Math.min(1, 500 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = img.width * k; c.height = img.height * k; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src); ok(c.toDataURL("image/jpeg", .8)) };
    img.onerror = no; img.src = URL.createObjectURL(file);
  });

  function show() {
    const ps = Store.products();
    $("list").innerHTML = ps.map((p, i) => p[13] ? "" : `<div class="row">${p[11] ? `<img class="t" src="${p[11]}" alt="">` : `<span class="t"></span>`}<b>${p[12] || TYPES[p[8]][1][p[10]] + " " + p[0]}<br><small>${p[1] || TYPES[p[8]][0]}</small></b>
      RM <input type="number" step="0.01" value="${p[2]}" data-price="${i}" aria-label="价格"> 库存 <input type="number" value="${p[3]}" data-stock="${i}" aria-label="库存"><button data-save="${i}">保存</button><button class="ghost" data-del="${i}">下架</button></div>`).join("") || "<p>请先打开一次商店首页载入示例商品。</p>";
    $("orders").innerHTML = Store.orders().map(o => `<div class="row"><b>#${o.id} ${o.user} · RM ${o.total.toFixed(2)}<br><small>${o.items}<br>${o.name} · ${o.phone} · ${o.addr}</small></b><select data-order="${o.id}">${STATUS.map((s, n) => `<option value="${n}" ${n === o.st ? "selected" : ""}>${s}</option>`).join("")}</select></div>`).join("") || "<p>还没有订单。</p>";
  }
  $("add").onsubmit = async e => {
    e.preventDefault();
    let photo = "";
    try { if ($("photo").files[0]) photo = await shrink($("photo").files[0]) } catch (err) { $("msg").textContent = "这张图片读不了，请换 JPG 或 PNG。"; return }
    const price = +$("price").value, stock = Math.floor(+$("stock").value), g = $("grp").value, name = Store.clean($("name").value);
    if (!(price > 0) || !(stock >= 0) || !name) { $("msg").textContent = "请检查名称、价格和库存。"; return }
    const ok = Store.update("products", [], l => l.push(["N" + l.length, g, price, stock, "#d9ccff", "#ffc2da", "♥", GROUPS[g] || "", $("type").value, "new", $("sub").value, photo, name, false]));
    $("msg").textContent = ok ? "已上架。" : "浏览器空间满了，请下架或换小一点的图片。";
    if (ok) { Store.log("上架 " + name); e.target.reset(); fillSub(); show() }
  };
  $("list").onclick = e => {
    const d = e.target.dataset, i = d.save ?? d.del; if (i === undefined) return;
    if (d.del !== undefined && !confirm("确定下架？")) return;
    const price = +document.querySelector(`[data-price="${i}"]`).value, stock = Math.floor(+document.querySelector(`[data-stock="${i}"]`).value);
    if (d.save !== undefined && !(price > 0 && stock >= 0)) return alert("价格或库存不对");
    Store.update("products", [], l => { if (d.del !== undefined) l[i][13] = true; else { l[i][2] = price; l[i][3] = stock } });
    Store.log((d.del !== undefined ? "下架" : "修改") + "商品 #" + i); show();
  };
  $("orders").onchange = e => { const id = +e.target.dataset.order; Store.update("orders", [], l => l.find(o => o.id === id).st = +e.target.value); Store.log("订单 #" + id + " → " + STATUS[e.target.value]) };
  $("out").onclick = e => { e.preventDefault(); Store.logout(); location.href = "login.html" };
  show();
})();
