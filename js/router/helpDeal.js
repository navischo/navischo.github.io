import { win77 } from "../dne-cli.js";
import { expectationFor } from "../cards/matchDJs.js";
import { drawableCount } from "../cards/playerDeck.js";
import { LINEUP_LIMIT, stakeDue } from "../cards/lineupSlots.js";
import { matchPlayerLineup } from "../utils/matchGenreBonus.js";
import { playSound, updHand } from "../cards/dom.cards.js";
import { openPopup, closePopup } from "../popup/dom.popup.jquery.js";
import { initNokiaPopup } from "../hud/nokia.hud.js";

const helpDeal = id => win77.game.event.helpDeals?.get(id);
const helpCaptain = id => [...(win77.game.event.helpDeals?.values() ?? [])].find(deal => deal.helper === id)?.captain;
const teamScore = player => player.score + (win77.findPlayerObj(helpDeal(player.id)?.helper)?.score ?? 0);
const sideTable = id => win77.game.invasion?.invader === id ? win77.game.invasion.table : win77.game.table;

const canAskHelp = captain => {
    const {game, router} = win77;
    const {invasion, event} = game;
    if (!router.botMatch || router.currentPipe?.stepId !== "easy-lineup" || game.over ||
        (event.rave && event.rave.status !== "complete") || event.defeatedLineup ||
        captain !== game.player || router.playersQueue.length < 3 || helpDeal(captain.id) || helpCaptain(captain.id)) return false;
    const host = invasion?.host ?? router.currentPlayerInQueue;
    if (captain.id === host) return true;
    return captain.id === invasion?.invader && router.playersQueue.length >= 4 && Boolean(helpDeal(host));
};

const eligibleHelper = (captain, helper) => {
    const {game, router} = win77;
    return helper && helper !== captain && !helper.finished && helper.id !== router.currentPlayerInQueue &&
        helper.id !== game.invasion?.host && helper.id !== game.invasion?.invader &&
        !helpCaptain(helper.id) && !helpDeal(helper.id);
};

const legalTerms = (open, closed) => {
    const {game} = win77;
    const visible = game.table.size + (game.invasion?.table?.size ?? 0) + (game.event.trends?.size ?? 0) + (game.jackpot?.size ?? 0);
    const bank = [game.player, ...win77.lobby].reduce((total, player) => total + player.stakes.size, 0);
    return Number.isSafeInteger(open) && open >= 0 && open <= visible &&
        Number.isSafeInteger(closed) && closed >= 0 && closed <= bank && open + closed > 0;
};

const candidateLineup = (captain, helper, terms) => {
    const {game} = win77;
    const table = sideTable(captain.id);
    const current = matchPlayerLineup(table, captain).totalStrength;
    const opponentId = game.invasion &&
        (game.invasion.host === captain.id ? game.invasion.invader : game.invasion.host);
    const opponent = opponentId && win77.findPlayerObj(opponentId);
    const target = Math.max(expectationFor(captain), opponent ? teamScore(opponent) : 0);
    if (teamScore(captain) > target || table.size >= LINEUP_LIMIT || captain.balance.skillPoints >= 9) return [];
    const hand = [...helper.hand].filter(card => Number(card.bonus) > 0);
    let best;
    for (let mask = 1; mask < (1 << hand.length); mask++) {
        const cards = hand.filter((card, index) => mask & (1 << index));
        if (table.size + cards.length > LINEUP_LIMIT) continue;
        const lineup = new Set(table);
        let peakStake = 0;
        for (const card of cards) {
            peakStake = Math.max(peakStake, stakeDue(lineup, helper, card, captain.id));
            lineup.add(card);
        }
        const gain = matchPlayerLineup(lineup, captain).totalStrength - current;
        const cost = cards.length + peakStake;
        if (peakStake > drawableCount(helper) || terms.open + terms.closed < cost ||
            teamScore(captain) + gain <= target) continue;
        if (!best || cost < best.cost || (cost === best.cost && gain > best.gain)) best = {cards, cost, gain};
    }
    return best?.cards ?? [];
};

const inviteHelper = (captain, helper, open, closed) => {
    if (!canAskHelp(captain) || !eligibleHelper(captain, helper) || !legalTerms(open, closed)) return false;
    const deal = {captain: captain.id, helper: helper.id, open, closed};
    const cards = helper.bot ? candidateLineup(captain, helper, deal) : [];
    if (helper.bot && !cards.length) return false;
    const accept = () => {
        if (!canAskHelp(captain) || !eligibleHelper(captain, helper)) return;
        (win77.game.event.helpDeals ??= new Map()).set(captain.id, deal);
        win77.switchPlayer(helper.id);
        if (helper.bot) {
            for (const card of cards) playSound(card, helper.hand);
            finishHelp();
        } else updHand();
    };
    if (helper.bot) {
        closePopup();
        accept();
    } else {
        const dialog = document.createElement("dialog");
        dialog.className = "dj-modal";
        const text = document.createElement("p");
        text.textContent = `${captain.id} asks for help. Your share: ${open} open, ${closed} closed.`;
        dialog.append(text);
        for (const [label, action] of [["Accept", accept], ["Decline", () => {}]]) {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = label;
            button.addEventListener("click", () => { dialog.close(); action(); });
            dialog.append(button);
        }
        dialog.addEventListener("close", () => {
            dialog.remove();
            win77.resumeBotTurn?.();
        }, {once: true});
        document.body.append(dialog);
        dialog.showModal();
    }
    return true;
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
    document.querySelector("#nokia-popup").replaceChildren();
    initNokiaPopup({title: "HELP", items: []});
    const menu = document.querySelector("#nokia-popup .menu");
    menu.closest(".nokia-area").classList.add("help-phone");
    const form = document.createElement("form");
    form.className = "mm-dial";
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
    menu.append(form);
    form.addEventListener("submit", event => {
        event.preventDefault();
        const helper = [...win77.lobby].find(player => player.id.toLowerCase() === fields[0].value.trim().toLowerCase());
        if (!inviteHelper(captain, helper, fields[1].valueAsNumber, fields[2].valueAsNumber)) {
            status.textContent = "Offer declined or unavailable.";
        }
    });
    openPopup("#nokia-popup");
    fields[0].focus();
};

const tryBotHelp = captain => {
    if (!canAskHelp(captain) || captain.botHelpTurn === win77.game.turn) return false;
    captain.botHelpTurn = win77.game.turn;
    for (const helper of win77.lobby) {
        if (!eligibleHelper(captain, helper)) continue;
        for (const [open, closed] of [[1, 1], [2, 1], [2, 2]]) {
            if (!helper.bot && !helper.hand.size) continue;
            if (inviteHelper(captain, helper, open, closed)) return true;
        }
    }
    return false;
};

export { helpDeal, helpCaptain, teamScore, canAskHelp, requestHelp, inviteHelper, finishHelp, tryBotHelp };
