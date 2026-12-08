import { win77 } from "../dne-cli.js";
import { awardSouls, ownedSouls } from "./soulStakes.js";
import { calculateLineup } from "../utils/matchGenreBonus.js";
import { DJS } from "./dataDJs.js";
import { drawToHand, drawableCount, moveSound, shuffle, takeTop } from "./playerDeck.js";
import { contestSides } from "../router/contest.js";

const TYPES = ["problem", "summon", "buff", "escape", "counter"];
const CREW_LIMIT = 3;
const STARTING_CREW = 2;
const DJ_FINISH_SOULS = 10;
const roll = sides => 1 + Math.floor(Math.random() * sides);

const drawDJ = state => {
    const sectors = TYPES.map(type => state.stacks[type]).concat([state.used]);
    const available = sectors.flatMap((stack, index) => stack.length ? [index] : []);
    if (!available.length) return;
    let index = roll(6) - 1;
    if (!sectors[index].length) index = available[roll(available.length) - 1];
    return {card: sectors[index].pop(), sector: (TYPES[index] ?? "used"), roll: index + 1};
};

const expectationFor = (player, base = win77.game.matchDJs?.base, invited = win77.game.matchDJs?.invited) => {
    const state = win77.game.matchDJs;
    if (!state || state.base == null) return win77.game.versusScore;
    const shared = Boolean(win77.router.botMatch);
    const guests = shared ? invited : invited.filter(visit => visit.player === player);
    const strongest = Math.max(0, ...guests.map(({entry}) => entry.level));
    const relative = guests.filter(({entry}) => entry.level <= 20 && entry.card.level !== "5d20")
        .reduce((sum, {entry}) => sum + (entry.card.name === "PROXY" && !entry.noCopy ? strongest : entry.level), 0);
    const absolute = guests.filter(({entry}) => entry.level > 20 || entry.card.level === "5d20")
        .map(({entry}) => entry.level);
    if (guests.length === 1 && guests[0].entry.card.name === "STONER") absolute.push(30);
    const adjustment = shared ? [...(state.adjustments?.values() ?? [])].reduce((sum, value) => sum + value, 0)
        : state.adjustments?.get(player) ?? 0;
    return Math.max(0, base + adjustment + relative, ...absolute);
};

const refreshExpectations = () => {
    win77.pokeButton.dia.updScore();
    win77.updateMatchRoster?.();
    win77.renderMatchTable?.();
};

const initMatchDJs = players => {
    const available = DJS.filter(card => Object.hasOwn(talentActions, card.name));
    const stacks = Object.fromEntries(TYPES.map(type =>
        [type, shuffle(available.filter(card => card.type === type))]));
    const state = {stacks, used: [], invited: [], turn: null, summons: 0};
    const startingPool = shuffle(available);
    win77.game.matchDJs = state;
    for (const player of players) {
        player.djs = startingPool.splice(0, STARTING_CREW).map(card => {
            const stack = stacks[card.type];
            stack.splice(stack.indexOf(card), 1);
            return {card, friend: true};
        });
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
    for (const visit of arriving) admitGuest(visit, undefined, true);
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
    let newCard;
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
            newCard = trend;
        }
    }
    const trendScore = calculateLineup(trends);
    state.base = state.expectationRoll + trendScore.totalStrength;
    if (router.botMatch && state.presentedTurn !== game.turn) {
        state.presentedTurn = game.turn;
        let subtotal = state.expectationRoll;
        const stages = [...trendScore.cards.values()].map(result => {
            subtotal += result.effectiveBonus;
            return {card: result.cardId === newCard?.id ? newCard : undefined, value: subtotal};
        });
        const arriving = [];
        for (const visit of state.invited) {
            arriving.push(visit);
            stages.push({visit, value: expectationFor(player, state.base, arriving)});
        }
        win77.presentMatchTurn?.(player, state.expectationRoll, stages);
    }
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
    admitRolledGuest(player, target, drawn);
    state.summons++;
    refreshExpectations();
    return drawn;
};

