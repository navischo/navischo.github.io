// Run against an open game.html in a Chrome DevTools test profile.
const assert = require("node:assert/strict");
const { connect, json } = require("./rave-browser.cjs");

async function playMatch(nicks, seed) {
    const check = (ok, message) => { if (!ok) throw Error(message); };
    const nativeTimeout = window.setTimeout.bind(window);
    const sleep = ms => new Promise(resolve => nativeTimeout(resolve, ms));
    Math.random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 2 ** 32;
    };
    window.setTimeout = (callback, ms, ...args) => nativeTimeout(callback,
        ms === 5000 || (ms >= 650 && ms <= 3650) ? 30 : ms, ...args);
    const {game, router} = window.win77;

    document.querySelector(".js-phone").click();
    await sleep(50);
    const input = document.querySelector("#mm-nickname");
    check(document.activeElement === input, "phone should focus the nick field");
    const wasHidden = document.body.classList.contains("hide-hud");
    input.dispatchEvent(new KeyboardEvent("keydown", {key: "N", bubbles: true}));
    check(document.body.classList.contains("hide-hud") === wasHidden, "dialing N triggered a game shortcut");
    const start = document.querySelector(".mm-dial-start");
    check(start.getBoundingClientRect().bottom <= input.closest(".nokia-area").getBoundingClientRect().bottom,
        "start button extends below the phone screen");
    for (const nick of nicks) {
        input.value = nick.toLowerCase();
        input.form.requestSubmit();
    }
    document.querySelector(".mm-dial-start").click();
    check(router.botMatch && router.playersQueue.length === nicks.length + 1, "phone should start with the dialed bots");
    const players = router.playersQueue.map(id => win77.findPlayerObj(id));
    const initialSample = players.find(player => player.bot === "S");
    const sample = initialSample && [...initialSample.hand, ...initialSample.deck].map(card => card.templateId).sort();
    const initialIds = players.flatMap(player => [...player.deck, ...player.hand].map(card => card.id));
    check(new Set(initialIds).size === initialIds.length, "deck instances must have distinct IDs");
    for (const player of players.slice(1)) {
        check(player.deckId === player.id, "bot did not get its assigned deck");
    }
    check(document.querySelectorAll("#matchmaking-list [data-player-id]").length === players.length, "missing roster rows");

    const human = players[0];
    let sawBotTable = false;
    let humanInvaded = false;
    for (let step = 0; step < 1600 && !game.over; step++) {
        if (game.player.bot) {
            document.querySelector("#stake-rave")?.click();
            const hand = document.querySelector("#bottom-hand");
            check(hand.children.length === game.player.hand.size && !hand.querySelector(".card--sound") &&
                hand.querySelectorAll(".mm-hand-back").length === game.player.hand.size, "opponent hand should contain only backs");
            if (game.table.size && !game.invasion && document.querySelector(".mm-lineup-name")?.textContent === game.player.id) {
                sawBotTable = true;
                if (!humanInvaded && document.querySelector("#invade")) {
                    document.querySelector("#invade").click();
                    check(game.invasion?.invader === human.id, "INVADE did not give control to the human");
                    humanInvaded = true;
                }
            }
        } else if (game.invasion) {
            document.querySelector("#pass")?.click();
        } else if (router.currentPipe?.stepId === "easy-prepare") {
            if (human.balance.skillPoints > 0) document.querySelector(".js-skill-points-balance").click();
            document.querySelector("#next-btn").click();
        } else if (router.currentPipe?.stepId === "easy-lineup") {
            if (document.querySelector("#cards-reward")) {
                document.querySelector("#cards-reward .menu-action:not([hidden]):not(:disabled)")?.click();
            } else if (game.totalScore > game.versusScore && game.table.size) {
                document.querySelector("#rts-btn").click();
                if (game.event.rave?.status !== "reward" && !game.invasion && !router.raveCountdown && !router.rewardAdvancePending) {
                    document.querySelector("#skip-turn")?.click();
                }
            } else {
                document.querySelector("#skip-turn")?.click();
            }
        }
        check(!document.querySelector(".check-screen:not(.check-screen--final)"), "intermediate match screen appeared");
        if (!game.over) await sleep(20);
    }

    check(sawBotTable, "no labeled bot lineup was visible");
    check(humanInvaded, "no human invasion window was offered");
    check(game.over && game.final?.standings.length === players.length, "match did not reach standings");
    const scores = game.final.standings.map(row => row.points);
    check(scores.every((score, index) => index === 0 || scores[index - 1] >= score), "standings are unsorted");
    check(Boolean(document.querySelector(".check-screen--final")), "final screen is missing");
    return {nicks, turns: game.turn, sample, souls: players.map(player => player.balance.skillPoints + player.soulStakes)};
}

