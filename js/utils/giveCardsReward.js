import { win77 } from "../dne-cli.js";
import { HAND_LIMIT } from "../cards/playerDeck.js";
import { getCardElement } from "../cards/template.cards.js";
import { updHand } from "../cards/dom.cards.js";
import { finishRoundForPlayer } from "./finishRoundForPlayer.js";
import { bangerChoices, settleOpenSound } from "./selectCardToSave.js";
import { PAGE_NAMES } from "../router/const.router.js";

const SOUL_ICON = "💎";

const makeButton = (parent, label, action) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", event => {
        if (event.detail <= 1) action();
    });
    parent.append(button);
    return button;
};

const animateSoul = progress => {
    const target = document.querySelector(".js-skill-points-balance");
    if (!target || !progress.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = progress.getBoundingClientRect();
    const end = target.getBoundingClientRect();
    const diamond = document.createElement("span");
    diamond.className = "reward-flying-soul";
    diamond.textContent = SOUL_ICON;
    diamond.style.left = start.left + start.width / 2 + "px";
    diamond.style.top = start.top + "px";
    document.body.append(diamond);
    const dx = end.left + end.width / 2 - start.left - start.width / 2;
    const dy = end.top - start.top;
    const flight = diamond.animate([
        {transform: "translateX(-50%)"},
        {transform: "translate(" + dx + "px, " + dy + "px) scale(.5)", opacity: .35}
    ], {duration: 480, easing: "ease-in"});
    flight.finished.then(() => diamond.remove(), () => diamond.remove());
};

const drawClosedSound = (screen, reward, finish) => {
    screen.replaceChildren();
    if (!reward.closedCards.size) {
        finish();
        return;
    }

    const top = document.createElement("div");
    top.className = "reward-controls";
    screen.append(top);
    const progress = document.createElement("span");
    progress.className = "score reward-progress";
    progress.setAttribute("role", "status");
    const bottom = makeButton(top, "Put under deck", () => distribute("deck"));
    top.append(progress);

    const stack = document.createElement("div");
    stack.className = "swiper reward-stack";
    stack.setAttribute("aria-label", "Sound rewards");
    const wrapper = document.createElement("div");
    wrapper.className = "swiper-wrapper";
    stack.append(wrapper);
    screen.append(stack);
    const controls = document.createElement("div");
    controls.className = "reward-controls reward-actions";
    screen.append(controls);
    const take = makeButton(controls, "Take", () => distribute("hand"));
    const drop = makeButton(controls, "Drop", () => distribute("discard"));

    const cards = new Map();
    const revealed = new Set();
    for (const card of reward.closedCards) {
        const slide = document.createElement("div");
        slide.className = "swiper-slide";
        const flip = document.createElement("div");
        flip.className = "reward-flip";
        const back = document.createElement("button");
        back.type = "button";
        back.className = "reward-back";
        back.setAttribute("aria-label", "Reveal card");
        back.textContent = "DNE";
        const face = getCardElement(card);
        face.classList.add("reward-face");
        face.setAttribute("aria-hidden", "true");
        flip.append(back, face);
        slide.append(flip);
        wrapper.append(slide);
        cards.set(slide, card);
        back.addEventListener("click", () => {
            if (!swiper.allowClick || swiper.animating || activeSlide() !== slide ||
                !reward.closedCards.has(card) || revealed.has(card)) return;
            revealed.add(card);
            flip.classList.add("--revealed");
            face.setAttribute("aria-hidden", "false");
            back.disabled = true;
            updateControls();
            (take.disabled ? drop : take).focus({preventScroll: true});
        });
    }

    const swiper = new Swiper(stack, {
        effect: "cards",
        grabCursor: true,
        preventClicks: true,
        focusableElements: "input, select, option, textarea, video, label"
    });
    const activeSlide = () => swiper.slides[swiper.activeIndex];
    let locked = false;
    let clearDiamond;
    const updateControls = () => {
        const active = activeSlide();
        const open = revealed.has(cards.get(active));
        for (const slide of swiper.slides) {
            slide.querySelector(".reward-back").tabIndex = slide === active && !revealed.has(cards.get(slide)) ? 0 : -1;
        }
        bottom.hidden = open;
        controls.hidden = !open;
        drop.disabled = locked || !open;
        take.disabled = drop.disabled || reward.owner.hand.size >= HAND_LIMIT;
        bottom.disabled = locked || open || !active;
        bottom.title = reward.owner.balance.skillPoints >= 9 ? "Soul limit reached" : "";
    };

    function distribute(destination) {
        if (locked || swiper.animating || !screen.isConnected || win77.game.event.rave?.reward !== reward) return;
        const slide = activeSlide();
        const card = cards.get(slide);
        const open = revealed.has(card);
        if (!card || (destination === "deck") === open) return;
        locked = true;
        if (!win77.moveSoundToPlayer(card.id, reward.closedCards, reward.owner, destination)) {
            locked = false;
            updateControls();
            return;
        }
        if (destination === "deck" && reward.owner.balance.skillPoints < 9) {
            reward.exchanged++;
            if (reward.exchanged === 3) {
                reward.exchanged = 0;
                reward.owner.balance.skillPoints++;
                win77.updBalanceHUD();
                progress.textContent = SOUL_ICON;
                animateSoul(progress);
                clearTimeout(clearDiamond);
                clearDiamond = setTimeout(() => {
                    if (progress.textContent === SOUL_ICON) progress.textContent = "";
                }, 480);
            } else {
                progress.textContent = reward.exchanged + "/3";
            }
        }
        cards.delete(slide);
        if (!reward.closedCards.size) {
            swiper.destroy();
            finish();
            return;
        }
        swiper.removeSlide(swiper.activeIndex);
        updateControls();
        requestAnimationFrame(() => {
            locked = false;
            if (screen.isConnected) updateControls();
        });
    }

    stack.addEventListener("keydown", event => {
        if (event.key === "ArrowLeft") swiper.slidePrev();
        if (event.key === "ArrowRight") swiper.slideNext();
    });
    swiper.on("slideChange", updateControls);
    updateControls();
};

const drawCardsReward = rave => {
    const { game } = win77;
    if (game.event.rave !== rave || rave.status !== "reward" || rave.reward.presented) return;
    const reward = rave.reward;
    reward.presented = true;
    const screen = document.createElement("section");
    screen.id = "cards-reward";
    screen.className = "cards-reward --visible";
    screen.setAttribute("role", "dialog");
    screen.setAttribute("aria-modal", "true");
    screen.setAttribute("aria-label", "Rave rewards");

    const finish = () => {
        if (game.event.rave !== rave || rave.status !== "reward" || reward.openCards.size || reward.closedCards.size) return;
        screen.remove();
        reward.exchanged = 0;
        for (const card of reward.monsterCards ?? []) {
            win77.moveSoundToPlayer(card.id, reward.monsterCards, reward.owner, "hand") ||
                win77.moveSoundToPlayer(card.id, reward.monsterCards, reward.owner, "deck");
        }
        rave.status = "complete";
        if (reward.respawnPlayerId) win77.fillPlayersHand(reward.respawnPlayerId);
        win77.pokeButton.dia.goToPage(PAGE_NAMES.play);
        if (win77.router.matchmaking) {
            win77.router.enableNext();
            updHand();
            if (!rave.guestPhase) win77.router.nextStep();
        } else {
            finishRoundForPlayer();
        }
    };

    const showClosed = selected => {
        if (reward.openSettled) return;
        reward.openSettled = true;
        settleOpenSound(reward, selected);
        if (reward.closedCards.size && !screen.isConnected) document.body.append(screen);
        drawClosedSound(screen, reward, finish);
    };

    const choices = bangerChoices(reward);
    if (!choices.length) {
        showClosed();
        return;
    }
    const title = document.createElement("h2");
    title.textContent = "Choose a banger";
    const options = document.createElement("div");
    options.className = "reward-bangers";
    for (const card of choices) {
        makeButton(options, card.name.replace(/<[^>]*>/g, ""), () => showClosed(card))
            .title = card.limits?.replace(/<[^>]*>/g, "") ?? "";
    }
    makeButton(options, "Skip", () => showClosed());
    screen.append(title, options);
    document.body.append(screen);
};

export { drawCardsReward };
