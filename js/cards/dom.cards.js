import { helpCaptain, helpDeal, helpPartner } from "../router/helpDeal.js";
import { updateTableCamera } from "../hud/tableCamera.js";
import { contestSides } from "../router/contest.js";
import { chooseLineupTarget } from "../hud/lineupTargets.hud.js";
import { drawTableGuests, destroyTableGuests, renderTrends } from "../hud/matchDJs.hud.js";
import { win77 } from "../dne-cli.js";
import { getCardElement, getSoundBack } from "./template.cards.js";
import { COMMANDS } from "./const.cards.js";
import { drawImgLazy } from "../utils/drawImgLazy.js";
import { createNode } from "../utils/createNode.js";
import { initInventory } from "../hud/inventory.hud.js";
import {getRandomInt, moveCardById, registerRent} from "../utils/getCardById.js";
import { updBalanceNode } from "../hud/balance.hud.js";
import { isSetHasId } from "../utils/isSetHasId.js";
import { PAGE_NAMES } from "../router/router.module.js";
// import { openWithTimer } from "../hud/tab.hud.js";
import { setExecutive } from "../hud/table.hud.js";
import { finishIfOutOfSound } from "../theday/finishParticipation.js";
import { CARD_TYPES } from "./const.cards.js";
import { dialog } from "../hud/dialog.hud.js";
import { openPopup } from "../popup/dom.popup.jquery.js";
import { initOneMoreBtn } from "../utils/initOneMoreBtn.js";
import { logIncome } from "../utils/logIncome.js";
import { sendInvite } from "../utils/sendInvite.js";
import { makeWallSprayable } from "../utils/makeWallSprayable.js";
import { drawableCount, moveSound } from "./playerDeck.js";
import { LINEUP_LIMIT, layoutLineup, stakeDue } from "./lineupSlots.js";
import { canStakeSoul, soulStakeSlots, SOUL_SLOT_COUNT } from "./soulStakes.js";
import { rentCard } from "../utils/rentCard.js";
import { PLATFORMS } from "../router/const.router.js";
import { calculateLineup, soundPoints, zeroEffect, matchPlayerLineup, recordSoundRoll, updateGenreHighlights } from "../utils/matchGenreBonus.js";


const canPlaySound = () => {
    const { game } = win77;
    return !game.over && !game.player.finished && !game.player.buyOffer &&
        (!game.event.rave || game.event.rave.status === "complete");
};

const writePlayNotice = (message = "") => {
    const notice = document.querySelector(".js-lineup-notice");
    if (notice) notice.textContent = message;
};

const tableOwnerId = game => game.alliance?.host ?? game.invasion?.host ?? helpCaptain(game.player.id) ?? game.player.id;

const isZeroSound = card => (card.templateId ?? card.id) === "demo-dimensional";

const zeroTargets = player => {
    const {game} = win77;
    const {event} = game;
    const played = [...new Set([...game.table, ...[...contestSides(game).values()].flatMap(cards => [...cards])])];
    const visits = game.matchDJs?.invited ?? [];
    const leader = helpCaptain(player.id) ?? player.id;
    const targets = played.filter(card => !zeroEffect(card) && !event.defeatedLineup?.has(card) &&
        (card.ownerId === player.id ? Number(card.bonus) === 2 :
            (helpCaptain(card.ownerId) ?? card.ownerId) !== leader));
    return [...targets, ...visits];
};

