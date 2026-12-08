import { djArtPath } from "../cards/djArt.js";
import { contestSides } from "../router/contest.js";
import { win77 } from "../dne-cli.js";
import { getCardElement, getSoundBack } from "../cards/template.cards.js";
import { calculateLineup, updateGenreHighlights } from "../utils/matchGenreBonus.js";
import { arrivingTrends, presentMatchDJ, presentMatchTurn, presentPendingDJ, renderMatchExpectation } from "./matchEffects.hud.js";
import { canPrepare, canVisit, releaseFriend, storeDJSound, summonDJ, summonCost,
    inviteAcquaintance, exposedDJs, talentActions, wantActions, runTalent, runWant, knownDJs,
    befriendDJ, canBefriendDJ } from "../cards/matchDJs.js";

const el = (tag, text, parent, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    parent?.append(node);
    return node;
};
const button = (text, parent, action) => {
    const node = el("button", text, parent, "dj-action");
    node.type = "button";
    node.addEventListener("click", action);
    return node;
};
const refresh = () => {
    win77.pokeButton.dia.renderMatchHand();
    win77.updateMatchRoster();
    renderDJs();
};

const modal = className => {
    const dialog = el("dialog", "", document.body, `dj-modal ${className}`);
    dialog.addEventListener("close", () => dialog.remove(), {once: true});
    return dialog;
};

const select = (title, items, count, label, renderChoice, done, className = "", flexible = false) => {
    if (!count || items.length < count) return;
    const dialog = modal(`dj-select ${className}`);
    const selected = new Set();
    const caption = el("h2", title, dialog);
    const choices = el("div", "", dialog, "dj-choices");
    const update = () => { caption.textContent = `${selected.size}/${count} ${label}`; };
    update();
    const confirm = flexible && button("OK", dialog, () => {
        dialog.close();
        done([...selected]);
    });
    if (confirm) confirm.disabled = true;
    for (const item of items) {
        const choice = button("", choices, () => {
            if (selected.has(item)) selected.delete(item);
            else if (selected.size < count) selected.add(item);
            choice.setAttribute("aria-pressed", String(selected.has(item)));
            update();
            if (confirm) confirm.disabled = !selected.size;
            if (!flexible && selected.size === count) {
                dialog.close();
                done([...selected]);
            }
        });
        renderChoice(choice, item);
        choice.setAttribute("aria-pressed", "false");
    }
    dialog.showModal();
};

