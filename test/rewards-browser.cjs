// Open local game.html in an isolated Chrome DevTools profile before running.
// node test/rewards-browser.cjs [port] [base URL with trailing slash] [screenshot directory]
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { connect, json } = require("./rave-browser.cjs");

async function install() {
    const load = file => import(new URL(file, location.href));
    const { updHand } = await load("js/cards/dom.cards.js");
    const { initNextBtn } = await load("js/router/router.module.js");
    const { startPlayerTurn } = await load("js/utils/finishRoundForPlayer.js");
    const { countVictoryPoints } = await load("js/theday/finishParticipation.js");
    const { game, router } = win77;
    const player = game.player;
    const $ = selector => document.querySelector(selector);
    const buttons = selector => [...document.querySelectorAll(selector)];
    const check = (value, label) => { if (!value) throw Error(label); };
    const move = (card, from, owner, zone) => win77.moveSoundToPlayer(card.id, from, owner, zone);
    const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const setGenres = (card, tags) => {
        card.soundStat = {...card.soundStat, tags};
        card.limits = (card.soundStat.duration ?? 0) + "m of " + tags.join(", ");
    };
    const selectBanger = choose => (choose
        ? $(".swiper-slide-active .reward-banger-face")
        : buttons("#cards-reward button").find(button => button.textContent === "Skip")).click();

    function setLastCard({success, hasCard = true, payable = 0}) {
        const card = [...player.hand][0];
        for (const sound of [...player.hand]) {
            if (!hasCard || sound !== card) move(sound, player.hand, player, "discard");
        }
        for (const sound of player.deck.slice(payable)) move(sound, player.deck, player, "discard");
        player.deckPhase = "final";
        game.versusScore = success ? 0 : 9999;
        player.score = 0;
        updHand();
        return card;
    }

    function confirm() {
        const modal = $("#dialog-popup .js-answer");
        check(modal?.textContent.includes("Resolve"), "Confirmation without guest budget");
        modal.click();
        modal.click();
        check(game.event.rave.status === "reward" && game.event.rave.interval === null &&
            !$(".js-rick-portal") && !$(".check-screen--final"), "One no-guest settlement and no early final");
        const receipt = $(".check-screen");
        receipt.click();
        receipt.click();
    }

    window.rewardTest = {
        startingDeck: [...player.deck],
        async prepareAutomatic() {
            const { getSoundDuration } = await load("js/utils/setSoundStat.js");
            check(!player.stakes.size && !$("#bottom-hand .js-stake-sound"), "Fresh bank and no separate Stake button");
            const firstStake = player.deck[0];
            const size = player.deck.length;
            const [first, second] = [...player.hand].filter(card => Number(card.bonus) > 0);
            const click = card => $("#bottom-hand #dne-card-" + card.id + " button").click();
            game.versusScore = 1000;
            const firstButton = $("#bottom-hand #dne-card-" + first.id + " button");
            firstButton.click();
            firstButton.click();
            check(game.table.size === 1 && game.table.has(first) && player.stakes.has(firstStake) &&
                player.stakes.size === 1 && player.hand.size === 4 &&
                Number($(".js-deck-balance").textContent) === size - 1, "Normal plus pays once with the top card");
            const back = $("#table .table-stake-back");
            const face = $("#table #dne-card-" + first.id);
            check(back && !back.id && back.getBoundingClientRect().top < face.getBoundingClientRect().top,
                "Real stake has a visible unlabelled back under the face");
            game.versusScore = 0;
            click(second);
            const stakes = [...player.stakes];
            check(stakes.every((card, i) => card === this.startingDeck[i]), "All stakes come from the top in order");
            check(game.table.size === 2 && buttons("#table .card--sound").length === 2 &&
                buttons("#table .table-stake-back").length === stakes.length, "Separate face and back counts");
            const expectedTurn = game.turn;
            confirm();
            check(game.event.lineup.length === 2 && game.event.lineup.every(({line, time}) =>
                (line === first || line === second) && time === getSoundDuration(line)),
                "Only two playable faces enter duration calculation");
            check(game.event.rave.reward.closedCards.size === stakes.length &&
                stakes.every(card => game.event.rave.reward.closedCards.has(card)), "Receipt captures the actual bank");
            const root = $(".reward-stack");
            check(root.swiper.params.effect === "cards" && buttons(".reward-banger-face .card--sound").length === 2 &&
                !$(".reward-banger-face [href], .reward-banger-face button"), "Banger faces use the card design without gameplay links");
            this.automatic = {second, stakes, root, expectedTurn};
            const rect = $(".swiper-slide-active .reward-banger-face").getBoundingClientRect();
            return {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, width: rect.width};
        },

        async completeAutomatic() {
            const {second, stakes, root, expectedTurn} = this.automatic;
            const swiper = root.swiper;
            check(swiper.activeIndex === 1 && !game.event.rave.reward.openSettled && game.turn === expectedTurn,
                "Swiping a banger face changes the active slide without choosing");
            const banger = $(".swiper-slide-active .reward-banger-face");
            banger.click();
            banger.click();
            check(swiper.destroyed && player.hand.has(second) && second.wasBanger &&
                !$(".reward-flip.--revealed"), "Click selects the visible banger and destroys the old Swiper");
            for (const [index, stake] of stakes.entries()) {
                check(game.turn === expectedTurn && game.event.rave.status === "reward" &&
                    game.event.rave.reward.closedCards.has(stake), "Turn is locked while any real stake remains");
                $(".swiper-slide-active .reward-back").click();
                $(".reward-actions button:nth-child(2)").click();
                check(player.discard.has(stake), "Distribution moves the same stake to discard");
                if (index + 1 < stakes.length) await frame();
            }
            check(!$("#cards-reward") && game.event.rave.status === "complete" && game.turn === expectedTurn + 1,
                "Only the last stake advances the turn");
        },

        async slots() {
            const { calculateLineup } = await load("js/utils/matchGenreBonus.js");
            const cards = [...player.hand];
            const tags = [["techno", "house", "techno"], ["rock"], ["techno", "rock"], ["house"], ["techno", "house"]];
            cards.forEach((card, index) => { card.soundStat = {...card.soundStat, tags: tags[index]}; });
            const paid = [1, 2, 2, 3, 3];
            const deck = [...player.deck];
            game.event.trends.add({...cards[0], id: "test-trend"});
            game.versusScore = 99999;
            for (const [index, card] of cards.entries()) {
                $("#bottom-hand #dne-card-" + card.id + " button").click();
                check(player.stakes.size === paid[index] && player.deck[0] === deck[paid[index]] &&
                    buttons("#table .table-stake-back").length === paid[index], "Pay only missing whole slots");
                check(Number($("#player-score").textContent) === calculateLineup(game.table).totalStrength,
                    "Stakes are excluded from the score");
            }
            check(buttons("#table .table-lineup-combination").length === 2, "Layout follows the chosen partition");
        },

        async combinations() {
            const { layoutLineup } = await load("js/cards/lineupSlots.js");
            const fixture = (...tags) => tags.map((tags, id) => ({id, soundStat: {tags}}));
            const checkCost = (halfSlots, ...tags) => {
                const result = layoutLineup(fixture(...tags));
                check(result.halfSlots === halfSlots && result.paidSlots === Math.ceil(halfSlots / 2),
                    "Exact cost for tags " + JSON.stringify(tags));
                return result;
            };
            checkCost(2, ["a"]);
            checkCost(4, ["a"], ["b"]);
            checkCost(3, ["a"], ["a"]);
            checkCost(2, ["a", "b"], ["a", "b"]);
            for (let count = 3; count <= 5; count++) {
                check(checkCost(2, ...Array.from({length: count}, () => ["a"])).combinations[0].type === "stack",
                    "Every card shares the stack genre");
            }
            const pairs = checkCost(6, ["a"], ["a"], ["b"], ["b"]);
            check(pairs.paidSlots === 3 && pairs.combinations.length === 2 &&
                pairs.combinations.every(combo => combo.type === "pair"),
                "Two separate pairs round only after summing");
            const bridge = checkCost(4, ["a"], ["b"], ["a", "b"]).combinations[0];
            check(bridge.type === "bridge" && bridge.cards[0].id === 2, "Bridge center is determined by links");
            checkCost(6, ["a"], ["a", "b"], ["b", "c"], ["c"]);

            const { updTable } = await load("js/cards/dom.cards.js");
            const cards = [...player.hand];
            const tags = [["techno"], ["house"], ["techno", "house"]];
            cards.slice(0, 3).forEach((card, index) => setGenres(card, tags[index]));
            updHand();
            game.versusScore = 99999;
            for (const card of cards.slice(0, 3)) $("#bottom-hand #dne-card-" + card.id + " button").click();
            function checkGeometry(kind, center) {
                const group = $('#table [data-combination="' + kind + '"]');
                const faces = [...group.children].map(node => node.querySelector(".card--sound"));
                const rects = faces.map(face => face.getBoundingClientRect());
                const headers = faces.map(face => face.querySelector(".card__sound-info").getBoundingClientRect());
                for (const [i, header] of headers.entries()) {
                    check(rects.slice(i + 1).every(rect =>
                        rect.top + .1 >= header.bottom || rect.left >= header.right || rect.right <= header.left),
                        "Every top header remains exposed");
                }
                check(Math.abs(group.getBoundingClientRect().width / rects[0].width - (kind === "bridge" ? 2 : 1)) < .02,
                    "Visual width agrees with combo cost");
                if (kind === "bridge") {
                    check(faces[0].parentElement.id.endsWith(center.id) &&
                        rects[1].left < rects[0].left && rects[2].left > rects[0].left &&
                        rects[1].top === rects[2].top, "Two sides cover the center symmetrically below its header");
                }
            }
            checkGeometry("bridge", cards[2]);
            setGenres(cards[1], ["techno", "house"]);
            updTable();
            checkGeometry("stack");
            for (const card of cards.slice(3)) {
                setGenres(card, ["techno"]);
                $("#bottom-hand #dne-card-" + card.id + " button").click();
                checkGeometry("stack");
            }
            const firstHeader = $('#table [data-combination="stack"] .card__sound-info');
            firstHeader.style.height = firstHeader.offsetHeight + 8 + "px";
            await frame();
            checkGeometry("stack");
        },

        async visual(stage) {
            await document.fonts.ready;
            await frame();
            const title = $(".reward-title");
            const stack = $(".reward-stack");
            const rect = element => element.getBoundingClientRect();
            const controls = buttons(".reward-controls button:not([hidden])")
                .filter(button => rect(button).height > 0);
            const active = stack.querySelector(".swiper-slide-active");
            check(title && rect(title).top >= 0 && rect(title).bottom + 8 <= rect(stack).top,
                "Animated title and shadows have space above the stack " +
                JSON.stringify([innerWidth, innerHeight, rect(title).toJSON(), rect(stack).toJSON()]));
            check(getComputedStyle(title).animationName === "title-rotation, font-shadow-404",
                "Reward heading uses the start effects");
            const face = active.querySelector(".card--sound");
            check(Math.abs(rect(face).width - rect(stack).width) < 2 &&
                Math.abs(rect(face).height - rect(stack).height) < 2, "The whole face fits inside the reward stack");
            for (const button of controls) {
                const bounds = rect(button);
                check(bounds.height >= 44 && bounds.left >= 0 && bounds.right <= innerWidth &&
                    bounds.top >= 0 && bounds.bottom <= innerHeight &&
                    (bounds.top >= rect(stack).bottom || bounds.bottom <= rect(stack).top),
                    "Visible reward buttons fit and clear the card");
            }
            if (stage === "banger") return;
            const back = active.querySelector(".reward-back");
            const stake = $(".table-stake-back");
            const hidden = document.createElement("article");
            hidden.className = "card card--sound --hide";
            document.body.append(hidden);
            try {
                const style = getComputedStyle(back);
                const source = new URL("img/sound-bg.jpg", location.href).href;
                check(style.backgroundImage === 'url("' + source + '")' && style.backgroundSize === "contain" &&
                    style.backgroundRepeat === "no-repeat" && !back.textContent &&
                    getComputedStyle(hidden, "::before").backgroundImage === style.backgroundImage &&
                    (!stake || getComputedStyle(stake).backgroundImage === style.backgroundImage),
                    "Reward, stakes and hidden cards share one relative image source without tiling");
                const image = new Image();
                image.src = source;
                await image.decode();
            } finally {
                hidden.remove();
            }
        },

        handClicks() {
            const [first, second, third, fourth, fifth] = [...player.hand];
            const baseTags = [["techno"], ["techno", "house"], ["techno", "rock"], ["reggae"], ["jazz"]];
            [...player.hand].forEach((card, index) => setGenres(card, baseTags[index]));
            updHand();
            game.versusScore = 99999;
            const select = (card, selector) => $("#bottom-hand #dne-card-" + card.id + " " + selector);
            const openingDeck = [...player.deck];
            select(first, ".card__sound-genre").click();
            check(game.table.has(first) && player.stakes.size === 1, "Genre label plays from the hand");
            select(second, ".card__bonus").click();
            check(game.table.has(second) && player.stakes.size === 2, "Nominal plays from the hand");
            const pair = $("#table [data-combination=pair]");
            const [lower, upper] = [...pair.children].map(face => face.querySelector(".card--sound"));
            check(pair.offsetWidth === 450 &&
                upper.getBoundingClientRect().top >= lower.querySelector(".card__sound-info").getBoundingClientRect().bottom,
                "A half-overlap pair exposes the bottom card's complete header");
            select(third, ".card--sound").click();
            check(game.table.has(third) && player.stakes.size === 2 && player.deck[0] === openingDeck[2] &&
                buttons("#table .table-stake-back").length === 2 &&
                [...player.stakes].every((card, index) => card === openingDeck[index]),
                "Pair-to-stack keeps both physical stakes and free card area plays");
            const stack = $("#table [data-combination=stack]");
            check(stack.children.length === 3 && Math.abs(stack.offsetWidth - 300) <= 1, "Overpay does not stretch the stack");
            updHand();
            updHand();
            const plus = select(fourth, ".js-card-controls button");
            plus.click();
            plus.click();
            check(game.table.size === 4 && player.stakes.size === 2, "Prepaid excess covers the next play and plus runs once");

            const preview = select(fifth, ".card__preview");
            check(preview.href && preview.target === "_blank" && preview.relList.contains("noopener") &&
                preview.relList.contains("noreferrer"), "Album preview keeps a safe new-tab link");
            const unchanged = [game.table.size, player.stakes.size, player.deck.length, game.totalScore, player.hand.size];
            preview.href = "game.html?album-preview-test";
            preview.querySelector("img").click();
            check(JSON.stringify(unchanged) === JSON.stringify([
                game.table.size, player.stakes.size, player.deck.length, game.totalScore, player.hand.size
            ]), "Clicking the cover changes no game state");
        },

        shortage() {
            const card = setLastCard({success: false});
            const before = [...player.discard];
            $("#bottom-hand #dne-card-" + card.id + " button").click();
            check(player.hand.has(card) && !player.stakes.size && !game.table.size &&
                before.every(item => player.discard.has(item)) && $(".check-screen--final"),
                "An unaffordable lineup never partly mutates cards and can finish participation");
        },

        refill() {
            const card = setLastCard({success: true});
            player.deckPhase = "first";
            const discarded = new Set(player.discard);
            $("#bottom-hand #dne-card-" + card.id + " button").click();
            check(player.deckPhase === "final" && player.stakes.size === 1 &&
                discarded.has([...player.stakes][0]) && !player.discard.size &&
                Number($(".js-deck-balance").textContent) === discarded.size - 1,
                "Automatic payment uses the one legal refill and reports its final count");
        },
        async partial() {
            check(game.options.enableGuestPhase === false, "Guest phase is off by default");
            win77.stakeSound(2);
            const stakes = [...player.stakes];
            setLastCard({success: true});
            game.round = 999;
            const tops = localStorage.getItem("tops");
            const startingSouls = player.balance.skillPoints;
            const startingBankroll = player.balance.bankroll;
            $("#bottom-hand .js-card-controls button").click();
            check(!$(".check-screen--final"), "Last successful card can resolve");
            confirm();
            check($(".reward-banger-face") && !$(".reward-back"), "Open reward precedes closed cards");
            selectBanger(false);
            check(player.stakes.size === 0 && game.event.rave.reward.closedCards.has(stakes[0]),
                "Own real stakes are in the reward");
            const bottom = $(".reward-controls button");
            bottom.click();
            bottom.click();
            check($(".reward-progress").textContent === "1/3" && player.deck[0] === stakes[0],
                "A repeated click does not put a second card under");
            await frame();
            bottom.click();
            check(game.event.rave.status === "complete" && !$("#cards-reward") && !$(".check-screen--final"),
                "Two cards finish distribution and restore play");
            check(game.event.rave.reward.exchanged === 0 &&
                player.balance.skillPoints === startingSouls + 2 && player.balance.bankroll === startingBankroll,
                "Incomplete group pays nothing, no guest budget charged");
            check(stakes.every(card => player.hand.has(card)), "Next solo turn drafts both bottomed cards");
            check(localStorage.getItem("tops") === tops, "No financial record written");
        },

        prepareStack() {
            const other = [...win77.players].find(candidate => candidate.id !== player.id);
            win77.invite(other.id);
            const guest = win77.findPlayerObj(other.id);
            initNextBtn();
            router.nextStep();
            player.balance.skillPoints = 4;
            const ownStake = player.deck[0];
            win77.stakeSound(1, player);
            win77.stakeSound(11, guest);
            const expected = [ownStake, ...guest.stakes];
            const open = [...player.hand][0];
            game.versusScore = 0;
            player.score = 0;
            updHand();
            $("#bottom-hand .js-card-controls button").click();
            confirm();
            check(router.currentPipe.stepId === "easy-lineup", "Matchmaking skips easy-event");
            router.nextStep();
            check(router.currentPipe.stepId === "easy-lineup", "Reward blocks phase advance");
            selectBanger(true);
            check(player.hand.has(open) && open.wasBanger && player.hand.size === 5, "Banger resolves before closed cards");
            check(!guest.stakes.size && game.event.rave.reward.closedCards.size === expected.length &&
                expected.every(card => game.event.rave.reward.closedCards.has(card) && card.ownerId === player.id),
                "Bank captures the winner's and opponent's actual cards");
            const scoreStyle = getComputedStyle($("#player-score"));
            const progressStyle = getComputedStyle($(".reward-progress"));
            check(["fontFamily", "textShadow"].every(key => scoreStyle[key] === progressStyle[key]),
                "Exchange progress reuses the lineup score typography");
            const stack = $(".reward-stack");
            check(stack.swiper.params.effect === "cards" && !$(".reward-flip.--revealed"), "Swiper Cards starts face down");
            this.expected = expected;
            const rect = $(".swiper-slide-active .reward-back").getBoundingClientRect();
            return {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, width: rect.width};
        },

        async stack() {
            const swiper = $(".reward-stack").swiper;
            check(swiper.activeIndex === 1 && !$(".reward-flip.--revealed"), "A physical swipe does not reveal the card");
            const shownCard = this.expected[1];
            $(".swiper-slide-active .reward-back").click();
            check($(".swiper-slide-active .reward-flip").classList.contains("--revealed"), "Click reveals the active card");
            const bottom = $(".reward-controls button");
            const take = $(".reward-actions button");
            const drop = $(".reward-actions button:nth-child(2)");
            check(bottom.hidden && take.disabled && !drop.disabled, "Full hand disables only take");
            bottom.click();
            check(game.event.rave.reward.closedCards.has(shownCard), "Revealed card cannot be exchanged");
            drop.click();
            drop.click();
            check(player.discard.has(shownCard) && game.event.rave.reward.closedCards.size === 11, "Drop preserves the real card");
            await frame();
            for (let i = 1; i <= 11; i++) {
                bottom.click();
                if (i < 11) await frame();
                if (i === 2) check($(".reward-progress").textContent === "2/3" && player.balance.skillPoints === 6,
                    "At two closed cards the soul has not been awarded");
                if (i === 3 || i === 6 || i === 9) {
                    const souls = 6 + i / 3;
                    check(player.balance.skillPoints === souls && Number($(".js-skill-points-balance").textContent) === souls &&
                        $(".reward-progress").textContent === "💎", "Exactly one soul and refreshed HUD per trio");
                }
                if (i === 9) await new Promise(resolve => setTimeout(resolve, 520));
                if (i === 10) check(player.balance.skillPoints === 9 && !$(".reward-flying-soul") &&
                    !$(".reward-progress").textContent, "Blind card at nine gives no soul or fake progress");
            }
            check(!$("#cards-reward") && player.balance.skillPoints === 9 &&
                router.currentPipe.stepId === "easy-admin", "Last card closes stack and advances to admin");
            check(new Set(player.deck.slice(-11)).size === 11 &&
                this.expected.filter(card => card !== shownCard).every(card => player.deck.includes(card)),
                "Blind cards remain in the winner's deck without duplication");
        },

        async take() {
            const stake = player.deck[0];
            win77.stakeSound(1);
            setLastCard({success: true});
            $("#bottom-hand .js-card-controls button").click();
            confirm();
            selectBanger(false);
            $(".swiper-slide-active .reward-back").click();
            const take = $(".reward-actions button");
            check(!take.disabled, "Take available with room in hand");
            take.click();
            check(player.hand.has(stake) && !$("#cards-reward") && !$(".check-screen--final"),
                "Taking the last reward allows the next turn");
        },

        finish(success) {
            const last = setLastCard({success, payable: 1});
            const tops = localStorage.getItem("tops");
            const before = countVictoryPoints(player, game);
            const zero = [...player.discard].find(card => card.templateId === "demo-dimensional");
            const dj = {id: "dj", type: "npc"};
            const attached = {id: "owned-attachment", type: "sound", ownerId: player.id};
            const scoringSample = {...player, soundUnderDJs: new Map([[dj, new Set([zero, dj, attached])]])};
            check(countVictoryPoints(scoringSample, game) === before + 1, "Zero, DJ and duplicate sound counted correctly");
            $("#bottom-hand .js-card-controls button").click();
            if (success) {
                check(!$(".check-screen--final"), "Success gets regular settlement first");
                confirm();
                check(!$(".check-screen--final"), "Banger decision precedes the final");
                selectBanger(false);
                $(".swiper-slide-active .reward-back").click();
                $(".reward-actions button:nth-child(2)").click();
                check(player.discard.has(last), "Open card is settled before final scoring");
            } else {
                check(game.jackpot.has(last), "Failed last lineup moves its card to the jackpot");
            }
            const result = $(".check-screen--final");
            const points = player.discard.size + player.stakes.size + 3 * player.balance.skillPoints;
            check(result && result.querySelector(".check-clone-0 > div p").textContent === player.id &&
                Number(result.querySelector(".check-clone-0 .check-clone__points p").textContent) === points,
                "Final screen shows the finishing nickname and victory points");
            const turn = game.turn;
            result.click();
            result.click();
            check(!$(".check-screen") && !$("#cards-reward") && game.over && game.turn === turn &&
                localStorage.getItem("tops") === tops, "Closing a final never starts a reward or turn");
        },

        nextWithoutCards() {
            for (const {id} of [...win77.players].filter(candidate => candidate.id !== player.id).slice(0, 2)) {
                win77.invite(id);
            }
            initNextBtn();
            setLastCard({success: false, hasCard: false});
            game.turn++;
            startPlayerTurn();
            check($(".check-screen--final") && !game.over, "Empty turn finishes player while two others remain");
            const next = router.playersQueue[1];
            $(".check-screen--final").click();
            win77.switchPlayer(player.id);
            check(game.player.id === next && router.currentPipe.stepId === "easy-prepare" &&
                !$("#cards-reward"), "Close advances to an eligible player only");
        }
    };
}

