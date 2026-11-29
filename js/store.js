// =========================================================================
// ON WAY – Unified Store, Auth (SHA-256), Orders & Cloud Sync Engine
// Works out-of-the-box locally AND syncs live across all devices with Firebase RTDB
// =========================================================================
window.ONWAY_STORE = (function () {
  const LS_MENU = "onway_pro_menu_v6";
  const LS_SETTINGS = "onway_pro_settings_v2";
  const LS_ORDERS = "onway_pro_orders_v2";
  const LS_CLOUD = "onway_pro_cloud_v2";
  const LS_AUTH_SESSION = "onway_pro_mgr_session_v2";
  const LS_PW_OVERRIDE = "onway_pro_pw_hash_v2";
  const LS_THEME = "onway_pro_theme_v2";

  // Pure JS SHA-256 fallback so password login works even on file:// without HTTPS
  function sha256Fallback(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = "";
    const words = [];
    const asciiBitLength = ascii.length * 8;
    const hash = [];
    const k = [];
    let primeCounter = 0;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += "\x80";
    while ((ascii.length % 64) - 56) ascii += "\x00";
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (let j = 0; j < words.length; ) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i] +
          (w[i] =
            i < 16
              ? w[i]
              : (w[i - 16] +
                  (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                  w[i - 7] +
                  (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
                0);
        const temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash.unshift((temp1 + temp2) | 0);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? "0" : "") + b.toString(16);
      }
    }
    return result;
  }

  async function sha256(str) {
    try {
      if (window.crypto && window.crypto.subtle) {
        const buf = new TextEncoder().encode(str);
        const digest = await window.crypto.subtle.digest("SHA-256", buf);
        return Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
      }
    } catch (_) {}
    return sha256Fallback(unescape(encodeURIComponent(str)));
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getCloudConfig() {
    const baseUrl = (window.ONWAY_CONFIG && window.ONWAY_CONFIG.firebaseDbUrl) || "";
    const baseAuth = (window.ONWAY_CONFIG && window.ONWAY_CONFIG.firebaseAuthParam) || "";
    try {
      const saved = JSON.parse(localStorage.getItem(LS_CLOUD) || "null");
      if (saved && saved.firebaseDbUrl) return saved;
    } catch (_) {}
    return { firebaseDbUrl: baseUrl.replace(/\/+$/, ""), firebaseAuthParam: baseAuth };
  }

  function saveCloudConfig(url, authParam) {
    const clean = (url || "").trim().replace(/\/+$/, "");
    const obj = { firebaseDbUrl: clean, firebaseAuthParam: (authParam || "").trim() };
    localStorage.setItem(LS_CLOUD, JSON.stringify(obj));
    return obj;
  }

  function cloudEndpoint(path) {
    const cfg = getCloudConfig();
    if (!cfg.firebaseDbUrl) return null;
    const authQ = cfg.firebaseAuthParam ? `?auth=${encodeURIComponent(cfg.firebaseAuthParam)}` : "";
    return `${cfg.firebaseDbUrl}/${path}.json${authQ}`;
  }

  async function cloudGet(path) {
    const url = cloudEndpoint(path);
    if (!url) return null;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error("Cloud GET failed: " + res.status);
    return res.json();
  }

  async function cloudPut(path, data) {
    const url = cloudEndpoint(path);
    if (!url) return false;
    const res = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Cloud PUT failed: " + res.status);
    return true;
  }

  async function cloudPost(path, data) {
    const url = cloudEndpoint(path);
    if (!url) return null;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Cloud POST failed: " + res.status);
    return res.json();
  }

  async function cloudPatch(path, data) {
    const url = cloudEndpoint(path);
    if (!url) return false;
    const res = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Cloud PATCH failed: " + res.status);
    return true;
  }

  async function cloudDelete(path) {
    const url = cloudEndpoint(path);
    if (!url) return false;
    const res = await fetch(url, { method: "DELETE" });
    if (!res.ok) throw new Error("Cloud DELETE failed: " + res.status);
    return true;
  }

  // ---- SETTINGS ----
  function getLocalSettings() {
    const defaults = clone(window.ONWAY_CONFIG || {});
    try {
      const saved = JSON.parse(localStorage.getItem(LS_SETTINGS) || "null");
      if (saved) return Object.assign(defaults, saved);
    } catch (_) {}
    return defaults;
  }

  async function loadSettings() {
    const local = getLocalSettings();
    try {
      const remote = await cloudGet("settings");
      if (remote && typeof remote === "object") {
        const merged = Object.assign(local, remote);
        localStorage.setItem(LS_SETTINGS, JSON.stringify(merged));
        return merged;
      }
    } catch (_) {}
    return local;
  }

  async function saveSettings(newSettings) {
    const merged = Object.assign(getLocalSettings(), newSettings);
    localStorage.setItem(LS_SETTINGS, JSON.stringify(merged));
    try {
      await cloudPut("settings", merged);
    } catch (_) {}
    return merged;
  }

  // ---- MENU ----
  function getLocalMenu() {
    try {
      const saved = JSON.parse(localStorage.getItem(LS_MENU) || "null");
      if (saved && Array.isArray(saved.items) && saved.items.length) return saved;
    } catch (_) {}
    return clone(window.ONWAY_DEFAULT_MENU);
  }

  async function loadMenu() {
    const local = getLocalMenu();
    try {
      const remote = await cloudGet("menu");
      if (remote && Array.isArray(remote.items) && remote.items.length) {
        const defMap = {};
        ((window.ONWAY_DEFAULT_MENU && window.ONWAY_DEFAULT_MENU.items) || []).forEach(i => { defMap[i.id] = i.image; });
        remote.items.forEach(i => { if (!i.image && defMap[i.id]) i.image = defMap[i.id]; });
        localStorage.setItem(LS_MENU, JSON.stringify(remote));
        return remote;
      }
    } catch (_) {}
    return local;
  }

  async function saveMenu(menuObj) {
    menuObj.updatedAt = new Date().toISOString();
    localStorage.setItem(LS_MENU, JSON.stringify(menuObj));
    try {
      await cloudPut("menu", menuObj);
    } catch (_) {}
    return menuObj;
  }

  // ---- ORDERS ----
  function getLocalOrders() {
    try {
      const arr = JSON.parse(localStorage.getItem(LS_ORDERS) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveLocalOrders(orders) {
    localStorage.setItem(LS_ORDERS, JSON.stringify(orders));
  }

  async function loadOrders() {
    const local = getLocalOrders();
    try {
      const remote = await cloudGet("orders");
      if (remote && typeof remote === "object") {
        const arr = Object.entries(remote).map(([key, val]) =>
          Object.assign({ _key: key }, val)
        );
        arr.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        saveLocalOrders(arr);
        return arr;
      }
    } catch (_) {}
    return local.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  function generateOrderCode() {
    const now = new Date();
    const tail = String(now.getTime()).slice(-4);
    const rnd = Math.floor(10 + Math.random() * 89);
    return `OW-${tail}${rnd}`;
  }

  async function createOrder(orderData) {
    const order = Object.assign(
      {
        orderCode: generateOrderCode(),
        createdAt: Date.now(),
        isoDate: new Date().toISOString(),
        status: "new", // new | prep | out | done | cancel
        source: "website",
      },
      orderData
    );

    const local = getLocalOrders();
    local.unshift(order);
    saveLocalOrders(local);

    try {
      const res = await cloudPost("orders", order);
      if (res && res.name) {
        order._key = res.name;
        saveLocalOrders(local);
      }
    } catch (_) {}

    return order;
  }

  async function updateOrderStatus(orderCode, newStatus) {
    const orders = getLocalOrders();
    const target = orders.find((o) => o.orderCode === orderCode);
    if (!target) return orders;
    target.status = newStatus;
    target.updatedAt = Date.now();
    saveLocalOrders(orders);

    try {
      if (target._key) {
        await cloudPatch(`orders/${target._key}`, { status: newStatus, updatedAt: target.updatedAt });
      }
    } catch (_) {}
    return orders;
  }

  async function deleteOrder(orderCode) {
    let orders = getLocalOrders();
    const target = orders.find((o) => o.orderCode === orderCode);
    orders = orders.filter((o) => o.orderCode !== orderCode);
    saveLocalOrders(orders);
    try {
      if (target && target._key) await cloudDelete(`orders/${target._key}`);
    } catch (_) {}
    return orders;
  }

  // ---- SECURITY / MANAGER AUTH ----
  async function getExpectedPasswordHash() {
    // Check cloud override first, then local override, then config.js hash
    const localOverride = localStorage.getItem(LS_PW_OVERRIDE);
    const configHash = (window.ONWAY_CONFIG && window.ONWAY_CONFIG.managerPasswordHash) || "";
    try {
      const remoteHash = await cloudGet("auth/managerPasswordHash");
      if (remoteHash && typeof remoteHash === "string" && remoteHash.length === 64) {
        localStorage.setItem(LS_PW_OVERRIDE, remoteHash);
        return remoteHash;
      }
    } catch (_) {}
    return localOverride || configHash;
  }

  async function verifyManagerPassword(plainPassword) {
    const enteredHash = await sha256((plainPassword || "").trim());
    const expected = await getExpectedPasswordHash();
    if (enteredHash === expected) {
      sessionStorage.setItem(LS_AUTH_SESSION, expected);
      return true;
    }
    return false;
  }

  function isManagerAuthenticated() {
    const sess = sessionStorage.getItem(LS_AUTH_SESSION);
    return Boolean(sess && sess.length === 64);
  }

  function logoutManager() {
    sessionStorage.removeItem(LS_AUTH_SESSION);
  }

  async function changeManagerPassword(newPlainPassword) {
    const newHash = await sha256(newPlainPassword.trim());
    localStorage.setItem(LS_PW_OVERRIDE, newHash);
    sessionStorage.setItem(LS_AUTH_SESSION, newHash);
    try {
      await cloudPut("auth/managerPasswordHash", newHash);
    } catch (_) {}
    return newHash;
  }

  // ---- THEME ----
  function initTheme() {
    const saved = localStorage.getItem(LS_THEME) || "light";
    document.documentElement.setAttribute("data-theme", saved);
    return saved;
  }

  function toggleTheme() {
    const curr = document.documentElement.getAttribute("data-theme") || "light";
    const next = curr === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(LS_THEME, next);
    return next;
  }

  // ---- CLOUD TEST & FULL PUSH ----
  async function testCloudConnection(url, authParam) {
    const clean = (url || "").trim().replace(/\/+$/, "");
    if (!clean || !clean.startsWith("https://")) {
      return { ok: false, msg: "أدخل رابط Firebase صحيح يبدأ بـ https://" };
    }
    const q = authParam ? `?auth=${encodeURIComponent(authParam.trim())}` : "";
    try {
      const res = await fetch(`${clean}/ping.json${q}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ok: true, ts: Date.now() }),
      });
      if (res.ok) return { ok: true, msg: "تم الاتصال بقاعدة البيانات السحابية بنجاح! ✅" };
      return { ok: false, msg: `تعذر الاتصال (كود ${res.status}) — تأكد من إعدادات Rules في Firebase.` };
    } catch (e) {
      return { ok: false, msg: "فشل الاتصال بالشبكة أو الرابط غير صحيح." };
    }
  }

  async function pushAllToCloud() {
    const menu = getLocalMenu();
    const settings = getLocalSettings();
    const pw = localStorage.getItem(LS_PW_OVERRIDE) || (window.ONWAY_CONFIG && window.ONWAY_CONFIG.managerPasswordHash);
    await cloudPut("menu", menu);
    await cloudPut("settings", settings);
    if (pw) await cloudPut("auth/managerPasswordHash", pw);
    return true;
  }

  return {
    sha256,
    getCloudConfig,
    saveCloudConfig,
    testCloudConnection,
    pushAllToCloud,
    getLocalSettings,
    loadSettings,
    saveSettings,
    getLocalMenu,
    loadMenu,
    saveMenu,
    getLocalOrders,
    loadOrders,
    createOrder,
    updateOrderStatus,
    deleteOrder,
    verifyManagerPassword,
    isManagerAuthenticated,
    logoutManager,
    changeManagerPassword,
    initTheme,
    toggleTheme,
  };
})();
