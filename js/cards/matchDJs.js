import { win77 } from "../dne-cli.js";
import { awardSouls } from "./soulStakes.js";
import { calculateLineup } from "../utils/matchGenreBonus.js";
import { DJS } from "./dataDJs.js";
import { drawToHand, drawableCount, moveSound, takeTop } from "./playerDeck.js";

const TYPES = ["problem", "summon", "buff", "escape", "counter"];
const CREW_LIMIT = 3;
const DJ_FINISH_SOULS = 10;
const roll = sides => 1 + Math.floor(Math.random() * sides);

const drawDJ = state => {
    const sectors = TYPES.map(type => state.stacks[type]).concat([state.used]);
    if (!sectors.some(stack => stack.length)) return;
    let index = roll(6) - 1;
    while (!sectors[index].length) index = roll(6) - 1;
    return {card: sectors[index].pop(), sector: (TYPES[index] ?? "used")};
};
const takeDJ = state => drawDJ(state)?.card;

const expectationFor = player => {
    const state = win77.game.matchDJs;
    if (!state || state.base == null) return win77.game.versusScore;
    const guests = state.invited.filter(visit => visit.player === player);
    const strongest = Math.max(0, ...guests.map(({entry}) => entry.level));
    const relative = guests.filter(({entry}) => entry.level <= 20 && entry.card.level !== "5d20")
        .reduce((sum, {entry}) => sum + (entry.card.name === "PROXY" && !entry.noCopy ? strongest : entry.level), 0);
    const absolute = guests.filter(({entry}) => entry.level > 20 || entry.card.level === "5d20")
        .map(({entry}) => entry.level);
    if (guests.length === 1 && guests[0].entry.card.name === "STONER") absolute.push(30);
    return Math.max(0, state.base + (state.adjustments?.get(player) ?? 0) + relative, ...absolute);
};

const refreshExpectations = () => {
    win77.pokeButton.dia.updScore();
    win77.updateMatchRoster?.();
    win77.renderMatchTable?.();
};

const initMatchDJs = players => {
    const level = card => card.level === "5d20" ? Infinity : card.level;
    const stacks = Object.fromEntries(TYPES.map(type =>
        [type, DJS.filter(card => card.type === type).sort((a, b) => level(b) - level(a))]));
    const state = {stacks, used: [], invited: [], turn: null, summons: 0};
    win77.game.matchDJs = state;
    for (const player of players) {
        player.djs = Array.from({length: CREW_LIMIT}, () => ({card: takeDJ(state), friend: true}));
    }
};

const lowSoundFirst = (a, b) => (Number(a.bonus) || 0) - (Number(b.bonus) || 0);

const discardHand = (player, count, compare = lowSoundFirst) => {
    const cards = [...player.hand].sort(compare).slice(0, count);
    for (const card of cards) win77.moveSoundToPlayer(card.id, player.hand, player, "discard");
    return cards.length;
};

const loseSouls = (player, count) => {
    player.balance.skillPoints = Math.max(0, player.balance.skillPoints - count);
};

const applyMishap = (player, card) => {
    const otherPlayers = [win77.game.player, ...win77.lobby].filter(other => other !== player && !other.finished);
    switch (card.name) {
        case "NOBODY":
            for (const other of otherPlayers) loseSouls(other, 1);
            break;
        case "FLOATING NOSE":
            loseSouls(player, 3);
            break;
        case "ZIZZY": {
            const queue = win77.router.playersQueue;
            const start = queue.indexOf(player.id);
            const clockwise = [...queue.slice(start + 1), ...queue.slice(0, start)];
            for (const id of clockwise) {
                const rival = win77.findPlayerObj(id);
                if (!rival || rival.finished) continue;
                if (player.balance.skillPoints) {
                    loseSouls(player, 1);
                    awardSouls(rival, 1);
                } else {
                    const [sound] = takeTop(player, 1);
                    if (sound) {
                        const transfer = new Set([sound]);
                        win77.moveSoundToPlayer(sound.id, transfer, rival, "hand") ||
                            win77.moveSoundToPlayer(sound.id, transfer, rival, "discard");
                    }
                }
            }
            break;
        }
        case "SELLARDS":
            for (const entry of [...player.djs].filter(entry => entry.friend)) {
                releaseFriend(player, entry, true);
                loseSouls(player, 1);
            }
            break;
        case "MECHANIC":
            for (const other of otherPlayers) loseSouls(other, 1);
            loseSouls(player, otherPlayers.length);
            break;
        case "TAYA":
            if (discardHand(player, player.hand.size) > 1) awardSouls(player, 1);
            break;
        case "STONER":
            player.nextDJExpectation = (player.nextDJExpectation ?? 0) - 3;
            break;
        case "MOLOTOV":
            player.extraDJRolls = (player.extraDJRolls ?? 0) + 1;
            break;
        case "ROMAN":
            loseSouls(player, 1);
            discardHand(player, 1);
            break;
        case "GROOFY":
            loseSouls(player, 1);
            break;
        case "CHANG":
            discardHand(player, 1, (a, b) => lowSoundFirst(b, a));
            break;
        case "PROXY":
            if (player.hand.size >= 3) discardHand(player, 3);
            else loseSouls(player, 3);
            break;
        case "GOODZILLA":
            drawToHand(player, 2);
            for (const rival of [win77.game.player, ...win77.lobby]) {
                if (rival !== player && !rival.finished) drawToHand(rival, 1);
            }
            break;
    }
};

