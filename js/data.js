// =========================================================
//  data.js：資料、方案、案件狀態
//  資料都存在 localStorage（之後可以換成 Supabase / Firebase）
// =========================================================

// ------------------ 案件狀態（依順序）
const STATUS = [
    "草稿",
    "詢價中",
    "討論中",
    "待簽約",
    "已簽約",
    "設計中",
    "修改 1",
    "修改 2",
    "修改 3",
    "完成交付",
    "結案"
];

// ------------------ 設計師方案（點選就開通，不串金流）
// points：[文字, 有沒有]，方案卡會顯示 ✓ 或 ✕
const PLANS = [
    {
        id: "free",
        name: "免費版",
        en: "FREE",
        price: 0,
        fee: 0.015,
        svcLimit: 3,
        esign: false,
        trial: 3, // 免費試用：前 3 次可以線上簽約
        desc: "先試試看接案流程",
        points: [
            ["報價單、案件編號、進度查詢", true],
            ["詢價收件匣＋未讀提醒", true],
            ["給委託人的備註", true],
            ["前 3 次線上簽約免費試用", true],
            ["第 4 次起改用合約模板（列印簽名）", true],
            ["最多上架 3 項服務", true],
            ["每筆成交收 1.5% 服務費（試用也收）", true],
            ["線上簽約不限次數", false],
            ["PRO 標章", false]
        ]
    },
    {
        id: "pro",
        name: "Pro 版",
        en: "PRO",
        price: 99,
        fee: 0,
        svcLimit: Infinity,
        esign: true,
        desc: "固定接案的個人設計師",
        points: [
            ["免費版的全部功能", true],
            ["線上簽約不限次數，簽完內容鎖定", true],
            ["不收服務費", true],
            ["服務項目不限數量", true],
            ["公開頁顯示 PRO 標章", true],
            ["「找接案者」排在最前面", false]
        ]
    },
    {
        id: "biz",
        name: "商業版",
        en: "BUSINESS",
        price: 299,
        fee: 0,
        svcLimit: Infinity,
        esign: true,
        desc: "工作室、設計公司",
        points: [
            ["Pro 版的全部功能", true],
            ["線上手寫簽約，簽完內容鎖定", true],
            ["不收服務費、服務不限數量", true],
            ["「找接案者」排在最前面", true],
            ["公開頁顯示認證工作室標章", true]
        ]
    }
];

// ------------------ 服務分類（跟首頁「誰適合用」一樣）
const CATS = [
    { id: "graphic", name: "平面設計" },
    { id: "illust", name: "插畫" },
    { id: "brand", name: "品牌／Logo" },
    { id: "web", name: "網頁設計" },
    { id: "custom", name: "客製化商品" },
    { id: "handmade", name: "手作" }
];

function catName(id) {
    let cat = CATS.find(function (c) {
        return c.id === id;
    });
    return cat ? cat.name : "其他";
}

function planOf(user) {
    return PLANS.find(function (p) {
        return p.id === user?.plan;
    });
}

// ------------------ 讀取資料
let users = loadData("users", []);
let cases = loadData("cases", []);
let me = loadData("me", null);

// 第一次打開：放示範案件 A-0001（示範帳號在 demo.js）
if (users.length === 0) {
    cases.push({
        id: "A-0001",
        owner: "demo@demo.com",
        title: "Logo 設計",
        desc: "咖啡店品牌 Logo，含黑白與彩色版本",
        cname: "小美",
        cemail: "xiaomei@example.com",
        items: [
            { n: "Logo 設計", p: 8000 },
            { n: "名片設計", p: 2000 }
        ],
        start: "2026-12-01",
        end: "2026-12-20",
        rev: 2,
        pay: "訂金 50%，完稿後付尾款",
        note: "",
        status: "設計中",
        sign: null,
        feeRate: 0,
        esign: true,
        memo: "初稿預計 12/10 寄出，會先給 3 個方向讓你挑。",
        memoAt: "12/1",
        log: [
            { s: "討論中", t: "11/28", n: "" },
            { s: "設計中", t: "12/1", n: "開始發想" }
        ]
    });
}

