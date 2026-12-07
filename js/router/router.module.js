import { canAskHelp, requestHelp, helpCaptain, finishHelp, canOfferHelp, offerHelp } from "./helpDeal.js";
import { botAction, canHumanInvade, humanInvade } from "./botMatch.js";
import { finishIfOutOfSound, finishMatchIfReady, finishOnCompulsoryStake } from "../theday/finishParticipation.js";
import { drawableCount } from "../cards/playerDeck.js";
import { hasStake } from "../cards/soulStakes.js";
import { abandonLineup } from "../hud/dialog.hud.js";
import { swiper } from "../swiper/swiper.module.js";
import { win77 } from "../dne-cli.js";
import { PAGE_NAMES, PIPELINES } from "./const.router.js";

import { hudMarkup } from "../hud/dom.hud.js";
import { updHand } from "../cards/dom.cards.js";
import { renderTrends } from "../hud/matchDJs.hud.js";
import { initScore, updScore } from "../hud/score.hud.js";
import { initCatalog } from "../catalog/dom.catalog.js";
import { openPopup } from "../popup/dom.popup.jquery.js";
import { finishRoundForPlayer, startPlayerTurn } from "../utils/finishRoundForPlayer.js";
import { callInvader, updNokiaLobby } from "./callFriend.js";
import { addOptionalNextBtn } from "./addOptionalNextBtn.js";
import { goToCards } from "../utils/goToCards.js";

const isItCardsPage = (name) => name === PAGE_NAMES.npc || name === PAGE_NAMES.class || name === PAGE_NAMES.loot;

const body = document.querySelector("body");
const title = document.querySelector(".head-title");
let currentPage = PAGE_NAMES.hud;

const initNav = () => {
    const nav = {};
    nav.pipe = PIPELINES.easy;

    nav.pipe.forEach((step) => {
        nav[step.pageId] = {};
        nav[step.pageId].go = () => {
            goToPage(step.pageId);
        };
    });


    return nav;
}
//
// const pq = localStorage.getItem("pq");
// const playerQueueArr = pq.split(":");
win77.router = {
    isLogin: true,
    matchmaking: false,
    pipeline: PIPELINES.easy.map(el => el),
    currentPipe: false,
    currentPage: currentPage,
    nextPageIndex: 1,
    nav: initNav(),
    currentPlayer: win77.game.player.id,
    currentPlayerInQueue: win77.game.player.id,
    playersQueue: [win77.game.player.id]
};

const swipePage = (name) => {
    // console.log(`We use swiper to go on ${name}`, swiper);
    if (name === PAGE_NAMES.npc || name === PAGE_NAMES.class || name === PAGE_NAMES.loot || name === PAGE_NAMES.sound) {
        swiper.slideTo(0, 0);
        initCatalog(name);
    } else if (name === PAGE_NAMES.play) {
        swiper.slideTo(2, 0);
        // HUDModule.init();
    } else if (name === PAGE_NAMES.event) {
        swiper.slideTo(3, 0);
    } else if (name === PAGE_NAMES.admin) {
        swiper.slideTo(1, 0);
    } else if (name === PAGE_NAMES.map) {
        openPopup(`#map-popup`);
    } else if (name === PAGE_NAMES.setting) {
        openPopup(`#setting-popup`);
    } else {
        swiper.slideTo(1, 0);
    }
}

const goToPage = (name) => {
    win77.router.currentPage = name;
    swipePage(name);
    // body.setAttribute("data-hash", `${name}`);
    localStorage.currentPage = win77.router.currentPage;
    body.classList.remove("hud-body-background");
    title.textContent = win77.router.currentPage.toUpperCase();

    if (name === PAGE_NAMES.hud) {
        body.querySelector("#dne-page").innerHTML = hudMarkup();
        initScore();
        updScore();
        updHand();
        body.classList.add("hud-body-background");
    }

    win77.updSoulStakeHUD();
    renderTrends();
    return name;
}
win77.pokeButton.dia.goToPage = goToPage;

const stopTiming = () => {
    clearInterval(win77.secInterval);
    win77.secInterval = null;
    document.querySelector(".timing")?.remove();
};

win77.router.stopTiming = stopTiming;

win77.router.stopEventTiming = () => {
    if (win77.router.currentPipe?.stepId === "easy-event") {
        stopTiming();
    }
};

