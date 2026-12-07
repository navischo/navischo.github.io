import { win77 } from "../dne-cli.js";
import { expectationFor } from "../cards/matchDJs.js";
import { contestSides } from "./contest.js";
import { drawableCount } from "../cards/playerDeck.js";
import { LINEUP_LIMIT, stakeDue } from "../cards/lineupSlots.js";
import { matchPlayerLineup, zeroEffect } from "../utils/matchGenreBonus.js";
import { playSound, updHand } from "../cards/dom.cards.js";
import { openPopup, closePopup } from "../popup/dom.popup.jquery.js";
import { dialog } from "../hud/dialog.hud.js";
import { holdMatchClock } from "./matchTempo.js";

const helpDeal = id => win77.game.event.helpDeals?.get(id);
const helpCaptain = id => [...(win77.game.event.helpDeals?.values() ?? [])].find(deal => deal.helper === id)?.captain;
const helpPartner = id => win77.findPlayerObj(helpCaptain(id) ?? helpDeal(id)?.helper);
const teamScore = player => player.score + (win77.findPlayerObj(helpDeal(player.id)?.helper)?.score ?? 0);
const sideTable = id => contestSides(win77.game).get(id) ?? win77.game.table;

const canAskHelp = captain => {
    const {game, router} = win77;
    const {invasion, event} = game;
    const activePlayers = [game.player, ...win77.lobby].filter(player => !player.finished).length;
    if (!router.botMatch || router.currentPipe?.stepId !== "easy-lineup" || game.over ||
        (event.rave && event.rave.status !== "complete") || event.defeatedLineup ||
        captain !== game.player || activePlayers < 3 || helpDeal(captain.id) || helpCaptain(captain.id)) return false;
    const host = invasion?.host ?? router.currentPlayerInQueue;
    if (![...sideTable(captain.id)].some(card =>
        (card.ownerId ?? captain.id) === captain.id && !event.defeatedLineup?.has(card))) return false;
    if (captain.id === host) return true;
    return contestSides(game).has(captain.id) && activePlayers >= 4 && Boolean(helpDeal(host));
};

const eligibleHelper = (captain, helper) => {
    const {game, router} = win77;
    return helper && helper !== captain && !helper.finished && helper.id !== router.currentPlayerInQueue &&
        !contestSides(game).has(helper.id) && !game.invasion?.withdrawn?.has(helper.id) &&
        !helpCaptain(helper.id) && !helpDeal(helper.id);
};

const availableReward = () => {
    const {game} = win77;
    const open = [...new Set([...game.table, ...[...contestSides(game).values()].flatMap(cards => [...cards]),
        ...game.jackpot, ...(game.event.playedZeros ?? [])])]
        .filter(card => zeroEffect(card)?.boost !== false).length;
    const closed = [game.player, ...win77.lobby].reduce((total, player) => total + player.stakes.size, 0);
    return {open, closed};
};

const legalTerms = ({open, closed}) => {
    const limit = availableReward();
    return Number.isSafeInteger(open) && open >= 0 && open <= limit.open &&
        Number.isSafeInteger(closed) && closed >= 0 && closed <= limit.closed && open + closed > 0;
};

const candidateLineup = (captain, helper) => {
    const {game} = win77;
    const table = [...sideTable(captain.id)].filter(card => zeroEffect(card)?.boost !== false);
    const current = matchPlayerLineup(table, captain).totalStrength;
    const opponents = [...contestSides(game).keys()].filter(id => id !== captain.id);
    const target = Math.max(expectationFor(captain), ...opponents.map(id => teamScore(win77.findPlayerObj(id))));
    const deficit = target - teamScore(captain) + 1;
    if (deficit <= 0 || table.length >= LINEUP_LIMIT) return;
    const hand = [...helper.hand].filter(card => Number(card.bonus) > 0);
    let best;
    for (let mask = 1; mask < (1 << hand.length); mask++) {
        const cards = hand.filter((card, index) => mask & (1 << index));
        if (table.length + cards.length > LINEUP_LIMIT) continue;
        const lineup = new Set(table);
        let peakStake = 0;
        for (const card of cards) {
            peakStake = Math.max(peakStake, stakeDue(lineup, helper, card, captain.id, captain));
            lineup.add({...card, ownerId: helper.id});
        }
        const gain = matchPlayerLineup(lineup, captain).totalStrength - current;
        const cost = cards.length + peakStake;
        if (peakStake > drawableCount(helper) || gain < deficit) continue;
        if (!best || cost < best.cost || (cost === best.cost && gain > best.gain)) best = {cards, cost, gain};
    }
    return best;
};