const playZero = (player, sound, source, automaticTarget) => {
    const {game} = win77;
    const {event} = game;
    const apply = target => {
        if (!canPlaySound() || game.player !== player || !zeroTargets(player).includes(target) ||
            !source.delete(sound)) return false;
        (event.playedZeros ??= new Set()).add(sound);
        sound.ownerId = player.id;
        if (target.entry) {
            game.matchDJs.invited = game.matchDJs.invited.filter(visit => visit !== target);
            for (const holder of [game.player, ...win77.lobby]) {
                const stored = holder.soundUnderDJs?.get(target.entry.card);
                for (const card of stored ?? []) moveSound(card, stored, holder, "discard");
                holder.soundUnderDJs?.delete(target.entry.card);
            }
        } else {
            const owner = win77.findPlayerObj(target.ownerId);
            const before = soundPoints(target);
            const boost = target.ownerId === player.id;
            (event.zeroEffects ??= new Map()).set(target, {boost, sound});
            if (owner && !win77.router.botMatch) owner.score += soundPoints(target) - before;
        }
        const focusOwner = target.entry ? target.player.id : target.ownerId;
        updTable(focusOwner);
        updHand();
        if (source === player.sound) initInventory();
        win77.pokeButton.dia.updScore(0, {lineupPlay: true});
        win77.refreshBotControls?.();
        return true;
    };
    if (player.bot) return apply(automaticTarget);
    if (!chooseLineupTarget("DIMENSIONAL", zeroTargets(player), apply)) writePlayNotice("No target for DIMENSIONAL.");
};

const playSound = (sound, source, event, replaced) => {
    const {game, router} = win77;
    const {player} = game;
    const step = router.currentPipe?.stepId;
    const storedSound = router.botMatch && [...player.soundUnderDJs.values()].includes(source);
    if ((event && (player.bot || event.detail > 1 || !event.currentTarget.isConnected)) || !canPlaySound() ||
        !source.has(sound) || (source !== player.hand && source !== player.sound && !storedSound) ||
        (router.matchmaking && !["easy-prepare", "easy-lineup"].includes(step))) return;

    const leader = helpCaptain(player.id) ?? player.id;
    const table = contestSides(game).get(leader) ?? game.table;
    const ownerId = table === game.table ? tableOwnerId(game) : leader;
    if (isZeroSound(sound)) {
        return playZero(player, sound, source, replaced);
    }
    const activeCards = [...table].filter(card => !game.event.defeatedLineup?.has(card) &&
        (!zeroEffect(card) || zeroEffect(card).boost));
    if (activeCards.length >= LINEUP_LIMIT && !replaced) {
        if (!player.bot) chooseLineupTarget("Replace sound", activeCards, card =>
            playSound(sound, source, undefined, card));
        return;
    }
    if (replaced && !activeCards.includes(replaced)) return;
    const lineup = new Set(activeCards.filter(card => card !== replaced));
    const partner = router.botMatch ? helpPartner(player.id) : undefined;
    const due = stakeDue(lineup, player, sound, ownerId, partner);
    if (!win77.stakeSound(due, player)) {
        const remaining = drawableCount(player);
        const extraSlots = canStakeSoul(game, router) ? SOUL_SLOT_COUNT * player.balance.skillPoints : 0;
        writePlayNotice(extraSlots ? "Not enough cards to pay for this slot. Click your soul balance to stake a soul."
            : "Not enough cards in your deck to pay for this slot.");
        if (!remaining && ![...player.hand, ...player.sound]
            .some(card => !isZeroSound(card) && stakeDue(lineup, player, card, ownerId, partner) <= extraSlots)) {
            finishIfOutOfSound(player, true, 0);
        }
        return;
    }

    writePlayNotice();
    if (router.matchmaking && step === "easy-prepare") router.nextStep();
    if (replaced) {
        const owner = win77.findPlayerObj(replaced.ownerId) ?? player;
        const removed = soundPoints(replaced);
        moveSound(replaced, table, owner, "discard");
        game.event.zeroEffects?.delete(replaced);
        if (!router.botMatch) owner.score -= removed;
    }
    source.delete(sound);
    sound.ownerId = player.id;
    table.add(sound);
    const bonus = sound.bonus === "d6" ? getRandomInt(6) : Number(sound.bonus);
    if (sound.bonus === "d6") recordSoundRoll(sound, bonus);
    updTable(player.id);
    win77.pokeButton.dia.updScore(bonus, {lineupPlay: true});
    updHand();
    if (source === player.sound) initInventory();

    if (router.botMatch) {
        win77.refreshBotControls();
        return table.has(sound);
    }
    if (finishIfOutOfSound(player, true)) return;
    if (!game.invasion && game.totalScore <= game.versusScore && !player.hand.size) {
        if (!router.matchmaking || !game.alliance) {
            dialog.init(router.matchmaking ? dialog.DIALOG_ID.callFriend : dialog.DIALOG_ID.oneMore);
            openPopup("#dialog-popup");
        }
    }
};

