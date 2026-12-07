import { cancelRaveReactions, tryBotInvasion, waitForRaveReactions } from "../router/botMatch.js";
import { canBuySound, openSoundBuy } from "./soundBuy.hud.js";
import { win77 } from "../dne-cli.js";
import { updHand } from "../cards/dom.cards.js";
import { closePopup } from "../popup/dom.popup.jquery.js";
import { canStartRave, setupTheday } from "../theday/setup.theday.js";
import { getMatchMakingOptionsMarkup } from "../router/initMatchMaking.js";
import { updBalanceNode } from "./balance.hud.js";
import { callFriend, toggleNokiaBtn } from "../router/callFriend.js";
import { finishRoundForPlayer } from "../utils/finishRoundForPlayer.js";
import { initScore, updScore } from "./score.hud.js";
import { clearTable } from "./table.hud.js";
import { addOptionalNextBtn, swap } from "../router/addOptionalNextBtn.js";
import { safeRemove } from "../utils/safeRemove.js";

const abandonLineup = (tied = false) => {
    cancelRaveReactions();
    clearTable({failed: true, tied});
    initScore();
    updScore();
    win77.updBalanceHUD();
    closePopup();
    if (win77.router.matchmaking) win77.router.advanceToPreparation();
    else finishRoundForPlayer();
    return true;
};

const startRaveNow = () => {
    if (!canStartRave() || win77.game.player.bot) return false;
    if (tryBotInvasion()) return true;
    const {game, router} = win77;
    const budget = game.options.enableGuestPhase ? 5000 : 0;
    const host = game.alliance ? win77.findPlayerObj(game.alliance.host) : game.player;
    if (host.balance.bankroll < budget) return false;
    if (host !== game.player) win77.switchPlayer(host.id);
    if (game.player !== host || !setupTheday(budget)) return false;

    host.balance.bankroll -= budget;
    updBalanceNode();
    document.body.classList.remove("ready-to-start");
    win77.budgetAccepted = true;
    safeRemove("#invade");
    safeRemove("#switch");
    if (router.matchmaking) router.nextStep();
    else if (!game.event.rave.guestPhase) win77.reloadTheday();
    return true;
};

const startRave = () => {
    if (!canStartRave() || win77.game.player.bot) return false;
    return win77.router.botMatch ? waitForRaveReactions(startRaveNow) : startRaveNow();
};

const DIALOG_ID = {
    start: 0,
    oneMore: 1,
    options: 2,
    callFriend: 3,
    acceptAlliance: 4
}

const DIALOG_QUESTIONS = [
    {
        question: "<p>Ready to start event?</p>",
        answers: [{text: "Start", action: startRave}]
    },
    {
        question: "<p>Your hand is empty.</p>",
        answers: [
            {
                text: "Give up",
                action: () => abandonLineup()
            },
            {text: "Close", action: closePopup}
        ]
    },
    {
        question: getMatchMakingOptionsMarkup(),
        answersId: {
            start: 0,
            cancel: 1
        },
        answers: [
            {
                text: "Start",
                action: (e) => {
                    console.log("Start");
                    win77.mm.start();
                    closePopup();
                    // save new options
                }
            },
            {
                text: "Cancel",
                action: (e) => {
                    console.log("Cancel");
                    closePopup();
                    // clean changes
                }
            }
        ]
    },
    {
        question: `<p>Seems you dont have enouch sound. Wanna give up or call a friend?</p>`,
        answersId: {
            giveUp: 0,
            callFriend: 1
        },
        answers: [
            {
                text: "Give up",
                action: () => abandonLineup()
            },
            {
                text: "Call friend",
                action: (e) => {
                    console.log("Call friend");
                    callFriend();
                }
            }
        ]
    },
    {
        question: `<p><span id="alliance-host"></span> ask <span id="alliance-savior"></span> for help:<br/>Wanna add some of yours Sound to my lineup?<br/><br/>In return I'll give you <span id="alliance-reward"></span> of event income.</p>`,
        answersId: {
            jumpIn: 0,
            decline: 1
        },
        answers: [
            {
                text: "Jump In",
                action: (e) => {
                    console.log("Jump In");
                    const tableNode = document.querySelector("#table");
                    tableNode.dataset.owner = `${win77.game.alliance.host}+${win77.game.alliance.savior}`;
                    win77.switchPlayer(win77.game.alliance.savior);
                    // win77.fillPlayersHand(); // no new cards for support
                    toggleNokiaBtn();
                    updHand();
                    addOptionalNextBtn("switch", swap);
                    if (win77.lobby.size === 1) {
                        safeRemove("#invade");
                    }
                    closePopup();
                }
            },
            {
                text: "Decline",
                action: (e) => {
                    console.log("Decline");
                    win77.game.alliance = false;
                    closePopup();
                }
            }
        ]
    }
];

const dialogPopupAnswerMarkup = (answer) => `
<button class="js-answer shadow"><img src="https://raw.githubusercontent.com/mbledkowski/win98popup/master/outline.svg" alt="" width="66.9" height="15"><p>${answer.text}</p></button>
`;

const drawAnswers = (answers) => {
    let joint = ``;
    answers.forEach((answer) => {
        joint = joint + dialogPopupAnswerMarkup(answer);
    });
    return joint;
}

const initAnswersActions = (answers, dialogElement) => {
    const answersButtons = dialogElement.querySelectorAll(".js-answer");
    answersButtons.forEach((answerBtn, i) => {
        const onClick = () => {
            if (dialogElement.isConnected && answers[i].action() === true) {
                answerBtn.removeEventListener("click", onClick);
            }
        };
        answerBtn.addEventListener("click", onClick);
    });
}

const dialogPopupMarkup = (question, answers) => `
<section class="js-question win77-dialog__textarea">
    ${question}
</section>
<div class="buttons">
    ${drawAnswers(answers)}    
</div>
<div class="bar">
    <p>HUD</p>
    <button class="mfp-close win77-dialog__close shadow">
        <svg xmlns="http://www.w3.org/2000/svg" width="8px" height="7px" viewBox="0 0 8 7" fill-rule="evenodd" stroke-linejoin="round" stroke-miterlimit="2"><path d="M1 6V5h1V4h1V3h2v1h1v1h1v1h1v1H6V6H5V5H3v1H2v1H0V6h1zm0-4V1H0V0h2v1h1v1h2V1h1V0h2v1H7v1H6v1H2V2H1z"/></svg>
    </button>
</div>
`;

const initDialogPopup = (index = 0, callback) => {
    const parent = document.querySelector("#dialog-popup");
    const newNode = document.createElement("div");
    newNode.classList.add("win77-dialog");
    parent.innerHTML = '';
    const {question, answers} = typeof index === "object" ? index : DIALOG_QUESTIONS[index];
    newNode.innerHTML = dialogPopupMarkup(typeof question === "string" ? question : "", answers);
    if (typeof question !== "string") newNode.querySelector(".js-question").append(question);
    const guestPhase = newNode.querySelector("#enable-guest-phase");
    if (guestPhase) guestPhase.checked = win77.game.options.enableGuestPhase;
    initAnswersActions(answers, newNode);
    parent.appendChild(newNode);
    if (callback) {
        callback();
    }
}

const dialog = {
    DIALOG_ID,
    DIALOG_QUESTIONS,
    init: initDialogPopup
}

export { dialog, abandonLineup, startRave };
