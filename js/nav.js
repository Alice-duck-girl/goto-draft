// =========================================================
//  nav.js：換頁、導覽列、身分切換
//  一個帳號、兩種身分（像蝦皮的買家／賣家）：
//  - 註冊後就是「委託人」
//  - 到「成為設計師」選方案後，才能切換成「設計師」
// =========================================================

// 要登入才能看的頁面
const LOGIN_PAGES = [
    "list",
    "new",
    "detail",
    "profile",
    "services",
    "inquiry",
    "myCases",
    "case",
    "sign"
];
// 設計師身分的頁面（要先開通方案）
const DESIGNER_PAGES = ["list", "new", "detail", "profile", "services"];
// 委託人身分的頁面
const CLIENT_PAGES = ["inquiry", "myCases", "case", "sign"];

let mode = loadData("mode", "client"); // 目前身分：client / designer
let current = "home"; // 目前頁面
let afterLogin = null; // 登入後要回去的頁面 [page, arg]

// 每一頁打開時要做的事（畫出內容）
function renderPage(page, arg) {
    if (page === "login") renderLogin();
    if (page === "plans") renderPlans();
    if (page === "list") renderList();
    if (page === "new") resetNewForm(arg);
    if (page === "detail") renderDetail(arg);
    if (page === "profile") renderProfile();
    if (page === "services") renderServices();
    if (page === "client") renderClient(arg, false);
    if (page === "case") renderClient(arg, true);
    if (page === "sign") renderSign(arg);
    if (page === "designers") renderDesigners(arg || "");
    if (page === "pub") renderPub(arg);
    if (page === "inquiry") renderInquiry(arg);
    if (page === "myCases") renderMyCases();
}

// ------------------ 換頁
function go(page, arg) {
    if (LOGIN_PAGES.includes(page) && !me) {
        afterLogin = [page, arg];
        page = "login";
    } else if (DESIGNER_PAGES.includes(page) && !me.plan) {
        page = "plans";
    }
    if (DESIGNER_PAGES.includes(page)) setMode("designer");
    if (CLIENT_PAGES.includes(page)) setMode("client");

    current = page;
    $all(".page").forEach(function (el) {
        el.hidden = el.id !== page;
    });
    renderPage(page, arg);
    fadeInPage($id(page));

    renderNav();
    updateTheme();
    scrollTo(0, 0);
}

// 換頁時新的頁面慢慢淡入
function fadeInPage(el) {
    el.classList.remove("page-in");
    void el.offsetWidth; // 讓動畫可以重新播放
    el.classList.add("page-in");
}

// 回首頁並捲到某一區
function goSec(id) {
    go("home");
    setTimeout(function () {
        $id(id).scrollIntoView({ behavior: "smooth" });
    }, 60);
}

// ------------------ 身分
function setMode(m) {
    mode = m;
    saveData("mode", m);
}

// 小字列的切換：「設計師中心」「回到委託人」
function switchMode(m) {
    go(m === "designer" ? "list" : "myCases");
}

// 首頁按鈕：「我是委託人」「成為設計師」
function enter(m) {
    if (m === "client") return go("myCases");
    if (me && me.plan) return go("list");
    go("plans");
}

// 兩種登入入口（其實是同一個帳號，只是登入後去的地方不同）
function clientLogin() {
    if (me) return go("myCases");
    afterLogin = null;
    go("login");
}

function designerLogin() {
    if (me) return go(me.plan ? "list" : "plans");
    afterLogin = ["list"];
    go("login");
}

// 設計師頁面換成深藍色主題；委託人維持原本的樣子
function updateTheme() {
    let dark = DESIGNER_PAGES.includes(current) || current === "plans";
    document.body.classList.toggle("designer-theme", dark);
    document.body.classList.toggle("home-dark", current === "home");
}

// ------------------ 導覽列
function navBtn(action, text) {
    let on = action === `go('${current}')` ? " on" : "";
    return `<button class="ni${on}" onclick="${action}">${text}</button>`;
}

function smallLink(action, text) {
    return `<a href="#" onclick="${action};return false">${text}</a>`;
}

function renderNav() {
    $id("topL").innerHTML = topLeft();
    $id("topR").innerHTML = topRight();
    $id("navL").innerHTML = navLeft();
    $id("navR").innerHTML = navRight();
}

// 最上面小字列（參考 Tasker）：左邊是說明連結
function topLeft() {
    return (
        smallLink("goSec('guide')", "如何委託") +
        smallLink("goSec('guide')", "如何接案") +
        smallLink("goSec('faq')", "常見問題") +
        smallLink("go('lookup')", "查詢案件進度")
    );
}

// 最上面小字列（參考蝦皮）：右邊是設計師入口
function topRight() {
    if (!me) {
        return smallLink("go('plans')", "成為設計師") + smallLink("designerLogin()", "設計師登入");
    }
    if (!me.plan) return smallLink("go('plans')", "成為設計師");
    if (mode === "designer") {
        return `<b>設計師中心</b>` + smallLink("switchMode('client')", "切換回委託人");
    }
    return smallLink("switchMode('designer')", "切換到設計師中心");
}

// 主選單：logo 右邊
function navLeft() {
    let find = navBtn("go('designers')", "找接案者");
    let lookup = navBtn("go('lookup')", "進度查詢");
    let tpl = navBtn("go('templates')", "合約模板");

    if (!me) return find + lookup + tpl;

    if (mode === "designer") {
        let n = newInquiryCount();
        let badge = n ? `<em class="badge" title="新的詢價">${n}</em>` : "";
        return (
            navBtn("go('list')", "案件管理" + badge) +
            navBtn("go('services')", "我的服務") +
            navBtn("go('profile')", "我的介紹") +
            tpl
        );
    }
    return find + navBtn("go('myCases')", "我的案件") + lookup;
}

// 右邊：帳號＋一顆最重要的按鈕（像 Tasker 的「我要發案」）
function navRight() {
    let cta =
        mode === "designer" && me
            ? `<button class="ni cta" onclick="go('new')">＋ 新增案件</button>`
            : `<button class="ni cta" onclick="go('designers')">我要詢價</button>`;

    if (!me) {
        return navBtn("clientLogin()", "委託人登入") + navBtn("go('register')", "註冊") + cta;
    }

    let plan = planOf(me);
    let planBtn = plan
        ? `<button onclick="go('plans')">我的方案：${plan.name}</button>`
        : `<button onclick="go('plans')">成為設計師</button>`;
    let role = mode === "designer" ? "設計師" : "委託人";

    return (
        `<details class="acct">
        <summary class="ni">${esc(me.name.slice(0, 8))}<small class="role">${role}</small> ▾</summary>
        <div class="acct-menu">
            ${planBtn}
            <button onclick="logout()">登出</button>
        </div>
    </details>` + cta
    );
}

// 點別的地方就收起帳號選單
document.addEventListener(
    "click",
    function (e) {
        let menu = document.querySelector(".acct[open]");
        if (menu && !menu.contains(e.target)) menu.open = false;
    },
    false
);
