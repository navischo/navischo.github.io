import { helpDeal } from "../router/helpDeal.js";
import { HAND_LIMIT, moveSound } from "../cards/playerDeck.js";
import { win77 } from "../dne-cli.js";

const collectSoundReward = (winningLineupSize = win77.game.table.size) => {
    const { player, table, jackpot, event } = win77.game;
    const openCards = new Set();
    const closedCards = new Set();
    const sources = new Map();
    const collect = (source, destination, label) => {
        for (const card of source ?? []) {
            if (event.zeroEffects?.has(card) && !event.zeroEffects.get(card).boost) {
                source.delete(card);
                continue;
            }
            if (label) sources.set(card, label);
            source.delete(card);
            card.ownerId = player.id;
            destination.add(card);
        }
    };
    collect(table, openCards, "Lineup");
    collect(event.playedZeros, openCards, "DIMENSIONAL");
    delete event.zeroEffects;
    if (!win77.router.botMatch) collect(event.trends, openCards, "Trend");
    collect(jackpot, openCards, "Jackpot");
    for (const participant of [player, ...win77.lobby]) {
        collect(participant.stakes, closedCards);
    }
    const deal = helpDeal(player.id);
    delete event.helpDeals;
    const respawnPlayerId = event.respawnPlayerId;
    delete event.respawnPlayerId;
    delete event.defeatedLineup;
    return { owner: player, winningLineupSize, openCards, closedCards, sources, deal, respawnPlayerId, exchanged: 0 };
};

const bangerChoices = reward => reward.winningLineupSize !== 1 && reward.owner.hand.size < HAND_LIMIT
    ? [...reward.openCards].filter(card => !card.wasBanger)
    : [];

const settleOpenSound = (reward, selected, deferDiscard = false) => {
    const { openCards, owner } = reward;
    if (selected && bangerChoices(reward).includes(selected) &&
        moveSound(selected, openCards, owner, "hand")) {
        selected.wasBanger = true;
    }
    if (deferDiscard) return;
    for (const card of openCards) {
        moveSound(card, openCards, owner, "discard");
    }
};

const settleFinalSoundReward = reward => {
    const helper = reward.deal && win77.findPlayerObj(reward.deal.helper);
    if (helper) {
        for (const [source, count] of [[reward.openCards, reward.deal.open], [reward.closedCards, reward.deal.closed]]) {
            for (const card of [...source].slice(0, count)) moveSound(card, source, helper, "discard");
        }
    }
    for (const source of [reward.openCards, reward.closedCards, reward.monsterCards]) {
        for (const card of source ?? []) moveSound(card, source, reward.owner, "discard");
    }
};

export { collectSoundReward, bangerChoices, settleOpenSound, settleFinalSoundReward };
