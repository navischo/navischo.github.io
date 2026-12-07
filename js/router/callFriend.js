import { helpCaptain, teamScore, requestHelp } from "./helpDeal.js";
import { hasStake } from "../cards/soulStakes.js";
import { expectationFor } from "../cards/matchDJs.js";
import { contestSides } from "./contest.js";
import { afterInvasion, botAction, cancelRaveReactions } from "./botMatch.js";
import { finishIfOutOfSound } from "../theday/finishParticipation.js";
import { win77 } from "../dne-cli.js";
import { initNokiaPopup } from "../hud/nokia.hud.js";
import { closePopup, openPopup } from "../popup/dom.popup.jquery.js";
import { addOptionalNextBtn } from "./addOptionalNextBtn.js";
import { moveCardById } from "../utils/getCardById.js";
import { updHand, updTable } from "../cards/dom.cards.js";
import { updScore, transferScoreFromTo } from "../hud/score.hud.js";
import { dialog, abandonLineup } from "../hud/dialog.hud.js";
import { getSoundDuration } from "../utils/setSoundStat.js";
// import { showRoles } from "../hud/inventory.hud.js";


const showRoles = () => {
    const {alliance, invasion} = win77.game;
    for (const node of document.querySelectorAll(".js-player-state")) {
        const id = node.dataset.playerId ?? node.textContent;
        node.classList.toggle("--alliance", alliance?.savior === id);
        node.classList.toggle("--invader", invasion?.invader === id);
    }
};

const getFriendItem = (name) => {
    return {
                href: "#",
                text: name,
                callback: (e) => {
                    e.preventDefault();
                    if (win77.router.botMatch) {
                        closePopup();
                        requestHelp();
                        return;
                    }
                    if (win77.router.currentPipe.stepId !== "easy-lineup") {
                        return;
                    }

                    console.log(`Hotline to ${name}`);
                    win77.game.alliance = {
                        host: win77.game.player.id,
                        savior: name
                    };

                    const goalScore = win77.game.versusScore + 1;
                    const saviorRequirement = goalScore - win77.findPlayerObj(win77.game.alliance.host).score;
                    const allianceReward = Math.ceil(saviorRequirement * 100 / goalScore);
                    win77.game.alliance.reward = allianceReward;

                    closePopup();
                    setTimeout(() => {
                        dialog.init(dialog.DIALOG_ID.acceptAlliance);
                        const popup = document.querySelector("#dialog-popup");

                        popup.querySelector("#alliance-host").textContent = win77.game.alliance.host;
                        popup.querySelector("#alliance-savior").textContent = win77.game.alliance.savior;
                        popup.querySelector("#alliance-reward").textContent = `+${allianceReward}%`;
                        openPopup("#dialog-popup");
                    }, 100);
                }
            }
}

const updNokiaLobby = () => {
    const nokiaContainer = document.querySelector("#nokia-popup");
    const potentialSaviors = [];
    Array.from(win77.lobby).filter(player => !player.finished).forEach((player) => {
        if (win77.game.invasion) {
            if (win77.game.invasion.host !== player.id && win77.game.invasion.invader !== player.id) {
                potentialSaviors.push(getFriendItem(player.id));
            }
        } else {
            potentialSaviors.push(getFriendItem(player.id));
        }
    });
    nokiaContainer.innerHTML = "";
    initNokiaPopup({
        title: "Pokewall",
        items: potentialSaviors
    });
}

const toggleNokiaBtn = () => {
    const nokiaBtn = document.querySelector(".js-phone");
    if (win77.game.alliance) {
        nokiaBtn.classList.add("fw-d-none-i");
    } else if (win77.game.invasion) {
        if (win77.game.player.id === win77.game.invasion.invader) {
            nokiaBtn.classList.add("fw-d-none-i");
        } else if (win77.lobby.size > 1) {
            nokiaBtn.classList.remove("fw-d-none-i");
        }
    } else {
        nokiaBtn.classList.remove("fw-d-none-i");
    }
}

const callFriend = () => {
    if (win77.router.botMatch) return requestHelp();
    console.log("Lets try to draw a friend phone");
    updNokiaLobby();
    closePopup();
    setTimeout(() => {
        openPopup("#nokia-popup");
    }, 100);
}

