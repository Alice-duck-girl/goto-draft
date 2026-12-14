// =========================================================
//  find.js：找接案者、設計師公開頁、詢價表單
// =========================================================

// 方案排序：商業版 → Pro 版 → 免費版
const PLAN_ORDER = { biz: 0, pro: 1, free: 2 };

// ==================== 找接案者：上面選分類，下面跳出那一區 ====================
let findCat = ""; // 目前選的分類，"" = 全部

function renderDesigners(cat) {
    if (cat !== undefined) findCat = cat;

    let tip = me
        ? "選一個分類，看到喜歡的設計師就能直接詢價。"
        : "瀏覽不需要登入；詢價、交換聯絡方式需要先登入。";

    let sections = "";
    CATS.forEach(function (c) {
        if (findCat && findCat !== c.id) return;
        sections += catSection(c);
    });

    $id("designers").innerHTML = `
        <div class="bar"><h2>找接案者</h2></div>
        <p class="mut">${tip}</p>
        <div class="cat-tabs" role="tablist">${catTabs()}</div>
        ${sections}`;
}

function catTabs() {
    let html = catTab("", "全部");
    CATS.forEach(function (c) {
        html += catTab(c.id, c.name);
    });
    return html;
}

function catTab(id, name) {
    let on = findCat === id;
    let count = designersIn(id).length;
    return `<button class="cat-tab${on ? " on" : ""}" role="tab" aria-selected="${on}"
        onclick="renderDesigners('${id}')">${name}<small>${count}</small></button>`;
}

// 某個分類裡有服務的設計師（商業版 → Pro 版 → 免費版）
function designersIn(cat) {
    let list = users.filter(function (u) {
        let inCat = servicesOf(u).some(function (s) {
            return !cat || s.cat === cat;
        });
        return u.plan && inCat;
    });
    list.sort(function (a, b) {
        return PLAN_ORDER[a.plan] - PLAN_ORDER[b.plan];
    });
    return list;
}

function catSection(c) {
    let html = "";
    designersIn(c.id).forEach(function (u) {
        html += designerListCard(u, c.id);
    });
    return `<section class="cat-sec">
        <h3>${c.name}</h3>
        <div class="grid">${html || `<p class="empty">這個分類還沒有接案者。</p>`}</div>
    </section>`;
}

function designerListCard(u, cat) {
    let email = esc(u.email);
    let inCat = servicesOf(u).filter(function (s) {
        return s.cat === cat;
    });
    let prices = inCat.map(function (s) {
        return s.price;
    });
    let isMe = me && me.email === u.email;

    let askBtn = isMe
        ? `<span class="mut">這是你自己</span>`
        : `<button class="b-lav" onclick="event.stopPropagation(); go('inquiry','${email}|')">
            我要詢價</button>`;

    return `<article class="card" onclick="go('pub','${email}')">
        <span class="chip">${esc(u.job || "設計師")}</span> ${planBadge(u)}
        <h3>${esc(u.name)}</h3>
        <p>${esc((u.bio || "").slice(0, 50)) || "還沒有填寫介紹。"}</p>
        <p class="mut">${prices.length} 項${catName(cat)}服務・${money(Math.min(...prices))} 起</p>
        <div class="row-btns">
            ${askBtn}
            <button class="b-lav" onclick="event.stopPropagation(); go('pub','${email}')">看服務</button>
        </div>
    </article>`;
}

// ==================== 設計師公開頁 ====================
function renderPub(email) {
    let u = findUser(email);
    let isMe = me && me.email === email;
    let askBtn = isMe
        ? ""
        : `<button class="b-peach" onclick="go('inquiry','${esc(email)}|')">我要詢價</button>`;

    let cards = "";
    servicesOf(u).forEach(function (s) {
        cards += serviceCard(s, email, false);
    });

    $id("pub").innerHTML = `
        ${designerCard(email, me ? true : "hint")}
        <div class="bar"><h2>服務項目</h2>${askBtn}</div>
        <div class="grid">${cards}</div>`;
}

// ==================== 詢價表單（委託人）====================
let inqImgs = [];

