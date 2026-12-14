// =========================================================
//  client.js：委託人
//  快速查詢進度、案件頁（看進度＋設計師備註）、我的案件、線上簽署
// =========================================================

// ==================== 快速查詢（不用登入）====================
// 輸入案件編號＋驗證碼（委託人 Email 最後 3 個字）
function quickLook(form, errId) {
    let o = formData(form);
    let id = o.id.trim().toUpperCase();
    let code = o.code.trim().toLowerCase();
    let c = findCase(id);

    if (!c || c.status === "草稿") return showMsg(errId, "找不到這個案件，請確認編號");
    if (!c.cemail.toLowerCase().endsWith(code)) return showMsg(errId, "驗證碼不符，請再確認");

    showMsg(errId, "");
    form.reset();
    go("client", c.id);
}

// ==================== 案件頁 ====================
// full = true：登入後的完整頁（含報價單、可簽署）
// full = false：快速查詢，只看進度
function renderClient(id, full) {
    let c = findCase(id);
    if (full && !sameEmail(me.email, c.cemail)) return go("myCases");

    let asking = c.status === "詢價中";
    let pdfBtn = full && !asking ? `<button class="b-lav" onclick="print()">下載 PDF</button>` : "";
    let signBtn = "";
    let paperNote = "";
    if (!c.sign && !asking && !canESign(c)) {
        // 免費版設計師的 3 次試用用完了：改下載合約
        signBtn = `<button class="b-lav" onclick="go('templates')">下載合約模板</button>`;
        paperNote = `<p class="mut">這位設計師的線上簽約試用次數已經用完，
            請下載合約模板，列印簽名後交給設計師。</p>`;
    } else if (!c.sign && !asking) {
        signBtn = `<button class="b-peach" onclick="go('sign','${c.id}')">
            線上簽署 ›</button>`;
    }

    let reply = c.inquiry?.reply
        ? `<div class="card section">
        <h3>設計師回覆</h3><p>${esc(c.inquiry.reply)}</p></div>`
        : "";
    let loginHint = full ? "" : `<p class="mut">想看報價單與合約？請登入委託人身分。</p>`;

    $id(full ? "case" : "client").innerHTML = `
        ${designerCard(c.owner, full)}
        <div class="bar">
            <h2>${esc(c.title)}（${c.id}）</h2>
            ${pdfBtn}${signBtn}
        </div>
        <div class="card">
            <b>目前進度：</b>${c.status}（${c.log.at(-1).t} 更新）
            ${stepperHtml(c)}
            ${loginHint}
            ${paperNote}
        </div>
        ${memoHtml(c)}
        ${reply}
        <div class="section"><h3>進度紀錄</h3>${timelineHtml(c)}</div>
        ${full && !asking ? quoteHtml(c) : ""}`;
}

// ==================== 我的案件 ====================
function renderMyCases() {
    let mine = cases.filter(function (c) {
        return sameEmail(c.cemail, me.email) && c.status !== "草稿";
    });
    let doing = mine.filter(function (c) {
        return !isDone(c);
    });
    let done = mine.filter(isDone);

    $id("myCases").innerHTML = `
        <div class="bar">
            <h2>我的案件</h2>
            <button class="b-mint" onclick="go('designers')">找接案者</button>
        </div>
        ${myCaseGroup("進行中", doing)}
        ${myCaseGroup("已完成", done)}`;
}

function myCaseGroup(title, list) {
    let html = "";
    list.forEach(function (c) {
        let state = c.sign
            ? "✅ 已簽署"
            : c.status === "詢價中"
              ? "⏳ 等待設計師回覆"
              : "⏳ 尚未簽署";
        let memo = c.memo ? `<p class="mut">📝 ${esc(c.memo.slice(0, 40))}</p>` : "";
        html += `<article class="card" onclick="go('case','${c.id}')">
            <span class="chip">${c.id}</span> <span class="chip now">${c.status}</span>
            <h3>${esc(c.title)}</h3>
            <p>${state}</p>${memo}
        </article>`;
    });
    return `<h3 class="section">${title}</h3>
        <div class="grid">${html || `<p class="empty">目前沒有案件</p>`}</div>`;
}

// ==================== 線上簽署（手寫簽名板）====================
let pad, padCtx;
let drawing = false;
let drawn = false;
let signId = null;

function setupPad() {
    pad = $id("pad");
    padCtx = pad.getContext("2d");
    padCtx.lineWidth = 3;
    padCtx.lineCap = "round";
    padCtx.strokeStyle = "#4A3F55";

    pad.onpointerdown = function (e) {
        drawing = true;
        drawn = true;
        padCtx.beginPath();
        padCtx.moveTo(...padPos(e));
        pad.setPointerCapture(e.pointerId);
    };
    pad.onpointermove = function (e) {
        if (!drawing) return;
        padCtx.lineTo(...padPos(e));
        padCtx.stroke();
    };
    pad.onpointerup = function () {
        drawing = false;
    };
}

// 滑鼠位置 → 畫布座標
function padPos(e) {
    let r = pad.getBoundingClientRect();
    return [
        ((e.clientX - r.left) * pad.width) / r.width,
        ((e.clientY - r.top) * pad.height) / r.height
    ];
}

function clearPad() {
    padCtx.clearRect(0, 0, pad.width, pad.height);
    drawn = false;
}

function renderSign(id) {
    let c = findCase(id);
    if (!sameEmail(c.cemail, me.email)) {
        alert("這個案件的委託人 Email 與你登入的帳號不同，無法簽署。");
        return go("myCases");
    }
    if (c.sign) return go("case", id);
    if (!canESign(c)) return go("case", id); // 免費版試用用完，不能線上簽

    signId = id;
    clearPad();
    $id("f-sign").reset();
    showMsg("signErr", "");
    $id("signQuote").innerHTML = quoteHtml(c);
}

function onSign(e) {
    e.preventDefault();
    let o = formData(e.target);
    if (!drawn) return showMsg("signErr", "請先在簽名板上簽名");
    if (!o.ok) return showMsg("signErr", "請勾選「我已閱讀並同意以上內容」");

    let c = findCase(signId);
    if (!canESign(c))
        return showMsg("signErr", "這位設計師的線上簽約試用次數已經用完，請改用合約模板");

    c.sign = { name: o.name, img: pad.toDataURL(), at: new Date().toLocaleString("zh-TW") };
    c.status = "已簽約";
    c.log.push({ s: "已簽約", t: today(), n: "委託人已線上簽署" });
    saveData("cases", cases);
    go("case", signId);
}