const setTiming = (pipeObj) => {
    stopTiming();
    if (win77.router.botMatch) return;
    const rave = pipeObj.stepId === "easy-event" ? win77.game.event.rave : null;
    let sec = Math.ceil(rave ? win77.game.event.lineupLength : pipeObj.sec);
    const parent = document.querySelector("body");
    const timingNode = document.createElement("section");
    timingNode.classList.add("timing");
    timingNode.innerHTML =
        `
            <div class="js-timing-sec timing__sec">${sec}</div>
            <div class="js-timing-tip timing__line">${pipeObj.line}</div>
        `;
    const secondsDisplayNode = timingNode.querySelector(".js-timing-sec");
    const secIntervalHandler = () => {
        if (win77.secInterval !== interval) {
            return;
        }
        sec = Math.max(0, sec - 1);
        secondsDisplayNode.textContent = sec;
        if (sec === 0) {
            clearInterval(interval);
            win77.secInterval = null;
            secondsDisplayNode.remove();
            if (win77.router.matchmaking) {
                if (rave && win77.game.event.rave === rave) {
                    rave.deadlineReached = true;
                }
                win77.router.nextStep();
            }
        }
    };
    const interval = setInterval(secIntervalHandler, 1000);
    win77.secInterval = interval;

    parent.appendChild(timingNode);
    return timingNode;
}

win77.router.nextStep = () => {
    const current = win77.router.currentPipe;
    const rave = win77.game.event.rave;
    if (!current || win77.game.over || win77.game.player.finished ||
        rave?.status === "settling" || rave?.status === "reward") return;

    if (current.stepId === "easy-lineup" && rave?.guestPhase === false) {
        if (rave.status === "active" && current.conditionNext()) {
            stopTiming();
            win77.router.nextPageIndex = 3;
            win77.reloadTheday(rave);
            return;
        }
        if (rave.status === "complete" && win77.router.nextPageIndex === 3) {
            current.disableNext = false;
            win77.router.changePage(setTiming);
            return;
        }
    }
    if (current.stepId === "easy-event" && rave?.status === "active") {
        win77.reloadTheday();
        return;
    }
    current.disableNext = !current.conditionNext();
    if (!current.disableNext) {
        win77.router.changePage(setTiming);
    }
};

win77.router.enableNext = () => {
    if (win77.router.currentPipe) {
        win77.router.currentPipe.disableNext = false;
    }
}

win77.router.resetDisable = () => {
    win77.router.pipeline[1].disableNext = true;
    win77.router.pipeline[2].disableNext = true;
}

const playersAfterHost = () => {
    const {router} = win77;
    const queue = router.playersQueue;
    const host = queue.indexOf(router.currentPlayerInQueue);
    return [...queue.slice(host + 1), ...queue.slice(0, host)]
        .map(id => win77.findPlayerObj(id)).filter(player => player && !player.finished);
};

const postCompulsoryStakes = () => {
    const {game} = win77;
    if (game.event.compulsoryStakeTurn === game.turn) return;
    game.event.compulsoryStakeTurn = game.turn;
    const next = playersAfterHost();
    for (const [offset, player] of next.slice(0, 2).entries()) {
        if (!win77.postPreRaveStake(player, 2 - offset) && player.deckPhase === "final") finishOnCompulsoryStake(player);
    }
    win77.updSoulStakeHUD();
    win77.renderMatchTable();
    finishMatchIfReady();
};

const initNextBtn = () => {
    setTiming(win77.router.pipeline[0]);
    updNokiaLobby();

    win77.router.matchmaking = true;
    // temporary посмотрим как докупка будет работать в мм
    // document.querySelector("#one-more")?.classList.add("fw-d-none-i");
    win77.router.nextBtn = document.querySelector("#next-btn");
    win77.router.nextBtn.classList.add("--visible");
    if (win77.router.botMatch) goToPage("play");
    win77.router.currentPage = "play";
    win77.router.currentPipe = win77.router.pipeline[0];
    win77.updSoulStakeHUD();

    win77.router.pipeline[1].onInit = () => {
        console.log("onInit is works", win77.router.pipeline[1], win77.game.lobby);
        if (win77.router.botMatch) {
            postCompulsoryStakes();
        } else if (win77.lobby.size > 0) {
            addOptionalNextBtn("invade", () => {
                console.log("Someone want to invade your event");
                callInvader();
            });
            document.querySelector("#invade").classList.add("--red");
        }
    }
    win77.router.pipeline[0].onInit = () => {
        const shopNextBtn = document.querySelector("#shop");
        shopNextBtn ? shopNextBtn.remove() : "";
    }

    win77.router.changePage = (setTimingByCallback = null) => {
        if (win77.router.currentPipe.disableNext) {
            win77.router.nextBtn.setAttribute("disable", "true");
        } else {
            if (win77.router.nextPageIndex === 0) {
                win77.router.resetDisable();
            }
            const nextPipeObj = win77.router.pipeline[win77.router.nextPageIndex];
            win77.pokeButton.dia.goToPage(nextPipeObj.pageId);

            win77.router.currentPipe = win77.router.pipeline[win77.router.nextPageIndex];
            win77.updSoulStakeHUD();
            win77.router.nextPageIndex++;
            if (win77.router.nextPageIndex >= win77.router.pipeline.length) {
                win77.router.nextPageIndex = 0;
            }

            win77.router.nextBtn.textContent = win77.router.pipeline[win77.router.nextPageIndex].pageId;

            if (win77.router.currentPipe.onInit) {
                win77.router.currentPipe.onInit();
            }

            if (setTimingByCallback) {
                setTimingByCallback(nextPipeObj);
            }

            if (win77.router.nextPageIndex === 1) {
                finishRoundForPlayer();
                showArrows();
            } else {
                hideArrows();
            }
            refreshBotControls();
            botAction();
        }
    }

    win77.router.advanceToPreparation = () => {
        win77.router.nextPageIndex = 0;
        win77.router.currentPipe.disableNext = false;
        win77.router.changePage(setTiming);
    };
    if (win77.router.botMatch) {
        win77.router.nextBtn.addEventListener("click", () => {
            if (!win77.game.player.bot) win77.router.nextStep();
        });
    } else win77.router.nextBtn.addEventListener("click", win77.router.nextStep);
    startPlayerTurn();
    refreshBotControls();
}