const initHandlers = (cardData, controls) => {
    const catalog = win77.game.catalog[cardData.type];
    const plusButtonHandler = event => {
        const currentPage = document.querySelector("body").dataset.hash;
        const isItCatalogPage = currentPage === PAGE_NAMES.cards;
        const isItCharacterCard = cardData.type === CARD_TYPES.npc || cardData.type === CARD_TYPES.class;
        const isItDiaCard = cardData.type === CARD_TYPES.dia;
        console.log(`You are ${COMMANDS.plus} ${cardData.id}`);

        if (isItCharacterCard && currentPage === PAGE_NAMES.hud) {
            setExecutive(cardData.name);
        }

        if (isItCatalogPage && isSetHasId(catalog, cardData.id)) {
            // win77.getSkillPointsFromPlayer(1);
            // win77.updBalanceHUD();
            // moveCardById(cardData.id, catalog, win77.game.player[cardData.type]);
            // initInventory();
            if (cardData.type === CARD_TYPES.npc) {
                sendInvite(cardData);
            } else if (cardData.type === CARD_TYPES.class) {
                win77.getSkillPointsFromPlayer(1);
                win77.updBalanceHUD();
                moveCardById(cardData.id, catalog, win77.game.player[cardData.type]);
                initInventory();

                makeWallSprayable();
            } else if (isItDiaCard) {
                win77.getSkillPointsFromPlayer(1);
                win77.updBalanceHUD();
                moveCardById(cardData.id, catalog, win77.game.player[cardData.type]);
                initInventory();
            }
        }

        // if (isItCatalogPage && isSetHasId(win77.game.catalog.avatar, cardData.id)) {
            // win77.game.player.avatar =
        // }

        if (isSetHasId(win77.game.player.dia, cardData.id)) {
            // win77.getEnergyPointsFromPlayer(1);
            win77.giveEnergyPointsToPlayer(cardData.bonus);
            win77.updBalanceHUD();
        }

        const body = document.querySelector("body");
        if (isSetHasId(win77.game.player.loot, cardData.id) && cardData.collection === "food" && body.dataset.hash === "play") {
            // win77.getEnergyPointsFromPlayer(1);
            win77.giveEnergyPointsToPlayer(cardData.bonus);
            win77.getCostFromPlayer(cardData.cost);
            win77.updBalanceHUD();
        }

        if (win77.game.player.sound.has(cardData) && body.dataset.hash === "play") {
            playSound(cardData, win77.game.player.sound, event);
        }
    };

    const buyButtonHandler = () => {
        const catalog = win77.game.catalog[cardData.type];
        if (cardData.type === CARD_TYPES.sound) return;
        // console.log("isSetHasId(catalog, cardData.id)", isSetHasId(catalog, cardData.id));
        if (isSetHasId(catalog, cardData.id)) {
            win77.getCostFromPlayer(cardData.costObj.buy);
            updBalanceNode();
            moveCardById(cardData.id, catalog, win77.game.player[cardData.type]);
            initInventory();
        } else {
            console.log(`Item ${cardData.name} was already sold`);
        }
    };

    const rentButtonHandler = () => {
        rentCard(cardData);
    };

    const sellButtonHandler = (e) => {
        const catalog = win77.game.catalog[cardData.type];
        const playerCatalog = win77.game.player[cardData.type];
        if (playerCatalog.has(cardData) && cardData.costObj.sellAvailable) {
            win77.giveIncomeToPlayer(cardData.costObj.buy);
            updBalanceNode();
            if (cardData.type === CARD_TYPES.sound) {
                win77.moveSoundToPlayer(cardData.id, playerCatalog, win77.game.player, "discard");
                win77.checkDeckAfterAction();
            } else {
                moveCardById(cardData.id, playerCatalog, catalog);
            }
            initInventory();

            logIncome(cardData.costObj.buy, e);

            console.log(`${cardData.name} was successfully sold +${cardData.costObj.buy} income`);
        } else {
            console.log(`${cardData.name} is unavailable to sell`);
        }
    }

    const talkButtonHandler = () => {
        if (cardData.id === "felix") {
            const audioObj = new Audio("../../mp3/mur.mp3");
            audioObj.play();
        }
    }

    controls.btns.forEach((btn) => {
        if (btn.textContent === COMMANDS.plus) {
            btn.addEventListener("click", plusButtonHandler);
        } else if (btn.textContent === COMMANDS.buy) {
            btn.addEventListener("click", buyButtonHandler);
        } else if (btn.textContent === COMMANDS.rent) {
            btn.addEventListener("click", rentButtonHandler);
        } else if (btn.textContent === COMMANDS.talk) {
            btn.addEventListener("click", talkButtonHandler);
        } else if (btn.textContent === COMMANDS.sell) {
            btn.addEventListener("click", sellButtonHandler);
        }
    });
}

