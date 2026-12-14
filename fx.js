// =========================================================
//  fx.js：動畫與互動效果（只影響畫面，不改任何功能）
//  - 輕輕晃動：封面插圖、星星、圖示慢慢擺動（幅度小，不會暈）
//  - 淡入淡出：區塊、卡片、圖片依序淡入，換頁也會淡入
//  - 滑鼠：流星小星點拖尾、卡片微微傾斜、按鈕輕輕吸附
//  系統設定「減少動態效果」時全部關閉；觸控裝置不啟用滑鼠效果
// =========================================================

let fxReduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let fxFine = matchMedia("(pointer: fine)").matches;

let fxHero, fxArt, fxText, fxBar, fxObserver;
let fxStars = [];
let fxScrollY = 0;

// 滑鼠位置（-1 ~ 1），用 ease 慢慢追上，晃得慢就不會暈
let fxTarget = { x: 0, y: 0 };
let fxNow = { x: 0, y: 0 };
let fxLast = null;

const FX_COLORS = ["#5B4BD5", "#7C6FE6", "#A99EF0", "#3D5BD9", "#A9B8F5"];

// ==================== 頂部捲動進度條 ====================
function fxMakeBar() {
    fxBar = document.createElement("div");
    fxBar.className = "fx-progress";
    document.body.append(fxBar);
}

function fxOnScroll() {
    fxScrollY = scrollY;
    let max = document.documentElement.scrollHeight - innerHeight;
    fxBar.style.transform = `scaleX(${max > 0 ? fxScrollY / max : 0})`;
}

// ==================== 封面漂浮星星 ====================
function fxMakeStars() {
    if (!fxHero) return;
    let layer = document.createElement("div");
    layer.className = "fx-stars";
    fxHero.append(layer);

    for (let i = 0; i < 22; i++) {
        let star = document.createElement("span");
        let depth = Math.random(); // 越大越靠前、移動越多
        star.textContent = Math.random() < 0.5 ? "✦" : "•";
        star.style.left = Math.random() * 100 + "%";
        star.style.top = Math.random() * 85 + "%";
        star.style.fontSize = (star.textContent === "✦" ? 14 : 16) + "px";
        star.style.setProperty("--o", (0.35 + depth * 0.55).toFixed(2));
        star.style.animationDelay = (-Math.random() * 8).toFixed(2) + "s";
        star.style.animationDuration = (6 + Math.random() * 5).toFixed(2) + "s";
        layer.append(star);
        fxStars.push({ el: star, depth: depth });
    }
}

// ==================== 淡入：卡片一張接一張出現 ====================
function fxNumberKids() {
    $all(".steps, .tiles, .feats, .grid, .plans, .row-btns, ul.log").forEach(function (group) {
        Array.from(group.children).forEach(function (child, i) {
            child.style.setProperty("--fx-i", Math.min(i, 8));
        });
    });
}

function fxWatch() {
    let selector =
        ".steps > *, .tiles > *, .feats > *, .grid > .card, .plans > *, " +
        ".sec .ttl, .sec .eb, .sec p, .blob, .card.designer, .memo, ul.log li";
    $all(selector).forEach(function (el) {
        if (el.classList.contains("fx-rise")) return;
        el.classList.add("fx-rise");
        fxObserver.observe(el);
    });
}

function fxSetupReveal() {
    fxObserver = new IntersectionObserver(
        function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("fx-in");
                fxObserver.unobserve(entry.target);
            });
        },
        { threshold: 0.12 }
    );

    fxNumberKids();
    fxWatch();

    // 換頁、重新產生的卡片也要淡入
    new MutationObserver(function () {
        fxNumberKids();
        fxWatch();
    }).observe(document.querySelector("main"), { childList: true, subtree: true });
}

