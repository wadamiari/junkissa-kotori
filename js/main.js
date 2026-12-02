// =====================================
// ローディングの秒数（ここを変えるだけで調整できる）12/2
// =====================================
const TIMING = {
    wait: 0.75,       // 最初の待ち
    flyIn: 1.6,       // 小鳥が飛んでくる
    peck: 0.28,       // ツンツン1回
    peckGap: 0.06,    // ツンツンの間
    peckCount: 3,     // ツンツンの回数
    doorOpen: 1.6,    // ドアが開く
    diveStart: 1.0,   // ドアが開きはじめてから小鳥が飛び込むまで
    dive: 1.25,       // 小鳥がドアに飛び込む
    enter: 1.4,       // お店に吸い込まれる
    toLogo: 2.0,      // 小鳥がロゴへ
    swap: 1.0,        // ロゴに入れ替わる
    welcome: 2.9,     // FV（写真・コピー・ボタン）がふわっと出る
};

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

// =====================================
// アクセスを赤いボタンに（12/2）
// =====================================
// FV（.hero）がヘッダーの下に隠れたら＝こだわりに入ったら、.header に .is-pastHero を付ける
// PCはナビの「アクセス」が赤いボタンに、スマホはハンバーガーメニューの左隣に赤いボタンが出る
const hero = document.querySelector(".hero");

if (hero) {
    new IntersectionObserver(([entry]) => {
        header.classList.toggle("is-pastHero", !entry.isIntersecting);
    }, { rootMargin: `-${header.offsetHeight}px 0px 0px 0px` }).observe(hero);
}

