import { win77 } from "../dne-cli.js";
import { getCardElement } from "./template.cards.js";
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
import { getEnergyForExtraSound } from "../utils/getEnergyForExtraSound.js";
import { rentCard } from "../utils/rentCard.js";
import { PLATFORMS } from "../router/const.router.js";
import { calculateLineup, recordSoundRoll, updateGenreHighlights } from "../utils/matchGenreBonus.js";


const canPlaySound = () => {
    const { game } = win77;
    return !game.over && !game.player.finished && !game.player.buyOffer &&
        (!game.event.rave || game.event.rave.status === "complete");
};

const initHandlers = (cardData, controls) => {
    const catalog = win77.game.catalog[cardData.type];
    const plusButtonHandler = () => {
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
            if (!canPlaySound()) return;
            if (win77.router.currentPipe?.stepId === "easy-prepare") {
                win77.router.matchmaking ? win77.router.nextStep() : "";
            }
            const id = cardData.id;
            const bonusString = cardData.bonus;
            const bonus = bonusString === "d6" ? getRandomInt(6) : +bonusString;
            if (bonusString === "d6") recordSoundRoll(cardData, bonus);
            getEnergyForExtraSound(); // experiment // попробуй добавить сюда сканер жанров в лайнапе и плюсануть бонус за метчи в основной счёт
            const invasion = win77.game.invasion;
            const table = invasion?.invader === win77.game.player.id ? invasion.table : win77.game.table;
            moveCardById(id, win77.game.player.sound, table);
            win77.checkDeckAfterAction();
            updTable();

            win77.pokeButton.dia.updScore(bonus);

            initInventory();
            if (finishIfOutOfSound(win77.game.player, true)) return;

            if (win77.game.totalScore > win77.game.versusScore) {
                dialog.init(dialog.DIALOG_ID.start);
            }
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
    const hand = document.querySelector("#bottom-hand");
    hand.innerHTML = ``;

    drawLootCards(win77.game.player.hand, "#bottom-hand");

    const cardsInYourHand = hand.querySelectorAll("div[id*='dne-card']");
    initOneMoreBtn();
    cardsInYourHand.forEach(card => {
        const plusBtn = card.querySelector("button");
        if (canPlaySound() && !win77.game.table.size && !win77.game.invasion &&
            (!win77.router.currentPipe || win77.router.currentPipe.stepId === "easy-prepare")) {
            const stake = document.createElement("button");
            stake.type = "button";
            stake.className = "js-stake-sound";
            stake.textContent = "Stake";
            plusBtn.after(stake);
            stake.addEventListener("click", () => {
                if (!canPlaySound() || win77.game.table.size || win77.game.invasion) return;
                if (win77.stakeSound(card.id.substring(9))) updHand();
            });
        }
        plusBtn.addEventListener("click", () => {
            if (!canPlaySound()) return;
            if (win77.router.currentPipe?.stepId === "easy-prepare") {
                win77.router.matchmaking ? win77.router.nextStep() : "";
            }
            if (win77.router.matchmaking && win77.router.currentPipe?.stepId !== "easy-lineup") {
                return;
            }

            const id = card.id.substring(9);
            const sound = Array.from(win77.game.player.hand).find(sound => sound.id === id);
            if (!sound) return;
            const baseBonus = sound.bonus;
            const bonus = baseBonus === "d6" ? getRandomInt(6) : +baseBonus;
            if (baseBonus === "d6") recordSoundRoll(sound, bonus);
            // console.log(win77);
            // openWithTimer();
            getEnergyForExtraSound(); // experiment // попробуй добавить сюда сканер жанров в лайнапе и плюсануть бонус за метчи в основной счёт

            if (win77.game.invasion) {
                if (win77.game.player.id === win77.game.invasion.invader) {
                    moveCardById(id, win77.game.player.hand, win77.game.invasion.table);
                } else {
                    moveCardById(id, win77.game.player.hand, win77.game.table);
                }
            } else {
                moveCardById(id, win77.game.player.hand, win77.game.table);
            }

            win77.checkDeckAfterAction();
            updTable();

            win77.pokeButton.dia.updScore(bonus);

            hand.querySelector(`#dne-card-${id}`).remove();

            initOneMoreBtn();
            if (finishIfOutOfSound(win77.game.player, true)) return;

            if (!win77.game.invasion && win77.game.totalScore <= win77.game.versusScore && win77.game.player.hand.size === 0) {
                if (win77.router.matchmaking) {
                    if (!win77.game.alliance) {
                        dialog.init(dialog.DIALOG_ID.callFriend);
                        openPopup("#dialog-popup");
                    }
                } else {
                    dialog.init(dialog.DIALOG_ID.oneMore);
                    openPopup("#dialog-popup");
                }
            }
            if (win77.game.totalScore > win77.game.versusScore) {
                if (win77.router.matchmaking) {
                        if (!win77.game.invasion) {
                            dialog.init(dialog.DIALOG_ID.start);
                        }
                } else {
                    dialog.init(dialog.DIALOG_ID.start);
                }
            }
        });
    });
}

// preparePlayPage();
win77.pokeButton.dia.goToPage("hud");


const updTable = () => {
    const parent = document.querySelector(".table");
    const table = parent.querySelector("#table");
    table.innerHTML = ``;
    drawLootCards(win77.game.table, "#table");

    if (win77.game.invasion) {
        const tableInvader = parent.querySelector("#table-invader");
        tableInvader.innerHTML = ``;
        drawLootCards(win77.game.invasion.table, "#table-invader");
    }
}
updTable();

export {drawLootCards, drawCard, updHand, updTable};
