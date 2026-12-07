import { win77 } from "../dne-cli.js";
import { returnSoulStakes } from "../cards/soulStakes.js";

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
            if (!isAlliance) table.dataset.owner = isInvasion.host;
            const invaderTable = document.querySelector("#table-invader");
            invaderTable.dataset.owner = `${win77.game.invasion.invader}`;
        }
    }
}

const clearTable = ({failed = false, tied = false} = {}) => {
    const parent = document.querySelector(".table");
    const table = parent.querySelector("#table");
    table.innerHTML = ``;
    if (failed) {
        const { game } = win77;
        const sources = [game.table, game.event.playedZeros];
        if (tied) {
            const players = [game.player, ...win77.lobby];
            if (!win77.router.botMatch) sources.push(game.event.trends);
            sources.push(...players.map(player => player.stakes));
            returnSoulStakes(players);
        }
        for (const source of sources) {
            for (const card of source ?? []) {
                source.delete(card);
                if (game.event.zeroEffects?.has(card) && !game.event.zeroEffects.get(card).boost) continue;
                card.ownerId = null;
                game.jackpot.add(card);
            }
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
        delete win77.game.event.helpDeals;
        delete win77.game.event.zeroEffects;
        win77.game.alliance = false;
        delete win77.game.event.respawnPlayerId;
        delete win77.game.event.defeatedLineup;
        win77.budgetAccepted = false;
        document.querySelector("#savior-score")?.remove();
        document.body.classList.remove("ready-to-start");
        return;
    }
    for (const player of [win77.game.player, ...win77.lobby]) {
        win77.checkDeckAfterAction(player);
    }
}

export { setExecutive, updExecutive, clearTable };

