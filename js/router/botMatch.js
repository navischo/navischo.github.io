import { helpCaptain, helpPartner, teamScore, tryBotHelp } from "./helpDeal.js";
import { win77 } from "../dne-cli.js";
import { isZeroSound, playSound, updTable, zeroTargets } from "../cards/dom.cards.js";
import { LINEUP_LIMIT, stakeDue } from "../cards/lineupSlots.js";
import { drawableCount } from "../cards/playerDeck.js";
import { hasStake, ownedSouls, soulStakeSlots } from "../cards/soulStakes.js";
import { abandonLineup } from "../hud/dialog.hud.js";
import { matchPlayerLineup, zeroEffect } from "../utils/matchGenreBonus.js";
import { getSoundDuration } from "../utils/setSoundStat.js";
import { setupTheday } from "../theday/setup.theday.js";
import { beginInvasion, pass, react } from "./callFriend.js";
import { finishIfOutOfSound, finishMatchIfReady } from "../theday/finishParticipation.js";
import { closePopup } from "../popup/dom.popup.jquery.js";
import { prepareBotDJ, expectationFor, useBotDJTalent } from "../cards/matchDJs.js";
import { cancelMatchStep, scheduleMatchStep, scheduleRaveReaction } from "./matchTempo.js";
import { contestSides } from "./contest.js";

const botDelay = () => 650 + Math.round(((Math.random() + Math.random()) / 2) * 3000);
const duration = cards => [...cards].reduce((total, card) => total + getSoundDuration(card), 0);
const profiles = {
    N: {cardCost: 7, slotCost: 2, strength: .07},
    E: {cardCost: 6, slotCost: 1.5, strength: .22},
    S: {cardCost: 6, slotCost: 2, strength: .12}
};

const planLineup = (player, table, threshold, tieDuration = Infinity) => {
    const played = [...table].filter(card => !win77.game.event.defeatedLineup?.has(card) &&
        (!zeroEffect(card) || zeroEffect(card).boost));
    const candidates = [...player.hand, ...player.sound].filter(card => !isZeroSound(card)).slice(0, 8);
    const coverage = player.stakes.size + soulStakeSlots(player);
    const drawable = drawableCount(player);
    const available = coverage + drawable + (player.balance.skillPoints > 0 ? 3 : 0);
    const partner = helpPartner(player.id);
    const base = (player.lineupExtra ?? 0) + (partner?.lineupExtra ?? 0);
    const profile = profiles[player.bot] ?? profiles.N;
    let best;
    const cheapest = new Map();
    const inspect = (selected, remaining, slots) => {
        const key = selected.map(card => candidates.indexOf(card)).sort((a, b) => a - b).join(",");
        if (cheapest.has(key) && cheapest.get(key) <= slots) return;
        cheapest.set(key, slots);
        const cards = [...played, ...selected];
        const strength = base + matchPlayerLineup(cards, player).totalStrength;
        if (cards.length && (strength > threshold || (strength === threshold && duration(cards) > tieDuration))) {
            const cost = selected.length * profile.cardCost + Math.max(0, slots - coverage) * profile.slotCost;
            const value = (strength - threshold) * profile.strength - cost;
            if (!best || value > best.value || value === best.value && duration(cards) > best.duration) {
                best = {actions: selected.map(card => ({card})), value, duration: duration(cards)};
            }
        }
        if (cards.length >= LINEUP_LIMIT) return;
        for (const card of remaining) {
            const nextSlots = Math.max(slots, coverage + stakeDue(cards, player, card, player.id, partner));
            if (nextSlots <= available) inspect([...selected, card], remaining.filter(other => other !== card), nextSlots);
        }
    };
    inspect([], candidates, coverage);
    if (!best && played.length === LINEUP_LIMIT) {
        const current = base + matchPlayerLineup(played, player).totalStrength;
        const inspectSwap = (lineup, hand, replaceable, actions, previous, peakStake) => {
            for (const replaced of replaceable) {
                const kept = lineup.filter(card => card !== replaced);
                for (const card of hand) {
                    const due = Math.max(peakStake, stakeDue(kept, player, card, player.id, partner));
                    if (coverage + due > available) continue;
                    const cards = [...kept, card];
                    const strength = base + matchPlayerLineup(cards, player).totalStrength;
                    const length = duration(cards);
                    if (strength < previous || (strength === previous && length <= duration(lineup))) continue;
                    const swaps = [...actions, {card, replaced}];
                    if (strength > threshold || (strength === threshold && length > tieDuration)) {
                        const value = (strength - threshold) * profile.strength - swaps.length * profile.cardCost - due * profile.slotCost;
                        if (!best || value > best.value) best = {actions: swaps, value};
                    } else if (!actions.length) {
                        inspectSwap(cards, hand.filter(sound => sound !== card), replaceable.filter(sound => sound !== replaced), swaps, strength, due);
                    }
                }
            }
        };
        inspectSwap(played, candidates, played, [], current, 0);
    }
    return best?.actions;
};

