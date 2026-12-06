import { canPrepare, canUseJimmy, releaseFriend, storeDJSound, summonDJ, useJimmy } from "../cards/matchDJs.js";
import { ownedSouls } from "../cards/soulStakes.js";
import { CARD_TYPES } from "../cards/const.cards.js";
import { win77 } from "../dne-cli.js";
import { initInventoryPopupJquery } from "../utils/initInventoryPopup.jquery.js";

const inventoryMarkup = `
<div id="project-obj" class="fw-d-none project-obj inventory">
    project:&nbsp;&nbsp;{<br>
    &nbsp;&nbsp;<span>name:</span>&nbsp;
    <span class="js-prj-name">Electro Exhibition</span>,
    <br>&nbsp;&nbsp;<span>executive:</span>&nbsp;
    <span class="js-prj-executive">Navi</span><span>,
    <br>&nbsp;&nbsp;<span>point:</span>&nbsp;
    <span class="js-prj-point">Keller</span>,<span class="fw-d-none js-prj-details">
    <br>&nbsp;&nbsp;<span>details:</span>&nbsp;{
    &nbsp;&nbsp;&nbsp;&nbsp;<span id="project-details-list" class="inventory-items">
        
    </span>
    &nbsp;&nbsp;},
    </span>
    <br>&nbsp;&nbsp;<button class="js-open-details cp-button">Details()</button>
    &nbsp;&nbsp;&nbsp;&nbsp;
    &nbsp;&nbsp;<br>}</span>
</div>
<div class="player-obj inventory">
<span class="js-matchmaking-wrap fw-d-none">
    mm:&nbsp;{
    <span id="matchmaking-list" class="inventory-items"></span>
    }<br><br>
    </span>
    <span class="js-player-wrap">
    player:<br>&nbsp;&nbsp;{<span class="js-class-wrap fw-d-none"><br>
    &nbsp;&nbsp;<span data-advice-id="class">class:</span><br>&nbsp;&nbsp;{&nbsp;
    <span id="player-class-list" class="inventory-items"></span>
    &nbsp;}</span><span class="js-crew-wrap fw-d-none">,
    <br>&nbsp;&nbsp;<span data-advice-id="crew">crew:</span>&nbsp;{&nbsp;<br>
    <span id="player-crew-list" class="inventory-items"></span>
    &nbsp;&nbsp;}</span><span class="js-dia-wrap fw-d-none">,
    <br>&nbsp;&nbsp;<span data-advice-id="dia">dia:</span>&nbsp;{&nbsp;
    &nbsp;&nbsp;&nbsp;&nbsp;<span id="player-dia-list" class="inventory-items"></span>
    &nbsp;&nbsp;}</span>
    <br>}<br><br>
    </span>
    <div class="mm-djs" hidden></div>
    <div class="js-in-car"></div>
    <a href="#nokia-popup" class="js-phone inventory-item">call me()</a>
</div>
<div class="inventory">
    <span data-advice-id="inventory">inventory:</span> <br>{<br>
    <span id="inventory-list" class="inventory-items"></span>
    }<br><br>
    <span id="one-more"><button>+</button></span><span data-advice-id="sound">sound:</span> <br>{<br>
    <span id="sound-list" class="inventory-items"></span>
    }
</div>

`;
document.querySelector(".swiper")?.insertAdjacentHTML("afterend", inventoryMarkup);


const carInventoryMarkup = `
in Car(<button class="js-car-name">car</button>)<span class="js-car-in">{<br>
<span id="car-inventory-list" class="inventory-items"></span>
}</span>
`;
const carInventoryParent = document.querySelector(".js-in-car");


const inventoryList = document.querySelector("#inventory-list");
const soundList = document.querySelector("#sound-list");
const playerClassList = document.querySelector("#player-class-list");
const playerCrewList = document.querySelector("#player-crew-list");
const playerDiaList = document.querySelector("#player-dia-list");

const projectExecutiveList = document.querySelector(".js-prj-executive");

const cardNodesByType = {
    [CARD_TYPES.loot]: inventoryList,
    [CARD_TYPES.sound]: soundList,
    [CARD_TYPES.class]: playerClassList,
    [CARD_TYPES.npc]: playerCrewList,
    [CARD_TYPES.dia]: playerDiaList,
    executive: projectExecutiveList
}

const appendCardToInventory = (cardData, cardType = CARD_TYPES.loot) => {
    const newListItem = document.createElement("a");
    newListItem.classList.add("inventory-item");
    newListItem.classList.add("js-inventory-popup");
    newListItem.textContent = cardData.name;
    newListItem.href = `#card-popup`;

    newListItem.addEventListener("click", (e) => {
        win77.showCard(cardData);
    });

    cardNodesByType[cardType].appendChild(newListItem);

    return newListItem;
}

