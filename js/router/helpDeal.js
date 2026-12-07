import { win77 } from "../dne-cli.js";
import { expectationFor } from "../cards/matchDJs.js";
import { drawableCount } from "../cards/playerDeck.js";
import { LINEUP_LIMIT, stakeDue } from "../cards/lineupSlots.js";
import { matchPlayerLineup, zeroEffect } from "../utils/matchGenreBonus.js";
import { playSound, updHand } from "../cards/dom.cards.js";
import { openPopup, closePopup } from "../popup/dom.popup.jquery.js";
import { dialog } from "../hud/dialog.hud.js";

const helpDeal = id => win77.game.event.helpDeals?.get(id);
const helpCaptain = id => [...(win77.game.event.helpDeals?.values() ?? [])].find(deal => deal.helper === id)?.captain;
const teamScore = player => player.score + (win77.findPlayerObj(helpDeal(player.id)?.helper)?.score ?? 0);
const sideTable = id => win77.game.invasion?.invader === id ? win77.game.invasion.table : win77.game.table;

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
    return captain.id === invasion?.invader && activePlayers >= 4 && Boolean(helpDeal(host));
};

const eligibleHelper = (captain, helper) => {
    const {game, router} = win77;
    return helper && helper !== captain && !helper.finished && helper.id !== router.currentPlayerInQueue &&
        helper.id !== game.invasion?.host && helper.id !== game.invasion?.invader &&
        !helpCaptain(helper.id) && !helpDeal(helper.id);
};

const availableReward = () => {
    const {game} = win77;
    const open = [...game.table, ...(game.invasion?.table ?? []), ...game.jackpot, ...(game.event.playedZeros ?? [])]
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
    const opponentId = game.invasion &&
        (game.invasion.host === captain.id ? game.invasion.invader : game.invasion.host);
    const opponent = opponentId && win77.findPlayerObj(opponentId);
    const target = Math.max(expectationFor(captain), opponent ? teamScore(opponent) : 0);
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
            peakStake = Math.max(peakStake, stakeDue(lineup, helper, card, captain.id));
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

const showOffer = (negotiation, sender, recipient, terms) => {
    const question = document.createElement("div");
    const title = document.createElement("p");
    title.textContent = `${sender.id} → ${recipient.id} · ${negotiation.helper.id}'s share`;
    question.append(title);
    const fields = {};
    const limits = availableReward();
    for (const [key, label] of [["open", "Open sound"], ["closed", "Closed sound"]]) {
        const row = document.createElement("div");
        row.className = "help-offer-term";
        const text = document.createElement("span");
        text.textContent = label;
        const input = document.createElement("input");
        input.type = "number";
        input.min = 0;
        input.max = limits[key];
        input.value = terms[key];
        input.setAttribute("aria-label", label);
        fields[key] = input;
        const step = (symbol, direction) => {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = symbol;
            button.setAttribute("aria-label", `${direction < 0 ? "Decrease" : "Increase"} ${label}`);
            button.addEventListener("click", () => {
                input.value = Math.max(0, Math.min(limits[key], (input.valueAsNumber || 0) + direction));
                updateActions();
            });
            return button;
        };
        row.append(text, step("−", -1), input, step("+", 1));
        question.append(row);
        input.addEventListener("input", () => updateActions());
    }
    const draft = () => ({open: fields.open.valueAsNumber, closed: fields.closed.valueAsNumber});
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
        trade.disabled = !legalTerms(draft());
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

const requestHelp = () => {
    const captain = win77.game.player;
    if (!canAskHelp(captain)) return;
    const form = document.createElement("form");
    form.className = "mm-dial";
    const heading = document.createElement("p");
    heading.textContent = "HELP";
    form.append(heading);
    const fields = [["Player", "text"], ["Open sound", "number"], ["Closed sound", "number"]].map(([label, type]) => {
        const input = document.createElement("input");
        input.type = type;
        input.placeholder = label;
        input.setAttribute("aria-label", label);
        input.required = true;
        if (type === "number") {
            input.min = "0";
            input.value = "0";
        }
        form.append(input);
        return input;
    });
    const status = document.createElement("div");
    status.setAttribute("role", "status");
    const submit = document.createElement("button");
    submit.textContent = "Send";
    form.append(submit, status);
    form.addEventListener("submit", event => {
        event.preventDefault();
        const helper = [...win77.lobby].find(player => player.id.toLowerCase() === fields[0].value.trim().toLowerCase());
        if (!inviteHelper(captain, helper, fields[1].valueAsNumber, fields[2].valueAsNumber)) {
            status.textContent = "Offer declined or unavailable.";
        }
    });
    dialog.init({question: form, answers: []});
    openPopup("#dialog-popup");
    fields[0].focus();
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

export { helpDeal, helpCaptain, teamScore, canAskHelp, requestHelp, inviteHelper, finishHelp, tryBotHelp };
