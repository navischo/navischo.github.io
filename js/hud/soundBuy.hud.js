import { win77 } from "../dne-cli.js";
import { HAND_LIMIT, drawableCount, moveSound, takeTop } from "../cards/playerDeck.js";
import { updHand } from "../cards/dom.cards.js";
import { createRewardStack } from "../utils/giveCardsReward.js";

const canBuySound = () => {
    const { player, table, event, invasion } = win77.game;
    const step = win77.router.currentPipe?.stepId;
    return !win77.game.over && !player.bot && !player.finished && player.id === win77.router.currentPlayerInQueue && !invasion &&
        !player.buyOffer && !table.size &&
        (!event.rave || event.rave.status === "complete") &&
        (!step || step === "easy-prepare" || step === "easy-lineup") &&
        player.soundBuyTurn !== win77.game.turn && player.balance.skillPoints >= 1 &&
        drawableCount(player) >= 3;
};

const openSoundBuy = () => {
    if (!canBuySound()) return;
    const player = win77.game.player;
    const offer = new Set(takeTop(player, 3));
    player.buyOffer = offer;
    player.soundBuyTurn = win77.game.turn;
    win77.getSkillPointsFromPlayer(1);
    win77.updBalanceHUD();

    const screen = document.createElement("dialog");
    screen.className = "dj-modal sound-buy-screen";
    screen.setAttribute("aria-label", "Buy sound");
    document.body.append(screen);
    let stack;
    let showHand = false;

    const finish = () => {
        if (player.buyOffer !== offer) return;
        stack?.destroy();
        for (const card of offer) moveSound(card, offer, player, "discard");
        delete player.buyOffer;
        screen.remove();
        win77.checkDeckAfterAction(player);
        win77.updBalanceHUD();
        updHand();
    };
    screen.addEventListener("close", finish, {once: true});

    const render = () => {
        stack?.destroy();
        screen.replaceChildren();
        const title = document.createElement("h2");
        title.textContent = showHand
            ? player.hand.size >= HAND_LIMIT ? "Make room in hand" : `Hand · ${player.hand.size}/${HAND_LIMIT}`
            : "Buy sound";
        screen.append(title);
        const cards = showHand ? player.hand : offer;
        const controls = document.createElement("div");
        controls.className = "reward-controls reward-actions";
        const button = (label, action) => {
            const node = document.createElement("button");
            node.type = "button";
            node.className = "menu-action";
            node.textContent = label;
            node.addEventListener("click", action);
            controls.append(node);
            return node;
        };
        const distribute = (card, destination) => {
            if (!card || !moveSound(card, cards, player, destination)) return;
            win77.updDeckHUD();
            updHand();
            if (showHand && player.hand.size < HAND_LIMIT) showHand = false;
            if (!offer.size) finish();
            else render();
        };
        stack = createRewardStack(screen, title.textContent, cards, face => {
            face.classList.add("reward-banger-face");
            return face;
        }, card => distribute(card, showHand ? "discard" : "hand"));
        const activeCard = () => stack.entries.get(stack.activeSlide());
        if (!showHand) button("Take", () => distribute(activeCard(), "hand")).disabled = player.hand.size >= HAND_LIMIT;
        button("Drop", () => distribute(activeCard(), "discard"));
        button("‹", () => stack.swiper.slidePrev());
        button("›", () => stack.swiper.slideNext());
        if (showHand || player.hand.size) button(showHand ? "Offer" : "Hand", () => { showHand = !showHand; render(); });
        button("Done", finish);
        screen.append(controls);
    };
    screen.showModal();
    render();
};

export { canBuySound, openSoundBuy };
