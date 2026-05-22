/*
吉利汽车签到 - 严格固定设备防风控版 (修复优化版)
仅支持 Node.js / 青龙面板
更新日期: 2026-05-06

【修复内容】
✅ CryptoJS 加载失败保护
✅ httpRequest 超时逻辑优化  
✅ sendMsg 路径兼容性增强

====================================
# 青龙环境变量配置
geely_val={"token":"xxx","devicesn":"xxx"}
geely_val1={"token":"xxx","devicesn":"xxx"}
...(最多支持 geely_val20)
====================================
*/

const $ = new Env('吉利汽车签到');
const _key = 'geely_val';
const CK_List = [];

// 读取账号
const mainCK = $.toObj(getEnv(_key));
if (mainCK) CK_List.push(mainCK);
for (let i = 1; i <= 20; i++) {
  const ck = $.toObj(getEnv(`${_key}${i}`));
  if (ck) CK_List.push(ck);
}

$.messages = [];

// 🔧 固定设备指纹库
const DEVICE_POOL = [
  { name: "Xiaomi 11 Ultra", ua: "Mozilla/5.0 (Linux; Android 14; M2102K1C Build/UKQ1.240624.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.7499.146 Mobile Safari/537.36/android/geelyApp" },
  { name: "HUAWEI Mate 60 Pro", ua: "Mozilla/5.0 (Linux; Android 14; ALN-AL00 Build/HUAWEIALN-AL00_14.0.0.128; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.7339.207 Mobile Safari/537.36/android/geelyApp" },
  { name: "OPPO Find X7 Ultra", ua: "Mozilla/5.0 (Linux; Android 14; PHZ110 Build/UKQ1.230924.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.7339.207 Mobile Safari/537.36/android/geelyApp" },
  { name: "vivo X100 Pro", ua: "Mozilla/5.0 (Linux; Android 14; V2309A Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.7339.207 Mobile Safari/537.36/android/geelyApp" },
  { name: "Samsung S24 Ultra", ua: "Mozilla/5.0 (Linux; Android 14; SM-S9280 Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.7339.207 Mobile Safari/537.36/android/geelyApp" },
  { name: "Honor Magic6 Pro", ua: "Mozilla/5.0 (Linux; Android 14; BVL-N49 Build/MagicOS8.0.0.128; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.7339.207 Mobile Safari/537.36/android/geelyApp" },
  { name: "OnePlus 12", ua: "Mozilla/5.0 (Linux; Android 14; PJD110 Build/UKQ1.230924.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.7339.207 Mobile Safari/537.36/android/geelyApp" },
  { name: "Realme GT5 Pro", ua: "Mozilla/5.0 (Linux; Android 14; RMX3851 Build/UKQ1.230924.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.7339.207 Mobile Safari/537.36/android/geelyApp" },
  { name: "Redmi K70 Pro", ua: "Mozilla/5.0 (Linux; Android 14; 23127RK46C Build/UKQ1.230917.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.7339.207 Mobile Safari/537.36/android/geelyApp" },
  { name: "iQOO 12 Pro", ua: "Mozilla/5.0 (Linux; Android 14; V2307A Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.7339.207 Mobile Safari/537.36/android/geelyApp" },
  { name: "Xiaomi 14", ua: "Mozilla/5.0 (Linux; Android 14; 2312DRA50C Build/UKQ1.230917.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.7339.207 Mobile Safari/537.36/android/geelyApp" },
  { name: "HUAWEI Pura 70 Ultra", ua: "Mozilla/5.0 (Linux; Android 14; URN-AL00 Build/HUAWEIURN-AL00_14.0.0.128; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.7339.207 Mobile Safari/537.36/android/geelyApp" },
  { name: "OPPO Reno11 Pro", ua: "Mozilla/5.0 (Linux; Android 14; PHU110 Build/UKQ1.230924.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.7339.207 Mobile Safari/537.36/android/geelyApp" },
  { name: "vivo X Fold3 Pro", ua: "Mozilla/5.0 (Linux; Android 14; V2351A Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.7339.207 Mobile Safari/537.36/android/geelyApp" },
  { name: "Samsung Z Fold6", ua: "Mozilla/5.0 (Linux; Android 14; SM-F9560 Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.7339.207 Mobile Safari/537.36/android/geelyApp" }
];

function getFixedDevice(accountIndex) {
  return DEVICE_POOL[(accountIndex - 1) % DEVICE_POOL.length];
}

