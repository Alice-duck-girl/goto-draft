// =========================================================
//  main.js：開始（綁定表單、顯示首頁）
//  檔案載入順序：tools → data → nav → shared → account
//              → designer-cases → designer-profile → client → find → templates → main
// =========================================================

function bindForms() {
    //------------------ 帳號
    $id("f-reg").onsubmit = onRegister;
    $id("f-login").onsubmit = onLogin;

    //------------------ 設計師
    $id("filter").onchange = renderList;
    $id("f-new").onsubmit = onNewCase;
    $id("f-new").rush.oninput = calcTotal;
    $id("f-prof").onsubmit = onSaveProfile;
    $id("f-prof").job.innerHTML = jobOptions();
    $id("f-prof").job.onchange = function () {
        syncJobOther($id("f-prof"));
    };
    $id("coverFile").onchange = onCoverFile;

    //------------------ 委託人
    $id("f-look").onsubmit = function (e) {
        e.preventDefault();
        quickLook(e.target, "lookErr");
    };
    $id("f-hero").onsubmit = function (e) {
        e.preventDefault();
        quickLook(e.target, "heroErr");
    };
    $id("f-sign").onsubmit = onSign;
}

// 捲到的區塊淡入
function setupReveal() {
    document.documentElement.classList.add("js");
    let io = new IntersectionObserver(
        function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) e.target.classList.add("in");
            });
        },
        { threshold: 0.15 }
    );
    $all(".rv").forEach(function (el) {
        io.observe(el);
    });
}

// 首頁「成為設計師」區塊的三張小方案卡
function showJoinPlans() {
    let html = "";
    PLANS.forEach(function (plan) {
        let price = plan.price ? `${money(plan.price)}<small> / 月</small>` : `NT$ 0`;
        html += `<button class="join-plan${plan.id === "pro" ? " hot" : ""}" onclick="go('plans')">
            <small>${plan.en}</small>
            <b>${plan.name}</b>
            <span>${price}</span>
            <em>${plan.esign ? "線上簽約不限次數" : "前 3 次線上簽約免費試用"}・${plan.fee ? "1.5% 服務費" : "不收服務費"}</em>
        </button>`;
    });
    $id("joinPlans").innerHTML = html;
}

// 首頁導覽列：往下捲才變深色
function watchScroll() {
    document.body.classList.toggle("scrolled", scrollY > 24);
}

bindForms();
showJoinPlans();
setupPad();
showTemplates();
setupReveal();
addEventListener("scroll", watchScroll, { passive: true });
go("home");