const beats = (score, table, opponent, otherTable, floor) => score > floor &&
    (score > opponent || (score === opponent && duration(table) > duration(otherTable)));

const applyCard = (player, table, {card, replaced}) => {
    const active = [...table].filter(card => !win77.game.event.defeatedLineup?.has(card) &&
        card !== replaced && (!zeroEffect(card) || zeroEffect(card).boost));
    const slots = stakeDue(active, player, card, player.id, helpPartner(player.id));
    if (slots > drawableCount(player) || (slots >= 2 && player.deck.length < 6 && ownedSouls(player) < 8)) {
        win77.stakeSoul();
        win77.updSoulStakeHUD();
        updTable();
    }
    return playSound(card, player.hand.has(card) ? player.hand : player.sound, undefined, replaced);
};

const tryDimensional = (player, otherTable) => {
    const source = [player.hand, player.sound].find(cards => [...cards].some(isZeroSound));
    if (!source) return false;
    const targets = zeroTargets(player);
    const opponent = [...contestSides(win77.game)].find(([, cards]) => cards === otherTable)?.[0];
    const strength = opponent ? matchPlayerLineup(otherTable, win77.findPlayerObj(opponent)).cards : new Map();
    const target = targets.find(card => !card.entry && card.ownerId === player.id) ??
        targets.filter(card => strength.get(card.id)?.effectiveBonus > 0)
            .sort((a, b) => strength.get(b.id).effectiveBonus - strength.get(a.id).effectiveBonus)[0] ??
        targets.find(visit => visit.entry && visit.player === player && visit.entry.level > 0);
    return target ? playSound([...source].find(isZeroSound), source, undefined, target) : false;
};

const cancelRaveReactions = () => {
    const {router} = win77;
    if (!router.raveCountdown) return;
    delete router.raveCountdown;
    cancelMatchStep();
};

const waitForRaveReactions = proceed => {
    const {game, router} = win77;
    if (router.raveCountdown) return true;
    const token = {player: game.player, turn: game.turn};
    router.raveCountdown = token;
    router.botAction = null;
    scheduleRaveReaction(() => {
        if (router.raveCountdown !== token) return;
        delete router.raveCountdown;
        if (!game.over && game.player === token.player && game.turn === token.turn && !game.invasion) proceed();
    }, token.player.bot);
    return true;
};

const startBotRave = () => waitForRaveReactions(() => {
    if (tryBotInvasion()) return;
    win77.budgetAccepted = true;
    document.querySelector("#invade")?.remove();
    if (setupTheday(0)) win77.router.nextStep();
    else abandonLineup();
});

const botAction = () => {
    const {game, router} = win77;
    if (!router.botMatch || game.over || game.player.finished || router.raveCountdown || router.rewardAdvancePending) return;
    const player = game.player;
    const invasion = game.invasion;
    const phase = router.currentPipe?.stepId;
    const turn = game.turn;
    if (!player.bot || helpCaptain(player.id) || !["easy-prepare", "easy-lineup", "easy-admin"].includes(phase) ||
        (game.event.rave && game.event.rave.status !== "complete")) return;
    const pending = router.botAction;
    if (pending?.player === player && pending.phase === phase && pending.turn === turn && pending.invasion === invasion) return;
    const token = {player, phase, turn, invasion};
    router.botAction = token;
    scheduleMatchStep(() => {
        if (router.botAction !== token) return;
        router.botAction = null;
        if (game.over || game.player !== player ||
            game.turn !== turn || game.invasion !== invasion || router.currentPipe?.stepId !== phase) return;
        if (document.querySelector(".dj-modal[open], .mfp-content .help-offer")) {
            botAction();
            return;
        }
        if (phase === "easy-admin") {
            router.nextStep();
            return;
        }
        if (phase === "easy-prepare") {
            prepareBotDJ(player);
            win77.pokeButton.dia.renderMatchHand();
            router.nextStep();
            return;
        }
        if (useBotDJTalent(player)) {
            botAction();
            return;
        }
        if (invasion) {
            const sides = contestSides(game);
            const table = sides.get(player.id);
            const [opponent, otherTable] = [...sides].filter(([id]) => id !== player.id)
                .map(([id, cards]) => [teamScore(win77.findPlayerObj(id)), cards])
                .sort((a, b) => b[0] - a[0] || duration(b[1]) - duration(a[1]))[0];
            if (beats(teamScore(player), table, opponent, otherTable, game.versusScore)) {
                react();
                return;
            }
            const plan = planLineup(player, table, Math.max(game.versusScore, opponent),
                opponent >= game.versusScore && opponent > 0 ? duration(otherTable) : Infinity);
            if (tryDimensional(player, otherTable) || (plan?.length && applyCard(player, table, plan[0]))) botAction();
            else if (!tryBotHelp(player)) pass();
            return;
        }
        if (game.event.defeatedLineup && game.totalScore > game.versusScore) {
            startBotRave();
            return;
        }
        const plan = planLineup(player, game.table, game.versusScore);
        if (plan?.length && applyCard(player, game.table, plan[0])) {
            botAction();
        } else if (game.totalScore > game.versusScore) {
            startBotRave();
        } else {
            if (tryDimensional(player)) {
                botAction();
                return;
            }
            if (tryBotHelp(player)) return;
            const playable = [...player.hand, ...player.sound].filter(card => !isZeroSound(card) &&
                stakeDue(game.table, player, card, player.id, helpPartner(player.id)) <= drawableCount(player) + (player.balance.skillPoints ? 3 : 0));
            if (!game.table.size && playable.length) {
                if (applyCard(player, game.table, {card: playable[0]})) botAction();
                else abandonLineup();
            } else if (!finishIfOutOfSound(player, true, playable.length ? undefined : 0)) {
                abandonLineup();
            }
        }
    }, botDelay());
};