async function humanTenthSoul() {
    const {game, router} = window.win77;
    const {countVictoryPoints} = await import("/js/theday/finishParticipation.js");
    const click = selector => document.querySelector(selector).click();
    click(".js-phone");
    const input = document.querySelector("#mm-nickname");
    input.value = "N";
    input.form.requestSubmit();
    click(".mm-dial-start");
    const human = game.player;
    const state = game.matchDJs;
    const cicoIndex = state.stacks.summon.findIndex(card => card.name === "CICO");
    if (cicoIndex < 0) {
        const owner = [human, ...win77.lobby].find(player => player.djs.some(entry => entry.card.name === "CICO"));
        const entry = owner.djs.find(entry => entry.card.name === "CICO");
        owner.djs.splice(owner.djs.indexOf(entry), 1);
        state.stacks.summon.push(entry.card);
    } else {
        state.stacks.summon.push(...state.stacks.summon.splice(cicoIndex, 1));
    }
    state.base = 0;
    human.balance.skillPoints = 7;
    win77.updBalanceHUD();

    const hand = document.querySelector("#bottom-hand");
    const originalParent = hand.parentElement;
    const originalCard = hand.firstElementChild;
    const originalCount = human.hand.size;
    click(".dj-summon .dj-action");
    const selection = document.querySelector(".dj-hand-select");
    if (selection.querySelector("#bottom-hand") !== hand || hand.firstElementChild !== originalCard) {
        throw Error("the picker should reuse the player's own rendered hand");
    }
    selection.close();
    await new Promise(resolve => selection.addEventListener("close", resolve, {once: true}));
    if (hand.parentElement !== originalParent || human.hand.size !== originalCount || game.table.size) {
        throw Error("cancelling sound selection should restore the hand without playing a card");
    }
    click(".dj-summon .dj-action");
    const payment = document.querySelector(".dj-hand-select #bottom-hand .dj-sound-choice .card__preview");
    if (!payment) throw Error("summon sound selection missing");
    const random = Math.random;
    Math.random = () => .2;
    payment.click();
    Math.random = random;
    if (!state.invited.some(({entry}) => entry.card.name === "CICO")) throw Error("CICO was not invited");

    const bot = [...win77.lobby][0];
    router.botMatch.invadedTurn = game.turn;
    const strongest = [...human.hand].sort((a, b) => Number(b.bonus) - Number(a.bonus))[0];
    const cardIndex = [...human.hand].indexOf(strongest);
    document.querySelector("#bottom-hand").children[cardIndex].querySelector(".card__preview").click();
    const expected = [strongest, ...human.stakes, ...bot.stakes, ...game.monsterSound.slice(0, 1)];
    click("#rts-btn");
    for (let step = 0; step < 150 && !game.over; step++) {
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    if (!game.over || human.balance.skillPoints !== 10 || game.turn !== 0 ||
        !document.querySelector(".check-screen--final") || document.querySelector("#cards-reward")) {
        throw Error("final standings must open immediately after the tenth soul");
    }
    if (!expected.every(card => human.discard.has(card))) throw Error("the final sound reward must go directly to discard");
    if (game.final.standings.find(row => row.id === human.id).points !== countVictoryPoints(human, game)) {
        throw Error("final standings must count the settled reward");
    }
}

async function resolveAfterBotPass() {
    const {game} = win77;
    const nativeTimeout = window.setTimeout.bind(window);
    const sleep = ms => new Promise(resolve => nativeTimeout(resolve, ms));
    window.setTimeout = (callback, ms, ...args) => nativeTimeout(callback,
        ms >= 650 && ms <= 3650 ? 30 : ms, ...args);
    const click = selector => document.querySelector(selector).click();
    const waitFor = async (predicate, description) => {
        for (let step = 0; step < 750; step++) {
            if (predicate()) return;
            await sleep(20);
        }
        throw Error(description);
    };
    click(".js-phone");
    const input = document.querySelector("#mm-nickname");
    input.value = "N";
    input.form.requestSubmit();
    click(".mm-dial-start");
    const human = game.player;
    const bot = [...win77.lobby][0];
    const baseSound = [...human.hand][0];
    const {summonDJ, expectationFor} = await import("/js/cards/matchDJs.js");
    const {DJS} = await import("/js/cards/dataDJs.js");
    game.matchDJs.base = 0;
    game.event.trends.clear();
    const cico = DJS.find(card => card.name === "CICO");
    const summonStack = game.matchDJs.stacks.summon;
    const cicoIndex = summonStack.indexOf(cico);
    if (cicoIndex >= 0) summonStack.splice(cicoIndex, 1);
    else for (const player of [human, bot]) player.djs = player.djs.filter(entry => entry.card !== cico);
    summonStack.push(cico);
    const payment = [...bot.hand].slice(0, 2);
    const random = Math.random;
    Math.random = () => .2;
    const guest = summonDJ(bot, payment, human);
    Math.random = random;
    if (guest?.card !== cico || expectationFor(human) !== 4 || expectationFor(bot) !== 0 ||
        !payment.every(sound => bot.discard.has(sound))) throw Error("paid foreign invitation changed the wrong expectation");
    human.hand = new Set([
        {...baseSound, id: "regression-host-first", bonus: 5},
        {...baseSound, id: "regression-host-react", bonus: 9}
    ]);
    bot.hand = new Set([{...baseSound, id: "regression-bot-invasion", bonus: 8, ownerId: bot.id}]);
    human.balance.skillPoints = 8;
    game.matchDJs.base = 0;
    game.event.trends.clear();
    win77.pokeButton.dia.renderMatchHand();
    click("#bottom-hand .card__preview");
    click("#rts-btn");
    await waitFor(() => game.invasion && game.player === human && bot.hand.size === 0,
        "bot did not play its attack and return control");
    click("#bottom-hand .card__preview");
    click("#react");
    await waitFor(() => !game.invasion && game.player === human, "bot did not pass after REACT");
    click("#rts-btn");
    await waitFor(() => game.event.rave?.status === "reward", "host could not resolve after the bot passed");
}

async function djCardPresentation() {
    const click = selector => document.querySelector(selector).click();
    const waitFor = async predicate => {
        for (let step = 0; step < 120; step++) {
            if (predicate()) return;
            await new Promise(resolve => setTimeout(resolve, 40));
        }
        throw Error("DJ card presentation did not finish loading");
    };
    const {DJS} = await import("/js/cards/dataDJs.js");
    const {expectationFor, runWant} = await import("/js/cards/matchDJs.js");
    click(".js-phone");
    const input = document.querySelector("#mm-nickname");
    input.value = "N";
    input.form.requestSubmit();
    click(".mm-dial-start");
    const {game} = win77;
    const player = game.player;
    const bot = [...win77.lobby][0];
    player.djs = ["CICO", "SALLY"].map(name => ({card: DJS.find(card => card.name === name), friend: true}));
    const [trend] = game.event.trends;
    win77.renderMatchTable();
    const trendFace = document.querySelector("#top-trends .trend-slot > div");
    if (!trendFace || trendFace.id !== `dne-card-${trend.id}` || document.querySelector(".dj-trend-button")) {
        throw Error("trend should appear above the table");
    }
    trendFace.focus({preventScroll: true});
    await waitFor(() => Math.abs(trendFace.getBoundingClientRect().top) < 2);
    trendFace.blur();
    [...document.querySelectorAll(".mm-djs button")].find(button => button.textContent === "CICO").click();
    const browser = document.querySelector(".dj-browser");
    const face = browser.querySelector(".dj-face");
    await waitFor(() => {
        const image = face.querySelector("img");
        return image && !image.hidden && image.naturalWidth && image.src.endsWith("4-CICO_H.jpg");
    });
    await waitFor(() => !browser.getAnimations().some(animation => animation.playState === "running"));
    const size = face.getBoundingClientRect();
    if (size.width > 478 || size.height > 311 || size.width <= size.height) {
        throw Error(`DJ card escaped the slider bounds: ${size.width} × ${size.height}`);
    }
    face.click();
    await waitFor(() => {
        const image = face.querySelector("img");
        return image && !image.hidden && image.naturalWidth && image.src.endsWith("4-CICO_V.jpg");
    });
    await waitFor(() => !face.getAnimations().some(animation => animation.playState === "running"));
    const portrait = face.getBoundingClientRect();
    if (Math.abs(size.width - portrait.height) > 2 || Math.abs(size.height - portrait.width) > 2 ||
        getComputedStyle(face).borderTopLeftRadius !== "0px") {
        throw Error("rotating the DJ should swap its dimensions and preserve sharp corners");
    }
    browser.querySelector(".dj-controls button:last-child").click();
    await waitFor(() => browser.querySelector(".swiper-slide-active .dj-face img")?.src.endsWith("16-SALLY_V.jpg"));
    browser.querySelector(".swiper-slide-active .dj-face").click();
    await waitFor(() => browser.classList.contains("dj-landscape"));
    browser.querySelector(".dj-controls button:first-child").click();
    await waitFor(() => browser.querySelector(".swiper-slide-active .dj-face img")?.src.endsWith("4-CICO_H.jpg"));
    browser.close();
    click("#next-btn");
    const rodney = {player, entry: {card: DJS.find(card => card.name === "RODNEY"), level: 19}};
    game.matchDJs.invited.push(rodney);
    win77.updateMatchRoster();
    const raveGroup = document.querySelector("#matchmaking-list .mm-rave");
    if (!raveGroup || raveGroup.previousElementSibling?.dataset.playerId !== player.id ||
        raveGroup.querySelector("button")?.textContent !== "RODNEY" || document.querySelector(".mm-djs .mm-rave")) {
        throw Error("rave guests should appear under their host in the roster");
    }
    const previousRoll = game.matchDJs.expectationRoll;
    const oldTarget = expectationFor(player);
    const oldOpponent = expectationFor(bot);
    const random = Math.random;
    Math.random = () => previousRoll >= 12 ? .05 : .85;
    const expectedRoll = Math.floor(Math.random() * 20) + 1;
    const rerolled = runWant(player, rodney);
    Math.random = random;
    if (!rerolled || expectationFor(player) !== oldTarget + expectedRoll - previousRoll ||
        expectationFor(bot) !== oldOpponent || runWant(player, rodney)) {
        throw Error("Rodney should reroll only the host's d20 once");
    }
}

async function raveFeedback() {
    const check = (condition, message) => { if (!condition) throw Error(message); };
    const click = selector => document.querySelector(selector).click();
    const {DJS} = await import("/js/cards/dataDJs.js");
    const {bangerChoices, settleOpenSound} = await import("/js/utils/selectCardToSave.js");
    click(".js-phone");
    await new Promise(resolve => setTimeout(resolve, 50));
    const input = document.querySelector("#mm-nickname");
    input.value = "N";
    input.form.requestSubmit();
    click(".mm-dial-start");
    const {game} = win77;
    const player = game.player;
    const rival = [...win77.lobby][0];
    rival.hand.clear();
    const [sound] = player.hand;
    const makeSound = (name, bonus) => ({
        ...sound, id: name, bonus, soundStat: {...sound.soundStat, tags: ["trance"]}
    });
    const first = makeSound("feedback-first", 4);
    const second = makeSound("feedback-second", 6);
    const stakeA = makeSound("feedback-reward-a", 2);
    const stakeB = makeSound("feedback-reward-b", 3);
    player.hand.clear();
    const pastReward = {owner: player, winningLineupSize: 2, openCards: new Set([first])};
    settleOpenSound(pastReward, first);
    check(first.wasBanger && bangerChoices({owner: rival, winningLineupSize: 2,
        openCards: new Set([first])}).length === 0, "a former banger should remain ineligible for any owner");
    player.hand.add(second);
    player.stakes.add(stakeA);
    player.stakes.add(stakeB);
    game.event.trends.clear();
    game.matchDJs.base = 0;
    for (const name of ["CICO", "JIMMY"]) {
        const card = DJS.find(entry => entry.name === name);
        game.matchDJs.invited.push({player, entry: {card, level: card.level}});
    }
    win77.renderMatchTable();
    win77.pokeButton.dia.updScore();
    win77.pokeButton.dia.renderMatchHand();
    const stack = document.querySelector(".table-dj-carousel");
    stack.querySelector('[aria-label="Next DJ"]').click();
    check(stack.querySelector(".table-dj-face:not([hidden])").getAttribute("aria-label") === "JIMMY",
        "the table carousel should go to the second guest");

    click("#dne-card-feedback-first .card__preview");
    check(game.table.has(first) && !player.hand.has(first), "preview click should play the card");
    check(!document.querySelector("#bottom-hand .js-card-controls, .table-lineup-faces .js-card-controls"),
        "hand and lineup should hide the plus");
    await new Promise(resolve => setTimeout(resolve, 600));
    click("#dne-card-feedback-second .card__preview");
    const score = document.querySelector("#player-score");
    check(game.totalScore === 15 && score.textContent === "4" && score.dataset.counterDelta === "+11",
        "the popup must include the new bonus and the first card's matching bonus");
    player.balance.bankroll += 250;
    win77.updBalanceHUD();
    check(document.querySelector(".js-bankroll-balance").dataset.counterDelta === "+250",
        "bankroll should show the signed change");

    click("#rts-btn");
    for (let step = 0; step < 100 && game.event.rave?.status !== "reward"; step++) {
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    check(!document.querySelector(".check-screen, .mfp-content #dialog-popup") &&
        game.event.rave?.status === "reward", "start should show rewards after the reaction window");
    click("#cards-reward .swiper-slide-active .reward-banger-face");
    check(player.hand.has(second) && document.querySelector("#bottom-hand #dne-card-feedback-second"),
        "chosen banger should appear immediately in the hand");
    click("#cards-reward .swiper-slide-active .reward-flip");
    const take = [...document.querySelectorAll("#cards-reward button")].find(button => button.textContent === "Take");
    take.click();
    check(player.hand.has(stakeA) && document.querySelector("#bottom-hand #dne-card-feedback-reward-a") &&
        document.querySelector("#cards-reward"), "taken sound should appear before remaining rewards settle");
}

async function rewardRecovery() {
    const {calculateLineup} = await import("/js/utils/matchGenreBonus.js");
    const {drawCardsReward} = await import("/js/utils/giveCardsReward.js");
    const {settleOpenSound} = await import("/js/utils/selectCardToSave.js");
    const assert = (value, message) => { if (!value) throw Error(message); };
    document.querySelector(".js-phone").click();
    await new Promise(resolve => setTimeout(resolve, 50));
    const input = document.querySelector("#mm-nickname");
    input.value = "N";
    input.form.requestSubmit();
    document.querySelector(".mm-dial-start").click();
    const {game} = win77;
    const player = game.player;
    const [base] = player.hand;
    const sound = (id, tags = ["techno"]) => ({...base, id, bonus: 9, soundStat: {...base.soundStat, tags}});
    const played = sound("test-played", ["TECHNO", "techno"]);
    const oldTrend = sound("test-old");
    const newTrend = sound("test-new", ["electro"]);
    assert(calculateLineup([played], [newTrend]).totalStrength === 9, "duplicate genre matched itself");
    assert(calculateLineup([played], [oldTrend, newTrend]).totalStrength === 14, "old trend should apply once");
    game.event.trends = new Set([oldTrend, newTrend]);
    win77.renderMatchTable();
    assert(document.querySelectorAll("#top-trends .trend-slot").length === 2, "old trend not displayed");
    const lookalike = sound(played.id);
    const open = {owner: player, winningLineupSize: 2, openCards: new Set([lookalike, played])};
    player.hand.clear();
    settleOpenSound(open, played);
    assert(player.hand.has(played) && !player.hand.has(lookalike), "selected the wrong physical card");
    for (let i = 0; i < 3; i++) player.hand.add(sound("filler-" + i));
    const prizes = [sound("prize1"), sound("prize2"), sound("prize3")];
    const reward = {owner: player, openCards: new Set(), closedCards: new Set(prizes), exchanged: 0};
    const rave = game.event.rave = {status: "reward", reward};
    drawCardsReward(rave);
    const active = () => document.querySelector("#cards-reward .swiper-slide-active .reward-flip");
    active().click();
    active().click();
    assert(player.hand.has(prizes[0]) && player.hand.size === 5, "second click should take revealed card");
    await new Promise(resolve => setTimeout(resolve, 400));
    active().click();
    const drop = [...document.querySelectorAll(".reward-actions button")].find(button => button.textContent === "Drop");
    assert(drop?.getBoundingClientRect().bottom < innerHeight && !drop.disabled, "drop is missing at full hand");
    if (active().classList.contains("--revealed") === false) throw Error("second reward was not revealed");
    document.querySelector("#cards-reward").click();
    assert(player.discard.has(prizes[1]) && player.deck.at(-1) === prizes[2] &&
        rave.status === "complete" && !document.querySelector("#cards-reward"), "background batch routed prizes incorrectly");
}

async function lineupActions() {
    const {playSound, updHand} = await import("/js/cards/dom.cards.js");
    const {inviteHelper} = await import("/js/router/helpDeal.js");
    const {calculateLineup} = await import("/js/utils/matchGenreBonus.js");
    const {collectSoundReward} = await import("/js/utils/selectCardToSave.js");
    const {drawCardsReward} = await import("/js/utils/giveCardsReward.js");
    const check = (condition, label) => { if (!condition) throw Error(label); };
    const click = selector => document.querySelector(selector).click();
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    click(".js-phone");
    await wait(50);
    const input = document.querySelector("#mm-nickname");
    for (const id of ["N", "E", "S"]) {
        input.value = id;
        input.form.requestSubmit();
    }
    click(".mm-dial-start");
    const {game, router} = win77;
    const host = game.player;
    const helper = win77.findPlayerObj("N");
    const invader = win77.findPlayerObj("E");
    const reserve = win77.findPlayerObj("S");
    const [base] = host.hand;
    const sound = (id, bonus, tags = ["techno"]) => ({
        ...base, id, templateId: id, bonus, ownerId: host.id,
        soundStat: {...base.soundStat, tags}
    });
    const paid = host.deck.slice(0, 3);
    host.balance.skillPoints = 4;
    host.hand.clear();
    updHand();
    click("#buy-sound");
    check([...host.buyOffer].every((card, index) => card === paid[index]) && host.balance.skillPoints === 3,
        "BUY must pay one soul and draw the next three personal cards");
    const action = label => [...document.querySelectorAll("dialog[open] button")].find(button => button.textContent === label);
    action("Take").click();
    action("Drop").click();
    action("Done").click();
    check(host.hand.has(paid[0]) && host.discard.has(paid[1]) && host.discard.has(paid[2]) &&
        !host.buyOffer && !document.querySelector("#buy-sound"), "BUY should settle once per turn");

    game.event.trends.clear();
    game.matchDJs.base = 10;
    host.hand.clear();
    const two = sound("actions-two", 2);
    host.hand.add(two);
    playSound(two, host.hand);
    const zero = {...sound("actions-zero", 0), templateId: "demo-dimensional"};
    host.hand.add(zero);
    playSound(zero, host.hand);
    click("dialog[open] .lineup-targets > button");
    check(calculateLineup(game.table).totalStrength === 20 && game.table.size === 1 &&
        !host.hand.has(zero) && document.querySelector(".zero-cover--boost"), "zero should boost a two without consuming a slot");
    const filler = Array.from({length: 4}, (_, i) => sound("actions-filler-" + i, 3));
    for (const card of filler) {
        host.hand.add(card);
        playSound(card, host.hand);
    }
    const replacement = sound("actions-replacement", 5);
    host.hand.add(replacement);
    playSound(replacement, host.hand);
    click("dialog[open] .lineup-targets > button:last-child");
    check(game.table.size === 5 && game.table.has(replacement) && host.discard.has(filler[3]),
        "sixth sound should replace exactly the selected sound");

    game.table.clear();
    game.event.zeroEffects.clear();
    host.score = 0;
    host.genreBonus = 0;
    for (const bot of [helper, invader, reserve]) bot.hand.clear();
    const opening = sound("actions-opening", 2, []);
    host.hand.add(opening);
    playSound(opening, host.hand);
    const support = sound("actions-support", 9, []);
    helper.hand.add(support);
    check(inviteHelper(host, helper, 1, 1) && game.player === host &&
        game.table.has(support) && game.totalScore === 11, "an interested bot must join and strengthen the host");
    const {beginInvasion, pass} = await import("/js/router/callFriend.js");
    check(beginInvasion(invader.id), "invader could not enter");
    const invaderSound = sound("actions-invader", 5, []);
    invader.hand.add(invaderSound);
    playSound(invaderSound, invader.hand);
    const counterSupport = sound("actions-counter-support", 8, []);
    reserve.hand.add(counterSupport);
    check(inviteHelper(invader, reserve, 1, 2) && game.player === invader &&
        game.invasion.table.has(counterSupport) && game.totalScore === 13,
        "an invader with a rival helper can invite the fourth player");
    pass();
    check(game.player === host && !game.invasion, "pass restores control to the winner");
    const reward = collectSoundReward(2);
    check(reward.deal?.helper === helper.id, "only the winning assistance contract follows the reward");
    const closedPrize = [...reward.closedCards][0];
    const openPrizes = [...reward.openCards];
    game.event.rave = {status: "reward", reward};
    drawCardsReward(game.event.rave);
    click("#cards-reward .swiper-slide-active .reward-banger-face");
    for (let next = document.querySelector("#cards-reward .swiper-slide-active .reward-banger-face"); next;
        next = document.querySelector("#cards-reward .swiper-slide-active .reward-banger-face")) next.click();
    const screen = document.querySelector("#cards-reward");
    if (screen) screen.click();
    check(closedPrize.ownerId === helper.id && openPrizes.some(card => card.ownerId === helper.id),
        "helper should receive their contracted open and closed rewards");
    const bangers = openPrizes.filter(card => host.hand.has(card));
    check(bangers.length === 1 && bangers[0].wasBanger && openPrizes.every(card =>
        card === bangers[0] || host.discard.has(card) || helper.discard.has(card)),
        "only the banger can go to hand and all other open rewards go to their owner's discard");
}

async function main() {
    const port = process.argv[2] ?? 9222;
    const origin = new URL(process.argv[3] ?? "http://localhost:3000").origin;
    const tabs = await json("http://127.0.0.1:" + port + "/json/list");
    const target = tabs.find(tab => tab.type === "page" && tab.url.startsWith(origin + "/game.html"));
    assert.ok(target, "Open local game.html in the test profile first");
    const page = await connect(target.webSocketDebuggerUrl);
    const evaluate = async expression => {
        const result = await page.send("Runtime.evaluate", {expression, awaitPromise: true, returnByValue: true, userGesture: true});
        if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
        return result.result.value;
    };

    try {
        await page.send("Runtime.enable");
        if (process.env.DNE_ACTIONS_ONLY) {
            for (let attempt = 0; attempt < 220; attempt++) {
                if (await evaluate("Boolean(window.win77?.mm)").catch(() => false)) break;
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            await evaluate("(" + lineupActions + ")()");
            assert.deepEqual(page.exceptions.map(error => error.exception?.description ?? error.text), []);
            console.log("Lineup action checks passed.");
            return;
        }
        if (process.env.DNE_RECOVERY_ONLY) {
            for (let attempt = 0; attempt < 220; attempt++) {
                if (await evaluate("Boolean(window.win77?.mm)").catch(() => false)) break;
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            await evaluate("(" + rewardRecovery + ")()");
            console.log("Reward recovery checks passed.");
            return;
        }
        if (process.env.DNE_FEEDBACK_ONLY) {
            for (let attempt = 0; attempt < 220; attempt++) {
                if (await evaluate("Boolean(window.win77?.mm)").catch(() => false)) break;
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            await evaluate("(" + raveFeedback + ")()");
            assert.deepEqual(page.exceptions.map(error => error.exception?.description ?? error.text), []);
            console.log("Rave feedback checks passed.");
            return;
        }
        const results = [];
        for (const [index, nicks] of [["N"], ["N", "S"], ["N", "E", "S"]].entries()) {
            const query = "?bot-match=" + index;
            await page.send("Page.navigate", {url: origin + "/game.html" + query});
            for (let attempt = 0; attempt < 250; attempt++) {
                if (await evaluate("location.search === " + JSON.stringify(query) +
                    " && document.readyState === 'complete' && Boolean(window.win77?.mm)").catch(() => false)) break;
                await new Promise(resolve => setTimeout(resolve, 100));
            }
            results.push(await evaluate("(" + playMatch + ")(" + JSON.stringify(nicks) + "," + (17 + index) + ")"));
        }
        assert.notDeepEqual(results[1].sample, results[2].sample, "S received the same cards in consecutive matches");
        await page.send("Page.navigate", {url: origin + "/game.html?human-finish"});
        for (let attempt = 0; attempt < 250; attempt++) {
            if (await evaluate("location.search === '?human-finish' && document.readyState === 'complete' && Boolean(window.win77?.mm)").catch(() => false)) break;
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        await evaluate("(" + humanTenthSoul + ")()");
        await page.send("Page.navigate", {url: origin + "/game.html?react-pass"});
        for (let attempt = 0; attempt < 250; attempt++) {
            if (await evaluate("location.search === '?react-pass' && document.readyState === 'complete' && Boolean(window.win77?.mm)").catch(() => false)) break;
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        await evaluate("(" + resolveAfterBotPass + ")()");
        await page.send("Page.navigate", {url: origin + "/game.html?dj-cards"});
        for (let attempt = 0; attempt < 250; attempt++) {
            if (await evaluate("location.search === '?dj-cards' && document.readyState === 'complete' && Boolean(window.win77?.mm)").catch(() => false)) break;
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        await evaluate("(" + djCardPresentation + ")()");
        assert.deepEqual(page.exceptions.map(error => error.exception?.description ?? error.text), []);
        console.log("Chrome bot matches completed", results.map(({nicks, turns, souls}) => ({nicks, turns, souls})));
    } finally {
        page.close();
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