// 舊的服務沒有分類：先放進「平面設計」
users.forEach(function (u) {
    (u.services || []).forEach(function (s) {
        if (!s.cat) s.cat = s.name.includes("Logo") ? "brand" : "graphic";
    });
});

// 補上示範帳號與示範服務（DEMO_USERS 在 demo.js）
DEMO_USERS.forEach(function (demo) {
    let u = findUser(demo.email);
    if (!u) return users.push(demo);
    if (demo.plan) u.plan = demo.plan;
    (demo.services || []).forEach(function (s) {
        let has = (u.services || []).some(function (x) {
            return x.id === s.id;
        });
        if (!has) u.services = (u.services || []).concat(s);
    });
});

// 舊版示範案件的備註（那時免費版還不能線上簽約）
cases.forEach(function (c) {
    if (c.owner === "web@demo.com" && c.esign === false) {
        delete c.esign;
        c.memo = "報價單已經開好，可以直接在網站上線上簽名。";
    }
});

// 補上示範案件（同一位設計師還沒有案件才加）
DEMO_CASES.forEach(function (demo) {
    let has = cases.some(function (c) {
        return c.owner === demo.owner;
    });
    if (!has) cases.push(Object.assign({ id: newCaseId() }, demo));
});

if (me) {
    me =
        users.find(function (u) {
            return u.email === me.email;
        }) || null;
}
saveData("users", users);
saveData("cases", cases);

// ------------------ 找資料
function findUser(email) {
    return users.find(function (u) {
        return u.email === email;
    });
}

function findCase(id) {
    return cases.find(function (c) {
        return c.id === id;
    });
}

function newCaseId() {
    return "A-" + String(cases.length + 1).padStart(4, "0");
}

function saveMe() {
    saveData("users", users);
    saveData("me", me);
}

// ------------------ 案件金額
function subTotal(c) {
    let sum = 0;
    c.items.forEach(function (item) {
        sum += item.p;
    });
    return sum;
}

function rushFee(c) {
    return c.rush > 1 ? Math.round(subTotal(c) * (c.rush - 1)) : 0;
}

function caseTotal(c) {
    return subTotal(c) + rushFee(c);
}

// 平台服務費：生成報價單時記下當時方案的費率
function feeRateOf(c) {
    if (c.feeRate !== undefined) return c.feeRate;
    let plan = planOf(findUser(c.owner));
    return plan ? plan.fee : 0;
}

// ------------------ 線上簽約
// 這位設計師已經用線上簽約簽好幾份
function eSignUsed(email) {
    return cases.filter(function (c) {
        return c.owner === email && c.sign;
    }).length;
}

// 免費版還剩幾次試用（Pro／商業版回傳 Infinity）
function eSignLeft(email) {
    let plan = planOf(findUser(email));
    if (!plan) return 0;
    if (plan.esign) return Infinity;
    return Math.max(0, plan.trial - eSignUsed(email));
}

// 這個案件能不能線上簽約：
// - 開報價單時是 Pro／商業版 → 可以
// - 免費版 → 這個帳號的 3 次試用還沒用完才可以
function canESign(c) {
    if (c.esign === true) return true;
    return eSignLeft(c.owner) > 0;
}

// 用掉幾次修改：「修改 2」→ 2
function usedRev(c) {
    let m = c.status.match(/修改 (\d)/);
    return m ? Number(m[1]) : 0;
}

function isDone(c) {
    return c.status === "完成交付" || c.status === "結案";
}

// 設計師還沒看過的新詢價
function newInquiryCount() {
    if (!me) return 0;
    return cases.filter(function (c) {
        return c.owner === me.email && c.status === "詢價中" && !c.inquiry?.read;
    }).length;
}