const selectSound = (cards, count, done, flexible = false) => {
    const choices = [...cards];
    const hand = document.querySelector("#bottom-hand");
    if (!hand || !count || choices.length < count) return;
    const dialog = el("dialog", "", document.body, "dj-modal dj-hand-select");
    const status = el("h2", "", dialog, "dj-hand-status");
    const placeholder = document.createComment("bottom-hand");
    hand.before(placeholder);
    dialog.append(hand);

    const playingHand = win77.game.player.hand === cards && !win77.game.player.bot;
    const savedChildren = playingHand ? null : [...hand.childNodes];
    const savedLabel = hand.getAttribute("aria-label");
    hand.setAttribute("aria-label", "Choose sound");
    if (savedChildren) hand.replaceChildren(...choices.map(getCardElement));
    if (choices.length > 5) hand.classList.add("dj-hand-scroll");

    const selected = new Set();
    const faces = [...hand.children];
    const previousAttributes = faces.map(face => ["role", "tabindex", "aria-pressed"]
        .map(name => [name, face.getAttribute(name)]));
    const events = new AbortController();
    let confirm;
    const update = () => {
        status.textContent = `Choose ${selected.size}/${count} sound to pay`;
        if (confirm) confirm.disabled = !selected.size;
    };
    const restore = () => {
        if (events.signal.aborted) return;
        events.abort();
        faces.forEach((face, index) => {
            face.classList.remove("dj-sound-choice", "dj-sound-selected");
            for (const [name, value] of previousAttributes[index]) {
                if (value === null) face.removeAttribute(name);
                else face.setAttribute(name, value);
            }
        });
        if (savedChildren) hand.replaceChildren(...savedChildren);
        if (savedLabel === null) hand.removeAttribute("aria-label");
        else hand.setAttribute("aria-label", savedLabel);
        hand.classList.remove("dj-hand-scroll");
        placeholder.replaceWith(hand);
    };
    const commit = () => {
        restore();
        dialog.close();
        done([...selected]);
    };
    if (flexible) confirm = button("OK", dialog, commit);
    faces.forEach(face => {
        face.classList.add("dj-sound-choice");
        face.setAttribute("role", "button");
        face.tabIndex = 0;
        face.setAttribute("aria-pressed", "false");
    });
    const choose = event => {
        if (event.type === "keydown" && !["Enter", " "].includes(event.key)) return;
        const face = event.target.closest(".dj-sound-choice");
        if (!face || !hand.contains(face)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (event.type === "keydown" && event.repeat) return;
        const card = choices[faces.indexOf(face)];
        if (selected.has(card)) selected.delete(card);
        else if (selected.size < count) selected.add(card);
        face.classList.toggle("dj-sound-selected", selected.has(card));
        face.setAttribute("aria-pressed", String(selected.has(card)));
        update();
        if (!flexible && selected.size === count) commit();
    };
    const capture = {capture: true, signal: events.signal};
    hand.addEventListener("click", choose, capture);
    hand.addEventListener("keydown", choose, capture);
    hand.addEventListener("auxclick", event => event.preventDefault(), capture);
    dialog.addEventListener("cancel", restore, {once: true});
    dialog.addEventListener("close", () => { restore(); dialog.remove(); }, {once: true});
    update();
    dialog.showModal();
};

const selectTarget = (players, done) => select("invite", players, 1, "player",
    (node, player) => { node.textContent = player.id; }, ([player]) => done(player));

const showArt = (image, card, friend, fallback) => {
    const path = djArtPath(card, friend);
    if (!path) return;
    image.onload = () => {
        const landscape = image.naturalWidth > image.naturalHeight;
        image.classList.toggle("dj-rotate-art", landscape !== friend);
        fallback.hidden = true;
        image.hidden = false;
    };
    image.src = path;
};

const openCards = (list, start, kind, human, onChoose) => {
    if (!list.length) return;
    const {game} = win77;
    const dialog = modal("dj-browser");
    const swiperNode = el("div", "", dialog, "swiper dj-swiper");
    const wrapper = el("div", "", swiperNode, "swiper-wrapper");
    const controls = el("div", "", dialog, "dj-controls");
    const actions = el("div", "", dialog, "dj-controls dj-actions");
    const views = [];
    const drawSides = [];
    let friend = kind === "crew" && Boolean(list[start].friend);
    dialog.classList.toggle("dj-landscape", friend);
    for (const item of list) {
        const entry = item.entry ?? item;
        const card = entry.card;
        const slide = el("div", "", wrapper, "swiper-slide");
        if (kind === "crew" && human.soundUnderDJs.get(card)?.size) {
            const back = getSoundBack();
            back.classList.add("dj-stored-back");
            slide.append(back);
        }
        const face = button("", slide, () => {
            friend = !friend;
            dialog.classList.toggle("dj-landscape", friend);
            drawSides.forEach(drawSide => drawSide());
            swiper.update();
            if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
                face.animate([{transform: "rotateY(82deg)"}, {transform: "rotateY(0)"}],
                    {duration: 200, easing: "ease-out"});
            }
        });
        face.classList.add("dj-face");
        face.setAttribute("aria-label", card.name);
        views.push(face);
        const drawSide = () => {
            face.classList.toggle("dj-friend-face", friend);
            face.replaceChildren();
            const image = el("img", "", face);
            image.alt = card.name;
            image.hidden = true;
            const fallback = el("span", "", face, "dj-face-text");
            el("strong", `${card.level} ${card.name}`, fallback);
            el("span", friend ? card.talent : [card.want, card.mishap].filter(Boolean).join("\n\n"), fallback);
            showArt(image, card, friend, fallback);
        };
        drawSides.push(drawSide);
        drawSide();
    }
    dialog.showModal();
    const swiper = new Swiper(swiperNode, {effect: "cards", rewind: true, initialSlide: start, grabCursor: true,
        preventClicks: true, keyboard: {enabled: true}});
    button("‹", controls, () => swiper.slidePrev());
    button("›", controls, () => swiper.slideNext());
    dialog.addEventListener("click", event => {
        if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => swiper.destroy(), {once: true});

    const redraw = () => {
        actions.replaceChildren();
        const item = list[swiper.activeIndex];
        const entry = item.entry ?? item;
        const card = entry.card;
        views.forEach((view, index) => { view.tabIndex = index === swiper.activeIndex ? 0 : -1; });
        if (onChoose) button("Обрати", actions, () => {
            dialog.close();
            onChoose(item);
        });
        if (kind === "known") {
            const meet = button("Познакомиться 💎", actions, () => {
                if (!befriendDJ(human, item)) return;
                dialog.close();
                refresh();
            });
            meet.setAttribute("aria-label", "Познакомиться за одну душу");
            meet.disabled = !canBefriendDJ(human, item);
        }
        if (kind === "crew") {
            const stored = human.soundUnderDJs.get(card);
            if (entry.friend) {
                const talent = button("талант", actions, () => {
                    dialog.close();
                    const commit = selection => { runTalent(human, entry, selection); refresh(); };
                    if (card.name === "JIMMY") selectSound(human.hand, human.hand.size, commit, true);
                    else if (card.name === "STONER") selectTarget([game.player, ...win77.lobby]
                        .filter(player => player !== human && !player.finished), commit);
                    else if (card.name === "CICO") {
                        const ids = new Set([win77.router.currentPlayerInQueue, ...contestSides(game).keys()]);
                        selectTarget([game.player, ...win77.lobby].filter(player => ids.has(player.id)), commit);
                    }
                    else if (card.name === "MELTER") {
                        openCards([...game.matchDJs.invited], 0, "choose", human, visit =>
                            openCards(exposedDJs(), 0, "choose", human, choice => commit({visit, choice})));
                    }
                    else if (["MOLOTOV", "GROOFY", "BAM", "RODNEY"].includes(card.name)) {
                        const ids = new Set([win77.router.currentPlayerInQueue, ...contestSides(game).keys()]);
                        const targets = [game.player, ...win77.lobby].filter(player => ids.has(player.id));
                        selectTarget(targets, target => {
                            if (card.name === "RODNEY") {
                                openCards(knownDJs(), 0, "choose", human, choice => commit({target, choice}));
                                return;
                            }
                            const exposed = exposedDJs();
                            if (card.name === "MOLOTOV") {
                                const strongest = Math.max(0, ...game.matchDJs.invited.map(visit => visit.entry.level));
                                openCards(exposed.filter(({card: guest}) => guest.level === "5d20" || guest.level > strongest),
                                    0, "choose", human, choice => commit({target, choice}));
                                return;
                            }
                            const multiple = card.name === "BAM";
                            const limit = multiple ? Math.min(3, exposed.length) : 1;
                            select("талант", exposed, limit, "DJ", (node, choice) => {
                                node.textContent = choice.card.name;
                            }, choices => {
                                if (multiple) commit({target, choices});
                                else if (card.name === "GROOFY" && target !== human) {
                                    selectSound(human.hand, 1, ([sound]) => commit({target, sound, choice: choices[0]}));
                                } else commit({target, choice: choices[0]});
                            }, "", multiple);
                        });
                    } else if (card.name === "TAYA" || card.name === "DEDUS") {
                        const visits = card.name === "DEDUS"
                            ? game.matchDJs.invited.filter(visit => visit.player === human) : game.matchDJs.invited;
                        select("талант", visits, 1, "DJ", (node, visit) => {
                            node.textContent = visit.entry.card.name;
                        }, ([visit]) => commit(visit));
                    } else commit();
                });
                talent.disabled = !talentActions[card.name] || !canVisit(human, human);
            } else {
                button("invite", actions, () => {
                    dialog.close();
                    selectTarget([game.player, ...win77.lobby].filter(target => canVisit(human, target)), target => {
                        inviteAcquaintance(human, entry, target);
                        refresh();
                    });
                });
            }
            const sound = button("звук", actions, () => {
                dialog.close();
                if (stored?.size) {
                    if (win77.pokeButton.dia.playStoredSound([...stored][0], stored) && !entry.friend) {
                        releaseFriend(human, entry, true);
                    }
                    refresh();
                } else {
                    selectSound(human.hand, 1, ([cardToStore]) => {
                        storeDJSound(human, entry, cardToStore);
                        refresh();
                    });
                }
            });
            sound.disabled = stored?.size ? human !== game.player || !canVisit(human, human)
                : !entry.friend || !canPrepare(human) || !human.hand.size;
            const discard = button("X", actions, () => {
                if (releaseFriend(human, entry)) {
                    dialog.close();
                    refresh();
                }
            });
            discard.disabled = !canPrepare(human);
        }
        if (kind === "rave" && item.player === human && wantActions[card.name]) {
            const want = button("хотілка", actions, () => {
                dialog.close();
                const commit = selection => { runWant(human, item, selection); refresh(); };
                if (card.name === "JIMMY") selectSound(human.discard, 1, ([sound]) => commit(sound));
                else if (card.name === "TAYA") selectSound(human.hand, 1, ([sound]) => commit(sound));
                else if (card.name === "FLOATING NOSE") selectSound(human.hand, 2, commit);
                else if (card.name === "SALLY") select("хотілка", exposedDJs(), 1, "DJ", (node, choice) => {
                    node.textContent = choice.card.name;
                }, ([choice]) => commit(choice));
                else if (card.name === "CICO") select("хотілка",
                    game.matchDJs.invited.filter(visit => visit.player === human && visit !== item),
                    1, "DJ", (node, visit) => { node.textContent = visit.entry.card.name; },
                    ([visit]) => commit(visit));
                else commit();
            });
            want.disabled = game.player !== human || entry.wantUsed ||
                win77.router.currentPipe?.stepId !== "easy-lineup";
        }
    };
    swiper.on("slideChange", redraw);
    redraw();
};

const renderTrends = () => {
    if (!win77.game.matchDJs) return;
    let row = document.querySelector("#top-trends");
    if (!row) {
        row = el("div", "", document.body);
        row.id = "top-trends";
        row.setAttribute("aria-label", "Trend");
    }
    row.hidden = !["play", "hud"].includes(win77.router.currentPage);
    const trends = [...win77.game.event.trends];
    if (trends.length !== row.childElementCount ||
        trends.some((card, index) => row.children[index].firstElementChild.id !== `dne-card-${card.id}`)) {
        row.replaceChildren(...trends.map(card => {
            const slot = el("div", "", null, "trend-slot");
            const face = getCardElement(card);
            face.querySelector(".js-card-controls")?.remove();
            face.querySelector(".card__preview")?.removeAttribute("href");
            face.tabIndex = 0;
            slot.append(face);
            return slot;
        }));
    }
    trends.forEach((card, index) => { row.children[index].style.visibility = arrivingTrends.has(card) ? "hidden" : ""; });
    updateGenreHighlights(row, calculateLineup(trends));
};

let flashingSector;
let flashTimer;
Object.assign(win77, {presentMatchTurn, presentMatchDJ, presentPendingDJ, renderMatchExpectation});
win77.flashMatchDJSector = drawn => {
    flashingSector = {...drawn, turn: win77.game.turn};
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => {
        flashingSector = null;
        renderDJs();
    }, 700);
    renderDJs();
};
const renderDJs = () => {
    const panel = document.querySelector(".mm-djs");
    const {game, router} = win77;
    if (!panel || !router?.botMatch || !game.matchDJs) return;
    const human = win77.findPlayerObj(router.botMatch.humanId);
    const state = game.matchDJs;
    panel.hidden = false;
    panel.replaceChildren();
    el("div", "djs: {", panel);
    const crew = el("div", "", panel, "dj-menu-items");
    if (!human.finished) human.djs.forEach((entry, index) =>
        button(entry.card.name, crew, () => openCards([...human.djs], index, "crew", human)));
    const summon = el("div", "} else (", panel, "dj-summon");
    const host = win77.findPlayerObj(game.invasion?.host ?? router.currentPlayerInQueue);
    const reward = win77.rewardDJPayment;
    const target = reward ? reward.target : host ?? human;
    const cost = target ? summonCost(human, target) : null;
    const payLabel = cost === null ? "Invite DJ" : `${reward ? "Invite DJ · " : ""}${cost} sound`;
    const pay = button(payLabel, summon, () => {
        if (reward) return reward.start();
        selectSound(human.hand, cost, payment => {
            if (summonDJ(human, payment, target)) refresh();
        });
    });
    if (reward) pay.title = target ? `Invite a DJ to ${target.id}'s next rave using reward cards` : "No next player";
    pay.disabled = reward ? reward.owner !== human || !reward.canStart() :
        cost > 5 || !canVisit(human, target) || human.hand.size < cost ||
        (human === target && (!canPrepare(human) || game.table.size > 0));
    summon.append(") => {");
    const known = Object.entries({...state.stacks, used: state.used}).flatMap(([sector, cards]) => {
        const card = flashingSector?.turn === game.turn && flashingSector.sector === sector
            ? flashingSector.card : cards.at(-1);
        return card ? [{card, sector}] : [];
    });
    const acquaintances = el("div", "", panel, "dj-menu-items");
    known.forEach(({card, sector}, index) => {
        const level = card.level <= 20 ? `+${card.level}` : card.level;
        const preview = button(`${level} ${card.name}`, acquaintances, () => openCards(known, index, "known", human));
        if (flashingSector?.turn === game.turn && flashingSector.sector === sector) preview.classList.add("dj-drawn");
    });
    el("div", "}", panel);

};

