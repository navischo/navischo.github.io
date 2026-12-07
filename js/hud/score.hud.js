import { helpCaptain, teamScore } from "../router/helpDeal.js";
import { updateCounter } from "./counter.hud.js";
import { expectationFor } from "../cards/matchDJs.js";
import { win77 } from "../dne-cli.js";
import { getRandomInt } from "../utils/getCardById.js";
import { startRave } from "./dialog.hud.js";
import { canStartRave } from "../theday/setup.theday.js";
import { getGenreBonus } from "../utils/matchGenreBonus.js";

const initScore = () => {
    let crewPoints = 0;
    let soundPoints = 0;
    let lootPoints = 0;


    if (win77.lobby.size > 0) {
        win77.lobby.forEach((mate) => {
            mate.score = 0;
        });
    }

    win77.game.player.score = crewPoints + soundPoints + lootPoints;
    win77.game.totalScore = 0;
    win77.game.versusScore = getRandomInt(19) + 1;
    // spawnMonster(1);
}

const updateStartButton = () => {
    const ready = !win77.game.player.bot && canStartRave();
    document.body.classList.toggle("ready-to-start", ready);
    const button = document.querySelector("#rts-btn");
    if (button) button.onclick = ready ? startRave : null;
};

const updSaviorScore = (bonus, owner, animate) => {
    let saviorScoreNode = document.querySelector("#savior-score");
    if (!saviorScoreNode) {
        const playerScoreNode = document.querySelector("#player-score");
        saviorScoreNode = document.createElement("span");
        saviorScoreNode.id = "savior-score";
        saviorScoreNode.classList.add("js-score-val");
        playerScoreNode.after(saviorScoreNode);
    }
    updateCounter(saviorScoreNode, bonus, owner, {mode: "score", animate, prefix: "+"});
}

const updInvaderScore = (bonus, owner, animate) => {
    let invaderScoreNode = document.querySelector("#invader-score");
    if (!invaderScoreNode) {
        const playerScoreNode = document.querySelector("#player-score");
        const saviorScoreNode = document.querySelector("#savior-score");
        invaderScoreNode = document.createElement("span");
        invaderScoreNode.id = "invader-score";
        invaderScoreNode.classList.add("js-score-val");
        saviorScoreNode ? saviorScoreNode.after(invaderScoreNode) : playerScoreNode.after(invaderScoreNode);
    }
    updateCounter(invaderScoreNode, bonus, owner, {mode: "score", animate, prefix: "/"});
}

const transferScoreFromTo = (senderId, receiverId) => {
    const senderObj = win77.findPlayerObj(senderId);
    const receiverObj = win77.findPlayerObj(receiverId);
    receiverObj.score = receiverObj.score + senderObj.score - (senderObj.genreBonus ?? 0);
    senderObj.score = 0;
    senderObj.genreBonus = 0;
}

const applyLineupScore = (table, player) => {
    const previous = player.genreBonus ?? 0;
    const result = getGenreBonus(table, player);
    player.score += result.totalBonus - previous;
};

const updScore = (bonus = 0, {lineupPlay = false} = {}) => {
    const playerScoreNode = document.querySelector("#player-score");
    const versusScoreNode = document.querySelector("#versus-score");
    win77.game.player.score = win77.game.player.score + +bonus;
    const {table, alliance, invasion, event, player} = win77.game;
    const hostId = alliance?.host ?? invasion?.host ?? helpCaptain(player.id);
    const hostPlayer = hostId ? win77.findPlayerObj(hostId) : player;
    const updateHost = score => updateCounter(playerScoreNode, score, hostPlayer, {
        mode: "score", animate: lineupPlay
    });
    if (event.rave?.status !== "settling") {
        const countedTable = win77.router.botMatch && event.defeatedLineup
            ? [...table].filter(card => !event.defeatedLineup.has(card))
            : table;
        applyLineupScore(countedTable, hostPlayer);
        if (invasion) {
            applyLineupScore(invasion.table, win77.findPlayerObj(invasion.invader));
        }
    }

    if (event.helpDeals?.size) {
        const hostScore = teamScore(hostPlayer);
        const invader = invasion && win77.findPlayerObj(invasion.invader);
        win77.game.totalScore = invader && (player === invader || helpCaptain(player.id) === invader.id)
            ? teamScore(invader) : hostScore;
        updateHost(hostScore);
        if (invader) updInvaderScore(teamScore(invader), invader.id, lineupPlay);
    } else if (!win77.game.alliance && !win77.game.invasion) {
        win77.game.totalScore = win77.game.player.score;
        updateHost(win77.game.totalScore);

    } else if (win77.game.alliance && !win77.game.invasion) {
        const hostScore = win77.findPlayerObj(win77.game.alliance.host).score;
        const saviorScore = win77.findPlayerObj(win77.game.alliance.savior).score;
        win77.game.totalScore = hostScore + saviorScore;
        updSaviorScore(saviorScore, alliance.savior, lineupPlay);
        updateHost(hostScore);

    } else if (!win77.game.alliance && win77.game.invasion) {
        if (win77.game.player.id === win77.game.invasion.host) {
            win77.game.totalScore = win77.game.player.score;
            updateHost(win77.game.totalScore);
        } else {
            updInvaderScore(win77.game.player.score, invasion.invader, lineupPlay);
        }

    } else if (win77.game.alliance && win77.game.invasion) {
        const hostScore = win77.findPlayerObj(win77.game.alliance.host).score;
        const saviorScore = win77.findPlayerObj(win77.game.alliance.savior).score;
        const invaderScore = win77.findPlayerObj(win77.game.invasion.invader).score;
        win77.game.totalScore = hostScore + saviorScore;
        updSaviorScore(saviorScore, alliance.savior, lineupPlay);
        updInvaderScore(invaderScore, invasion.invader, lineupPlay && player.id === invasion.invader);
        updateHost(hostScore);
    }



    if (win77.router.botMatch) win77.game.versusScore = expectationFor(win77.findPlayerObj(helpCaptain(player.id)) ?? player);
    versusScoreNode.innerHTML = win77.game.versusScore;

    updateStartButton();
}

win77.pokeButton.dia.updScore = updScore;

export { initScore, updScore, transferScoreFromTo };
