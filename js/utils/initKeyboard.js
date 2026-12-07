import { goToCards, goToPlay } from "./goToCards.js";
import { closeGameMenu } from "../hud/btn.hud.js";
import { openTalk, leaveTalk } from "./initTalk.js";
import { win77 } from "../dne-cli.js";
import {initBonusInput} from "../router/initBonusInput.js";
import { useTempo } from "./tempo.js";

// const NUMBERS = {
//     IN_MENU: [],
//     IN_PLAY: [],
//     IN_SHOP: [],
//     IN_TALK: []
// }

const KEYS = [
    {sign: "I", descr: "Invade"},
    {
        sign: `Escape`,
        descr: `Main menu`
    },
    {
        sign: `Shift`,
        descr: `Head menu`
    },
    {
        sign: `R`,
        descr: `Play screen`
    },
    {
        sign: `B`,
        descr: `Cards catalog`
    },
    {
        sign: `H`,
        descr: `Cutscenes menu`
    },
    {
        sign: `N`,
        descr: `Hide HUD`
    },
    {
        sign: `F12`,
        descr: `Console`
    }
];

const KEYS_SIGNS = {
    n: ["n", "N", "т", "Т"],
    c: ["c", "C", "с", "С"],
    b: ["b", "B", "и", "И"],
    p: ["r", "R", "к", "К"],
    h: ["h", "H", "р", "Р"],
    t: ["t", "T", "е", "Е"],
    l: ["l", "L", "д", "Д"],
    i: ["i", "I", "ш", "Ш"],
    shift: ["Shift"],
    escape: ["Escape"]
}

const KEYS_CALLBACKS = {
    n: () => {
        document.querySelector("body").classList.toggle("hide-hud");
    },
    c: () => {
        useTempo();
    },
    b: () => {
        goToCards();
    },
    p: () => {
        goToPlay();
    },
    h: () => {
        if (!win77.game.event.lineupLength) {
            document.querySelector(".hud-bottom").classList.toggle("hud-bottom--open");
        }
    },
    t: () => {
        openTalk("Hello, World!");
    },
    l: () => {
        leaveTalk();
    },
    i: () => {
        initBonusInput();
    },
    shift: () => {
        if (!win77.game.event.lineupLength) {
            const controls = document.querySelector(".js-catalog-controls")
            controls.classList.toggle("catalog-controls--visible");
        }
    },
    escape: () => {
        if (!win77.game.event.lineupLength) {
            const gameMenu = document.querySelector(".game-menu");
            gameMenu.classList.toggle("--open");
            if (!gameMenu.classList.contains("--open")) {
                closeGameMenu();
            }
        }
    }
}

const findSign = (signToFind) => {
    let neededSign;
    Object.keys(KEYS_SIGNS).forEach((sign) => {
        if (KEYS_SIGNS[sign].find((signVariant) => signVariant === signToFind)) {
            neededSign = sign;
        }
    });
    return neededSign;
}

const keyItemMarkup = (sign, descr) =>
    `
        <li class="ctrl-key">
            <button class="ctrl-key__sign">${sign}</button>
            <b class="ctrl-key__descr">${descr}</b>
        </li>
    `;

const initKeyMap = () => {
    const listParent = document.querySelector(".js-keys");
    listParent.innerHTML = KEYS.map((keyObj) => keyItemMarkup(keyObj.sign, keyObj.descr)).join(``);

    const keyMapParent = document.querySelector("#key-map");
    const closeKeyMapHandler = () => {
        keyMapParent.classList.remove("--visible");
        return keyMapParent;
    };
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeKeyMapHandler();
        }
    });

    const openKeyMapBtn = document.querySelector(".js-open-key-map");

    const openKeyMapHandler = () => {
        keyMapParent.classList.add("--visible");
        return keyMapParent;
    };

    openKeyMapBtn.addEventListener("click", openKeyMapHandler);
}

const initKeyboard = () => {
    document.addEventListener("keydown", (e) => {
        if (e.target.id === "mm-nickname" || document.querySelector("#cards-reward, .check-screen, .dj-modal[open]")) return;
        if (e.target.closest?.(".help-offer, .help-trade-form")) return;
        if (e.code === "KeyI" && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey &&
            !e.target.closest?.("input, textarea, select, [contenteditable], .mfp-wrap") && canHumanInvade()) {
            e.preventDefault();
            humanInvade();
            return;
        }
        const sign = findSign(e.key);
        if (sign) {
            KEYS_CALLBACKS[sign]();
        } else {
            console.log(`You press ${e.key}`);
        }
    });

    initKeyMap();
}

export { initKeyboard, KEYS_CALLBACKS };
import { canHumanInvade, humanInvade } from "../router/botMatch.js";