const resetDJTurn = player => {
    const {game} = win77;
    const state = game.matchDJs;
    if (!state || state.turn === game.turn) return;
    for (const {entry, player} of state.invited) {
        if (!entry.friend) {
            applyMishap(player, entry.card);
            removeEntry(player, entry);
            state.used.push(entry.card);
        }
    }
    const arriving = player.pendingDJs?.splice(0) ?? [];
    state.invited = [];
    state.turn = game.turn;
    state.summons = 0;
    let adjustment = player.nextDJExpectation ?? 0;
    for (let i = 0; i < (player.extraDJRolls ?? 0); i++) adjustment += roll(20);
    state.adjustments = new Map([[player, adjustment]]);
    player.nextDJExpectation = 0;
    player.extraDJRolls = 0;
    state.expectationRoll = roll(20);
    state.rerolledExpectations = new Map();
    state.base = state.expectationRoll;
    for (const visit of arriving) admitGuest(visit);
};

const expireTrends = () => {
    const {game} = win77;
    if (!game.matchDJs || game.matchDJs.trendRound === game.round) return;
    for (const card of game.event.trends) {
        const owner = win77.findPlayerObj(card.ownerId);
        if (owner) moveSound(card, game.event.trends, owner, "discard");
    }
};

const revealTrend = player => {
    const {game, router} = win77;
    const state = game.matchDJs;
    if (!state) return;
    const {trends} = game.event;
    if (state.trendRound !== game.round) {
        const queue = router.playersQueue;
        const previous = queue.indexOf(state.trendSetterId);
        const next = [...queue.slice(previous + 1), ...queue.slice(0, previous + 1)]
            .map(id => win77.findPlayerObj(id)).find(candidate => candidate && !candidate.finished);
        const setter = previous < 0 ? player : next;
        state.trendRound = game.round;
        state.trendSetterId = setter?.id;
        const [trend] = setter ? takeTop(setter, 1) : [];
        if (trend) {
            trend.ownerId = setter.id;
            trends.add(trend);
        }
    }
    state.base = state.expectationRoll + calculateLineup(trends).totalStrength;
    refreshExpectations();
};

const discardMatchCrew = player => {
    const state = win77.game.matchDJs;
    for (const {card} of player.djs) state.used.push(card);
    for (const {entry} of player.pendingDJs?.splice(0) ?? []) state.used.push(entry.card);
    for (const visit of state.invited.filter(visit => visit.player === player)) state.used.push(visit.entry.card);
    player.djs = [];
    state.invited = state.invited.filter(entry => entry.player !== player);
};

const canPrepare = player => {
    const {game, router} = win77;
    return !game.over && !player.finished && player === game.player && !game.invasion &&
        router.currentPipe?.stepId === "easy-prepare";
};

const removeEntry = (player, entry) => {
    const index = player.djs.indexOf(entry);
    if (index < 0) return;
    player.djs.splice(index, 1);
};

const releaseFriend = (player, entry, afterSound = false) => {
    if ((!canPrepare(player) && !afterSound) || !player.djs.includes(entry)) return false;
    const stored = player.soundUnderDJs.get(entry.card);
    for (const sound of stored ?? []) win77.moveSoundToPlayer(sound.id, stored, player, "discard");
    player.soundUnderDJs.delete(entry.card);
    removeEntry(player, entry);
    win77.game.matchDJs.used.push(entry.card);
    return true;
};

const storeDJSound = (player, entry, sound) => {
    if (!canPrepare(player) || !entry.friend || !player.djs.includes(entry) || !player.hand.has(sound) ||
        player.soundUnderDJs.get(entry.card)?.size) return false;
    player.hand.delete(sound);
    player.soundUnderDJs.set(entry.card, new Set([sound]));
    return true;
};