const profitableTerms = plan => {
    if (!plan) return;
    const available = availableReward();
    const amount = plan.cost + 1;
    if (amount > available.open + available.closed) return;
    const open = Math.max(amount - available.closed, Math.min(available.open, Math.floor(amount / 2)));
    return {open, closed: amount - open};
};

const canNegotiate = ({captain, helper, turn, invasion}) => win77.game.turn === turn &&
    win77.game.invasion === invasion && canAskHelp(captain) && eligibleHelper(captain, helper);

const acceptOffer = (negotiation, terms) => {
    const {captain, helper} = negotiation;
    if (!canNegotiate(negotiation) || !legalTerms(terms)) return closePopup();
    const plan = helper.bot && candidateLineup(captain, helper);
    if (helper.bot && !plan) return closePopup();
    closePopup();
    (win77.game.event.helpDeals ??= new Map()).set(captain.id, {captain: captain.id, helper: helper.id, ...terms});
    win77.switchPlayer(helper.id);
    if (helper.bot) {
        for (const card of plan.cards) playSound(card, helper.hand);
        finishHelp();
    } else updHand();
};

const rewardFields = (parent, terms, onChange = () => {}) => {
    const limits = availableReward();
    const controls = [["open", "Open sound", "Face-up cards go to discard."],
        ["closed", "Closed sound", "Face-down cards from the stakes."]].map(([key, label, description]) => {
        const group = document.createElement("fieldset");
        group.className = "help-offer-term";
        const legend = document.createElement("legend");
        legend.textContent = label;
        const detail = document.createElement("small");
        detail.id = `help-${key}-description`;
        detail.textContent = `${description} ${limits[key]} available.`;
        const input = document.createElement("input");
        Object.assign(input, {type: "number", min: "0", max: String(limits[key]), step: "1", value: String(terms[key]), required: true});
        input.setAttribute("aria-label", label);
        input.setAttribute("aria-describedby", detail.id);
        const row = document.createElement("div");
        row.className = "help-offer-stepper";
        const step = (symbol, direction) => {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = symbol;
            button.setAttribute("aria-label", `${direction < 0 ? "Decrease" : "Increase"} ${label}`);
            button.addEventListener("click", () => {
                input.value = Math.max(0, Math.min(limits[key], (input.valueAsNumber || 0) + direction));
                update();
            });
            return button;
        };
        const minus = step("−", -1);
        const plus = step("+", 1);
        function update() {
            const value = input.valueAsNumber;
            minus.disabled = value <= 0;
            plus.disabled = value >= limits[key];
            input.setAttribute("aria-invalid", String(!input.validity.valid));
            onChange();
        }
        input.addEventListener("input", update);
        minus.disabled = terms[key] <= 0;
        plus.disabled = terms[key] >= limits[key];
        row.append(minus, input, plus);
        group.append(legend, detail, row);
        parent.append(group);
        return input;
    });
    return {inputs: controls, read: () => ({open: controls[0].valueAsNumber, closed: controls[1].valueAsNumber})};
};

const showOffer = (negotiation, sender, recipient, terms) => {
    const question = document.createElement("div");
    const title = document.createElement("p");
    title.textContent = `${sender.id} → ${recipient.id} · ${negotiation.helper.id}'s share`;
    question.append(title);
    const {read: draft} = rewardFields(question, terms, updateActions);
    const status = document.createElement("p");
    status.className = "help-trade-status";
    status.setAttribute("role", "status");
    question.append(status);
    const changed = () => draft().open !== terms.open || draft().closed !== terms.closed;
    const isOpen = document.querySelector(".mfp-content .help-offer");
    if (!isOpen) closePopup();
    dialog.init({question, answers: [
        {text: "Accept", action: () => acceptOffer(negotiation, terms)},
        {text: "Decline", action: closePopup},
        {text: "Trade", action: () => sendOffer(negotiation, recipient, sender, draft())}
    ]});
    const panel = document.querySelector("#dialog-popup .win77-dialog");
    panel.classList.add("help-offer");
    const [accept, , trade] = panel.querySelectorAll(".js-answer");
    function updateActions() {
        accept.disabled = changed();
        trade.hidden = !changed();
        const valid = legalTerms(draft());
        trade.disabled = !valid;
        status.textContent = !valid ? "Choose whole numbers within the available amounts. Offer at least one card."
            : changed() ? "Trade sends these amounts as a counteroffer." : "";
    }
    updateActions();
    if (!isOpen) openPopup("#dialog-popup", {afterClose: () => win77.resumeBotTurn?.()});
};

