import { discardMatchCrew, DJ_FINISH_SOULS } from "../cards/matchDJs.js";
import { win77 } from "../dne-cli.js";
import { checkDeckExhaustion } from "../cards/playerDeck.js";
import { ownedSouls, returnSoulStakes } from "../cards/soulStakes.js";
import { drawCheck } from "./check.theday.js";
import { closePopup } from "../popup/dom.popup.jquery.js";
import { clearTable } from "../hud/table.hud.js";
import { updTable } from "../cards/dom.cards.js";
import { contestSides } from "../router/contest.js";

const countVictoryPoints = (player, game) => {
    const reward = game.event.rave?.reward;
    const owned = new Set();
    for (const zone of [player.hand, player.deck, player.discard, player.sound, player.stakes,
        ...(player.soundUnderDJs?.values() ?? [])]) {
        for (const card of zone ?? []) {
            if (card.type === "sound" && (card.ownerId == null || card.ownerId === player.id)) owned.add(card.id);
        }
    }
    for (const zone of [game.table, ...contestSides(game).values(), ...(game.invasion?.withdrawn?.values() ?? []), game.jackpot, game.event.trends,
        reward?.openCards, reward?.closedCards, reward?.monsterCards, player.buyOffer]) {
        for (const card of zone ?? []) {
            if (card.type === "sound" && card.ownerId === player.id) owned.add(card.id);
        }
    }
    return owned.size + 3 * ownedSouls(player);
};

const finishMatchIfReady = () => {
    const {game, router} = win77;
    if (!router.botMatch || game.over) return false;
    const players = router.playersQueue.map(id => win77.findPlayerObj(id));
    const remaining = players.filter(player => !player.finished);
    const reachedSoulGoal = players.some(player => ownedSouls(player) >= DJ_FINISH_SOULS);
    if (remaining.length > 1 && !reachedSoulGoal) return false;
    const standings = players.map(player => ({
        id: player.id,
        points: player.finished?.points ?? countVictoryPoints(player, game)
    })).sort((a, b) => b.points - a.points);
    const winners = remaining.length === 1 && !reachedSoulGoal
        ? [remaining[0].id]
        : standings.filter(player => player.points === standings[0].points).map(player => player.id);
    game.over = true;
    game.final = {standings, winners, winnerId: winners[0]};
    router.stopTiming?.();
    router.nextBtn?.classList.remove("--visible");
    win77.refreshBotControls();
    closePopup();
    drawCheck(standings.map(({id, points}) => [id, points]), "body", {final: true});
    return true;
};

const recordFinish = player => {
    player.finished = {id: player.id, points: countVictoryPoints(player, win77.game)};
    return returnSoulStakes([player]);
};

const finishOnCompulsoryStake = player => {
    player.deckExhausted = true;
    recordFinish(player);
    discardMatchCrew(player);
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
    const refundedSouls = recordFinish(player);
    const {points} = player.finished;
    if (router.botMatch) {
        for (const card of player.stakes) win77.moveSoundToPlayer(card.id, player.stakes, player, "discard");
        discardMatchCrew(player);
        win77.updSoulStakeHUD();
        win77.updateMatchRoster();
        if (!finishMatchIfReady()) router.advanceToPreparation();
        return true;
    }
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
    if (game.over) drawCheck({[player.id]: points}, "body", {final: true});
    else router.advanceToPreparation();
    return true;
};

export { countVictoryPoints, finishIfOutOfSound, finishMatchIfReady, finishOnCompulsoryStake };
