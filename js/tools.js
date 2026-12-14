// =========================================================
//  tools.js：小工具（每個檔案都會用到）
// =========================================================

// ------------------ 抓元素
function $id(id) {
    return document.getElementById(id);
}

function $all(selector) {
    return document.querySelectorAll(selector);
}

// ------------------ 文字處理
// 把使用者輸入的文字變安全，避免被當成 HTML
function esc(text) {
    let table = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(text ?? "").replace(/[&<>"']/g, function (c) {
        return table[c];
    });
}

// 在某個 <p> 裡顯示提示文字（錯誤訊息、成功訊息）
function showMsg(id, text) {
    $id(id).textContent = text;
}

// 金額：5000 → NT$ 5,000
function money(n) {
    return "NT$ " + Number(n || 0).toLocaleString();
}

// 今天的日期：12/14
function today() {
    let d = new Date();
    return d.getMonth() + 1 + "/" + d.getDate();
}

// 表單 → 物件 {name: "...", email: "..."}
function formData(form) {
    return Object.fromEntries(new FormData(form));
}

function sameEmail(a, b) {
    return String(a).toLowerCase() === String(b).toLowerCase();
}

function copyText(btn, text) {
    navigator.clipboard.writeText(text);
    btn.textContent = "已複製 ✓";
}

// ------------------ localStorage（假裝資料庫）
function loadData(key, empty) {
    let text = localStorage.getItem(key);
    return text ? JSON.parse(text) : empty;
}

function saveData(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

// ------------------ 圖片縮小（存進 localStorage 前先縮）
function shrinkImage(file, maxWidth) {
    return new Promise(function (resolve) {
        let img = new Image();
        img.onload = function () {
            let k = Math.min(1, maxWidth / img.width);
            let canvas = document.createElement("canvas");
            canvas.width = img.width * k;
            canvas.height = img.height * k;
            canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(img.src);
            resolve(canvas.toDataURL("image/jpeg", 0.75));
        };
        img.src = URL.createObjectURL(file);
    });
}

// 點圖放大，再點一下關閉
function zoom(src) {
    let box = document.createElement("div");
    box.className = "lightbox";
    box.innerHTML = `<img src="${src}" alt="">`;
    box.onclick = function () {
        box.remove();
    };
    document.body.append(box);
}
