// =========================================================
//  designer-profile.js：設計師的介紹與服務
//  我的介紹（封面圖、職業、聯絡方式）、我的服務（上架項目）
// =========================================================

// ==================== 設計師身分：選一個，或選「自訂」自己打 ====================
const JOBS = [
    "設計師",
    "平面設計師",
    "插畫家",
    "品牌／Logo 設計",
    "網頁設計師",
    "客製化商品",
    "手作職人"
];

// <select> 的選項
function jobOptions() {
    let html = "";
    JOBS.forEach(function (job) {
        html += `<option>${job}</option>`;
    });
    return html + `<option value="自訂">自訂（自己輸入）</option>`;
}

// 表單 → 身分文字
function jobOf(o) {
    if (o.job !== "自訂") return o.job;
    return (o.jobOther || "").trim() || "設計師";
}

// 選「自訂」時才出現輸入框
function syncJobOther(form) {
    form.jobOther.hidden = form.job.value !== "自訂";
    form.jobOther.required = !form.jobOther.hidden;
    if (!form.jobOther.hidden) form.jobOther.focus();
}

function setJob(form, job) {
    let known = JOBS.includes(job);
    form.job.value = known ? job : "自訂";
    form.jobOther.value = known ? "" : job || "";
    syncJobOther(form);
}

// ==================== 我的介紹 ====================
let pendingCover = "";

function setCover(el, data) {
    el.style.backgroundImage = data ? `url("${data}")` : "";
    el.classList.toggle("empty-cover", !data);
}

function renderProfile() {
    let form = $id("f-prof");
    setJob(form, me.job || JOBS[0]);
    form.bio.value = me.bio || "";
    form.line.value = me.line || "";
    form.cmail.value = me.cmail || me.email;
    pendingCover = me.cover || "";
    setCover($id("coverPrev"), pendingCover);
    showMsg("profErr", "");
    showMsg("profOk", "");
}

async function onCoverFile(e) {
    let file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return showMsg("profErr", "請選擇圖片檔");

    pendingCover = await shrinkImage(file, 1200); // 最寬 1200px，避免存不下
    setCover($id("coverPrev"), pendingCover);
    showMsg("profErr", "");
    showMsg("profOk", "");
}

function rmCover() {
    pendingCover = "";
    $id("coverFile").value = "";
    setCover($id("coverPrev"), "");
}

function onSaveProfile(e) {
    e.preventDefault();
    let o = formData(e.target);
    let old = Object.assign({}, me);

    me.job = jobOf(o);
    me.bio = o.bio.trim();
    me.cover = pendingCover;
    me.line = o.line.trim();
    me.cmail = o.cmail.trim();

    try {
        saveMe();
    } catch (err) {
        Object.assign(me, old);
        return showMsg("profErr", "圖片太大，存不下，請換一張小一點的");
    }
    renderNav();
    showMsg("profOk", "已儲存 ✓");
}

// ==================== 我的服務 ====================
let svcImgs = [];

function servicesOf(user) {
    return user.services || [];
}

function catOptions() {
    let html = "";
    CATS.forEach(function (c) {
        html += `<option value="${c.id}">${c.name}</option>`;
    });
    return html;
}

function serviceCard(s, email, mine) {
    let imgs = "";
    (s.imgs || []).forEach(function (src) {
        imgs += `<img src="${src}" alt="範例圖" onclick="zoom(this.src)">`;
    });

    let btn = mine
        ? `<button class="b-lav" onclick="delService('${s.id}')">刪除</button>`
        : `<button class="b-peach" onclick="go('inquiry','${esc(email)}|${s.id}')">我要詢價</button>`;

    return `<article class="card svc">
        ${imgs ? `<div class="svc-imgs">${imgs}</div>` : ""}
        <span class="chip">${catName(s.cat)}</span>
        <h3>${esc(s.name)}</h3>
        <p>${esc(s.desc)}</p>
        <p class="price">${money(s.price)} <small>起</small></p>
        <p class="mut">約 ${s.days} 天・含修改 ${s.rev} 次</p>
        ${btn}
    </article>`;
}

function renderServices() {
    let list = servicesOf(me);
    let plan = planOf(me);
    let full = list.length >= plan.svcLimit;

    let cards = "";
    list.forEach(function (s) {
        cards += serviceCard(s, me.email, true);
    });

    let limit = plan.svcLimit === Infinity ? "不限數量" : `最多 ${plan.svcLimit} 項`;

    $id("services").innerHTML = `
        <div class="bar">
            <h2>我的服務</h2>
            <span class="mut">${plan.name}：${limit}（已上架 ${list.length} 項）</span>
        </div>
        <p class="mut">委託人會在你的公開頁看到這些服務。價格是「起」，實際金額以報價單為準。</p>
        <div class="svc-layout">
            <div class="grid">${cards || `<p class="empty">還沒有服務，先在右邊新增一個。</p>`}</div>
            ${full ? upgradeHtml(plan) : serviceForm()}
        </div>`;

    if (!full) {
        svcImgs = [];
        $id("svcFile").onchange = onServiceFiles;
        $id("f-svc").onsubmit = onAddService;
    }
}

function upgradeHtml(plan) {
    return `<div class="card upgrade svc-side">
        <h3>${plan.name}最多上架 ${plan.svcLimit} 項服務</h3>
        <p class="mut">升級 Pro 版就不限數量，而且不收服務費。</p>
        <button class="b-peach" onclick="go('plans')">查看方案 ›</button>
    </div>`;
}

function serviceForm() {
    return `<form class="card svc-side" id="f-svc">
        <h3>新增服務</h3>
        <label>分類<select name="cat" required>
            <option value="">請選擇分類</option>${catOptions()}</select></label>
        <label>服務名稱<input name="name" required placeholder="例如：Logo 設計"></label>
        <label>服務說明<textarea name="desc" rows="2" placeholder="包含什麼、適合誰"></textarea></label>
        <div class="two">
            <label>起始價格（NT$）<input name="price" type="number" min="0" required></label>
            <label>預計天數<input name="days" type="number" min="1" required></label>
        </div>
        <label>含修改次數<input name="rev" type="number" min="0" max="3" value="2"></label>
        <div class="row-btns">
            <label class="filebtn b-lav">上傳範例圖片（最多 3 張）
                <input type="file" id="svcFile" accept="image/*" multiple hidden></label>
        </div>
        <div class="refs" id="svcPrev"></div>
        <p class="err" id="svcErr"></p>
        <button class="b-peach">新增服務</button>
    </form>`;
}

async function onServiceFiles(e) {
    for (let file of e.target.files) {
        if (svcImgs.length >= 3) break;
        svcImgs.push(await shrinkImage(file, 800));
    }
    let html = "";
    svcImgs.forEach(function (src) {
        html += `<img src="${src}" alt="範例圖">`;
    });
    $id("svcPrev").innerHTML = html;
    e.target.value = "";
}

function onAddService(e) {
    e.preventDefault();
    let o = formData(e.target);
    let old = servicesOf(me);

    me.services = old.concat({
        id: "s" + Date.now(),
        cat: o.cat,
        name: o.name.trim(),
        desc: o.desc.trim(),
        price: Number(o.price),
        days: Number(o.days),
        rev: Number(o.rev) || 0,
        imgs: svcImgs.slice()
    });

    try {
        saveMe();
    } catch (err) {
        me.services = old;
        return showMsg("svcErr", "圖片太大存不下，請少放幾張或換小一點的");
    }
    renderServices();
}

function delService(id) {
    me.services = servicesOf(me).filter(function (s) {
        return s.id !== id;
    });
    saveMe();
    renderServices();
}