const addCardControls = (newCard, cardData) => {
    const controls = {};
    const body = document.querySelector("body");
    controls.parent = newCard.querySelector(".js-card-controls");
    if (cardData.type === "loot") {
        if (body.dataset.hash === "cards") {
            createNode(controls.parent, "button", COMMANDS.buy, COMMANDS.buy);
            cardData.costObj.rentAvailable ? createNode(controls.parent, "button", COMMANDS.rent, COMMANDS.rent) : "";
        } else if (body.dataset.hash === "play") {
            const isItemInRent = win77.game.player.cardsInRentIdSet.has(cardData.id);
            cardData.costObj.sellAvailable && !isItemInRent ? createNode(controls.parent, "button", COMMANDS.sell, COMMANDS.sell) : "";
        }
    }
    if (cardData.type === "npc") {
        createNode(controls.parent, "button", COMMANDS.talk, COMMANDS.talk);
    }
    if (cardData.type === "sound") {
        if (win77.game.player.sound.has(cardData)) {
            cardData.costObj.sellAvailable ? createNode(controls.parent, "button", COMMANDS.sell, COMMANDS.sell) : "";
            console.log(`Sell button for sound created`, body.dataset.hash === "play");
        }
    }
    controls.btns = controls.parent.querySelectorAll("button");

    initHandlers(cardData, controls);
}

const drawCard = (cardContainer, getElementCallback, cardData) => {
    // console.log("cardData", cardData);
    //
    // if (cardData.type === CARD_TYPES.sound) {
    //     console.log("cardData", cardData, cardData.isHide, !cardData.costObj.sellAvailable);
    //     if (win77.router.matchmaking === true && !cardData.costObj.sellAvailable) {
    //         cardData.isHide = true;
    //     }
    // }
    const newCard = getElementCallback(cardData);

    addCardControls(newCard, cardData);

    // if (win77.router.currentPage === PAGE_NAMES.hud) {
    // newCard.querySelector(".card__preview-img").src = cardData.img;
    // } else {
    //     drawImgLazy(newCard.querySelector(".card__preview-img"), cardData.img);
    // }

    // console.log(`drawCard()`, newCard);
    cardContainer.appendChild(newCard);
    // console.log(`drawCard() cardContainer`, cardContainer);
};

win77.pokeButton.dia.drawCard = drawCard;

