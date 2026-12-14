// =========================================================
//  designer-cases.js：設計師的案件
//  案件管理列表、新增案件（報價單）、案件詳情、回覆詢價
// =========================================================

// ==================== 案件管理列表 ====================
function renderList() {
    let filter = $id("filter");
    let keep = filter.value;
    let options = `<option value="">全部狀態</option>`;
    STATUS.forEach(function (s) {
        options += `<option>${s}</option>`;
    });
    filter.innerHTML = options;
    filter.value = keep;

    let mine = cases.filter(function (c) {
        return c.owner === me.email;
    });
    let shown = mine.filter(function (c) {
        return !filter.value || c.status === filter.value;
    });
    let inquiries = mine
        .filter(function (c) {
            return c.status === "詢價中";
        })
        .reverse();

    $id("planBar").innerHTML = planBarHtml();
    $id("inqBox").innerHTML = inquiries.length ? inquiryBoxHtml(inquiries) : "";

    let html = "";
    shown.forEach(function (c) {
        html += caseCardHtml(c);
    });
    $id("cards").innerHTML = html || `<p class="empty">還沒有案件，按上方「新增案件」開始吧！</p>`;
}

// 上方的方案小條
function planBarHtml() {
    let plan = planOf(me);
    let fee = plan.fee ? `每筆成交收 ${plan.fee * 100}% 服務費` : "不收服務費";
    let trial = plan.trial
        ? `<span>線上簽約試用：已用 ${eSignUsed(me.email)}／${plan.trial} 次</span>`
        : "";
    return `<div class="plan-bar">
        <span class="chip pro">${plan.name}</span>
        <span>${fee}</span>
        ${trial}
        <button class="b-lav sm" onclick="go('plans')">更換方案</button>
    </div>`;
}

function caseCardHtml(c) {
    let left = Math.ceil((new Date(c.end) - new Date()) / 864e5);
    let soon = !isDone(c) && left <= 3;
    let warn = soon ? "<br><b>⚠ 快到截稿日了</b>" : "";

    return `<article class="card ${soon ? "warn" : ""}" onclick="go('detail','${c.id}')">
        <span class="chip">${c.id}</span> <span class="chip now">${c.status}</span>
        <h3>${esc(c.title)}</h3>
        <p>委託人：${esc(c.cname)}<br>截稿日：${c.end || "—"}${warn}<br>
        ${c.sign ? "✅ 已簽署" : "⏳ 尚未簽署"}</p>
    </article>`;
}

function inquiryBoxHtml(list) {
    let unread = newInquiryCount();
    let rows = "";

    list.forEach(function (c) {
        let q = c.inquiry || {};
        let ct = q.contact || { email: c.cemail };
        let isNew = q.read ? "" : `<span class="chip new">NEW</span> `;

        rows += `<div class="inq-row" onclick="go('detail','${c.id}')">
            ${isNew}<b>${esc(c.cname)}</b>・${esc(c.title)}<span class="mut">（${c.log[0].t}）</span>
            <p class="mut">${esc((q.need || "").slice(0, 60))}</p>
            <p class="mut">✉ ${esc(ct.email)}${contactExtra(ct)}</p>
        </div>`;
    });

    return `<div class="card inq-box">
        <h3>新的詢價 ${unread ? `<span class="chip new">${unread} 筆未讀</span>` : ""}</h3>
        <p class="mut">委託人留下的需求和聯絡方式，點進去可以回覆或建立報價單。</p>
        <div class="inq-list">${rows}</div>
    </div>`;
}

function contactExtra(ct) {
    let text = "";
    if (ct.line) text += "・LINE：" + esc(ct.line);
    if (ct.phone) text += "・電話：" + esc(ct.phone);
    if (ct.pref) text += "・偏好：" + esc(ct.pref);
    return text;
}

// ==================== 新增案件（報價單）====================
let fromInquiry = null; // 從哪一筆詢價建立的

function addRow(name, price) {
    let row = document.createElement("div");
    row.className = "row";
    row.innerHTML = `<input placeholder="項目名稱" value="${esc(name || "")}">
        <input type="number" min="0" placeholder="金額" value="${price ?? ""}">`;
    row.oninput = calcTotal;
    $id("items").append(row);
}

// 小計 → 加急費 → 合計
function calcTotal() {
    let base = 0;
    $all("#items .row").forEach(function (row) {
        base += Number(row.children[1].value) || 0;
    });
    let rate = Number($id("f-new").rush.value);
    if (rate < 1) rate = 1;
    let extra = Math.round(base * (rate - 1));

    $id("sub").textContent = base.toLocaleString();
    $id("rushAmt").textContent = extra.toLocaleString();
    $id("total").textContent = (base + extra).toLocaleString();
}