const canUseJimmy = (player, entry) => entry.card.name === "JIMMY" && entry.friend &&
    entry.usedOnTurn !== win77.game.turn && canPrepare(player) && drawableCount(player) > 0;

const useJimmy = (player, entry, payment) => {
    if (!canUseJimmy(player, entry) || !payment.length || payment.some(card => !player.hand.has(card))) return false;
    for (const sound of payment) win77.moveSoundToPlayer(sound.id, player.hand, player, "discard");
    drawToHand(player, payment.length);
    entry.usedOnTurn = win77.game.turn;
    win77.updDeckHUD();
    return true;
};

const canVisit = (player, target) => {
    const {game, router} = win77;
    const ongoing = !game.event.rave || game.event.rave.status === "complete";
    return player && target && !game.over && ongoing && !player.finished && !target.finished &&
        ["easy-prepare", "easy-lineup"].includes(router.currentPipe?.stepId);
};

const summonCost = (player, target) => (player === target ? 1 : 2) + win77.game.matchDJs.summons;

const makeGuest = card => ({card, friend: false, level: card.level === "5d20"
    ? Array.from({length: 5}, () => roll(20)).reduce((sum, value) => sum + value, 0)
    : card.level});

const summonDJ = (player, payment, target = player) => {
    const {game, router} = win77;
    const state = game.matchDJs;
    const cost = summonCost(player, target);
    const host = win77.findPlayerObj(game.invasion?.host ?? router.currentPlayerInQueue);
    const allowed = player === target ? canPrepare(player) && !game.table.size : target === host;
    if (!allowed || !canVisit(player, target) || cost > 5 || payment.length !== cost ||
        new Set(payment).size !== cost || payment.some(card => !player.hand.has(card))) return false;
    const drawn = drawDJ(state);
    if (!drawn) return false;
    for (const sound of payment) win77.moveSoundToPlayer(sound.id, player.hand, player, "discard");
    admitGuest({entry: makeGuest(drawn.card), player: target});
    state.summons++;
    refreshExpectations();
    return drawn;
};

const inviteAcquaintance = (player, entry, target) => {
    const {game, router} = win77;
    if (!canVisit(player, target) || entry.friend || !player.djs.includes(entry)) return false;
    const stored = player.soundUnderDJs.get(entry.card);
    for (const sound of stored ?? []) win77.moveSoundToPlayer(sound.id, stored, player, "discard");
    player.soundUnderDJs.delete(entry.card);
    removeEntry(player, entry);
    const hostId = game.invasion?.host ?? router.currentPlayerInQueue;
    const visit = {entry: makeGuest(entry.card), player: target};
    if (target.id === hostId || target.id === game.invasion?.invader) admitGuest(visit);
    else (target.pendingDJs ??= []).push(visit);
    refreshExpectations();
    return true;
};

const consumeTalent = (player, entry) => {
    if (player.soundUnderDJs.get(entry.card)?.size) entry.friend = false;
    else releaseFriend(player, entry, true);
};

const prepareBotDJ = player => {
    if (player.hand.size < (player.balance.skillPoints >= 8 ? 3 : 4)) return;
    const {game} = win77;
    const jimmy = player.djs.find(entry => canUseJimmy(player, entry));
    const weakest = [...player.hand].sort(lowSoundFirst)[0];
    if (jimmy && Number(weakest.bonus) <= 3) useJimmy(player, jimmy, [weakest]);
    const payment = [...player.hand].sort(lowSoundFirst);
    const remainingStrength = payment.slice(1).reduce((total, card) => total + (Number(card.bonus) || 0), 0);
    const available = Object.values(game.matchDJs.stacks)
        .concat([game.matchDJs.used]).filter(stack => stack.length)
        .map(stack => stack.at(-1));
    const estimatedThreshold = available.reduce((sum, card) => sum +
        (card.level === "5d20" ? 52 : card.level > 20 ? Math.max(game.versusScore, card.level) : game.versusScore + card.level), 0) /
        available.length;
    if (remainingStrength * 1.5 <= estimatedThreshold) return;
    summonDJ(player, payment.slice(0, 1));
};

const djSoundReward = card => ({PROXY: 5, GOODZILLA: 7, "MONSTER TRUCK": 8}[card.name] ??
    1 + Math.floor((card.level === "5d20" ? 60 : card.level) / 10));

const takeDJReward = (player, count) => {
    const {game} = win77;
    const available = Math.min(count, game.monsterSound.length, Math.max(0, 5 - player.hand.size));
    for (const card of game.monsterSound.splice(0, available)) {
        card.ownerId = player.id;
        player.hand.add(card);
    }
    return available > 0;
};