// arg 的格式：「設計師 Email|服務 id」，服務 id 可以是空的
function renderInquiry(arg) {
    let parts = arg.split("|");
    let email = parts[0];
    let u = findUser(email);
    let s = parts[1]
        ? servicesOf(u).find(function (x) {
              return x.id === parts[1];
          })
        : null;

    if (email === me.email) {
        alert("不能對自己的服務詢價");
        return go("pub", email);
    }
    inqImgs = [];

    $id("inquiry").innerHTML = `<form class="card form wide" id="f-inq">
        <h2>詢價：${s ? esc(s.name) : "填寫詢價表單"}</h2>
        <p class="mut">接案者：${esc(u.name)}${s ? "・" + money(s.price) + " 起" : ""}</p>
        ${s ? "" : serviceSelect(u)}
        <label>需求說明<textarea name="need" rows="4" required placeholder="想做什麼、用在哪裡、風格偏好"></textarea></label>
        <div class="two">
            <label>預算範圍<input name="budget" placeholder="例如 5000–8000"></label>
            <label>期望截稿日<input name="end" type="date"></label>
        </div>
        <div class="row-btns">
            <label class="filebtn b-lav">上傳參考圖（最多 3 張）
                <input type="file" id="refFile" accept="image/*" multiple hidden></label>
        </div>
        <div class="refs" id="refPrev"></div>

        <h3 class="section">聯絡方式</h3>
        <p class="mut">送出後，設計師會看到這些資訊，用來跟你聯繫。</p>
        <div class="two">
            <label>聯絡 Email<input name="cmail" type="email" required value="${esc(me.email)}"></label>
            <label>LINE ID（選填）<input name="line" placeholder="例如 goto-draft"></label>
        </div>
        <div class="two">
            <label>電話（選填）<input name="phone" type="tel" placeholder="例如 0912-345-678"></label>
            <label>偏好聯絡方式<select name="pref"><option>Email</option><option>LINE</option><option>電話</option></select></label>
        </div>
        <p class="err" id="inqErr"></p>
        <button class="b-peach">送出詢價</button>
    </form>`;

    $id("refFile").onchange = onRefFiles;
    $id("f-inq").onsubmit = function (e) {
        onSendInquiry(e, u, s);
    };
}

function serviceSelect(u) {
    let options = `<option value="">還不確定／其他</option>`;
    servicesOf(u).forEach(function (x) {
        options += `<option value="${x.id}">${esc(x.name)}（${money(x.price)} 起）</option>`;
    });
    return `<label>想詢問的服務<select name="svc">${options}</select></label>`;
}

async function onRefFiles(e) {
    for (let file of e.target.files) {
        if (inqImgs.length >= 3) break;
        inqImgs.push(await shrinkImage(file, 800));
    }
    let html = "";
    inqImgs.forEach(function (src) {
        html += `<img src="${src}" alt="參考圖">`;
    });
    $id("refPrev").innerHTML = html;
    e.target.value = "";
}

function onSendInquiry(e, u, s) {
    e.preventDefault();
    let o = formData(e.target);
    let contact = {
        email: o.cmail.trim(),
        line: o.line.trim(),
        phone: o.phone.trim(),
        pref: o.pref
    };

    if (contact.pref === "LINE" && !contact.line)
        return showMsg("inqErr", "偏好用 LINE 聯絡的話，請填寫 LINE ID");
    if (contact.pref === "電話" && !contact.phone)
        return showMsg("inqErr", "偏好用電話聯絡的話，請填寫電話");

    let svc =
        s ||
        servicesOf(u).find(function (x) {
            return x.id === o.svc;
        });

    cases.push({
        id: newCaseId(),
        owner: u.email,
        title: svc ? svc.name : "一般詢價",
        desc: "",
        cname: me.name,
        cemail: me.email,
        items: [svc ? { n: svc.name, p: svc.price } : { n: "待報價", p: 0 }],
        start: "",
        end: o.end,
        pay: "",
        note: "",
        status: "詢價中",
        sign: null,
        log: [{ s: "詢價中", t: today(), n: "委託人送出詢價" }],
        inquiry: {
            need: o.need.trim(),
            budget: o.budget.trim(),
            end: o.end,
            imgs: inqImgs.slice(),
            reply: "",
            contact: contact,
            read: false
        }
    });

    try {
        saveData("cases", cases);
    } catch (err) {
        cases.pop();
        return showMsg("inqErr", "圖片太大存不下，請少放幾張或換小一點的");
    }
    go("myCases");
}