const refreshBotControls = () => {
    const {game, router} = win77;
    if (!router.botMatch) return;
    win77.renderMatchDJs?.();
    const playerIsBot = Boolean(game.player.bot);
    const lineup = router.currentPipe?.stepId === "easy-lineup";
    const human = win77.findPlayerObj(router.botMatch.humanId);
    document.body.classList.toggle("mm-bot-turn", playerIsBot);
    document.body.classList.toggle("mm-bot-match", true);
    const helping = Boolean(helpCaptain(game.player.id));
    const reactButton = document.getElementById("react");
    const passButton = document.getElementById("pass");
    if (reactButton) reactButton.disabled = helping;
    if (passButton) passButton.disabled = helping;
    const controls = [
        ["help-rave", !playerIsBot && canAskHelp(game.player), () => requestHelp()],
        ["offer-help", !game.over && canOfferHelp(), offerHelp],
        ["help-done", helping && !playerIsBot, finishHelp],
        ["invade", !game.over && canHumanInvade(), humanInvade],
        ["stake-rave", !game.over && playerIsBot && !game.invasion && !game.table.size && human && !human.finished &&
            (lineup || router.currentPipe?.stepId === "easy-prepare") &&
            playersAfterHost().slice(2).includes(human) &&
            !hasStake(human) && (drawableCount(human) > 0 || human.balance.skillPoints > 0) &&
            (!game.event.rave || game.event.rave.status === "complete"), () => {
            if (!win77.postPreRaveStake(human)) return;
            win77.renderMatchTable();
            refreshBotControls();
        }],
        ["new-match", game.over, () => window.location.reload()],
        ["skip-turn", !game.over && lineup && !playerIsBot && !helping && !game.invasion &&
            !router.rewardAdvancePending &&
            (!game.event.rave || game.event.rave.status === "complete"), () => {
            if (!finishIfOutOfSound(game.player, true)) abandonLineup();
        }]
    ];
    for (const [id, visible, action] of controls) {
        const button = document.getElementById(id);
        if (visible && !button) {
            addOptionalNextBtn(id, action);
            if (id === "invade") {
                const invade = document.getElementById(id);
                invade.title = "Invade (I)";
                invade.setAttribute("aria-keyshortcuts", "I");
            }
            const label = {"skip-turn": "PASS", "help-rave": "HELP", "offer-help": "OFFER HELP",
                "help-done": "DONE HELPING", "stake-rave": "STAKE"}[id];
            if (label) document.getElementById(id).textContent = label;
        }
        else if (!visible) button?.remove();
    }
};
win77.refreshBotControls = refreshBotControls;

const hideArrows = () => body.classList.add("hide-arrows");
const showArrows = () => body.classList.remove("hide-arrows");



// const portalParent = document.querySelector(".js-portals-parent");
// const portalNodes = portalParent.querySelectorAll(".js-portal");
//
// portalNodes.forEach((portalNode) => {
//     portalNode.addEventListener("click", () => {
//        // console.log("portalNode.dataset", portalNode.dataset, portalNode.textContent);
//         goToPage(portalNode.dataset.portal);
//         console.log("win77.router", win77.router.currentPage);
//     });
// });

export { goToPage, PAGE_NAMES, isItCardsPage, initNextBtn };