const admitGuest = visit => {
    const {game} = win77;
    game.matchDJs.invited.push(visit);
    if (visit.entry.card.name === "JOHANSON") {
        for (const participant of [game.player, ...win77.lobby]) {
            if (!participant.finished) takeDJReward(participant, 1);
        }
        win77.pokeButton.dia.renderMatchHand?.();
    }
};

const currentVisits = player => win77.game.matchDJs.invited.filter(visit => visit.player === player);

const exposedDJs = () => {
    const state = win77.game.matchDJs;
    return Object.entries({...state.stacks, used: state.used}).flatMap(([sector, cards]) =>
        cards.length ? [{sector, card: cards.at(-1)}] : []);
};

const knownStack = sector => sector === "used" ? win77.game.matchDJs.used : win77.game.matchDJs.stacks[sector];

const isExposed = ({sector, card}) => knownStack(sector)?.at(-1) === card;

const visitKnown = (choices, player) => {
    for (const choice of choices) {
        knownStack(choice.sector).pop();
        admitGuest({entry: makeGuest(choice.card), player});
    }
};

const raveParticipant = player => player?.id === win77.router.currentPlayerInQueue ||
    player?.id === win77.game.invasion?.invader;

const atRave = () => win77.router.currentPipe?.stepId === "easy-lineup";

const talentActions = {
    MOLOTOV: (player, entry, selection) => {
        if (!atRave() || !selection || !isExposed(selection.choice) || !raveParticipant(selection.target)) return false;
        const level = selection.choice.card.level === "5d20" ? Infinity : selection.choice.card.level;
        if (win77.game.matchDJs.invited.some(({entry: visitor}) => visitor.level >= level)) return false;
        visitKnown([selection.choice], selection.target);
        return true;
    },
    GROOFY: (player, entry, selection) => {
        if (!selection || !isExposed(selection.choice) || !raveParticipant(selection.target)) return false;
        if (selection.target !== player) {
            if (!player.hand.has(selection.sound)) return false;
            win77.moveSoundToPlayer(selection.sound.id, player.hand, player, "discard");
        }
        visitKnown([selection.choice], selection.target);
        return true;
    },
    BAM: (player, entry, selection) => {
        if (!atRave() || !selection || !player.balance.skillPoints || !raveParticipant(selection.target) ||
            !selection.choices.length || selection.choices.length > 3 ||
            new Set(selection.choices.map(choice => choice.sector)).size !== selection.choices.length ||
            !selection.choices.every(isExposed)) return false;
        loseSouls(player, 1);
        visitKnown(selection.choices, selection.target);
        return true;
    },
    DEDUS: (player, entry, visit) => {
        if (!atRave() || visit?.player !== player || !sendToUsed(visit)) return false;
        win77.game.matchDJs.used.pop();
        player.djs.push({card: visit.entry.card, friend: true});
        takeDJReward(player, djSoundReward(visit.entry.card));
        return true;
    },
    JIMMY: (player, entry, sounds) => useJimmy(player, entry, sounds),
    STONER: (player, entry, target) => {
        if (!target || target === player || target.finished || !player.balance.skillPoints) return false;
        loseSouls(player, 1);
        loseSouls(target, 1);
        return true;
    },
    TAYA: (player, entry, visit) => {
        if (!win77.game.matchDJs.invited.includes(visit)) return false;
        visit.entry.level = 1;
        visit.entry.noSouls = true;
        return true;
    },
    MIMIC: player => {
        const {game} = win77;
        const table = game.invasion?.invader === player.id ? game.invasion.table : game.table;
        const count = [...table].filter(card => card.ownerId === player.id && !game.event.defeatedLineup?.has(card)).length;
        return count > 0 && takeDJReward(player, count);
    },
    "LIZARD WIZARD": player => {
        const visits = currentVisits(player);
        if (!visits.length || win77.game.player !== player) return false;
        win77.pokeButton.dia.updScore(visits.reduce(sum => sum + roll(20), 0));
        return true;
    }
};

const persistentTalents = new Set(["JIMMY", "STONER", "GROOFY"]);

const runTalent = (player, entry, selection) => {
    const {game} = win77;
    const action = talentActions[entry.card.name];
    if (!canVisit(player, player) || !entry.friend || !player.djs.includes(entry) ||
        !action?.(player, entry, selection)) return false;
    if (!persistentTalents.has(entry.card.name) || player.soundUnderDJs.get(entry.card)?.size) consumeTalent(player, entry);
    refreshExpectations();
    win77.updBalanceHUD();
    return true;
};

