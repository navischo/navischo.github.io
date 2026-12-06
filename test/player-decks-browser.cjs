// Open local game.html in an isolated Chrome DevTools profile before running.
const assert = require("node:assert/strict");
const { connect, json } = require("./rave-browser.cjs");

async function checkDecks() {
    const { SOUND_DECKS } = await import("/js/cards/dataSound.cards.js");
    const { updHand } = await import("/js/cards/dom.cards.js");
    const { finishRoundForPlayer, startPlayerTurn } = await import("/js/utils/finishRoundForPlayer.js");
    const { collectSoundReward, settleOpenSound } = await import("/js/utils/selectCardToSave.js");
    const { clearTable } = await import("/js/hud/table.hud.js");
    const { canBuySound, openSoundBuy } = await import("/js/hud/soundBuy.hud.js");
    const { game, router } = win77;
    const check = (condition, message) => { if (!condition) throw Error(message); };
    const shown = () => Number(document.querySelector(".js-deck-balance").textContent);
    const move = (card, from, player, to) => win77.moveSoundToPlayer(card.id, from, player, to);
    const host = game.player;
    const invitees = [...win77.players].filter(({id}) => id !== host.id);
    win77.invite(invitees[0].id);
    win77.invite(invitees[1].id);
    let fullAlert = false;
    const alert = window.alert;
    window.alert = () => { fullAlert = true; };
    try {
        check(win77.invite(invitees[2].id) === false && fullAlert, "fourth invitation must be rejected");
    } finally {
        window.alert = alert;
    }
    const [guest, third] = [...win77.lobby];
    const templates = [...game.catalog.sound];
    const players = [host, guest, third];
    const zeroes = [];
    const dealt = new Set();
    for (const [index, player] of players.entries()) {
        const id = ["D", "N", "E"][index];
        check(player.deckId === id, "deck assignment");
        check(player.hand.size === 5, "five starting cards");
        const zero = player.deck.at(-1);
        zeroes.push(zero);
        check(zero.templateId === "demo-dimensional" && zero.bonus === 0, "zero at the bottom");
        [...player.hand, ...player.deck].forEach(card => dealt.add(card));
        const ordinary = [...player.hand, ...player.deck.slice(0, -1)];
        check(ordinary.length === SOUND_DECKS[id].length, "deck size");
        check(new Set(ordinary.map(card => card.id)).size === ordinary.length, "one copy per ID");
        check(ordinary.every(card => SOUND_DECKS[id].includes(card.id) && card.ownerId === player.id &&
            !templates.includes(card)), "deck membership and template isolation");
    }
    check(new Set(zeroes.map(card => card.id)).size === 3, "distinct zero IDs");
    const cover = await fetch("/" + zeroes[0].img);
    check(cover.ok && cover.headers.get("Content-Type") === "image/jpeg", "DIMENSIONAL cover");
    updHand();
    updHand();
    check(host.hand.size === 5 && shown() === host.deck.length, "redraw preserves deck and hand");

    startPlayerTurn();
    const played = [...host.hand][0];
    document.querySelector("#bottom-hand #dne-card-" + played.id + " button").click();
    check(game.table.has(played) && !host.hand.has(played), "hand to host table through the UI");
    startPlayerTurn();
    check(host.hand.size === 4, "no second draft in the same turn");
    clearTable();
    check(host.discard.has(played) && !game.catalog.sound.has(played), "table cleanup uses personal discard");

    const top = host.deck.slice(0, 3);
    check(canBuySound(), "buy available in preparation");
    const previousSouls = host.balance.skillPoints;
    openSoundBuy();
    check([...host.buyOffer].every((card, index) => card === top[index]), "buy takes the top three");
    document.querySelector("#dialog-popup input").checked = true;
    document.querySelector("#dialog-popup form").requestSubmit();
    check(host.hand.has(top[0]) && host.discard.has(top[1]) && host.discard.has(top[2]) &&
        host.balance.skillPoints === previousSouls - 1 && !canBuySound(), "buy settles once within the hand limit");

    const guestDeck = guest.deck.length;
    const guestCards = [...guest.hand].slice(0, 3);
    win77.switchPlayer(guest.id);
    check(shown() === guest.deck.length && guest.deck.length === guestDeck, "switch refreshes HUD without drawing");
    game.invasion = {host: host.id, invader: guest.id, table: new Set()};
    const invaderTable = document.createElement("div");
    invaderTable.id = "table-invader";
    document.querySelector(".table").append(invaderTable);
    move(guestCards[0], guest.hand, guest, "sound");
    document.body.dataset.hash = "play";
    updHand();
    document.querySelector("#bottom-hand #dne-card-" + guestCards[1].id + " button").click();
    check(game.invasion.table.has(guestCards[1]), "invader's hand goes to the invader table");
    const { updTable } = await import("/js/cards/dom.cards.js");
    const { drawLootCards } = await import("/js/cards/dom.cards.js");
    const inventoryFixture = document.createElement("div");
    inventoryFixture.id = "deck-test-inventory";
    document.body.append(inventoryFixture);
    drawLootCards(guest.sound, "#deck-test-inventory");
    inventoryFixture.querySelector("#dne-card-" + guestCards[0].id + " button").click();
    check(game.invasion.table.has(guestCards[0]), "invader's inventory goes to the invader table");
    for (const card of game.invasion.table) {
        game.invasion.table.delete(card);
        game.table.add(card);
    }
    game.invasion = false;
    invaderTable.remove();
    inventoryFixture.remove();
    updTable();
    const stakes = [...guest.stakes];
    check(stakes.length > 0 && stakes[0].ownerId === guest.id, "play stakes real cards from the guest deck");
    win77.switchPlayer(host.id);
    check(move([...host.hand][0], host.hand, host, "discard"), "room for banger");
    game.event.respawnPlayerId = guest.id;
    const hostCount = host.deck.length;
    const reward = collectSoundReward();
    settleOpenSound(reward, guestCards[0]);
    const closedCount = reward.closedCards.size;
    for (const card of reward.closedCards) move(card, reward.closedCards, host, "deck");
    win77.fillPlayersHand(reward.respawnPlayerId);
    check(host.hand.has(guestCards[0]) && host.discard.has(guestCards[1]), "banger and discard preserve invader cards");
    check(host.deck.length === hostCount + closedCount && host.deck.at(-1) === stakes.at(-1) && shown() === host.deck.length,
        "stake reward goes under the winner's deck");
    check([...guestCards.slice(0, 2), ...stakes].every(card => card.ownerId === host.id && card.deck === "N"), "reward updates owner, preserves origin");
    check(guest.hand.size === 5 && guest.deck.length === guestDeck - stakes.length - 2, "respawn draws from guest's deck");

    for (const card of [...guest.hand].slice(0, 3)) move(card, guest.hand, guest, "discard");
    router.matchmaking = true;
    const nextTwo = guest.deck.slice(0, 2);
    finishRoundForPlayer();
    check(game.player === guest && guest.hand.size === 4 && nextTwo.every(card => guest.hand.has(card)),
        "own turn draws exactly two from the top");
    startPlayerTurn();
    check(guest.hand.size === 4 && shown() === guest.deck.length, "re-entering turn does not draft");
    game.turn++;
    startPlayerTurn();
    check(guest.hand.size === 5, "only one card drawn with four in hand");

    const zero = zeroes[2];
    const finalCards = [...third.hand];
    for (const card of finalCards) move(card, third.hand, third, "discard");
    const holding = new Set();
    for (const card of third.deck.slice(0, -1)) holding.add(card);
    third.deck.splice(0, holding.size);
    check(win77.giveCardsTo(third.id, 2)[0] === zero && third.deckPhase === "final",
        "draw crosses from the bottom zero into the final deck");
    check(third.discard.size === 0 && third.deck.every(card => finalCards.includes(card)), "final shuffle keeps identities");
    const finalRemaining = third.deck.length;
    check(win77.giveCardsTo(third.id, 8).length === Math.min(3, finalRemaining), "draw respects five-card limit");
    for (const card of [...third.hand]) move(card, third.hand, third, "discard");
    win77.giveCardsTo(third.id, 5);
    check(!third.deckExhausted, "drawing the last card leaves a playable hand");
    for (const card of [...third.hand]) move(card, third.hand, third, "discard");
    check(win77.checkDeckAfterAction(third) && win77.giveCardsTo(third.id, 5).length === 0,
        "second reshuffle is forbidden");
    check(move(zero, third.discard, third, "deck") && win77.giveCardsTo(third.id, 1)[0] === zero &&
        !third.deckExhausted, "a zero returned under an empty final deck is drawable");
    check(move(zero, third.hand, host, "deck") && host.deck.at(-1) === zero &&
        zero.ownerId === host.id && zero.id === "demo-dimensional-E", "zero keeps its ID when transferred");
    const cardsInZones = players.flatMap(player => [
        ...player.hand, ...player.deck, ...player.sound, ...player.stakes, ...player.discard
    ]).filter(card => dealt.has(card)).concat([...holding]);
    check(cardsInZones.length === dealt.size && new Set(cardsInZones).size === dealt.size,
        "every dealt instance is present in exactly one zone");
    check(templates.length === game.catalog.sound.size &&
        templates.every(card => game.catalog.sound.has(card)), "catalog remains a template collection");
    return "assignment, draft, buy, invasion, respawn, rewards, HUD, and final deck";
}

