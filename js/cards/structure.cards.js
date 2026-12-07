import { DECK_IDS, createSoundInstance, initPlayerDeck, shuffle } from "./playerDeck.js";
import { CARD_TYPES } from "./const.cards.js";
import { DNECards, DNESecretCards } from "./data.cards.js";
import { DEFAULT_OPTIONS } from "../router/const.router.js";
import { win77 } from "../dne-cli.js";
import { getCardById } from "../utils/getCardById.js";
import { initInventory } from "../hud/inventory.hud.js";
import { parseCost } from "../utils/parseCost.js";
import { ContainerIn } from "../utils/initContainer.js";
import { initCalendar } from "../hud/calendar.hud.js";
import { selectFirstSetup } from "../utils/selectFirstSetup.js";
import { uploadCustomCards } from "../utils/uploadCustomCards.js";

//=> 0. Все карты(кроме неукомплектованных), в любом кол-ве копий [done]
//=> 1. Строгая коллекция специально для этой игры, без дублей [done]
//=> 2. Игрок выбрал стартовые карты, остальное в магазин [done]
//=> 3. Игрок использует карты [done]
//=> 4. Карты со стола распределяются между игроком и магазином

//=> 1.1. Запуск игры
const initGame = () => {
    const game = {
        options: {...DEFAULT_OPTIONS},
        catalog: {
            [CARD_TYPES.avatar]: new Set(),
            [CARD_TYPES.npc]: new Set(),
            [CARD_TYPES.class]: new Set(),
            [CARD_TYPES.loot]: new Set(),
            [CARD_TYPES.sound]: new Set(),
            [CARD_TYPES.prj]: new Set(),
            [CARD_TYPES.dia]: new Set(),
            [CARD_TYPES.anti]: new Set(),
            all: DNECards,
            _secret: DNESecretCards,
            _custom: uploadCustomCards()
        },
        jackpot: new Set(),
        event: {
            trends: new Set(),
            settings: {},
            result: {
                cashOnEnter: 0,
                cashOnBar: 0,
                // rarity: 0,
                impactBonus: 0,
                income: 0
            }
        },
        calendar: initCalendar(),
        round: 0,
        turn: 0,
        track: 0,
        currentPlaylist: false,
        alliance: false,
        invasion: false,
        final: false,
        monsters: [],
        fastForward: true
    }

    win77.locationsSet = new Set();

    DNECards.forEach((card) => {
        card.isHide = false;
        switch (card.type) {
            case CARD_TYPES.avatar:
                game.catalog.avatar.add(card);
                break;

            case CARD_TYPES.npc:
                game.catalog.npc.add(card);
                break;

            case CARD_TYPES.class:
                game.catalog.class.add(card);
                break;

            case CARD_TYPES.loot:
                game.catalog.loot.add(card);
                break;

            case CARD_TYPES.sound:
                game.catalog.sound.add(card);
                break;

            case CARD_TYPES.prj:
                game.catalog.prj.add(card);
                break;

            case CARD_TYPES.dia:
                game.catalog.dia.add(card);
                break;

            default:
                game.catalog.anti.add(card);
                break;
        }
    });

    // parse cost
    game.catalog.loot.forEach(parseCost);
    game.catalog.sound.forEach(parseCost);
    game.monsterSound = shuffle(Array.from(game.catalog.sound)
        .filter(card => !card.deck && card.id !== "demo-dimensional")
        .map(card => createSoundInstance(card, null)));

    // getCardById("i-case", game.catalog.loot).containerIn = new ContainerIn("case", "21х30х10");
    // game.catalog.loot.forEach(parseContainers);

    return game;
}



win77.setGame(initGame());