function resetNewForm(id) {
    let form = $id("f-new");
    let c = id ? findCase(id) : null;

    form.reset();
    $id("items").innerHTML = "";
    showMsg("newErr", "");
    fromInquiry = c ? id : null;

    if (c) {
        form.cname.value = c.cname;
        form.cemail.value = c.cemail;
        form.title.value = c.title;
        form.desc.value = c.inquiry?.need || "";
        form.end.value = c.inquiry?.end || "";
        c.items.forEach(function (item) {
            addRow(item.n, item.p);
        });
    } else {
        addRow();
    }
    calcTotal();
}

function onNewCase(e) {
    e.preventDefault();
    let o = formData(e.target);
    let items = [];
    $all("#items .row").forEach(function (row) {
        let name = row.children[0].value.trim();
        if (name) items.push({ n: name, p: Number(row.children[1].value) || 0 });
    });

    if (!items.length) return showMsg("newErr", "請至少填一個報價項目");
    if (o.end < o.start) return showMsg("newErr", "截稿日不能早於委託開始日");
    if (o.dstart && (o.dstart < o.start || o.dstart > o.end)) {
        return showMsg("newErr", "設計開始日要落在委託開始日與截稿日之間");
    }
    if (o.rush && Number(o.rush) < 1) return showMsg("newErr", "加急倍率要大於或等於 1");

    o.rush = Number(o.rush) >= 1 ? Number(o.rush) : 1;
    o.rev = Number(o.rev);
    o.items = items;
    o.status = e.submitter.value === "draft" ? "草稿" : "待簽約";
    o.feeRate = planOf(me).fee; // 記下當時方案的服務費
    o.esign = planOf(me).esign; // Pro／商業版開的報價單，之後一律可以線上簽

    let id = fromInquiry;
    if (id) {
        let c = findCase(id);
        Object.assign(c, o);
        c.log.push({ s: o.status, t: today(), n: "已建立報價單" });
    } else {
        id = newCaseId();
        o.id = id;
        o.owner = me.email;
        o.sign = null;
        o.log = [{ s: o.status, t: today(), n: "建立案件" }];
        cases.push(o);
    }
    saveData("cases", cases);
    go("detail", id);
}

// ==================== 案件詳情 ====================
function renderDetail(id) {
    let c = findCase(id);
    let used = usedRev(c);
    let over = c.rev != null && used > c.rev ? "<b>⚠ 已超出約定次數</b>" : "";

    // 打開就算已讀
    if (c.inquiry && !c.inquiry.read) {
        c.inquiry.read = true;
        saveData("cases", cases);
    }

    $id("detail").innerHTML = `
        <div class="bar">
            <h2>${esc(c.title)}</h2>
            <button class="b-mint" onclick="copyText(this,'${c.id}')">複製編號 ${c.id}</button>
            <button class="b-lav" onclick="print()">下載 PDF</button>
        </div>
        <div class="card">
            <b>目前狀態：</b>${c.status}
            ${stepperHtml(c)}
            <p>修改次數：已用 ${used}／${c.rev ?? "—"} 次 ${over}</p>
            <p>簽署狀態：${signStatus(c)}</p>
            ${feeHtml(c)}
        </div>
        ${inquiryPanel(c)}
        <div class="two-col section">
            ${progressForm(c)}
            ${memoForm(c)}
        </div>
        <div class="section"><h3>進度紀錄</h3>${timelineHtml(c)}</div>
        ${quoteHtml(c)}`;

    $id("f-up").onsubmit = function (e) {
        onUpdateProgress(e, c);
    };
    $id("f-memo").onsubmit = function (e) {
        onSaveMemo(e, c);
    };
}

// 簽署狀態：免費版前 3 次可以線上簽，用完改下載合約
function signStatus(c) {
    if (c.sign) return "✅ 已簽署（" + c.sign.at + "），內容已鎖定";

    let left = eSignLeft(c.owner);
    if (c.esign === true || left === Infinity) return "⏳ 尚未簽署";
    if (left > 0) return `⏳ 尚未簽署（免費試用：還可以線上簽約 ${left} 次）`;

    let tpl = `<a href="#" onclick="go('templates');return false">下載合約模板</a>`;
    let up = `<a href="#" onclick="go('plans');return false">升級 Pro 版 ›</a>`;
    return `免費試用的 3 次線上簽約已經用完，請${tpl}給委託人列印簽名。${up}`;
}