const sendToUsed = visit => {
    const state = win77.game.matchDJs;
    const index = state.invited.indexOf(visit);
    if (index < 0) return false;
    state.invited.splice(index, 1);
    state.used.push(visit.entry.card);
    return true;
};

const rerollExpectation = player => {
    const state = win77.game.matchDJs;
    const previous = state.rerolledExpectations.get(player) ?? state.expectationRoll;
    const next = roll(20);
    state.rerolledExpectations.set(player, next);
    state.adjustments.set(player, (state.adjustments.get(player) ?? 0) + next - previous);
    return true;
};

const wantActions = {
    RODNEY: rerollExpectation,
    "JEY&JOE": rerollExpectation,
    SALLY: (player, choice) => {
        if (!choice || !isExposed(choice) || player.djs.length >= CREW_LIMIT) return false;
        const card = knownStack(choice.sector).pop();
        player.djs.push({card, friend: true});
        return true;
    },
    PROXY: (player, selection, visit) => {
        if (!player.balance.skillPoints || visit.entry.noCopy) return false;
        loseSouls(player, 1);
        visit.entry.noCopy = true;
        return true;
    },
    CICO: (player, target, visit) => {
        if (target === visit || !player.balance.skillPoints || target?.player !== player || !sendToUsed(target)) return false;
        loseSouls(player, 1);
        return true;
    },
    TAYA: (player, sound) => {
        if (!player.hand.has(sound) || !win77.game.monsterSound.length) return false;
        win77.moveSoundToPlayer(sound.id, player.hand, player, "discard");
        return takeDJReward(player, 1);
    },
    "FLOATING NOSE": (player, payment, visit) => {
        if (payment?.length !== 2 || new Set(payment).size !== 2 || payment.some(sound => !player.hand.has(sound))) return false;
        for (const sound of payment) win77.moveSoundToPlayer(sound.id, player.hand, player, "discard");
        return sendToUsed(visit);
    },
    JIMMY: (player, sound) => player.discard.has(sound) &&
        win77.moveSoundToPlayer(sound.id, player.discard, player, "hand"),
    NANCY: player => {
        const {game} = win77;
        if (!player.balance.skillPoints || player.hand.size > 3 || game.monsterSound.length < 2) return false;
        takeDJReward(player, 2);
        loseSouls(player, 1);
        return true;
    },
    BAM: player => {
        if (!player.balance.skillPoints || win77.game.player !== player) return false;
        loseSouls(player, 1);
        win77.pokeButton.dia.updScore(roll(20));
        return true;
    }
};

const runWant = (player, visit, selection) => {
    const {game, router} = win77;
    if (!canVisit(player, player) || router.currentPipe.stepId !== "easy-lineup" ||
        player !== game.player || visit.player !== player || visit.entry.wantUsed ||
        !game.matchDJs.invited.includes(visit) || !wantActions[visit.entry.card.name]?.(player, selection, visit)) return false;
    visit.entry.wantUsed = true;
    refreshExpectations();
    win77.updBalanceHUD();
    return true;
};

const settleMatchDJs = winner => {
    const {game} = win77;
    const invited = game.matchDJs?.invited.splice(0) ?? [];
    const reward = new Set();
    let souls = 0;
    for (const {entry, player} of invited) {
        const {card} = entry;
        if (player !== winner) {
            applyMishap(player, card);
            game.matchDJs.used.push(card);
            continue;
        }
        const printedLevel = card.level === "5d20" ? 60 : card.level;
        if (!entry.noSouls) souls += printedLevel >= 40 ? 2 : 1;
        const count = djSoundReward(card);
        for (const sound of game.monsterSound.splice(0, count)) {
            sound.ownerId = winner.id;
            reward.add(sound);
        }
        removeEntry(player, entry);
        if (player === winner && winner.djs.length < CREW_LIMIT) {
            winner.djs.push({card, friend: true});
        } else game.matchDJs.used.push(card);
    }
    winner.balance.skillPoints = Math.min(DJ_FINISH_SOULS, winner.balance.skillPoints + souls);
    return reward;
};

export { initMatchDJs, resetDJTurn, canPrepare, releaseFriend, summonDJ, prepareBotDJ, settleMatchDJs,
    storeDJSound, canUseJimmy, useJimmy, discardMatchCrew, DJ_FINISH_SOULS, expectationFor, expireTrends, revealTrend,
    canVisit, summonCost, inviteAcquaintance, runTalent, runWant, talentActions, wantActions, exposedDJs };