win77.resumeBotTurn = botAction;

const canHumanInvade = () => {
    const {game, router} = win77;
    const human = win77.findPlayerObj(router.botMatch?.humanId);
    return !!(human && (hasStake(human) || drawableCount(human) || human.balance.skillPoints) &&
        !helpCaptain(human.id) && !human.finished && game.player.bot && !contestSides(game).has(human.id) &&
        !game.invasion?.withdrawn?.has(human.id) && router.humanInvadedTurn !== game.turn &&
        router.currentPipe?.stepId === "easy-lineup" && (game.table.size || game.invasion) &&
        (!game.event.rave || game.event.rave.status === "complete"));
};

const humanInvade = () => {
    if (!canHumanInvade()) return;
    const {router} = win77;
    const human = win77.findPlayerObj(router.botMatch.humanId);
    if (!hasStake(human) && !win77.postPreRaveStake(human)) return;
    if (beginInvasion(human.id)) router.humanInvadedTurn = win77.game.turn;
};

const tryBotInvasion = () => {
    const {game, router} = win77;
    if (!router.botMatch || game.invasion || !game.table.size ||
        game.event.rave?.status === "active" || router.botMatch.invadedTurn === game.turn) return false;
    const host = game.player;
    const urgency = ownedSouls(host) >= 8;
    const bank = game.jackpot.size + [...win77.lobby, host].reduce((sum, player) => sum + player.stakes.size, 0);
    const ownerIndex = router.playersQueue.indexOf(host.id);
    const queue = [...router.playersQueue.slice(ownerIndex + 1), ...router.playersQueue.slice(0, ownerIndex)];
    // The tabletop simulation weighed the host's lead, the bank and the cost of contesting it.
    const candidates = queue.map(id => win77.findPlayerObj(id)).filter(player => {
        if (!player.bot || player.finished || helpCaptain(player.id) || !hasStake(player)) return false;
        const floor = expectationFor(player);
        const threshold = Math.max(floor, game.totalScore);
        const plan = planLineup(player, new Set(), threshold, game.totalScore > floor ? duration(game.table) : Infinity);
        if (!plan?.length) return false;
        if (urgency) return true;
        const lead = ownedSouls(host) - ownedSouls(player);
        const pressure = -1.75 + .3 * Math.max(0, lead) + .15 * Math.min(bank, 8) - .6 * (plan.length - 2);
        return Math.random() < 1 / (1 + Math.exp(-pressure));
    });
    if (!candidates.length) return false;
    router.botMatch.invadedTurn = game.turn;
    closePopup();
    return candidates.map(candidate => beginInvasion(candidate.id)).some(Boolean);
};

const afterInvasion = () => {
    const {game, router} = win77;
    if (!router.botMatch) return;
    router.botMatch.invadedTurn = game.turn;
    if (game.totalScore <= game.versusScore) {
        abandonLineup();
        return;
    }
    botAction();
};

const afterMatchReward = () => {
    if (finishMatchIfReady()) return;
    const {router} = win77;
    router.rewardAdvancePending = true;
    win77.refreshBotControls();
    scheduleMatchStep(() => {
        delete router.rewardAdvancePending;
        router.advanceToPreparation();
    }, 0);
};

export { botAction, canHumanInvade, humanInvade, tryBotInvasion, afterInvasion, afterMatchReward,
    waitForRaveReactions, cancelRaveReactions };