async function main() {
    const port = process.argv[2] ?? 9222;
    const gameUrl = new URL("game.html", process.argv[3] ?? "http://localhost:3000/").href;
    const screenshots = process.argv[4];
    const target = (await json("http://127.0.0.1:" + port + "/json/list"))
        .find(tab => tab.type === "page" && tab.url.startsWith(gameUrl));
    assert.ok(target, "Open local game.html in the test profile first");
    const page = await connect(target.webSocketDebuggerUrl);
    const evaluate = async expression => {
        const result = await page.send("Runtime.evaluate", {expression, awaitPromise: true, returnByValue: true, userGesture: true});
        if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
        return result.result.value;
    };

    const loadGame = async () => {
        const query = "?rewards-test=" + Date.now();
        await page.send("Page.navigate", {url: gameUrl + query});
        for (let attempt = 0; attempt < 150; attempt++) {
            if (await evaluate("location.search === " + JSON.stringify(query) +
                " && document.readyState === 'complete' && Boolean(window.win77?.mm)").catch(() => false)) {
                await evaluate('document.dispatchEvent(new KeyboardEvent("keydown", {key: "F24"}))');
                await evaluate("(" + install + ")()");
                return;
            }
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        throw Error("The game did not initialize");
    };
    const setViewport = (width, height, mobile = false) => page.send("Emulation.setDeviceMetricsOverride", {
        width, height, deviceScaleFactor: 1, mobile
    });
    const capture = async name => {
        if (!screenshots) return;
        await evaluate("document.fonts.ready.then(() => true)");
        await new Promise(resolve => setTimeout(resolve, 360));
        const {data} = await page.send("Page.captureScreenshot", {format: "png", captureBeyondViewport: false});
        fs.mkdirSync(screenshots, {recursive: true});
        fs.writeFileSync(path.join(screenshots, name + ".png"), Buffer.from(data, "base64"));
    };
    try {
        await page.send("Runtime.enable");
        await page.send("Page.bringToFront");
        await page.send("Emulation.setFocusEmulationEnabled", {enabled: true});
        await setViewport(1280, 800);
        await loadGame();
        await evaluate("rewardTest.partial()");
        const swipe = async bounds => {
            const mouse = (type, x, button, buttons) => page.send("Input.dispatchMouseEvent", {
                type, x, y: bounds.y, button, buttons, clickCount: 1
            });
            await mouse("mousePressed", bounds.x + bounds.width * .22, "left", 1);
            for (let i = 1; i <= 8; i++) {
                await mouse("mouseMoved", bounds.x + bounds.width * (.22 - i * .085), "none", 1);
            }
            await mouse("mouseReleased", bounds.x - bounds.width * .46, "left", 0);
            await new Promise(resolve => setTimeout(resolve, 460));
        };
        await loadGame();
        const banger = await evaluate("rewardTest.prepareAutomatic()");
        await evaluate('rewardTest.visual("banger")');
        await capture("laptop-banger");
        await swipe(banger);
        await evaluate("rewardTest.completeAutomatic()");
        await loadGame();
        const closed = await evaluate("rewardTest.prepareStack()");
        await evaluate('rewardTest.visual("closed")');
        await capture("laptop-closed");
        await swipe(closed);
        await evaluate("rewardTest.stack()");
        for (const scenario of ["slots()", "combinations()", "shortage()", "refill()", "take()", "finish(true)", "finish(false)", "nextWithoutCards()"]) {
            await loadGame();
            await evaluate("rewardTest." + scenario);
        }
        await loadGame();
        await evaluate("rewardTest.handClicks()");
        const tabs = await json("http://127.0.0.1:" + port + "/json/list");
        const album = tabs.find(tab => tab.url === gameUrl + "?album-preview-test");
        assert.ok(album && album.id !== target.id, "Cover click opens a separate tab");
        await page.send("Target.closeTarget", {targetId: album.id});
        await capture("laptop-lineup");

        await setViewport(390, 740, true);
        await loadGame();
        await evaluate("rewardTest.prepareAutomatic()");
        await evaluate('rewardTest.visual("banger")');
        await capture("phone-banger");
        await loadGame();
        await evaluate("rewardTest.prepareStack()");
        await evaluate('rewardTest.visual("closed")');
        await capture("phone-closed");
        await evaluate('document.querySelector(".swiper-slide-active .reward-back").click()');
        await evaluate('rewardTest.visual("revealed")');
        await capture("phone-revealed");

        await page.send("Input.dispatchKeyEvent", {type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9, modifiers: 8});
        await page.send("Input.dispatchKeyEvent", {type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9, modifiers: 8});
        await page.send("Input.dispatchKeyEvent", {type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9});
        const drop = await evaluate(`(() => {
            const drop = document.querySelector(".reward-actions button:nth-child(2)");
            const take = drop.previousElementSibling;
            const {x, y, width, height} = drop.getBoundingClientRect();
            return {x: x + width / 2, y: y + height / 2, focus: drop.matches(":focus-visible"),
                disabled: take.disabled, active: document.activeElement?.outerHTML.slice(0, 120)};
        })()`);
        assert.ok(drop.focus && drop.disabled, "Drop takes visible keyboard focus while Take is disabled " + JSON.stringify(drop));
        await page.send("Input.dispatchKeyEvent", {type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9});
        await page.send("Input.dispatchMouseEvent", {type: "mouseMoved", x: drop.x, y: drop.y});
        await new Promise(resolve => setTimeout(resolve, 240));
        assert.ok(await evaluate(`(() => {
            const drop = document.querySelector(".reward-actions button:nth-child(2)");
            return drop.matches(":hover") && getComputedStyle(drop).color === "rgb(255, 255, 0)";
        })()`), "Drop gets the yellow hover accent");
        await capture("phone-action-focus");
        assert.deepEqual(page.exceptions.map(error => error.exception?.description ?? error.text), []);
        console.log("Chrome passed: combinations, hand clicks, album tab, stakes, reward swipes and actions, final screens, and laptop/phone layout.");
    } finally {
        page.close();
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