const appendPlayerToInventory = (playerId) => {
    const matchmakingList = document.querySelector("#matchmaking-list");
    const newListItem = document.createElement("a");
    newListItem.classList.add("inventory-item");
    newListItem.classList.add("js-player-state");
    win77.game.player.id === playerId ? newListItem.classList.add("--current") : "";
    // if (win77.game.alliance) {
    //     win77.game.alliance.savior.id === playerId ? newListItem.classList.add("--alliance") : "";
    //     console.log("savior", win77.game.alliance.savior.id, playerId, newListItem);
    // }
    // if (win77.game.invasion) {
    //     win77.game.invasion.invader.id === playerId ? newListItem.classList.add("--invader") : "";
    //     console.log("invader", win77.game.invasion.invader.id, playerId, newListItem);
    // }
    newListItem.textContent = playerId;
    if (win77.router.botMatch) {
        newListItem.removeAttribute("href");
        newListItem.dataset.playerId = playerId;
        matchmakingList.append(newListItem);
        return;
    }

    newListItem.addEventListener("click", (e) => {
        if (playerId === win77.router.currentPlayerInQueue) {
            win77.switchPlayer(playerId);
        } else if (win77.game.alliance || win77.game.invasion) {
            if (playerId === win77.game.alliance.savior) {
                win77.switchPlayer(playerId);
            }
            if (playerId === win77.game.invasion.invader) {
                win77.switchPlayer(playerId);
            }
        }
    });

    matchmakingList.appendChild(newListItem);
}

const inventory = {
    append: appendCardToInventory,
    clear: () => {
        cardNodesByType.loot.innerHTML = ``;
        cardNodesByType.class.innerHTML = ``;
        cardNodesByType.npc.innerHTML = ``;
        cardNodesByType.sound.innerHTML = ``;
        cardNodesByType.dia.innerHTML = ``;
        document.querySelector("#matchmaking-list").innerHTML = ``;
    }
}


const initCarInventory = (carCard) => {
    carInventoryParent.innerHTML = carInventoryMarkup;
    // carInventoryParent.classList.add("car-inventory");
    const nameNode = carInventoryParent.querySelector(".js-car-name");
    const carIn = carInventoryParent.querySelector(".js-car-in");
    nameNode.textContent = `${carCard.name}`;
    nameNode.addEventListener("click", () => {
        carIn.classList.toggle("js-car-open");
    });
}

win77.updateMatchRoster = () => {
    if (!win77.router?.botMatch) return;
    for (const row of document.querySelectorAll("#matchmaking-list [data-player-id]")) {
        const player = win77.findPlayerObj(row.dataset.playerId);
        row.textContent = `${player.id}  💎 ${ownedSouls(player)}  🃏 ${player.deck.length}`;
        row.classList.toggle("--current", player === win77.game.player);
        row.classList.toggle("mm-empty", !player.deck.length || Boolean(player.finished));
        if (player === win77.game.player) row.setAttribute("aria-current", "true");
        else row.removeAttribute("aria-current");
    }
};