//=> 2. Игрок выбрал стартовые карты
const initPlayer = (id = null, assignedDeck = null, dollarMatch = false) => {
    // console.log(`
    //       _____                    _____                    _____                    _____                            _____                _____                    _____                    _____                _____                    _____
    //      /\\    \\                  /\\    \\                  /\\    \\                  /\\    \\                          /\\    \\              /\\    \\                  /\\    \\                  /\\    \\              /\\    \\                  /\\    \\
    //     /::\\    \\                /::\\    \\                /::\\____\\                /::\\    \\                        /::\\    \\            /::\\    \\                /::\\    \\                /::\\    \\            /::\\    \\                /::\\    \\
    //    /::::\\    \\              /::::\\    \\              /::::|   |               /::::\\    \\                      /::::\\    \\           \\:::\\    \\              /::::\\    \\              /::::\\    \\           \\:::\\    \\              /::::\\    \\
    //   /::::::\\    \\            /::::::\\    \\            /:::::|   |              /::::::\\    \\                    /::::::\\    \\           \\:::\\    \\            /::::::\\    \\            /::::::\\    \\           \\:::\\    \\            /::::::\\    \\
    //  /:::/\\:::\\    \\          /:::/\\:::\\    \\          /::::::|   |             /:::/\\:::\\    \\                  /:::/\\:::\\    \\           \\:::\\    \\          /:::/\\:::\\    \\          /:::/\\:::\\    \\           \\:::\\    \\          /:::/\\:::\\    \\
    // /:::/  \\:::\\    \\        /:::/__\\:::\\    \\        /:::/|::|   |            /:::/__\\:::\\    \\                /:::/__\\:::\\    \\           \\:::\\    \\        /:::/__\\:::\\    \\        /:::/__\\:::\\    \\           \\:::\\    \\        /:::/__\\:::\\    \\
   // /:::/    \\:::\\    \\      /::::\\   \\:::\\    \\      /:::/ |::|   |           /::::\\   \\:::\\    \\               \\:::\\   \\:::\\    \\          /::::\\    \\      /::::\\   \\:::\\    \\      /::::\\   \\:::\\    \\          /::::\\    \\       \\:::\\   \\:::\\    \\
  // /:::/    / \\:::\\    \\    /::::::\\   \\:::\\    \\    /:::/  |::|___|______    /::::::\\   \\:::\\    \\            ___\\:::\\   \\:::\\    \\        /::::::\\    \\    /::::::\\   \\:::\\    \\    /::::::\\   \\:::\\    \\        /::::::\\    \\    ___\\:::\\   \\:::\\    \\
 // /:::/    /   \\:::\\ ___\\  /:::/\\:::\\   \\:::\\    \\  /:::/   |::::::::\\    \\  /:::/\\:::\\   \\:::\\    \\          /\\   \\:::\\   \\:::\\    \\      /:::/\\:::\\    \\  /:::/\\:::\\   \\:::\\    \\  /:::/\\:::\\   \\:::\\____\\      /:::/\\:::\\    \\  /\\   \\:::\\   \\:::\\    \\
// /:::/____/  ___\\:::|    |/:::/  \\:::\\   \\:::\\____\\/:::/    |:::::::::\\____\\/:::/__\\:::\\   \\:::\\____\\        /::\\   \\:::\\   \\:::\\____\\    /:::/  \\:::\\____\\/:::/  \\:::\\   \\:::\\____\\/:::/  \\:::\\   \\:::|    |    /:::/  \\:::\\____\\/::\\   \\:::\\   \\:::\\____\\
// \\:::\\    \\ /\\  /:::|____|\\::/    \\:::\\  /:::/    /\\::/    / ~~~~~/:::/    /\\:::\\   \\:::\\   \\::/    /        \\:::\\   \\:::\\   \\::/    /   /:::/    \\::/    /\\::/    \\:::\\  /:::/    /\\::/   |::::\\  /:::|____|   /:::/    \\::/    /\\:::\\   \\:::\\   \\::/    /
//  \\:::\\    /::\\ \\::/    /  \\/____/ \\:::\\/:::/    /  \\/____/      /:::/    /  \\:::\\   \\:::\\   \\/____/          \\:::\\   \\:::\\   \\/____/   /:::/    / \\/____/  \\/____/ \\:::\\/:::/    /  \\/____|:::::\\/:::/    /   /:::/    / \\/____/  \\:::\\   \\:::\\   \\/____/
//   \\:::\\   \\:::\\ \\/____/            \\::::::/    /               /:::/    /    \\:::\\   \\:::\\    \\               \\:::\\   \\:::\\    \\      /:::/    /                    \\::::::/    /         |:::::::::/    /   /:::/    /            \\:::\\   \\:::\\    \\
//    \\:::\\   \\:::\\____\\               \\::::/    /               /:::/    /      \\:::\\   \\:::\\____\\               \\:::\\   \\:::\\____\\    /:::/    /                      \\::::/    /          |::|\\::::/    /   /:::/    /              \\:::\\   \\:::\\____\\
//     \\:::\\  /:::/    /               /:::/    /               /:::/    /        \\:::\\   \\::/    /                \\:::\\  /:::/    /    \\::/    /                       /:::/    /           |::| \\::/____/    \\::/    /                \\:::\\  /:::/    /
//      \\:::\\/:::/    /               /:::/    /               /:::/    /          \\:::\\   \\/____/                  \\:::\\/:::/    /      \\/____/                       /:::/    /            |::|  ~|           \\/____/                  \\:::\\/:::/    /
//       \\::::::/    /               /:::/    /               /:::/    /            \\:::\\    \\                       \\::::::/    /                                    /:::/    /             |::|   |                                     \\::::::/    /
//        \\::::/    /               /:::/    /               /:::/    /              \\:::\\____\\                       \\::::/    /                                    /:::/    /              \\::|   |                                      \\::::/    /
//         \\::/____/                \\::/    /                \\::/    /                \\::/    /                        \\::/    /                                     \\::/    /                \\:|   |                                       \\::/    /
//                                   \\/____/                  \\/____/                  \\/____/                          \\/____/                                       \\/____/                  \\|___|                                        \\/____/
//
// `);
    const savedLogin = id ? id : localStorage.getItem("login") ? localStorage.getItem("login") : "navi";
    // const savedBankroll = +localStorage.getItem("bankroll");
    // console.log(savedBankroll ? `Your bankroll in amount of ${savedBankroll} was restored from LocalStorage. Enjoy!` : `Your starting bankroll is 14000`, savedBankroll); // 970510

    const participants = [win77.game.player, ...win77.lobby].filter(Boolean);
    if (participants.some(player => player.id === savedLogin)) {
        throw new Error("Player already has a deck");
    }
    const deckId = assignedDeck ?? DECK_IDS.find(deck => !participants.some(player => player.deckId === deck));
    if (!deckId) {
        throw new Error("All three digital sound decks are assigned");
    }

    const savedLvl = +localStorage.getItem(`${savedLogin}-lvl`) ? +localStorage.getItem(`${savedLogin}-lvl`) : 0;
    if (!assignedDeck) document.querySelector("body").dataset.lvl = `${savedLvl}`;
    // console.log(savedLvl ? `Level ${savedLvl} was restored from LocalStorage. Good luck in your journey!` : `Your start from lvl 0`, savedBankroll);
    const playerSpaceId = localStorage.getItem("my-space-id");

    const player = {
        id: savedLogin,
        lvl: savedLvl,
        balance: {
            energy: 7,
            bankroll: 16000, // savedBankroll ? savedBankroll :
            skillPoints: 3
        },
        avatar: new Set(),
        npc: new Set(),
        class: new Set(),
        dia: new Set(),
        sound: new Set(),
        soundUnderDJs: new Map(),
        loot: new Set(),
        cars: new Set(),
        cardsInRentIdSet: new Set(),
        availableLocations: [playerSpaceId ? playerSpaceId : "spawn"],
        currentQuest: null,
        score: 0,
        genreBonus: 0,
        isOnMap: false,
        heat: 0
    };

    initPlayerDeck(player, win77.game.catalog.sound, deckId, dollarMatch || deckId === "$");
    selectFirstSetup(player);
    console.log(`${player.id} join the game`, player);
    return player;
}
win77.setPlayer(initPlayer());

initInventory();

export { initPlayer };

//=> 3. Игрок использует карты