const react = () => {
    if (!win77.game.invasion || helpCaptain(win77.game.player.id)) return;
    if (win77.game.invasion.sides) {
        const ids = [...contestSides(win77.game).keys()];
        win77.switchPlayer(ids[(ids.indexOf(win77.game.player.id) + 1) % ids.length]);
        botAction();
        return;
    }
    if (win77.game.player.id === win77.game.invasion.invader) {
        win77.switchPlayer(win77.game.invasion.host);
        toggleNokiaBtn();
    } else {
        win77.switchPlayer(win77.game.invasion.invader);
        toggleNokiaBtn();
    }
    botAction();
}

const pass = () => {
    const {game} = win77;
    const {invasion, alliance, event} = game;
    if (!invasion || helpCaptain(game.player.id)) return;
    if (invasion.sides) {
        const sides = invasion.sides;
        const loser = game.player.id;
        const duration = cards => [...cards].reduce((sum, card) => sum + getSoundDuration(card), 0);
        const score = id => teamScore(win77.findPlayerObj(id));
        const remaining = [...sides.keys()].filter(id => id !== loser)
            .sort((a, b) => score(b) - score(a) || duration(sides.get(b)) - duration(sides.get(a)));
        const winner = remaining[0];
        const tied = remaining.length === 1 && score(loser) === score(winner) &&
            score(winner) > expectationFor(game.player) && duration(sides.get(loser)) === duration(sides.get(winner));
        (invasion.withdrawn ??= new Map()).set(loser, sides.get(loser));
        sides.delete(loser);
        win77.switchPlayer(winner);
        if (remaining.length > 1) {
            botAction();
            return;
        }
        for (const cards of invasion.withdrawn.values()) {
            for (const card of cards) {
                game.table.add(card);
                (event.defeatedLineup ??= new Set()).add(card);
            }
        }
        for (const card of sides.get(winner)) game.table.add(card);
        if (winner !== invasion.host && !tied) {
            win77.getSkillPointsFrom(invasion.host, 2);
            event.respawnPlayerId = invasion.host;
        }
        game.invasion = false;
        for (const selector of ["#invader-score", "#table-invader", "#react", "#pass"]) document.querySelector(selector)?.remove();
        document.querySelector("#next-btn").classList.remove("--disabled");
        document.querySelector("#rts-btn").classList.remove("fw-d-none-i");
        if (tied) return abandonLineup(true);
        updTable();
        updScore();
        win77.refreshBotControls();
        afterInvasion();
        return;
    }
    const hostScore = teamScore(win77.findPlayerObj(invasion.host)) +
        (alliance ? win77.findPlayerObj(alliance.savior).score : 0);
    const invaderScore = teamScore(win77.findPlayerObj(invasion.invader));
    const duration = cards => [...cards].reduce((sum, card) =>
        sum + (event.defeatedLineup?.has(card) ? 0 : getSoundDuration(card)), 0);
    const hostFloor = expectationFor(win77.findPlayerObj(invasion.host));
    const invaderFloor = expectationFor(win77.findPlayerObj(invasion.invader));
    const tied = hostScore > hostFloor && invaderScore > invaderFloor && hostScore === invaderScore &&
        duration(game.table) === duration(invasion.table);
    const invaderPassed = game.player.id === invasion.invader;

    if (!tied) {
        event.defeatedLineup ??= new Set();
        for (const card of invaderPassed ? invasion.table : game.table) event.defeatedLineup.add(card);
    }
    if (tied) {
        if (invaderPassed) win77.switchPlayer(invasion.host);
    } else if (invaderPassed) {
        win77.switchPlayer(win77.game.invasion.host);
        if (!win77.router.botMatch) transferScoreFromTo(win77.game.invasion.invader, win77.game.invasion.host);
        toggleNokiaBtn();
        console.log("You repelled the invasion");
    } else {
        win77.switchPlayer(win77.game.invasion.invader);
        if (!win77.router.botMatch) transferScoreFromTo(win77.game.invasion.host, win77.game.invasion.invader);
        const hostTable = document.querySelector("#table");
        hostTable.dataset.owner = `${win77.game.invasion.invader}`;
        toggleNokiaBtn();
        if (win77.game.alliance) {
            win77.getSkillPointsFrom(win77.game.alliance.host, 1);
            win77.getSkillPointsFrom(win77.game.alliance.savior, 1);
            win77.game.alliance = false;
        } else {
            win77.getSkillPointsFrom(win77.game.invasion.host, 2);
        }
        win77.game.event.respawnPlayerId = win77.game.invasion.host;
        console.log("You invade the event");
    }

    document.querySelector("#invader-score")?.remove();
    document.querySelector("#table-invader").remove();
    document.querySelector("#react").remove();
    document.querySelector("#pass").remove();
    document.querySelector("#next-btn").classList.remove("--disabled");
    document.querySelector("#rts-btn").classList.remove("fw-d-none-i");
    document.querySelector(".js-phone").classList.remove("fw-d-none-i");

    win77.game.invasion.table.forEach((card) => {
        moveCardById(card.id, win77.game.invasion.table, win77.game.table);
    });
    win77.game.invasion = false;

    if (tied) {
        abandonLineup(true);
        return;
    }
    updTable();
    updScore();
    if (win77.router.botMatch) {
        document.querySelector("#nokia-popup").classList.remove("--red");
        afterInvasion();
        return;
    }
    if (finishIfOutOfSound(win77.game.player, true)) return;
    const nokiaContainer = document.querySelector("#nokia-popup");
    nokiaContainer.classList.remove("--red");
    nokiaContainer.innerHTML = "";
    initNokiaPopup({
        title: "Pokewall",
        items: Array.from(win77.lobby).filter(player => !player.finished).map((player) => getFriendItem(player.id))
    });
}