const drawLootCards = (cardData, parentSelector = "#dne-page") => {
    const cardContainer = document.querySelector(parentSelector);
    // console.log(`drawLootCards()`, cardData, parentSelector, cardContainer);

    const drawIt = (DNELootCard) => {
        drawCard(cardContainer, getCardElement, DNELootCard);
        if (DNELootCard.type === CARD_TYPES.sound) {
            return;
        }
        const drawnedCard = document.querySelector(`#dne-card-${DNELootCard.id} .card.--sound`);
        const drawnedCardHeaderHeight = drawnedCard.querySelector(`.card__header`).offsetHeight;
        drawnedCard.style.paddingBottom = `${drawnedCardHeaderHeight + 10}px`;
        console.log(`${DNELootCard.id}`, drawnedCard);
    }

    // console.log("cardDataforEach", cardData);
    Array.from(cardData).forEach(drawIt);
    if (["#table", "#table-invader", "#lineup"].includes(parentSelector)) {
        updateGenreHighlights(cardContainer, calculateLineup(cardData));
    }
}



const updHand = () => {
    win77.updateMatchRoster?.();
    initOneMoreBtn();
    const hand = document.querySelector("#bottom-hand");
    hand.innerHTML = ``;

    if (win77.router.botMatch && win77.game.player.bot) {
        const count = win77.game.player.hand.size;
        hand.setAttribute("aria-label", `${win77.game.player.id}: ${count} cards`);
        for (let i = 0; i < count; i++) {
            const back = getSoundBack();
            back.classList.add("mm-hand-back");
            back.setAttribute("aria-hidden", "true");
            hand.append(back);
        }
        return;
    }
    hand.removeAttribute("aria-label");
    drawLootCards(win77.game.player.hand, "#bottom-hand");

    const source = win77.game.player.hand;
    for (const [index, sound] of [...source].entries()) {
        const face = hand.children[index];
        face.querySelector(".js-card-controls")?.remove();
        face.querySelector(".card__preview")?.removeAttribute("href");
        face.setAttribute("role", "button");
        face.tabIndex = 0;
        const play = event => {
            event.preventDefault();
            playSound(sound, source, event);
        };
        face.addEventListener("click", play);
        face.addEventListener("keydown", event => {
            if (!event.repeat && ["Enter", " "].includes(event.key)) play(event);
        });
    }
}

win77.pokeButton.dia.renderMatchHand = updHand;
win77.pokeButton.dia.playStoredSound = (sound, source) => {
    if (!win77.game.player.bot) return playSound(sound, source);
};

// preparePlayPage();
win77.pokeButton.dia.goToPage("hud");


const headerDepth = face => {
    const card = face.querySelector(".card--sound");
    const header = card?.querySelector(".card__sound-info");
    if (!header) return 0;
    const bounds = card.getBoundingClientRect();
    const scale = bounds.width / card.offsetWidth;
    return scale ? Math.ceil((header.getBoundingClientRect().bottom - bounds.top) / scale) : 0;
};

const positionLineupFaces = combination => {
    const type = combination.dataset.combination;
    let depth = 0;
    for (const [index, face] of [...combination.children].entries()) {
        face.style.marginTop = depth + "px";
        if (type === "stack" || index === 0) depth += headerDepth(face);
    }
};

const lineupResize = new ResizeObserver(entries => {
    const combinations = new Set(entries.map(({target}) => target.closest(".table-lineup-combination")));
    for (const combination of combinations) {
        if (combination?.isConnected) positionLineupFaces(combination);
    }
});