// =====================================
// ローディング（はじめて開いたときだけ）12/2
// =====================================
// html の .is-loading は index.html の <head> の script で付けている（付いていなければ何もしない）
const runLoader = () => {
    const root = document.documentElement;
    const loader = document.querySelector(".loader");
    const door = document.querySelector(".loader-door");
    const leaf = document.querySelector(".loader-leaf");
    const skipBtn = document.querySelector(".loader-skip");
    const bird = document.querySelector(".loaderBird");
    const birdInner = document.querySelector(".loaderBird-inner");
    const logoImg = document.querySelector(".header .logo > img");
    const logoBird = document.querySelector(".header .logo-bird");
    // FVの中身（写真と、コピー・ボタン・お知らせ）とヘッダーのナビ（PCのナビ・スマホのメニューボタン）
    // 背景のこげ茶は残して、中身だけをふわっと出す
    const heroParts = document.querySelectorAll(".hero-bg, .hero-inner, .gnav, .menuBtn");

    // 同じタブで次に開いたときは、ローディングを出さない
    try {
        sessionStorage.setItem("kotori-visited", "1");
    } catch (e) {}

    const running = []; // 動いているアニメーション（スキップのときに止める）
    let isDone = false;
    let birdW = 0;
    let birdH = 0;

    // 秒 → ミリ秒
    const ms = (sec) => sec * 1000;
    // el を keyframes のとおりに sec 秒で動かす（終わったら最後の形のまま止める）
    const anim = (el, keyframes, sec, easing = "ease-in-out") => {
        const a = el.animate(keyframes, { duration: ms(sec), easing, fill: "forwards" });
        running.push(a);
        return a.finished;
    };
    const wait = (sec) => new Promise((resolve) => setTimeout(resolve, ms(sec)));
    // スキップされたら、この先の動きをやめる
    const stopIfDone = () => {
        if (isDone) throw new Error("skipped");
    };
    // 画面の中での、要素の真ん中の位置と大きさ
    const centerOf = (el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
    };
    // 小鳥の真ん中を p に置く transform
    const at = (p, scale = 1) => `translate(${p.x - birdW / 2}px, ${p.y - birdH / 2}px) scale(${scale})`;

    // 終わり（最後まで見たとき・スキップしたときの両方）
    const finish = () => {
        if (isDone) return;
        isDone = true;
        running.forEach((a) => a.cancel());
        root.classList.remove("is-loading");
        bird.hidden = true;
        bird.classList.remove("is-flying");
        logoImg.style.opacity = "";
        heroParts.forEach((el) => (el.style.opacity = ""));
    };

    skipBtn.addEventListener("click", finish);

    const play = async () => {
        // ロゴ・FVの中身・ナビは、出番まで隠しておく
        logoImg.style.opacity = "0";
        heroParts.forEach((el) => (el.style.opacity = "0"));

        await wait(TIMING.wait);
        stopIfDone();

        // 小鳥の大きさをドアに合わせる（ドアの幅の 26%）
        const d = centerOf(door);
        birdW = d.w * 0.26;
        birdH = birdW * (627 / 816);
        bird.style.width = `${birdW}px`;
        bird.style.height = `${birdH}px`;

        const start = { x: window.innerWidth + 40, y: 40 };   // 画面の右上の外
        const perch = { x: d.x + d.w * 0.2, y: d.y + d.h * 0.1 }; // ドアの前（ツンツンする場所）
        const hop = { x: d.x + d.w * 0.25, y: d.y - d.h * 0.12 }; // ドアが開くあいだ、少し下がって待つ
        const middle = { x: d.x, y: d.y };                    // ドアの真ん中（吸い込まれる中心）

        // 1. 小鳥が飛んでくる
        bird.hidden = false;
        bird.classList.add("is-flying");
        await anim(bird, [
            { transform: at(start) },
            { transform: at({ x: (start.x + perch.x) / 2, y: perch.y - 90 }), offset: 0.55 },
            { transform: at(perch) },
        ], TIMING.flyIn, "cubic-bezier(.3,.7,.4,1)");
        stopIfDone();
        bird.classList.remove("is-flying");

        // 2. ドアをツンツン
        for (let i = 0; i < TIMING.peckCount; i++) {
            await anim(birdInner, [
                { transform: "rotate(0deg)" },
                { transform: "rotate(-28deg) translateX(-3px)", offset: 0.4 },
                { transform: "rotate(0deg)" },
            ], TIMING.peck, "ease-out");
            stopIfDone();
            await wait(TIMING.peckGap);
            stopIfDone();
        }

        // 3. ドアが開く（小鳥は少し下がって待つ）
        bird.classList.add("is-flying");
        const opening = anim(leaf, [
            { transform: "rotateY(0deg)" },
            { transform: "rotateY(-100deg)" },
        ], TIMING.doorOpen, "cubic-bezier(.5,0,.2,1)");
        anim(bird, [{ transform: at(perch) }, { transform: at(hop) }], TIMING.diveStart);
        await wait(TIMING.diveStart); // ドアが開ききる前に飛び込みはじめる
        stopIfDone();

        // 4. 小鳥がドアの真ん中へ飛び込み、小さくなりながら奥へ
        await anim(bird, [{ transform: at(hop) }, { transform: at(middle, 0.35) }], TIMING.dive, "cubic-bezier(.4,0,.6,1)");
        stopIfDone();
        await opening;
        stopIfDone();

        // 5. お店に吸い込まれる（ドアごと拡大しながら、ローディングが消える）
        await Promise.all([
            anim(door, [{ transform: "scale(1)" }, { transform: "scale(7)" }], TIMING.enter, "cubic-bezier(.6,0,.9,.4)"),
            anim(loader, [{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0 }], TIMING.enter),
            anim(bird, [{ transform: at(middle, 0.35) }, { transform: at(middle, 1) }], TIMING.enter, "cubic-bezier(.6,0,.9,.4)"),
        ]);
        stopIfDone();
        root.classList.remove("is-loading"); // ページが見えたので、スクロールできるようにする

        // 6. 小鳥がロゴの中の小鳥の位置へ飛んで、ロゴに入れ替わる
        const L = centerOf(logoBird);
        const toScale = L.w / birdW;
        await anim(bird, [
            { transform: at(middle) },
            { transform: at({ x: (middle.x + L.x) / 2, y: (middle.y + L.y) / 2 + 20 }, 0.85), offset: 0.5 },
            { transform: at(L, toScale) },
        ], TIMING.toLogo, "cubic-bezier(.4,0,.2,1)");
        stopIfDone();
        bird.classList.remove("is-flying");
        await Promise.all([
            anim(bird, [{ opacity: 1 }, { opacity: 0 }], TIMING.swap),
            anim(logoImg, [{ opacity: 0 }, { opacity: 1 }], TIMING.swap),
        ]);
        stopIfDone();

        // 7. 小鳥がロゴに入れ替わってから、FVの画面全体とヘッダーのナビがふわっと出る
        await Promise.all([...heroParts].map((el) => anim(el, [{ opacity: 0 }, { opacity: 1 }], TIMING.welcome, "ease-out")));
        stopIfDone();
        finish();
    };

    play().catch(() => finish()); // スキップしたとき・途中でうまく動かなかったときも、必ずページを見せる
};

if (document.documentElement.classList.contains("is-loading")) {
    runLoader();
}