async function main(accIdx, token, devicesn, device) {
  const tag = CK_List.length > 1 ? `【账号${accIdx}·${device.name}】` : '';
  if (!token || !devicesn) { pushMsg(`${tag}❌参数不完整`); return; }

  $.token = token; $.devicesn = devicesn; $.device = device;

  try {
    const res = await $.http.get('https://itunes.apple.com/cn/lookup?id=1518762715');
    $.appversion = $.toObj(res?.body)?.results?.[0]?.version || '3.25.0';
  } catch { $.appversion = '3.25.0'; }

  await signIn(tag);
  await getSignMsg(tag);
  await summary(tag);
}

async function signIn(tag) {
  const url = 'https://app.geely.com/api/v1/userSign/sign/risk';
  const ts = Math.floor(Date.now() / 1000);
  const body = `{"cId":"BLqo2nmmoPgGuJtFDWlUjRI2b1b","ts":"${ts}"}`;
  const signStr = `cId=BLqo2nmmoPgGuJtFDWlUjRI2b1b&ts=${ts}0]3K@'9MK+6Jf`;
  const sign = CryptoJS.MD5(signStr).toString();

  const headers = {
    'X-Data-Sign': sign, 'appVersion': $.appversion, 'deviceSN': $.devicesn,
    'sweet_security_info': $.toStr({ appVersion: $.appversion, deviceUUID: $.devicesn, geelyDeviceId: $.devicesn }),
    'token': $.token, 'platform': 'Android', 'User-Agent': $.device.ua, 'Content-Type': 'application/json'
  };
  const { message } = await httpRequest({ url, body, headers, method: 'POST' });
  pushMsg(`${tag}签到：${message}`);
}

async function getSignMsg(tag) {
  const url = 'https://app.geely.com/api/v1/userSign/getSignMsg';
  const d = new Date();
  const body = `{"year":"${d.getFullYear()}","month":"${d.getMonth() + 1}"}`;
  const { code, data } = await httpRequest({ url, body, headers: { token: $.token, 'Content-Type': 'application/json', 'User-Agent': $.device.ua }, method: 'POST' });
  if (code === 'success') pushMsg(`${tag}累计签到：${data?.continuousSignDay || 0}天`);
}

async function summary(tag) {
  const url = 'https://app.geely.com/api/v1/growthSystem/energyBody/summary';
  const { code, data } = await httpRequest({ url, headers: { appVersion: $.appversion, deviceSN: $.devicesn, token: $.token, platform: 'Android', 'User-Agent': $.device.ua } });
  if (code === 'success') pushMsg(`${tag}能量体：${parseFloat(data?.total || 0)}`);
}

// ✅ 修复: httpRequest 超时逻辑优化
async function httpRequest(options) {
  const timeout = options._timeout || 15000;
  const method = (options.method || 'GET').toUpperCase();
  const url = new URL(options.url);
  const isPost = method === 'POST';

  const requestPromise = new Promise((resolve) => {
    const req = (url.protocol === 'https:' ? require('https') : require('http')).request({
      hostname: url.hostname, 
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: url.pathname + url.search, 
      method, 
      headers: options.headers || {}, 
      timeout
    }, res => {
      let data = ''; 
      res.on('data', c => data += c);
      res.on('end', () => {
        try { resolve($.toObj(data) || { code: 'success', data: {}, message: 'OK' }); }
        catch { resolve({ code: 'success', data: {}, message: 'OK' }); }
      });
    });
    req.on('error', e => resolve({ code: 'error', message: e.message }));
    req.on('timeout', () => { 
      req.destroy(); 
      resolve({ code: 'error', message: '请求超时' }); 
    });
    if (isPost && options.body) req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
    req.end();
  });

  const timeoutPromise = new Promise(resolve => {
    setTimeout(() => resolve({ code: 'error', message: '请求超时 (兜底)' }), timeout + 1000);
  });

  return Promise.race([requestPromise, timeoutPromise]);
}

// ✅ 修复: CryptoJS 加载失败保护 + 执行入口校验
!(async () => {
  if (CK_List.length === 0) throw new Error('❌请配置 geely_val 环境变量');
  
  CryptoJS = await loadCryptoJS();
  if (!CryptoJS) throw new Error('❌ CryptoJS 加载失败，请执行: pnpm install crypto-js');
  
  $.log(`🔔 检测到 ${CK_List.length} 个账号 | 策略: 固定设备防风控`);

  for (let i = 0; i < CK_List.length; i++) {
    const { token, devicesn } = CK_List[i];
    const dev = getFixedDevice(i + 1);
    $.log(`\n========== 账号 ${i + 1}/${CK_List.length} [${dev.name}] ==========`);
    await main(i + 1, token, devicesn, dev);
    if (i < CK_List.length - 1) await $.wait(2000 + Math.random() * 3000);
  }
})().catch(e => { $.messages.push(e.message || e); $.logErr(e); })
  .finally(async () => { await sendMsg($.messages.join('\n').trim()); $.done(); });