const activeTableGuest = new WeakMap();
const drawTableGuests = (parent, player, visits) => {
    if (!visits.length) return;
    const carousel = el("section", "", parent, "table-dj-carousel");
    carousel.setAttribute("aria-label", `${player.id} · rave`);
    const viewport = el("div", "", carousel, "swiper table-dj-stack");
    const wrapper = el("div", "", viewport, "swiper-wrapper");
    const nav = el("div", "", carousel, "table-dj-nav");
    const human = win77.findPlayerObj(win77.router.botMatch.humanId);
    const arriving = visits.findIndex(visit => visit.presenting);
    const selected = visits.indexOf(activeTableGuest.get(player));
    let index = arriving >= 0 ? arriving : Math.max(0, selected);
    const faces = visits.map(({entry, presenting}, position) => {
        const slide = el("div", "", wrapper, "swiper-slide");
        const face = button("", slide, () => {
            if (position === index) openCards(visits, position, "rave", human);
        });
        face.classList.add("table-dj-face");
        face.setAttribute("aria-label", entry.card.name);
        if (presenting) face.dataset.arriving = entry.card.name;
        const image = el("img", "", face);
        image.alt = entry.card.name;
        image.hidden = true;
        const fallback = el("span", entry.card.name, face, "table-dj-fallback");
        showArt(image, entry.card, false, fallback);
        return face;
    });

    let swiper;
    const show = next => {
        index = next;
        activeTableGuest.set(player, visits[index]);
        positionLabel.textContent = `${index + 1}/${visits.length}`;
        faces.forEach((face, position) => {
            face.tabIndex = position === index ? 0 : -1;
            face.parentElement.toggleAttribute("inert", position !== index);
            face.parentElement.classList.toggle("table-dj-current", position === index);
        });
    };
    const move = direction => {
        if (swiper) {
            if (direction < 0) swiper.slidePrev();
            else swiper.slideNext();
        } else show((index + direction + visits.length) % visits.length);
    };
    button("‹", nav, () => move(-1)).setAttribute("aria-label", "Previous DJ");
    const positionLabel = el("span", "", nav);
    positionLabel.setAttribute("aria-live", "polite");
    button("›", nav, () => move(1)).setAttribute("aria-label", "Next DJ");
    nav.hidden = visits.length === 1;
    show(index);

    if (visits.length > 1 && globalThis.Swiper) queueMicrotask(() => {
        if (!carousel.isConnected) return;
        swiper = new globalThis.Swiper(viewport, {
            effect: "cards", rewind: true, initialSlide: index, grabCursor: true,
            cardsEffect: {slideShadows: false}, resizeObserver: false, updateOnWindowResize: false,
            on: {activeIndexChange: instance => show(instance.activeIndex)},
        });
    });
};

const destroyTableGuests = parent => {
    parent.querySelectorAll(".table-dj-stack").forEach(viewport => viewport.swiper?.destroy());
};

const renderRaveGuests = (row, visits) => {
    const previous = row.nextElementSibling;
    const current = previous?.classList.contains("mm-rave") ? previous : null;
    if (!visits.length) {
        current?.remove();
        return;
    }
    const human = win77.findPlayerObj(win77.router.botMatch.humanId);
    const group = current ?? el("div", "", null, "mm-rave");
    if (!current) row.after(group);
    group.replaceChildren();
    el("div", "rave: {", group);
    const guests = el("div", "", group, "dj-menu-items");
    visits.forEach(({entry}, index) => button(entry.card.name, guests,
        () => openCards(visits, index, "rave", human)));
    el("div", "}", group);
};

export { renderDJs, renderRaveGuests, drawTableGuests, destroyTableGuests, renderTrends };
