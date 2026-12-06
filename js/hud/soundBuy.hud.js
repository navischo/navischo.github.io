import { win77 } from "../dne-cli.js";
import { HAND_LIMIT, takeTop } from "../cards/playerDeck.js";
import { updHand } from "../cards/dom.cards.js";
import { closePopup, openPopup } from "../popup/dom.popup.jquery.js";

const canBuySound = () => {
    const { player, table, event, invasion } = win77.game;
    const step = win77.router.currentPipe?.stepId;
    return !win77.game.over && !player.bot && !player.finished && player.id === win77.router.currentPlayerInQueue && !invasion &&
        !player.buyOffer && !table.size &&
        (!event.rave || event.rave.status === "complete") &&
        (!step || step === "easy-prepare" || step === "easy-lineup") &&
        player.soundBuyTurn !== win77.game.turn && player.balance.skillPoints >= 1 &&
        (player.deck.length > 0 || (player.deckPhase === "first" && player.discard.size > 0));
};

const openSoundBuy = () => {
    if (!canBuySound()) return;
    const player = win77.game.player;
    const offer = new Set(takeTop(player, 3));
    player.buyOffer = offer;
    player.soundBuyTurn = win77.game.turn;
    win77.getSkillPointsFromPlayer(1);
    win77.updBalanceHUD();

    const parent = document.querySelector("#dialog-popup");
    const form = document.createElement("form");
    form.className = "win77-dialog";
    const addChoices = (heading, cards) => {
        const group = document.createElement("fieldset");
        const legend = document.createElement("legend");
        legend.textContent = heading;
        group.append(legend);
        form.append(group);
        return [...cards].map(card => {
            const label = document.createElement("label");
            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            label.append(checkbox, document.createTextNode(" " + card.name.replace(/<[^>]*>/g, "")));
            group.append(label, document.createElement("br"));
            return { card, checkbox };
        });
    };
    const kept = addChoices("Keep from the deck", offer);
    const discarded = addChoices("Discard from your hand", player.hand);
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    const submit = document.createElement("button");
    submit.textContent = "Confirm";
    form.append(status, submit);
    parent.replaceChildren(form);

    const finish = () => {
        if (!player.buyOffer) return;
        offer.forEach(card => win77.moveSoundToPlayer(card.id, offer, player, "discard"));
        delete player.buyOffer;
        win77.checkDeckAfterAction(player);
        if (win77.game.player === player) {
            win77.updSoulStakeHUD();
            updHand();
        }
    };

    form.addEventListener("submit", event => {
        event.preventDefault();
        if (!player.buyOffer || player !== win77.game.player) return;
        const toDiscard = discarded.filter(({card, checkbox}) => checkbox.checked && player.hand.has(card));
        const toKeep = kept.filter(({checkbox}) => checkbox.checked);
        if (player.hand.size - toDiscard.length + toKeep.length > HAND_LIMIT) {
            status.textContent = "You can keep up to five cards in your hand.";
            return;
        }
        toDiscard.forEach(({card}) => win77.moveSoundToPlayer(card.id, player.hand, player, "discard"));
        toKeep.forEach(({card}) => win77.moveSoundToPlayer(card.id, offer, player, "hand"));
        finish();
        closePopup();
    });

    openPopup("#dialog-popup", {close: finish});
};

export { canBuySound, openSoundBuy };
