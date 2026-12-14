// =========================================================
//  templates.js：合約模板（下載成 Word 可以開的 .doc）
// =========================================================

const TEMPLATES = [
    { name: "設計接案合約", desc: "適合 Logo、品牌、平面設計" },
    { name: "插畫委託合約", desc: "適合插畫、角色設計" }
];

const CONTRACT_LINES = [
    "甲方（委託人）：＿＿＿＿　乙方（接案者）：＿＿＿＿",
    "一、工作內容與交付項目：＿＿＿＿",
    "二、金額與付款方式：總額 NT$＿＿＿＿，訂金＿＿％，尾款於完稿後支付",
    "三、時程：開始日＿＿＿＿，截稿日＿＿＿＿",
    "四、修改次數：含＿＿次修改，超出部分每次加收 NT$＿＿＿＿",
    "五、著作權與授權範圍：＿＿＿＿（乙方是否可將作品放入作品集：是／否）",
    "六、保密：雙方對於本案取得之非公開資訊應負保密義務",
    "七、解約與違約處理：＿＿＿＿",
    "甲方簽名：＿＿＿＿　乙方簽名：＿＿＿＿　日期：＿＿＿＿",
    "（範本僅供參考，正式使用請諮詢專業人士）"
];

function showTemplates() {
    let html = "";
    TEMPLATES.forEach(function (t, i) {
        html += `<div class="card c-lav">
            <h3>${t.name}</h3>
            <p>${t.desc}</p>
            <button class="b-peach" onclick="downloadTemplate(${i})">下載 Word 檔</button>
        </div>`;
    });
    $id("tpl").innerHTML = html;
}

function downloadTemplate(i) {
    let name = TEMPLATES[i].name;
    let body = `<h2>${name}</h2>`;
    CONTRACT_LINES.forEach(function (line) {
        body += `<p>${line}</p>`;
    });

    let html = `<html><head><meta charset="utf-8"></head><body>${body}</body></html>`;
    let file = new Blob(["﻿" + html], { type: "application/msword" });
    let a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = name + ".doc";
    a.click();
}
