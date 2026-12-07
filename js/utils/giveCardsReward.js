import { moveSound } from "../cards/playerDeck.js";
import { afterMatchReward } from "../router/botMatch.js";
import { win77 } from "../dne-cli.js";
import { HAND_LIMIT } from "../cards/playerDeck.js";
import { awardSouls, soulRoom } from "../cards/soulStakes.js";
import { getCardElement, getSoundBack } from "../cards/template.cards.js";
import { updHand } from "../cards/dom.cards.js";
import { finishRoundForPlayer } from "./finishRoundForPlayer.js";
import { bangerChoices, settleOpenSound } from "./selectCardToSave.js";
import { PAGE_NAMES } from "../router/const.router.js";

const SOUL_ICON = "💎";

const makeButton = (parent, label, action) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "menu-action";
    button.textContent = label;
    button.addEventListener("click", event => {
        if (event.detail <= 1) action();
    });
    parent.append(button);
    return button;
};

const drawRewardTitle = (screen, label) => {
    const title = document.createElement("h2");
    title.id = "cards-reward-title";
    title.className = "reward-title rts-title";
    title.textContent = label;
    screen.setAttribute("aria-labelledby", title.id);
    screen.append(title);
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

const createRewardStack = (parent, label, cards, makeFace, onActivate) => {
    const root = document.createElement("div");
    root.className = "swiper reward-stack";
    root.setAttribute("aria-label", label);
    const wrapper = document.createElement("div");
    wrapper.className = "swiper-wrapper";
    root.append(wrapper);
    parent.append(root);

    const entries = new Map();
    for (const card of cards) {
        const slide = document.createElement("div");
        slide.className = "swiper-slide";
        const face = getCardElement(card);
        face.querySelector(".js-card-controls")?.remove();
        for (const link of face.querySelectorAll("a[href]")) link.removeAttribute("href");
        const presentation = makeFace(face, card);
        slide.append(presentation);
        wrapper.append(slide);
        entries.set(slide, card);
        presentation.tabIndex = -1;
    }

    const swiper = new Swiper(root, {
        effect: "cards",
        grabCursor: true,
        preventClicks: true,
        focusableElements: "input, select, option, textarea, video, label"
    });
    const activeSlide = () => swiper.slides[swiper.activeIndex];
    const controller = new AbortController();
    const activate = event => {
        const slide = event.target.closest(".swiper-slide");
        if (slide && slide === activeSlide() && swiper.allowClick && !swiper.animating) onActivate(entries.get(slide), slide);
    };
    const keydown = event => {
        if (event.key === "ArrowLeft") swiper.slidePrev();
        if (event.key === "ArrowRight") swiper.slideNext();
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            activate(event);
        }
    };
    root.addEventListener("click", activate, {signal: controller.signal});
    root.addEventListener("keydown", keydown, {signal: controller.signal});

    const updateTabOrder = () => {
        for (const slide of swiper.slides) slide.firstElementChild.tabIndex = slide === activeSlide() ? 0 : -1;
    };
    swiper.on("slideChange", updateTabOrder);
    updateTabOrder();

    return {
        swiper, activeSlide, entries,
        destroy() {
            controller.abort();
            swiper.destroy();
        }
    };
};

