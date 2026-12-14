// =========================================================
//  account.js：註冊、登入、登出、成為設計師（選方案）
// =========================================================

// ------------------ 註冊（一律是委託人帳號）
function onRegister(e) {
    e.preventDefault();
    let o = formData(e.target);

    if (findUser(o.email)) return showMsg("regErr", "這個 Email 已經註冊過，請直接登入");
    if (o.pw.length < 6) return showMsg("regErr", "密碼至少要 6 個字");
    if (o.pw !== o.pw2) return showMsg("regErr", "兩次密碼不一致");

    me = { name: o.name, email: o.email, pw: o.pw };
    users.push(me);
    saveMe();
    e.target.reset();
    showMsg("regErr", "");
    finishLogin();
}

// ------------------ 登入
// 從「設計師登入」進來，標題就換成設計師登入
function renderLogin() {
    let page = afterLogin ? afterLogin[0] : "";
    let forDesigner = DESIGNER_PAGES.includes(page) || page === "plans";

    $id("loginTitle").textContent = forDesigner ? "設計師登入" : "委託人登入";
    $id("loginHint").textContent = forDesigner
        ? "用同一個帳號登入，登入後會進入設計師中心。還沒開通的話，會先帶你去選方案。"
        : "登入後可以詢價、線上簽約、查看自己的案件。";
    showMsg("loginErr", "");
}

function onLogin(e) {
    e.preventDefault();
    let o = formData(e.target);
    let user = users.find(function (u) {
        return u.email === o.email && u.pw === o.pw;
    });

    if (!user) return showMsg("loginErr", "Email 或密碼錯誤，請再試一次");

    me = user;
    saveMe();
    e.target.reset();
    finishLogin();
}

// 登入後：回到剛剛想去的頁面，沒有的話進「我的案件」（委託人身分）
function finishLogin() {
    if (afterLogin) {
        let page = afterLogin[0];
        let arg = afterLogin[1];
        afterLogin = null;
        return go(page, arg);
    }
    setMode("client");
    go("myCases");
}

function logout() {
    me = null;
    localStorage.removeItem("me");
    setMode("client");
    go("home");
}

// ------------------ 成為設計師：三種方案
function renderPlans() {
    let html = "";
    PLANS.forEach(function (plan) {
        html += planCard(plan);
    });

    $id("plans").innerHTML = `
        <div class="plans-head">
            <small class="eb">BECOME A DESIGNER</small>
            <h2>成為設計師</h2>
            <p class="mut">選一個方案就能開始接案。同一個帳號，可以隨時用最上面的小字列切換「委託人／設計師中心」。</p>
        </div>
        ${me && me.plan ? "" : jobPicker()}
        <div class="plans">${html}</div>
        <p class="mut plans-note">專題示範：點選方案就會開通，不會真的扣款。方案可以隨時更換。</p>`;
}

// 第一次成為設計師：先選身分（可以自訂）
function jobPicker() {
    return `<form class="card job-pick" id="f-job" onsubmit="return false">
        <h3>1. 你的設計師身分</h3>
        <p class="mut">會顯示在你的公開頁和「找接案者」。找不到合適的就選「自訂」自己打。</p>
        <div class="two">
            <label>身分<select name="job" onchange="syncJobOther(this.form)">${jobOptions()}</select></label>
            <label>自訂身分<input name="jobOther" placeholder="例如：刺繡職人、攝影師" maxlength="12" hidden></label>
        </div>
    </form>
    <h3 class="plans-step">2. 選一個方案</h3>`;
}

function planCard(plan) {
    let mine = me && me.plan === plan.id;
    let price =
        plan.price === 0
            ? `<b>NT$ 0</b><small>1.5% 服務費</small>`
            : `<b>${money(plan.price)}</b><small>/ 月</small>`;

    let list = "";
    plan.points.forEach(function (point) {
        let ok = point[1];
        list += `<li class="${ok ? "on" : "off"}">${point[0]}</li>`;
    });

    let btnText = mine ? "目前方案 ✓" : me && me.plan ? "改用這個方案" : "選擇這個方案";
    // 一個畫面只放一顆主要按鈕：推薦的 Pro 版用實心，其他用外框
    let btnClass = plan.id === "pro" && !mine ? "b-peach" : "b-lav";
    let hot = plan.id === "pro" ? `<span class="plan-hot">最多人選</span>` : "";

    return `<article class="plan${mine ? " mine" : ""}${plan.id === "pro" ? " hot" : ""}">
        ${hot}
        <small class="plan-en">${plan.en}</small>
        <h3>${plan.name}</h3>
        <p class="mut">${plan.desc}</p>
        <p class="plan-price">${price}</p>
        <ul>${list}</ul>
        <button class="${btnClass}" onclick="choosePlan('${plan.id}')" ${mine ? "disabled" : ""}>
            ${btnText}
        </button>
    </article>`;
}

function choosePlan(id) {
    if (!me) {
        afterLogin = ["plans"];
        return go("login");
    }

    let first = !me.plan;
    let jobForm = $id("f-job");
    if (jobForm) {
        if (!jobForm.reportValidity()) return;
        me.job = jobOf(formData(jobForm));
    }
    me.plan = id;
    me.planAt = today();
    saveMe();

    // 第一次開通：先去填自我介紹；換方案：回案件管理
    if (first) {
        go("profile");
        showMsg("profOk", `已開通「${planOf(me).name}」，先填寫你的介紹吧！`);
    } else {
        go("list");
    }
}