// ==================== 滑鼠：流星小星點拖尾 ====================
function fxTrail(x, y) {
    if (fxLast === null) {
        fxLast = { x: x, y: y };
        return;
    }
    let dx = x - fxLast.x;
    let dy = y - fxLast.y;
    let dist = Math.hypot(dx, dy);
    if (dist < 14) return;
    fxLast = { x: x, y: y };

    let spark = document.createElement("i");
    spark.className = "fx-spark";
    if (Math.random() < 0.35) spark.classList.add("dot");
    spark.style.left = x + "px";
    spark.style.top = y + "px";
    spark.style.setProperty("--a", ((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(0) + "deg");
    spark.style.setProperty("--s", (0.5 + Math.random() * 0.7).toFixed(2));
    spark.style.setProperty("--dx", ((-dx / dist) * (24 + Math.random() * 24)).toFixed(0) + "px");
    spark.style.setProperty(
        "--dy",
        ((-dy / dist) * (24 + Math.random() * 24) + 18).toFixed(0) + "px"
    );
    spark.style.setProperty("--c", FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)]);
    spark.style.animationDuration = (0.9 + Math.random() * 0.6).toFixed(2) + "s";
    spark.addEventListener("animationend", function () {
        spark.remove();
    });
    document.body.append(spark);
}

function fxOnPointer(e) {
    if (fxHero) {
        let r = fxHero.getBoundingClientRect();
        if (e.clientY > r.top && e.clientY < r.bottom) {
            fxTarget.x = (e.clientX / innerWidth - 0.5) * 2;
            fxTarget.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
        }
    }
    fxTrail(e.clientX, e.clientY);
    fxTilt(e);
    fxMagnet(e);
}

// ==================== 每一格更新視差（幅度小，不會暈）====================
function fxLoop() {
    fxNow.x += (fxTarget.x - fxNow.x) * 0.04;
    fxNow.y += (fxTarget.y - fxNow.y) * 0.04;
    let x = fxNow.x;
    let y = fxNow.y;

    if (fxHero && fxScrollY < innerHeight * 1.2) {
        if (fxArt)
            fxArt.style.transform = `translate3d(${-x * 10}px, ${-y * 6 + fxScrollY * 0.12}px, 0)`;
        if (fxText)
            fxText.style.transform = `translate3d(${x * 4}px, ${y * 3 - fxScrollY * 0.04}px, 0)`;
        fxStars.forEach(function (star) {
            let d = star.depth;
            star.el.style.transform = `translate3d(${x * (6 + d * 18)}px, ${y * (4 + d * 10) - fxScrollY * d * 0.2}px, 0)`;
        });
    }
    requestAnimationFrame(fxLoop);
}

// ==================== 卡片微微傾斜＋反光 ====================
function fxTilt(e) {
    let card = e.target.closest?.(".card, .t, .blob, .plan");
    if (!card || card.closest("form")) return;

    let r = card.getBoundingClientRect();
    let x = (e.clientX - r.left) / r.width;
    let y = (e.clientY - r.top) / r.height;
    card.classList.add("fx-tilt");
    card.style.setProperty("--rx", ((0.5 - y) * 4).toFixed(2) + "deg");
    card.style.setProperty("--ry", ((x - 0.5) * 5).toFixed(2) + "deg");
    card.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
    card.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
}

function fxTiltOut(e) {
    let card = e.target.closest?.(".fx-tilt");
    if (!card || card.contains(e.relatedTarget)) return;
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
}

// ==================== 主要按鈕：滑鼠靠近會被輕輕吸過去 ====================
function fxMagnet(e) {
    let btn = e.target.closest?.(".b-peach, .b-mint, #navR > .ni");
    if (!btn) return;
    let r = btn.getBoundingClientRect();
    btn.style.setProperty("--mx", ((e.clientX - r.left - r.width / 2) * 0.15).toFixed(1) + "px");
    btn.style.setProperty("--my", ((e.clientY - r.top - r.height / 2) * 0.2).toFixed(1) + "px");
    btn.classList.add("fx-mag");
}

function fxMagnetOut(e) {
    let btn = e.target.closest?.(".fx-mag");
    if (!btn || btn.contains(e.relatedTarget)) return;
    btn.style.setProperty("--mx", "0px");
    btn.style.setProperty("--my", "0px");
}

// ==================== 開始 ====================
function fxStart() {
    if (fxReduce) return;

    fxHero = document.querySelector(".hx");

    fxMakeBar();
    fxMakeStars();
    fxSetupReveal();

    addEventListener("scroll", fxOnScroll, { passive: true });
    fxOnScroll();
    requestAnimationFrame(fxLoop);

    if (!fxFine) return;
    addEventListener("pointermove", fxOnPointer, { passive: true });
    document.addEventListener("pointerout", fxTiltOut);
    document.addEventListener("pointerout", fxMagnetOut);
}

window.addEventListener("load", fxStart, false);