// 平台服務費（免費版才有）
function feeHtml(c) {
    let rate = feeRateOf(c);
    if (!rate || c.status === "詢價中") return "";
    let fee = Math.round(caseTotal(c) * rate);
    return `<p class="mut">平台服務費 ${rate * 100}%：${money(fee)}（實收 ${money(caseTotal(c) - fee)}）</p>`;
}

function progressForm(c) {
    let options = "";
    STATUS.forEach(function (s) {
        options += `<option ${s === c.status ? "selected" : ""}>${s}</option>`;
    });
    return `<form class="card" id="f-up">
        <h3>更新進度</h3>
        <label>狀態<select name="s">${options}</select></label>
        <label>這次更新的說明<input name="n" placeholder="例如：已寄出初稿"></label>
        <button class="b-peach">更新進度</button>
    </form>`;
}

// 設計師備註：委託人查進度時會看到
function memoForm(c) {
    let time = c.memoAt ? `（${c.memoAt} 更新）` : "";
    return `<form class="card" id="f-memo">
        <h3>給委託人的備註</h3>
        <p class="mut">委託人查進度時會看到這段文字${time}</p>
        <label>備註文字<textarea name="memo" rows="4" maxlength="300"
            placeholder="例如：初稿 12/10 寄出，請留意 Email">${esc(c.memo || "")}</textarea></label>
        <p class="ok" id="memoOk"></p>
        <button class="b-peach">儲存備註</button>
    </form>`;
}

function onUpdateProgress(e, c) {
    e.preventDefault();
    let o = formData(e.target);
    c.status = o.s;
    c.log.push({ s: o.s, t: today(), n: o.n });
    saveData("cases", cases);
    renderDetail(c.id);
}

function onSaveMemo(e, c) {
    e.preventDefault();
    c.memo = e.target.memo.value.trim();
    c.memoAt = today();
    saveData("cases", cases);
    renderDetail(c.id);
    showMsg("memoOk", c.memo ? "已儲存，委託人看得到 ✓" : "已清除備註");
}

// ==================== 回覆詢價 ====================
function inquiryPanel(c) {
    let q = c.inquiry;
    if (!q) return "";

    let ct = q.contact || { email: c.cemail };
    let subject = encodeURIComponent("【稿到哪】已回覆您的詢價 " + c.id);
    let body = encodeURIComponent(
        "您好，我已回覆您的詢價，案件編號 " + c.id + "，請登入「稿到哪」查看。"
    );
    let mail = `mailto:${esc(ct.email)}?subject=${subject}&body=${body}`;

    let line = ct.line
        ? `<span>LINE：<b>${esc(ct.line)}</b>
        <button type="button" class="b-lav sm" onclick="copyText(this,'${esc(ct.line)}')">複製</button></span>`
        : "";
    let phone = ct.phone
        ? `<span>☎ <a href="tel:${esc(ct.phone)}">${esc(ct.phone)}</a></span>`
        : "";
    let pref = ct.pref ? `<span class="chip">偏好用 ${esc(ct.pref)} 聯絡</span>` : "";

    let imgs = "";
    q.imgs.forEach(function (src) {
        imgs += `<img src="${src}" alt="參考圖" onclick="zoom(this.src)">`;
    });

    let quoteBtn =
        c.status === "詢價中"
            ? `<button class="b-peach" onclick="go('new','${c.id}')">建立報價單 ›</button>`
            : "";

    return `<div class="card section">
        <h3>委託人詢價</h3>
        <p><b>${esc(c.cname)}</b>　預算：${esc(q.budget) || "未填"}　期望截稿：${q.end || "未填"}</p>
        <div class="contact"><b>聯絡方式</b>
            <span>✉ <a href="mailto:${esc(ct.email)}">${esc(ct.email)}</a></span>
            ${line}${phone}${pref}
        </div>
        <p>${esc(q.need)}</p>
        <div class="refs">${imgs}</div>
        <label>回覆委託人<textarea id="rp" rows="3">${esc(q.reply)}</textarea></label>
        <div class="row-btns">
            <button class="b-lav" onclick="saveReply('${c.id}')">儲存回覆</button>
            <a class="filebtn b-lav" href="${mail}">用 Email 通知</a>
            ${quoteBtn}
        </div>
    </div>`;
}

function saveReply(id) {
    let c = findCase(id);
    c.inquiry.reply = $id("rp").value.trim();
    c.log.push({ s: c.status, t: today(), n: "設計師已回覆詢價" });
    saveData("cases", cases);
    renderDetail(id);
}