async function main() {
    const port = process.argv[2] ?? 9222;
    const origin = new URL(process.argv[3] ?? "http://localhost:3000").origin;
    const tabs = await json("http://127.0.0.1:" + port + "/json/list");
    const target = tabs.find(tab => tab.type === "page" && tab.url.startsWith(origin + "/game.html"));
    assert.ok(target, "Open local game.html in the test profile first");
    const page = await connect(target.webSocketDebuggerUrl);
    const evaluate = async expression => {
        const result = await page.send("Runtime.evaluate", {expression, awaitPromise: true, returnByValue: true});
        if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
        return result.result.value;
    };
    try {
        await page.send("Runtime.enable");
        const query = "?deck-test=" + Date.now();
        await page.send("Page.navigate", {url: origin + "/game.html" + query});
        for (let attempt = 0; attempt < 150; attempt++) {
            if (await evaluate("location.search === " + JSON.stringify(query) +
                " && document.readyState === 'complete' && Boolean(window.win77?.mm)").catch(() => false)) {
                console.log("Chrome player deck checks passed:", await evaluate("(" + checkDecks + ")()"));
                assert.deepEqual(page.exceptions.map(error => error.exception?.description ?? error.text), []);
                return;
            }
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        throw Error("The game did not initialize");
    } finally {
        page.close();
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