const beginInvasion = name => {
    const player = win77.findPlayerObj(name);
    const {game, router} = win77;
    if (!player || player === game.player || player.finished || (game.invasion && !game.invasion.sides) ||
        contestSides(game).has(name) || game.invasion?.withdrawn?.has(name) || helpCaptain(name) ||
        (router.botMatch && !hasStake(player)) ||
        router.currentPipe?.stepId !== "easy-lineup" || game.over ||
        (game.event.rave && game.event.rave.status !== "complete")) return false;

    cancelRaveReactions();
    if (game.invasion?.sides) {
        game.invasion.sides.set(name, new Set());
        win77.switchPlayer(name);
        closePopup();
        botAction();
        return true;
    }
    game.invasion = {
        host: game.alliance?.host ?? game.player.id,
        invader: name,
        table: new Set()
    };
    if (router.botMatch) game.invasion.sides = new Map([
        [game.invasion.host, game.table], [name, game.invasion.table]
    ]);
    const tableNode = document.createElement("div");
    tableNode.id = "table-invader";
    tableNode.classList.add("table__cards");
    document.querySelector(".table-world").append(tableNode);
    win77.switchPlayer(name);
    showRoles();
    closePopup();
    document.querySelector("#invade")?.remove();
    document.querySelector("#rts-btn").classList.add("fw-d-none-i");
    toggleNokiaBtn();
    document.querySelector("#next-btn").classList.add("--disabled");
    addOptionalNextBtn("react", react);
    addOptionalNextBtn("pass", pass);
    document.querySelector("#react").classList.add("--red");
    document.querySelector("#pass").classList.add("--red");
    document.querySelector("#nokia-popup").classList.remove("--red");
    botAction();
    return true;
};

const getInvaderItem = name => ({
    href: "#",
    text: name,
    callback: event => {
        event.preventDefault();
        beginInvasion(name);
    }
});

const callInvader = () => {
    console.log("Invaders list in your phone");
    const nokiaContainer = document.querySelector("#nokia-popup");
    const potentialInvaders = [];
    Array.from(win77.lobby).filter(player => !player.finished).forEach((player) => {
        if (win77.game.alliance) {
            if (win77.game.alliance.host !== player.id && win77.game.alliance.savior !== player.id) {
                potentialInvaders.push(getInvaderItem(player.id));
            }
        } else {
            potentialInvaders.push(getInvaderItem(player.id));
        }
    });
    nokiaContainer.innerHTML = "";
    initNokiaPopup({
        title: "Pokewall",
        items: potentialInvaders
    }, "--red");
    openPopup("#nokia-popup");
}

export { beginInvasion, pass, react, callFriend, callInvader, updNokiaLobby, toggleNokiaBtn };