const renderDJs = () => {
    const panel = document.querySelector(".mm-djs");
    if (!panel || !win77.router?.botMatch) return;
    const {game, router} = win77;
    const human = win77.findPlayerObj(router.botMatch.humanId);
    const state = game.matchDJs;
    const previous = panel.querySelector("details")?.open;
    panel.hidden = false;
    panel.replaceChildren();
    const details = document.createElement("details");
    details.open = previous ?? true;
    const summary = document.createElement("summary");
    summary.textContent = "Діджики";
    details.append(summary);
    panel.append(details);

    const active = state.invited.map(({entry, player}) => [entry, player.id]);
    const crew = human.finished ? [] : human.djs.filter(entry => entry.friend).map(entry => [entry, human.id]);
    const item = (label, parent = details) => {
        const node = document.createElement("div");
        node.textContent = label;
        parent.append(node);
        return node;
    };
    const preview = document.createElement("details");
    const previewTitle = document.createElement("summary");
    previewTitle.textContent = "Коло знайомих";
    preview.append(previewTitle);
    for (const stack of [...Object.values(state.stacks), state.used]) {
        const card = stack.at(-1);
        if (card) item(`${card.name} · ${card.level} · ${card.type}`, preview);
    }
    details.append(preview);
    const button = (label, parent, action) => {
        const node = document.createElement("button");
        node.type = "button";
        node.textContent = label;
        node.addEventListener("click", action);
        parent.append(node);
    };
    for (const [entry, id] of [...active, ...crew]) {
        const card = entry.card;
        const description = document.createElement("details");
        details.append(description);
        description.dataset.djType = card.type;
        const name = document.createElement("summary");
        name.textContent = `${card.name} · ${entry.level ?? card.level} · ${entry.friend ? "друг" : id}`;
        description.append(name);
        item(card.type, description);
        item(`${card.ability} — ${card.talent}`, description);
        if (card.want) item(`Хотілка — ${card.want}`, description);
        if (card.mishap) item(`Неперелавка — ${card.mishap}`, description);
        const stored = human.soundUnderDJs.get(card);
        if (entry.friend && stored?.size) {
            const [sound] = stored;
            item(sound.name.replace(/<[^>]*>/g, ""), description);
            if (game.player === human && ["easy-prepare", "easy-lineup"].includes(router.currentPipe?.stepId)) {
                button("У лайнап", description, () => win77.pokeButton.dia.playStoredSound(sound, stored));
            }
        }
        if (entry.friend && canPrepare(human)) {
            if ((!stored?.size || canUseJimmy(human, entry)) && human.hand.size) {
                const select = document.createElement("select");
                select.setAttribute("aria-label", "Звук");
                for (const sound of human.hand) {
                    select.add(new Option(sound.name.replace(/<[^>]*>/g, ""), sound.id));
                }
                description.append(select);
                const actOnSound = action => {
                    const sound = [...human.hand].find(candidate => candidate.id === select.value);
                    if (!sound || !action(sound)) return;
                    win77.pokeButton.dia.renderMatchHand();
                    renderDJs();
                };
                if (!stored?.size) button("Зберегти звук", description, () =>
                    actOnSound(sound => storeDJSound(human, entry, sound)));
                if (canUseJimmy(human, entry)) button(card.ability, description, () =>
                    actOnSound(sound => useJimmy(human, entry, [sound])));
            }
            button("Відпустити", description, () => {
                releaseFriend(human, entry);
                renderDJs();
            });
        }
    }
    const cost = state.summons + 1;
    if (!canPrepare(human) || human.djs.length >= 3 || human.hand.size <= cost) return;
    const form = document.createElement("form");
    details.append(form);
    for (const sound of human.hand) {
        const label = document.createElement("label");
        const choice = document.createElement("input");
        choice.type = "checkbox";
        choice.value = sound.id;
        label.append(choice, sound.name.replace(/<[^>]*>/g, ""));
        form.append(label);
    }
    const submit = document.createElement("button");
    submit.textContent = `Викликати (🃏 ${cost})`;
    form.append(submit);
    form.addEventListener("submit", event => {
        event.preventDefault();
        const selected = new Set([...form.querySelectorAll(":checked")].map(choice => choice.value));
        if (selected.size !== cost) {
            submit.textContent = `Обери карт: ${cost}`;
            return;
        }
        if (summonDJ(human, [...human.hand].filter(card => selected.has(card.id)))) {
            win77.pokeButton.dia.renderMatchHand();
            renderDJs();
        }
    });
};
win77.renderMatchDJs = renderDJs;

const initInventory = () => {
    const player = win77.game.player;
    inventory.clear();
    // console.log("initInventory", player, cardNodesByType);

    player.npc.forEach((npcCard) => {
        appendCardToInventory(npcCard, CARD_TYPES.npc);
    });

    player.class.forEach((classCard) => {
        appendCardToInventory(classCard, CARD_TYPES.class);
    });

    player.loot.forEach((lootCard) => {
        appendCardToInventory(lootCard, CARD_TYPES.loot);
    });

    player.sound.forEach((soundCard) => {
        // console.log("player.sound, soundCard", player.sound, soundCard);
        appendCardToInventory(soundCard, CARD_TYPES.sound);
    });

    player.dia?.forEach((diaCard) => {
        appendCardToInventory(diaCard, CARD_TYPES.dia);
    });

    player.cars.forEach((carCard) => {
        initCarInventory(carCard);
    });

    const matchmakingWrap = document.querySelector(".js-matchmaking-wrap");
    if (win77.router?.matchmaking) {
        win77.router.playersQueue.forEach((playerId,) => {
            // const playerObj = win77.findPlayerObj(playerId);
            // appendPlayerToInventory(playerObj.avatar[0], CARD_TYPES.avatar);
            appendPlayerToInventory(playerId);
        });
        matchmakingWrap.classList.remove("fw-d-none");
        win77.updateMatchRoster?.();
        renderDJs();
    } else {
        matchmakingWrap.classList.add("fw-d-none");
    }

    const playerWrap = document.querySelector(".js-player-wrap");
    if (!(win77.game.player.class.size > 0) && !(win77.game.player.npc.size > 0) && !(win77.game.player.dia.size > 0)) {
        playerWrap.classList.add("fw-d-none");
    } else {
        playerWrap.classList.remove("fw-d-none");
    }

    if (win77.game.player.class.size > 0) {
        document.querySelector(".js-class-wrap").classList.remove("fw-d-none");
    }

    if (win77.game.player.npc.size > 0) {
        document.querySelector(".js-crew-wrap").classList.remove("fw-d-none");
    }

    if (win77.game.player.lvl >= 3 && win77.game.player.dia.size > 0) {
        document.querySelector(".js-dia-wrap").classList.remove("fw-d-none");
    }

    initInventoryPopupJquery();
}

export { initInventory, inventoryMarkup, appendCardToInventory };