const sendOffer = (negotiation, sender, recipient, terms) => {
    if (!canNegotiate(negotiation) || !legalTerms(terms)) return false;
    if (!recipient.bot) {
        showOffer(negotiation, sender, recipient, terms);
        return true;
    }
    const {captain, helper} = negotiation;
    const plan = candidateLineup(captain, helper);
    const counter = profitableTerms(plan);
    if (!counter) {
        const notice = document.querySelector(".js-lineup-notice");
        if (notice) notice.textContent = `${recipient.id} declined.`;
        if (document.querySelector(".mfp-content .help-offer")) closePopup();
        return false;
    }
    const total = terms.open + terms.closed;
    const bank = availableReward();
    const acceptable = total > plan.cost &&
        (recipient === helper || total <= Math.max(plan.cost + 1, Math.floor((bank.open + bank.closed) / 2)));
    if (acceptable) acceptOffer(negotiation, terms);
    else showOffer(negotiation, recipient, sender, counter);
    return true;
};

const inviteHelper = (captain, helper, open, closed) => {
    const {turn, invasion} = win77.game;
    return sendOffer({captain, helper, turn, invasion}, captain, helper, {open, closed});
};

const finishHelp = () => {
    const captain = helpCaptain(win77.game.player.id);
    if (!captain) return;
    win77.switchPlayer(captain);
    win77.resumeBotTurn?.();
};

const canOfferHelp = () => {
    const {game, router} = win77;
    const human = win77.findPlayerObj(router.botMatch?.humanId);
    return Boolean(game.player.bot && canAskHelp(game.player) && eligibleHelper(game.player, human));
};

const requestHelp = (offering = false) => {
    const captain = win77.game.player;
    if (offering ? !canOfferHelp() : !canAskHelp(captain)) return;
    const human = offering && win77.findPlayerObj(win77.router.botMatch.humanId);
    const form = document.createElement("form");
    form.className = "help-trade-form";
    const heading = document.createElement("p");
    heading.textContent = offering ? `OFFER HELP · ${captain.id}` : "HELP";
    form.append(heading);
    let playerField;
    if (!offering) {
        const label = document.createElement("label");
        label.textContent = "Player";
        playerField = document.createElement("input");
        playerField.required = true;
        label.append(playerField);
        form.append(label);
    }
    const status = document.createElement("div");
    status.setAttribute("role", "status");
    const submit = document.createElement("button");
    submit.textContent = "Send";
    const reward = rewardFields(form, {open: 0, closed: 0}, () => {
        submit.disabled = !legalTerms(reward.read());
        status.textContent = "";
    });
    submit.disabled = true;
    form.append(submit, status);
    form.addEventListener("submit", event => {
        event.preventDefault();
        const {open, closed} = reward.read();
        const {turn, invasion} = win77.game;
        const accepted = offering
            ? sendOffer({captain, helper: human, turn, invasion}, human, captain, {open, closed})
            : inviteHelper(captain, [...win77.lobby].find(player =>
                player.id.toLowerCase() === playerField.value.trim().toLowerCase()), open, closed);
        if (!accepted) {
            status.textContent = "Offer declined or unavailable.";
        }
    });
    dialog.init({question: form, answers: []});
    const release = offering ? holdMatchClock() : undefined;
    openPopup("#dialog-popup", release ? {afterClose: release} : undefined);
    (playerField ?? reward.inputs[0]).focus();
};

const tryBotHelp = captain => {
    if (!canAskHelp(captain) || captain.botHelpTurn === win77.game.turn) return false;
    captain.botHelpTurn = win77.game.turn;
    const offers = [...win77.lobby].filter(helper => eligibleHelper(captain, helper)).flatMap(helper => {
        const plan = candidateLineup(captain, helper);
        const terms = profitableTerms(plan);
        return terms ? [{helper, plan, terms}] : [];
    }).sort((a, b) => a.plan.cost - b.plan.cost || b.plan.gain - a.plan.gain);
    const offer = offers[0];
    return !!offer && inviteHelper(captain, offer.helper, offer.terms.open, offer.terms.closed);
};

const offerHelp = () => requestHelp(true);

export { helpDeal, helpCaptain, helpPartner, teamScore, canAskHelp, requestHelp, inviteHelper, finishHelp, tryBotHelp,
    canOfferHelp, offerHelp };
