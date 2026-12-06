import { HAND_LIMIT } from "../cards/playerDeck.js";
import { win77 } from "../dne-cli.js";

const collectSoundReward = () => {
    const { player, table, jackpot, event } = win77.game;
    const openCards = new Set();
    const closedCards = new Set();
    const collect = (source, destination) => {
        for (const card of source ?? []) {
            source.delete(card);
            card.ownerId = player.id;
            destination.add(card);
        }
    };
    collect(table, openCards);
    collect(event.trends, openCards);
    collect(jackpot, openCards);
    for (const participant of [player, ...win77.lobby]) {
        collect(participant.stakes, closedCards);
    }
    const respawnPlayerId = event.respawnPlayerId;
    delete event.respawnPlayerId;
    return { owner: player, openCards, closedCards, respawnPlayerId, exchanged: 0 };
};

const bangerChoices = reward => reward.owner.hand.size < HAND_LIMIT
    ? [...reward.openCards].filter(card => !card.wasBanger)
    : [];

const settleOpenSound = (reward, selected) => {
    const { openCards, owner } = reward;
    if (selected && bangerChoices(reward).includes(selected) &&
        win77.moveSoundToPlayer(selected.id, openCards, owner, "hand")) {
        selected.wasBanger = true;
    }
    for (const card of openCards) {
        win77.moveSoundToPlayer(card.id, openCards, owner, "discard");
    }
};

export { collectSoundReward, bangerChoices, settleOpenSound };