const drawLineupCombination = (parent, {type, cards, halfSlots}) => {
    const combination = document.createElement("div");
    combination.className = "table-lineup-combination";
    combination.dataset.combination = type;
    combination.style.setProperty("--half-slots", halfSlots);
    parent.append(combination);
    for (const [index, card] of cards.entries()) {
        drawCard(combination, getCardElement, card);
        const face = combination.lastElementChild;
        face.querySelector(".js-card-controls")?.remove();
        const effect = zeroEffect(card);
        if (effect) {
            const cover = getCardElement(effect.sound);
            cover.removeAttribute("id");
            cover.querySelector(".js-card-controls")?.remove();
            cover.querySelector(".card__preview")?.removeAttribute("href");
            cover.className = effect.boost ? "zero-cover zero-cover--boost" : "zero-cover";
            cover.setAttribute("aria-label", "DIMENSIONAL");
            face.classList.add("zero-covered");
            face.append(cover);
        }
        const column = type === "bridge" ? [2, 1, 3][index] : type === "pair" ? index + 1 : 1;
        face.style.gridColumnStart = column;
        if (type !== "single") {
            const info = face.querySelector(".card__sound-info");
            lineupResize.observe(info);
            lineupResize.observe(info.closest(".card--sound"));
        }
    }
    positionLineupFaces(combination);
};

const stopObservingLineup = node => {
    for (const element of node.querySelectorAll(".table-lineup-combination .card--sound, .table-lineup-combination .card__sound-info")) {
        lineupResize.unobserve(element);
    }
};

const lineupViews = new WeakMap();
const sameItems = (left, right = []) => left.length === right.length &&
    left.every((item, index) => item === right[index]);

const drawStakedLineup = (node, table, ownerId, partnerId, waitingIds = []) => {
    const existing = new Map([...node.querySelectorAll(":scope > .table-staked-lineup")].map(group => [group.dataset.owner, group]));
    const groups = new Map([[ownerId, []]]);
    const merge = win77.router.botMatch && partnerId != null;
    if (partnerId != null && !merge) groups.set(partnerId, []);
    for (const card of table) {
        const id = (win77.router.botMatch && helpCaptain(card.ownerId)) || card.ownerId || ownerId;
        if (!groups.has(id)) groups.set(id, []);
        groups.get(id).push(card);
    }
    for (const id of waitingIds) {
        if (merge && id === partnerId) continue;
        if (!groups.has(id)) groups.set(id, []);
    }
    const scored = [...table].filter(card => !win77.game.event.defeatedLineup?.has(card));
    const result = matchPlayerLineup(scored, win77.findPlayerObj(ownerId));
    const rows = [];
    for (const [id, cards] of groups) {
        const player = win77.findPlayerObj(id);
        const teammate = win77.router.botMatch ? win77.findPlayerObj(helpDeal(id)?.helper) : undefined;
        const members = [player, teammate].filter(Boolean);
        const soundSlots = members.reduce((sum, member) => sum + member.stakes.size, 0);
        const soulSlots = members.reduce((sum, member) => sum + soulStakeSlots(member), 0);
        const guests = win77.game.matchDJs?.invited.filter(visit => members.includes(visit.player)) ?? [];
        if (!cards.length && !soundSlots && !soulSlots && !guests.length) continue;
        let group = existing.get(id);
        if (!group) {
            group = document.createElement("div");
            group.className = "table-staked-lineup";
            group.dataset.owner = id;
            if (win77.router.botMatch) {
                const label = document.createElement("span");
                label.className = "mm-lineup-name";
                group.append(label);
            }
            const backs = document.createElement("div");
            backs.className = "table-stakes";
            const faces = document.createElement("div");
            faces.className = "table-lineup-faces";
            group.append(backs, faces);
        }
        if (win77.router.botMatch) group.firstElementChild.textContent = teammate ? `${id}+${teammate.id}` : id;
        existing.delete(id);
        const faces = group.lastElementChild;
        const backs = faces.previousElementSibling;
        const previous = lineupViews.get(group) ?? {};
        if (soundSlots !== previous.soundSlots || soulSlots !== previous.soulSlots) {
            backs.replaceChildren();
            backs.setAttribute("aria-label", "Paid slots: " + (soundSlots + soulSlots));
            for (let index = 0; index < soundSlots + soulSlots; index++) {
                const back = getSoundBack();
                back.classList.add("table-stake-back");
                if (index >= soundSlots) back.classList.add("table-stake-back--soul");
                back.setAttribute("aria-hidden", "true");
                backs.append(back);
            }
        }
        const effects = cards.map(zeroEffect);
        const arrivals = guests.map(visit => visit.presenting);
        if (!sameItems(cards, previous.cards) || !sameItems(effects, previous.effects) ||
            !sameItems(guests, previous.guests) || !sameItems(arrivals, previous.arrivals)) {
            stopObservingLineup(faces);
            destroyTableGuests(faces);
            faces.replaceChildren();
            group.classList.toggle("table-lineup-with-djs", guests.length > 0);
            if (guests.length) drawTableGuests(faces, player, guests);
            for (const combination of layoutLineup(cards).combinations) drawLineupCombination(faces, combination);
        }
        lineupViews.set(group, {cards, effects, guests, arrivals, soundSlots, soulSlots});
        if (!group.isConnected || !win77.router.botMatch) node.append(group);
        for (const combination of faces.querySelectorAll(".table-lineup-combination")) {
            positionLineupFaces(combination);
        }
        const strength = cards.reduce((total, card) => total + (result.cards.get(card.id)?.effectiveBonus ?? 0), 0);
        const extra = cards.some(card => result.cards.has(card.id))
            ? members.reduce((sum, member) => sum + (member.lineupExtra ?? 0), 0) : 0;
        rows.push({group, strength: strength + extra});
    }
    for (const group of existing.values()) {
        stopObservingLineup(group);
        destroyTableGuests(group);
        group.remove();
    }
    updateGenreHighlights(node, result);
    return rows;
};

