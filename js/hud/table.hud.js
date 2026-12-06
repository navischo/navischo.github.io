import { win77 } from "../dne-cli.js";

const initTable = () => {
    win77.setTable();
    // moveCardById("demo-fracture", win77.game.player.sound, win77.game.table);
}

initTable();

const setExecutive = (cardId) => {
    console.log(cardId, "Is executive now");
    const table = document.querySelector("#table");
    table.dataset.owner = cardId;
}

const updExecutive = () => {
    const table = document.querySelector("#table");
    const isInvasion = win77.game.invasion;
    const isAlliance = win77.game.alliance;
    if (!isInvasion && !isAlliance) {
        table.dataset.owner = win77.game.player.id;
    } else {
        if (isAlliance) {
            table.dataset.owner = `${win77.game.alliance.host}+${win77.game.alliance.savior}`;
        }
        if (isInvasion) {
            const invaderTable = document.querySelector("#table-invader");
            invaderTable.dataset.owner = `${win77.game.invasion.invader}`;
        }
    }
}

const clearTable = ({failed = false} = {}) => {
    const parent = document.querySelector(".table");
    const table = parent.querySelector("#table");
    table.innerHTML = ``;
    if (failed) {
        for (const card of win77.game.table) {
            win77.game.table.delete(card);
            card.ownerId = null;
            win77.game.jackpot.add(card);
        }
    } else {
        win77.discardLineup();
    }
    if (win77.game.invasion) {
        win77.discardLineup(win77.game.invasion.table);
        parent.querySelector("#table-invader")?.replaceChildren();
    }
    parent.querySelectorAll(".js-monster-table").forEach(node => node.remove());
    for (const monster of win77.game.monsters) {
        win77.game.monsterSound.push(...monster.hand);
        monster.hand.clear();
    }
    win77.game.monsters = [];
    if (failed) {
        win77.game.alliance = false;
        delete win77.game.event.respawnPlayerId;
        win77.budgetAccepted = false;
        document.querySelector("#savior-score")?.remove();
        document.body.classList.remove("ready-to-start");
        return;
    }
    for (const player of [win77.game.player, ...win77.lobby]) {
        player.stakes.forEach(card => win77.moveSoundToPlayer(card.id, player.stakes, player, "hand") ||
            win77.moveSoundToPlayer(card.id, player.stakes, player, "deck"));
        win77.checkDeckAfterAction(player);
    }
}

export { setExecutive, updExecutive, clearTable };

