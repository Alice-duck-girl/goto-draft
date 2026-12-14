// =========================================================
//  shared.js：設計師和委託人都會看到的區塊
//  報價單、進度條、進度紀錄、設計師備註、設計師介紹卡
// =========================================================

// ------------------ 報價單
function quoteHtml(c) {
    let rows = "";
    c.items.forEach(function (item) {
        rows += `<tr><td>${esc(item.n)}</td><td>${money(item.p)}</td></tr>`;
    });
    if (c.rush > 1) {
        rows += `<tr><td>小計</td><td>${money(subTotal(c))}</td></tr>`;
        rows += `<tr><td>加急費（×${c.rush}）</td><td>${money(rushFee(c))}</td></tr>`;
    }
    rows += `<tr><th>合計</th><th class="num">${money(caseTotal(c))}</th></tr>`;

    let sign = c.sign
        ? `<img src="${c.sign.img}" alt="簽名"><p>${esc(c.sign.name)}　簽署於 ${c.sign.at}</p>`
        : `<p class="mut">委託人尚未簽署</p>`;

    return `<div class="quote">
        <h2>報價單</h2>
        <p class="mut">案件編號 ${c.id}</p>
        <table>${rows}</table>
        <dl>
            <dt>案件名稱</dt><dd>${esc(c.title)}</dd>
            <dt>委託內容</dt><dd>${esc(c.desc) || "—"}</dd>
            <dt>委託人</dt><dd>${esc(c.cname)}</dd>
            <dt>委託開始日</dt><dd>${c.start || "—"}</dd>
            <dt>設計開始日</dt><dd>${c.dstart || "—"}</dd>
            <dt>截稿日</dt><dd>${c.end || "—"}</dd>
            <dt>修改次數</dt><dd>${c.rev ?? "—"} 次</dd>
            <dt>付款方式</dt><dd>${esc(c.pay) || "—"}</dd>
            <dt>備註</dt><dd>${esc(c.note) || "—"}</dd>
        </dl>
        <div class="sig">${sign}</div>
    </div>`;
}

// ------------------ 進度條（圓點一格一格）
function stepperHtml(c) {
    let now = STATUS.indexOf(c.status);
    let html = "";

    STATUS.forEach(function (s, i) {
        // 「草稿」「詢價中」只有在目前狀態是它時才顯示
        if ((s === "草稿" || s === "詢價中") && c.status !== s) return;

        let kind = i < now ? "done" : i === now ? "now" : "todo";
        let icon = { done: "✓", now: "✎", todo: "○" }[kind];
        html += `<div class="st ${kind}"><i>${icon}</i><span>${s}</span></div>`;
    });
    return `<div class="stepper">${html}</div>`;
}

// ------------------ 進度紀錄（新的在上面）
function timelineHtml(c) {
    let html = "";
    c.log
        .slice()
        .reverse()
        .forEach(function (item) {
            html += `<li><b>${item.s}</b>（${item.t} 更新）${esc(item.n)}</li>`;
        });
    return `<ul class="log">${html}</ul>`;
}

// ------------------ 設計師備註（委託人看進度時會看到）
function memoHtml(c) {
    if (!c.memo) return "";
    return `<div class="card memo section">
        <h3>設計師備註 <small class="mut">${c.memoAt || ""} 更新</small></h3>
        <p>${esc(c.memo).replace(/\n/g, "<br>")}</p>
    </div>`;
}

// ------------------ 方案標章
function planBadge(user) {
    if (user.plan === "biz") return `<span class="chip pro">認證工作室</span>`;
    if (user.plan === "pro") return `<span class="chip pro">PRO</span>`;
    return "";
}

// ------------------ 設計師介紹卡
// contact：true = 顯示聯絡方式（已登入）；"hint" = 提示要登入
function designerCard(email, contact) {
    let u = findUser(email);
    if (!u) return "";

    let box = "";
    if (contact === true) {
        let mail = u.cmail || u.email;
        let line = u.line ? `<span>LINE：<b>${esc(u.line)}</b></span>` : "";
        box = `<div class="contact"><b>聯絡設計師</b>
            <span>✉ <a href="mailto:${esc(mail)}">${esc(mail)}</a></span>${line}
        </div>`;
    } else if (contact === "hint") {
        box = `<p class="mut">登入後可以看到設計師的 Email 和 LINE，並填寫詢價表單。</p>`;
    }

    let cover = u.cover ? `style="background-image:url('${esc(u.cover)}')"` : "";

    return `<div class="designer card">
        <div class="cover" ${cover}></div>
        <div class="d-body">
            <div class="avatar">${esc(u.name[0])}</div>
            <div>
                <h3>${esc(u.name)} <span class="chip">${esc(u.job || "設計師")}</span> ${planBadge(u)}</h3>
                <p>${esc(u.bio) || "這位接案者還沒有填寫介紹。"}</p>
                ${box}
            </div>
        </div>
    </div>`;
}