const updTable = (focusOwner) => {
    const {game, router} = win77;
    renderTrends();
    const hostTable = document.querySelector("#table");
    if (!hostTable) return;
    const owner = tableOwnerId(game);
    const sides = contestSides(game);
    const withdrawn = game.invasion?.withdrawn;
    const waiting = router.botMatch ? router.playersQueue.filter(id =>
        !sides.has(id) && !withdrawn?.has(id) && !helpCaptain(id)) : [];
    const rows = drawStakedLineup(hostTable, withdrawn?.has(owner) ? new Set() : game.table, owner,
        game.alliance?.savior ?? helpDeal(owner)?.helper, waiting);
    const invaderTable = document.querySelector("#table-invader");
    if (game.invasion && invaderTable) {
        if (game.invasion.sides) {
            const containers = new Map([...invaderTable.children].map(node => [node.dataset.captain, node]));
            for (const [id, cards] of sides) {
                if (id === owner) continue;
                const node = containers.get(id) ?? document.createElement("div");
                containers.delete(id);
                node.dataset.captain = id;
                node.className = "contest-side";
                if (!node.isConnected) invaderTable.append(node);
                rows.push(...drawStakedLineup(node, cards, id, helpDeal(id)?.helper));
            }
            for (const node of containers.values()) {
                destroyTableGuests(node);
                node.remove();
            }
        } else rows.push(...drawStakedLineup(invaderTable, game.invasion.table, game.invasion.invader,
            helpDeal(game.invasion.invader)?.helper));
    }
    if (router.botMatch) {
        rows.sort((a, b) => b.strength - a.strength).forEach(({group}, index) => {
            group.style.order = index;
        });
        const focusedCaptain = focusOwner && (helpCaptain(focusOwner) ?? focusOwner);
        const focus = rows.find(({group}) => group.dataset.owner === focusedCaptain);
        const first = rows.find(({group}) => group.querySelector(".table-lineup-combination")) ??
            rows.find(({group}) => group.querySelector(".table-dj-carousel"));
        updateTableCamera(document.querySelector(".table"), first?.group, focus?.group);
    }
}
win77.renderMatchTable = updTable;
updTable();

export {drawLootCards, drawCard, playSound, updHand, updTable, isZeroSound, zeroTargets};
