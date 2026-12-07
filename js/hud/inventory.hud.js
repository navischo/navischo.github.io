import { expectationFor } from "../cards/matchDJs.js";
import { renderDJs, renderRaveGuests } from "./matchDJs.hud.js";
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
        row.textContent = `${player.id}  💎 ${ownedSouls(player)}  🃏 ${player.deck.length}  ✋ ${player.hand.size}  🎯 ${expectationFor(player)}`;
        row.classList.toggle("--current", player === win77.game.player);
        row.classList.toggle("mm-empty", !player.deck.length || Boolean(player.finished));
        if (player === win77.game.player) row.setAttribute("aria-current", "true");
        else row.removeAttribute("aria-current");
        renderRaveGuests(row, win77.game.matchDJs?.invited.filter(visit => visit.player === player) ?? []);
    }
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