const rewardSummonTarget = () => {
    const {router} = win77;
    const queue = router.playersQueue;
    const current = queue.indexOf(router.currentPlayerInQueue);
    return [...queue.slice(current + 1), ...queue.slice(0, current)]
        .map(id => win77.findPlayerObj(id)).find(player => player && !player.finished);
};

const summonFromReward = (player, reward, mainReward, payment) => {
    const {game} = win77;
    const target = rewardSummonTarget();
    if (!target || game.over || player.finished || reward.owner !== player || game.event.rave?.status !== "reward" ||
        game.event.rave.reward !== mainReward || payment.length !== summonCost(player, target) ||
        new Set(payment).size !== payment.length || payment.some(card => !reward.closedCards.has(card))) return false;
    const drawn = drawDJ(game.matchDJs);
    if (!drawn) return false;
    for (const card of payment) moveSound(card, reward.closedCards, player, "discard");
    (target.pendingDJs ??= []).push({entry: makeGuest(drawn.card), player: target});
    game.matchDJs.summons++;
    win77.presentPendingDJ?.(drawn);
    return true;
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
    if (target.id === hostId || contestSides(game).has(target.id)) admitGuest(visit);
    else (target.pendingDJs ??= []).push(visit);
    refreshExpectations();
    return true;
};

const consumeTalent = (player, entry) => {
    if (player.soundUnderDJs.get(entry.card)?.size) entry.friend = false;
    else releaseFriend(player, entry, true);
};