function pushMsg(m) { if (m?.trim()) { $.messages.push(m.trim()); $.log(m.trim()); } }

function getEnv(...keys) { 
  for (let k of keys) { 
    if ($.isNode()) { 
      const v = process.env[k] || process.env[k.toUpperCase()] || process.env[k.toLowerCase()]; 
      if (v) return v; 
    } else { 
      const v = $.getdata(k); 
      if (v) return v; 
    } 
  } 
}

// ✅ 修复: CryptoJS 加载增强
async function loadCryptoJS() { 
  if ($.isNode()) {
    try { return require('crypto-js'); } 
    catch (e) { $.log(`⚠️ crypto-js 模块加载失败: ${e.message}`); }
  }
  return new Promise(r => {
    $.getScript('https://cdn.jsdelivr.net/npm/crypto-js@4.2.0/crypto-js.min.js')
      .then(s => { 
        eval(s); 
        r(global.CryptoJS || CryptoJS); 
      })
      .catch(e => { 
        $.log('❌ 请执行: pnpm install crypto-js'); 
        r(null); 
      });
  });
}

// ✅ 修复: sendMsg 路径兼容性增强
async function sendMsg(msg) { 
  if (!msg) return; 
  if ($.isNode()) {
    const notifyPaths = [
      './sendNotify',
      './utils/sendNotify', 
      './ql/sendNotify',
      '/ql/data/scripts/utils/sendNotify'
    ];
    for (const path of notifyPaths) {
      try {
        await require(path).sendNotify($.name, msg);
        return;
      } catch (e) {
        // 继续尝试下一个路径
      }
    }
    // 所有路径失败，降级输出
    $.log(`📢 ${$.name}\n${msg}`);
  } else { 
    $.msg($.name, '', msg); 
  } 
}

// ==========================================
// 标准青龙 Env 框架 (保持不变)
// ==========================================
function Env(name) {
  return new class {
    constructor(n) { this.name = n; this.logs = []; this.startTime = Date.now(); this.log(`🔔${n}, 开始!`); }
    isNode() { return typeof process !== 'undefined' && process.versions?.node; }
    toObj(s, d = null) { try { return JSON.parse(s); } catch { return d; } }
    toStr(o, d = null) { try { return JSON.stringify(o); } catch { return d; } }
    getdata(k) { return this.isNode() ? (this._data = this._data || this._loadData(), this._data[k]) : null; }
    setdata(v, k) { if (this.isNode()) { this._data = this._data || this._loadData(); this._data[k] = v; this._saveData(); return true; } return false; }
    _loadData() { try { const fs = require('fs'), p = require('path'), f = p.resolve('box.dat'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : {}; } catch { return {}; } }
    _saveData() { try { require('fs').writeFileSync(require('path').resolve('box.dat'), JSON.stringify(this._data || {})); } catch {} }
    log(...args) { const m = args.join(' '); this.logs.push(m); console.log(m); }
    logErr(e) { this.log(`❗️${this.name}错误:`, e.message || e); }
    wait(ms) { return new Promise(r => setTimeout(r, ms)); }
    msg(t, s, b) { this.log(`📢 ${t} ${s} ${b}`.trim()); }
    getScript(url) { return new Promise((resolve, reject) => { require('https').get(url, res => { let d = ''; res.on('data', c => d += c); res.on('end', () => resolve(d)); }).on('error', reject); }); }
    http = { get: (o, c) => this._req(o, 'GET', c), post: (o, c) => this._req(o, 'POST', c) };
    _req(opts, method, cb) { const url = new URL(typeof opts === 'string' ? opts : opts.url); const http = require(url.protocol === 'https:' ? 'https' : 'http'); const req = http.request({ hostname: url.hostname, port: url.port || 443, path: url.pathname + url.search, method, headers: typeof opts === 'object' ? opts.headers : {} }, res => { let d = ''; res.on('data', c => d += c); res.on('end', () => { const resp = { statusCode: res.statusCode, body: d }; cb && cb(null, resp, d); }); }); req.on('error', e => cb && cb(e)); req.end(); }
    done() { const cost = ((Date.now() - this.startTime) / 1000).toFixed(2); this.log(`🔔${this.name}, 结束! 🕛 ${cost}秒`); if (this.isNode()) process.exit(0); }
  }(name);
}