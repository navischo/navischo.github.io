import { win77 } from "../dne-cli.js";
import { checkDeckExhaustion } from "../cards/playerDeck.js";
import { ownedSouls, returnSoulStakes } from "../cards/soulStakes.js";
import { drawCheck } from "./check.theday.js";
import { closePopup } from "../popup/dom.popup.jquery.js";
import { clearTable } from "../hud/table.hud.js";
import { updTable } from "../cards/dom.cards.js";

const countVictoryPoints = (player, game) => {
    const reward = game.event.rave?.reward;
    const owned = new Set();
    for (const zone of [player.hand, player.deck, player.discard, player.sound, player.stakes,
        ...(player.soundUnderDJs?.values() ?? [])]) {
        for (const card of zone ?? []) {
            if (card.type === "sound" && (card.ownerId == null || card.ownerId === player.id)) owned.add(card.id);
        }
    }
    for (const zone of [game.table, game.invasion?.table, game.jackpot, game.event.trends,
        reward?.openCards, reward?.closedCards, reward?.monsterCards, player.buyOffer]) {
        for (const card of zone ?? []) {
            if (card.type === "sound" && card.ownerId === player.id) owned.add(card.id);
        }
    }
    return owned.size + 3 * ownedSouls(player);
};

const finishIfOutOfSound = (player, afterPlay = false, availableCards) => {
    const { game, router } = win77;
    const rave = game.event.rave;
    if (game.over || player.finished || player.buyOffer || game.alliance || game.invasion ||
        (rave && rave.status !== "complete")) return false;
    if (afterPlay && game.totalScore > game.versusScore) return false;
    player.deckExhausted = checkDeckExhaustion(player, {availableCards});
    win77.updDeckHUD();
    if (!player.deckExhausted) return false;

    if (afterPlay) clearTable({failed: true});
    const points = countVictoryPoints(player, game);
    const refundedSouls = returnSoulStakes([player]);
    player.finished = {id: player.id, points};
    const remaining = router.matchmaking
        ? [game.player, ...win77.lobby].filter(candidate => !candidate.finished)
        : [];
    game.over = remaining.length <= 1;
    if (game.over) {
        returnSoulStakes(remaining);
        const winner = remaining[0] ?? player;
        game.final = {result: player.finished, winnerId: winner.id};
    }
    win77.updSoulStakeHUD();
    if (!afterPlay && refundedSouls) updTable();
    router.stopTiming?.();
    if (game.over) router.nextBtn?.classList.remove("--visible");
    closePopup();
    drawCheck({[player.id]: points}, "body", {
        final: true,
        onClose: () => {
            if (!game.over) router.advanceToPreparation();
        }
    });
    return true;
};

export { countVictoryPoints, finishIfOutOfSound };