const prepareBotDJ = player => {
    const {game} = win77;
    const atSoulLimit = ownedSouls(player) >= DJ_FINISH_SOULS - 1;
    if (atSoulLimit && game.matchDJs.invited.some(visit => visit.player === player && !visit.entry.noSouls)) return;
    const needsGuest = atSoulLimit;
    if (needsGuest) {
        const acquaintance = player.djs.filter(entry => !entry.friend)
            .sort((a, b) => Number(a.card.level) - Number(b.card.level))[0];
        if (acquaintance && inviteAcquaintance(player, acquaintance, player)) return;
        const cico = player.djs.find(entry => entry.friend && entry.card.name === "CICO");
        if (cico && player.hand.size && runTalent(player, cico, player)) return;
    }
    const cost = summonCost(player, player);
    if (player.hand.size < (needsGuest ? cost + 1 : player.balance.skillPoints >= 8 ? 3 : 4)) return;
    const jimmy = player.djs.find(entry => canUseJimmy(player, entry));
    const weakest = [...player.hand].sort(lowSoundFirst)[0];
    if (jimmy && Number(weakest.bonus) <= 3) useJimmy(player, jimmy, [weakest]);
    const payment = [...player.hand].sort(lowSoundFirst);
    const remainingStrength = payment.slice(cost).reduce((total, card) => total + (Number(card.bonus) || 0), 0);
    const available = Object.values(game.matchDJs.stacks)
        .concat([game.matchDJs.used]).filter(stack => stack.length)
        .map(stack => stack.at(-1));
    const estimatedThreshold = available.reduce((sum, card) => sum +
        (card.level === "5d20" ? 52 : card.level > 20 ? Math.max(game.versusScore, card.level) : game.versusScore + card.level), 0) /
        available.length;
    if (!available.length || (!needsGuest && remainingStrength * 1.5 <= estimatedThreshold)) return;
    summonDJ(player, payment.slice(0, cost));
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

const queuePresetGuests = (player, cards) => {
    player.pendingDJs = cards.map(card => ({entry: makeGuest(card), player}));
};

const admitGuest = (visit, drawn, duringTurnIntro = false) => {
    const {game} = win77;
    game.matchDJs.invited.push(visit);
    if (win77.router.botMatch && win77.presentMatchDJ) {
        visit.presenting = true;
        if (!duringTurnIntro) win77.presentMatchDJ(visit, drawn, expectationFor(visit.player));
    }
    if (visit.entry.card.name === "JOHANSON") {
        for (const participant of [game.player, ...win77.lobby]) {
            if (!participant.finished) takeDJReward(participant, 1);
        }
        win77.pokeButton.dia.renderMatchHand?.();
    }
};

const currentVisits = player => win77.game.matchDJs.invited.filter(visit => visit.player === player);

const admitRolledGuest = (summoner, target, drawn) => {
    const {game} = win77;
    const visit = {entry: makeGuest(drawn.card), player: target};
    (game.matchDJs.lastSummons ??= new Map()).set(summoner, {turn: game.turn, drawn, visit});
    admitGuest(visit, drawn);
};

const exposedDJs = () => {
    const state = win77.game.matchDJs;
    return Object.entries({...state.stacks, used: state.used}).flatMap(([sector, cards]) =>
        cards.length ? [{sector, card: cards.at(-1)}] : []);
};

const knownStack = sector => sector === "used" ? win77.game.matchDJs.used : win77.game.matchDJs.stacks[sector];

const isExposed = ({sector, card}) => knownStack(sector)?.at(-1) === card;

const canBefriendDJ = (player, choice) => {
    const {game, router} = win77;
    return router.botMatch && !game.over && !player.finished && player.balance.skillPoints > 0 &&
        player.djs.length < CREW_LIMIT && player.befriendedDJTurn !== game.turn && choice && isExposed(choice) &&
        (canVisit(player, player) || (game.event.rave?.status === "reward" && win77.rewardDJPayment?.owner === player));
};

const befriendDJ = (player, choice) => {
    if (!canBefriendDJ(player, choice)) return false;
    loseSouls(player, 1);
    player.befriendedDJTurn = win77.game.turn;
    player.djs.push({card: knownStack(choice.sector).pop(), friend: true});
    win77.updBalanceHUD();
    return true;
};

const visitKnown = (choices, player) => {
    for (const choice of choices) {
        knownStack(choice.sector).pop();
        admitGuest({entry: makeGuest(choice.card), player});
    }
};

const raveParticipant = player => player?.id === win77.router.currentPlayerInQueue ||
    contestSides(win77.game).has(player?.id);

const atRave = () => win77.router.currentPipe?.stepId === "easy-lineup";

const talentActions = {
    RODNEY: (player, entry, selection) => {
        if (!atRave() || !selection || !raveParticipant(selection.target) || !player.balance.skillPoints) return false;
        const {sector, card} = selection.choice;
        const stack = knownStack(sector);
        const index = stack?.indexOf(card) ?? -1;
        if (index < 0) return false;
        loseSouls(player, 1);
        stack.splice(index, 1);
        admitGuest({entry: makeGuest(card), player: selection.target});
        return true;
    },
    MELTER: (player, entry, selection) => {
        if (!atRave() || !selection || !isExposed(selection.choice) ||
            !win77.game.matchDJs.invited.includes(selection.visit)) return false;
        const {visit, choice} = selection;
        knownStack(choice.sector).pop();
        sendToUsed(visit);
        admitGuest({entry: makeGuest(choice.card), player: visit.player});
        return true;
    },
    CICO: (player, entry, target) => {
        const {game} = win77;
        if (!raveParticipant(target) || !player.balance.skillPoints || entry.summonedTurn === game.turn) return false;
        const drawn = drawDJ(game.matchDJs);
        if (!drawn) return false;
        loseSouls(player, 1);
        entry.summonedTurn = game.turn;
        admitRolledGuest(player, target, drawn);
        return true;
    },
    "CRAZY BEEEE": () => {
        const host = win77.findPlayerObj(win77.router.currentPlayerInQueue);
        if (!host || !win77.game.matchDJs.rerolledExpectations) return false;
        return rerollExpectation(host);
    },
    "BLUE BOY": (player, entry) => {
        const {game, router} = win77;
        const state = game.matchDJs;
        if (entry.rerolledTurn === game.turn) return false;
        const summon = state.lastSummons?.get(player);
        let result;
        if (summon?.turn === game.turn) {
            const index = state.invited.indexOf(summon.visit);
            if (index < 0) return false;
            state.invited.splice(index, 1);
            knownStack(summon.drawn.sector).unshift(summon.drawn.card);
            const drawn = drawDJ(state);
            admitRolledGuest(player, summon.visit.player, drawn);
            result = drawn.roll;
        } else {
            if (player.id !== router.currentPlayerInQueue) return false;
            rerollExpectation(player);
            result = state.rerolledExpectations.get(player);
        }
        entry.rerolledTurn = game.turn;
        if (result === 1) releaseFriend(player, entry, true);
        return true;
    },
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
        const table = contestSides(game).get(player.id) ?? game.table;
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

const persistentTalents = new Set(["JIMMY", "STONER", "GROOFY", "BLUE BOY", "CICO"]);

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

const useBotDJTalent = player => {
    const {game} = win77;
    for (const entry of [...player.djs]) {
        if (!entry.friend || entry.botTalentTurn === game.turn) continue;
        let selection;
        switch (entry.card.name) {
            case "RODNEY": {
                if (!player.balance.skillPoints || player.score <= expectationFor(player)) continue;
                const choice = knownDJs().filter(({card}) => card.level !== "5d20" &&
                    player.score > (card.level > 20 ? card.level : expectationFor(player) + card.level))
                    .sort((a,b) => b.card.level - a.card.level)[0];
                if (!choice) continue;
                selection = {target: player, choice};
                break;
            }
            case "MELTER": {
                const visit = [...game.matchDJs.invited].filter(item => item.entry.card.name !== "PROXY")
                    .sort((a,b) => b.entry.level - a.entry.level)[0];
                const choice = exposedDJs().filter(item => item.card.level !== "5d20")
                    .sort((a,b) => a.card.level - b.card.level)[0];
                if (!visit || !choice || visit.entry.level - choice.card.level < 10 || player.score > expectationFor(player)) continue;
                selection = {visit, choice};
                break;
            }
            case "CICO": {
                if (player.id !== win77.router.currentPlayerInQueue || !player.balance.skillPoints) continue;
                const guests = exposedDJs();
                if (!guests.length || guests.some(({card}) => card.level === "5d20" ||
                    player.score <= (card.level > 20 ? card.level : expectationFor(player) + card.level))) continue;
                selection = player;
                break;
            }
            case "CRAZY BEEEE": {
                const host = win77.findPlayerObj(win77.router.currentPlayerInQueue);
                const state = game.matchDJs;
                const roll = state.rerolledExpectations?.get(host) ?? state.expectationRoll;
                if (player.score <= expectationFor(player) || roll < 15) continue;
                break;
            }
            case "BLUE BOY":
                if (game.matchDJs.lastSummons?.get(player)?.turn === game.turn) continue;
                if (game.player !== player || player.score <= expectationFor(player) ||
                    (game.matchDJs.rerolledExpectations.get(player) ?? game.matchDJs.expectationRoll) < 14) continue;
                break;
            case "TAYA":
                selection = [...game.matchDJs.invited].filter(visit => visit.player !== player && visit.entry.level >= 16)
                    .sort((a, b) => b.entry.level - a.entry.level)[0];
                if (!selection) continue;
                break;
            case "MIMIC":
                if (player.hand.size >= 5) continue;
                break;
            case "LIZARD WIZARD":
                if (!currentVisits(player).length || player.score > expectationFor(player)) continue;
                break;
            default: continue;
        }
        if (runTalent(player, entry, selection)) {
            entry.botTalentTurn = game.turn;
            return true;
        }
    }
    return false;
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

export { queuePresetGuests, initMatchDJs, resetDJTurn, canPrepare, releaseFriend, summonDJ, prepareBotDJ, settleMatchDJs,
    storeDJSound, canUseJimmy, useJimmy, discardMatchCrew, DJ_FINISH_SOULS, expectationFor, expireTrends, revealTrend,
    canVisit, summonCost, inviteAcquaintance, runTalent, runWant, talentActions, wantActions, exposedDJs, useBotDJTalent, knownDJs,
    rewardSummonTarget, summonFromReward, canBefriendDJ, befriendDJ };

const knownDJs = () => Object.entries(win77.game.matchDJs.stacks)
    .flatMap(([sector, stack]) => stack.map(card => ({sector, card})));
