const header = document.querySelector(".header");
const menuBtn = document.querySelector(".menuBtn");
const gnav = document.querySelector(".gnav");

// =====================================
// ヒーローを画面いっぱいにする
// =====================================
// ヘッダーの高さを測り、CSS変数 --hero-offset に入れる
// （ヒーローを「画面の高さ − ヘッダー」にして、ファーストビューをぴったり埋めるため）
const setHeroOffset = () => {
    document.documentElement.style.setProperty("--hero-offset", `${header.offsetHeight}px`);
};

// 画面の回転や文字の折り返しで高さが変わったら測り直す
new ResizeObserver(setHeroOffset).observe(header);

// =====================================
// ハンバーガーメニュー（スマホ）
// =====================================
const setMenuOpen = (isOpen) => {
    header.classList.toggle("is-open", isOpen);
    menuBtn.setAttribute("aria-expanded", String(isOpen));
    menuBtn.setAttribute("aria-label", isOpen ? "メニューを閉じる" : "メニューを開く");
};

menuBtn.addEventListener("click", () => {
    setMenuOpen(!header.classList.contains("is-open"));
});

// メニューのリンクを押したら閉じる（ページ内リンクで移動するため）
gnav.addEventListener("click", (e) => {
    if (e.target.closest("a")) {
        setMenuOpen(false);
    }
});

// Esc キーで閉じて、ボタンにフォーカスを戻す
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && header.classList.contains("is-open")) {
        setMenuOpen(false);
        menuBtn.focus();
    }
});

// PCの幅に広げたら、開いたままにしない
window.matchMedia("(min-width: 768px)").addEventListener("change", (e) => {
    if (e.matches) {
        setMenuOpen(false);
    }
});

// =====================================
// 期限付きのお知らせ
// =====================================
// data-expires="YYYY-MM-DD" を付けた要素は CSS で最初から隠してある
// その日の0時（閲覧者の端末の時刻）より前なら .is-active を付けて表示し、過ぎていたら削除する
document.querySelectorAll("[data-expires]").forEach((el) => {
    const expires = new Date(`${el.dataset.expires}T00:00:00`);
    if (Date.now() < expires.getTime()) {
        el.classList.add("is-active");
    } else {
        el.remove();
    }
});