const drawClosedSound = (screen, reward, finish, mainReward = reward) => {
    screen.replaceChildren();
    if (!reward.closedCards.size) {
        finish();
        return;
    }

    drawRewardTitle(screen, "Distribute rewards");
    const top = document.createElement("div");
    top.className = "reward-controls";
    screen.append(top);
    const progress = document.createElement("span");
    progress.className = "score reward-progress";
    progress.setAttribute("role", "status");
    const bottom = makeButton(top, "Put under deck", () => distribute("deck"));
    top.append(progress);

    const revealed = new Set();
    const stack = createRewardStack(screen, "Sound rewards", reward.closedCards, face => {
        const flip = document.createElement("div");
        flip.className = "reward-flip";
        flip.setAttribute("role", "button");
        flip.setAttribute("aria-label", "Reveal card");
        const back = getSoundBack();
        back.classList.add("reward-back");
        face.classList.add("reward-face");
        face.setAttribute("aria-hidden", "true");
        flip.append(back, face);
        return flip;
    }, (card, slide) => {
        if (!reward.closedCards.has(card)) return;
        if (revealed.has(card)) {
            distribute(reward.owner.hand.size < HAND_LIMIT ? "hand" : "discard");
            return;
        }
        revealed.add(card);
        const flip = slide.firstElementChild;
        flip.classList.add("--revealed");
        flip.setAttribute("role", "button");
        flip.setAttribute("aria-label", "Take or discard card");
        flip.querySelector(".reward-face").setAttribute("aria-hidden", "false");
        updateControls();
        (take.disabled ? drop : take).focus({preventScroll: true});
    });

    const {swiper, activeSlide, entries: cards} = stack;
    const controls = document.createElement("div");
    controls.className = "reward-controls reward-actions";
    screen.insertBefore(controls, swiper.el);
    const take = makeButton(controls, "Take", () => distribute("hand"));
    const drop = makeButton(controls, "Drop", () => distribute("discard"));
    let locked = false;
    let clearDiamond;
    const updateControls = () => {
        const active = activeSlide();
        const open = revealed.has(cards.get(active));
        for (const slide of swiper.slides) {
            slide.firstElementChild.tabIndex = slide === active ? 0 : -1;
        }
        bottom.hidden = open;
        controls.hidden = !open;
        drop.disabled = locked || !open;
        take.disabled = drop.disabled || reward.owner.hand.size >= HAND_LIMIT;
        bottom.disabled = locked || open || !active;
        bottom.title = soulRoom(reward.owner) ? "" : "Soul limit reached";
    };

    const canDistribute = () => !locked && !swiper.animating && screen.isConnected &&
        win77.game.event.rave?.reward === mainReward;

    const moveReward = (card, destination) => {
        if (!moveSound(card, reward.closedCards, reward.owner, destination)) return false;
        win77.updDeckHUD();
        if (destination === "deck" && soulRoom(reward.owner)) {
            reward.exchanged++;
            if (reward.exchanged === 3) {
                reward.exchanged = 0;
                awardSouls(reward.owner, 1);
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
        return true;
    };

    const onBackdrop = event => {
        if (event.target !== screen || !canDistribute()) return;
        locked = true;
        for (const card of [...reward.closedCards]) {
            const destination = !revealed.has(card) ? "deck" : reward.owner.hand.size < HAND_LIMIT ? "hand" : "discard";
            moveReward(card, destination);
        }
        complete();
    };
    screen.addEventListener("click", onBackdrop);

    const complete = () => {
        screen.removeEventListener("click", onBackdrop);
        clearTimeout(clearDiamond);
        stack.destroy();
        finish();
    };

    function distribute(destination) {
        if (!canDistribute()) return;
        const slide = activeSlide();
        const card = cards.get(slide);
        if (!card || (destination === "deck") === revealed.has(card)) return;
        locked = true;
        if (!moveReward(card, destination)) {
            locked = false;
            updateControls();
            return;
        }
        if (destination === "hand" && reward.owner === win77.game.player) updHand();
        cards.delete(slide);
        if (!reward.closedCards.size) {
            complete();
            return;
        }
        swiper.removeSlide(swiper.activeIndex);
        updateControls();
        requestAnimationFrame(() => {
            locked = false;
            if (screen.isConnected) updateControls();
        });
    }

    swiper.on("slideChange", updateControls);
    updateControls();
};

const settleBotClosed = (owner, cards) => {
    let exchanged = 0;
    const exchange = Math.min(Math.floor(cards.size / 3), soulRoom(owner)) * 3;
    for (const card of cards) {
        const destination = exchanged++ < exchange ? "deck" : "hand";
        moveSound(card, cards, owner, destination) || moveSound(card, cards, owner, "deck");
    }
    awardSouls(owner, exchange / 3);
};

const draftHelpSound = (screen, reward, helper, done) => {
    const {owner, openCards} = reward;
    let helperPicks = Math.min(reward.deal.open, openCards.size);
    let helperTurn = true;

    const take = (player, card) => {
        if (!moveSound(card, openCards, player, "hand")) moveSound(card, openCards, player, "discard");
        if (player === helper) helperPicks--;
        if (player === win77.game.player) updHand();
        win77.updDeckHUD();
        helperTurn = !helperTurn;
    };

    const next = () => {
        while (openCards.size) {
            const player = helperTurn && helperPicks > 0 ? helper : owner;
            if (player === owner && openCards.size <= helperPicks) {
                helperTurn = true;
                continue;
            }
            if (player.bot) {
                const card = [...openCards].sort((a, b) => (Number(b.bonus) || 0) - (Number(a.bonus) || 0))[0];
                take(player, card);
                continue;
            }
            if (!screen.isConnected) document.body.append(screen);
            screen.replaceChildren();
            drawRewardTitle(screen, `${player.id} · Choose open sound`);
            const stack = createRewardStack(screen, "Open sound", openCards, face => {
                face.classList.add("reward-banger-face");
                return face;
            }, card => {
                stack.destroy();
                take(player, card);
                next();
            });
            const nav = document.createElement("div");
            nav.className = "reward-controls reward-actions";
            makeButton(nav, "‹", () => stack.swiper.slidePrev());
            makeButton(nav, "›", () => stack.swiper.slideNext());
            screen.append(nav);
            return;
        }
        settleOpenSound(reward);
        done();
    };
    next();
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

    const hand = !reward.owner.bot && reward.owner === game.player && document.querySelector("#bottom-hand");
    const handAnchor = hand && document.createComment("reward hand");
    if (handAnchor) {
        hand.before(handAnchor);
        document.body.append(hand);
    }

    const finish = () => {
        if (game.event.rave !== rave || rave.status !== "reward" || reward.openCards.size || reward.closedCards.size) return;
        screen.remove();
        if (handAnchor) handAnchor.replaceWith(hand);
        reward.exchanged = 0;
        for (const card of reward.monsterCards ?? []) {
            win77.moveSoundToPlayer(card.id, reward.monsterCards, reward.owner, "hand") ||
                win77.moveSoundToPlayer(card.id, reward.monsterCards, reward.owner, "deck");
        }
        rave.status = "complete";
        if (reward.respawnPlayerId) win77.fillPlayersHand(reward.respawnPlayerId);
        win77.pokeButton.dia.goToPage(PAGE_NAMES.play);
        if (win77.router.botMatch) {
            updHand();
            afterMatchReward();
        } else if (win77.router.matchmaking) {
            win77.router.enableNext();
            updHand();
            if (!rave.guestPhase) win77.router.nextStep();
        } else {
            finishRoundForPlayer();
        }
    };

    const helper = reward.deal && win77.findPlayerObj(reward.deal.helper);
    const finishClosed = () => {
        const helperShare = new Set();
        if (helper) {
            for (const card of [...reward.closedCards].slice(0, reward.deal.closed)) {
                reward.closedCards.delete(card);
                card.ownerId = helper.id;
                helperShare.add(card);
            }
        }
        const distribute = (portion, done) => {
            if (!portion.closedCards.size) return done();
            if (portion.owner.bot) {
                settleBotClosed(portion.owner, portion.closedCards);
                return done();
            }
            if (!screen.isConnected) document.body.append(screen);
            drawClosedSound(screen, portion, done, reward);
        };
        distribute(reward, () => {
            if (!helperShare.size) finish();
            else distribute({owner: helper, closedCards: helperShare, exchanged: 0}, finish);
        });
    };
    const showClosed = selected => {
        if (reward.openSettled) return;
        reward.openSettled = true;
        settleOpenSound(reward, selected, Boolean(helper));
        if (selected && reward.owner === game.player) updHand();
        if (helper) draftHelpSound(screen, reward, helper, finishClosed);
        else finishClosed();
    };

    const choices = bangerChoices(reward);
    if (win77.router.botMatch && reward.owner.bot) {
        const best = choices.sort((a, b) => (Number(b.bonus) || 0) - (Number(a.bonus) || 0))[0];
        showClosed(best);
        return;
    }
    if (!choices.length) {
        showClosed();
        return;
    }
    drawRewardTitle(screen, "Choose a banger");
    document.body.append(screen);
    const bangers = createRewardStack(screen, "Choose a banger", choices, (face, card) => {
        face.classList.add("reward-banger-face");
        const source = document.createElement("span");
        source.className = "reward-banger-source";
        source.textContent = reward.sources?.get(card) ?? "";
        face.append(source);
        face.setAttribute("role", "button");
        return face;
    }, select);
    const options = document.createElement("div");
    options.className = "reward-controls";
    makeButton(options, "Skip", () => select());
    screen.append(options);

    function select(card) {
        if (reward.openSettled) return;
        bangers.destroy();
        showClosed(card);
    }
};

export { drawCardsReward, createRewardStack };
