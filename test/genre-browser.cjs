// Start npm run dne and open local game.html in an isolated Chrome DevTools profile.
// Run: node test/genre-browser.cjs [DevTools port] [game origin]
const assert = require("node:assert/strict");
const {connect, json} = require("./rave-browser.cjs");

async function checkGenres() {
    const {setSoundStat} = await import("/js/utils/setSoundStat.js");
    const {calculateLineup, getGenreBonus, matchGenreBonus, updateGenreHighlights} =
        await import("/js/utils/matchGenreBonus.js");
    const {updTable, drawLootCards} = await import("/js/cards/dom.cards.js");
    const {updScore} = await import("/js/hud/score.hud.js");
    const {game, router, lobby} = win77;
    const check = (actual, expected, name) => {
        if (JSON.stringify(actual) !== JSON.stringify(expected)) {
            throw new Error(name + ": expected " + JSON.stringify(expected) + ", got " + JSON.stringify(actual));
        }
    };
    let number = 0;
    const make = (bonus, genres, customLimits) => setSoundStat({
        id: "genre-test-" + ++number, name: "Genre fixture", type: "sound", bonus,
        limits: customLimits ?? "46m of " + genres, costObj: {}
    });
    const color = value => value ? "rgb(0, 103, 82)" : "rgb(0, 0, 0)";
    const textBonus = value => value > 0 ? "+" + value : String(value);
    const checkDom = (scope, cards, result, name) => {
        const printed = [0, 0];
        for (const sound of cards) {
            const data = result.cards.get(sound.id);
            const wrap = scope.querySelector("#dne-card-" + sound.id);
            const article = wrap.querySelector(".card--sound");
            check(Number(article.dataset.multiplier), data.multiplier, name + " tier");
            check(wrap.classList.contains("genre-matched"), data.multiplier === 2, name + " full class");
            check(wrap.classList.contains("genre-half-matched"), data.multiplier === 1.5, name + " half class");
            const sides = [...article.querySelectorAll(".card__sound-info")];
            check(sides.length, 2, name + " sides");
            sides.forEach((side, i) => {
                const labels = [...side.querySelectorAll(".card__sound-genre")];
                const highlighted = labels.filter(label => label.classList.contains("card__sound-genre--matched"));
                check(highlighted.map(label => label.dataset.genre).sort(), [...data.matchedGenres].sort(), name + " matched genres");
                for (const label of labels) {
                    check(getComputedStyle(label).color, color(data.matchedGenres.has(label.dataset.genre)), name + " genre color");
                }
                const main = side.querySelector(".card__bonus");
                const half = side.querySelector(".card__sound-bonus--half");
                const double = side.querySelector(".card__sound-bonus--double");
                check(main.textContent, textBonus(data.effectiveBonus), name + " effective bonus");
                check(getComputedStyle(main).color, color(data.multiplier !== 1), name + " main color");
                check(getComputedStyle(half).color, color(data.multiplier === 1.5), name + " half color");
                check(getComputedStyle(double).color, color(data.multiplier === 2), name + " double color");
                if (data.multiplier === 1.5) check(Number(half.textContent), data.effectiveBonus, name + " active half");
                if (data.multiplier === 2) check(Number(double.textContent), data.effectiveBonus, name + " active double");
                printed[i] += Number(main.textContent);
            });
        }
        check(printed, [result.totalStrength, result.totalStrength], name + " both displayed totals");
    };

    const cases = [
        ["single", [[5, "Industrial"]], [5]],
        ["TWIX", [[5, "Industrial"], [3, "Industrial"]], [8, 5]],
        ["TWIX-UP", [[4, "Industrial Techno"], [6, "Industrial Techno"]], [8, 12]],
        ["SET", [[4, "Industrial"], [6, "Industrial Techno"], [8, "Techno"]], [6, 12, 12]],
        ["SET-UP", [[3, "Industrial"], [4, "Industrial"], [5, "Industrial"]], [6, 8, 10]],
        ["LINE-UP", [[2, "Industrial"], [4, "Industrial"], [6, "Industrial"], [8, "Industrial"]], [4, 8, 12, 16]],
        ["non-adjacent", [[3, "Electro"], [2, "Industrial"], [5, "Electro"]], [5, 2, 8]],
        ["zero card", [[0, "EBM"], [4, "EBM"]], [0, 6]],
        ["same base", [[5, "EBM"], [5, "EBM"]], [8, 8]],
        ["rounded TWIX-UP", [[3, "Techno EBM"], [5, "Techno EBM"]], [7, 11]],
        ["three shared genres", [[3, "Techno EBM Electro"], [5, "Techno EBM Electro"]], [9, 14]],
        ["overlapping Industrial and Techno",
            [[4, "ELECTRO INDUSTRIAL TECHNO"], [5, "INDUSTRIAL DOWNTEMPO SYNTHWAVE"], [6, "INDUSTRIAL TECHNO EBM"]],
            [10, 10, 15]]
    ];
    const tableNode = document.querySelector("#table");
    game.versusScore = 9999;
    for (const [name, inputs, expected] of cases) {
        const cards = inputs.map(([bonus, tags]) => make(bonus, tags));
        game.table = new Set(cards);
        updTable();
        const result = calculateLineup(game.table);
        check([...result.cards.values()].map(card => card.effectiveBonus), expected, name);
        checkDom(tableNode, cards, result, name);
        if (name.startsWith("overlapping")) {
            check([...result.cards.values()].map(card => [...card.matchedGenres].sort()),
                [["industrial", "techno"], ["industrial"], ["industrial", "techno"]], name);
            check(matchGenreBonus(game.table), 25, "separate payout rounding preserved");
        }
    }

    const first = make(4, "", "Demo vinyl, 46m <b>NEW-WAVE</b><br>Industrial");
    const middle = make(6, "Industrial new‑wave");
    const last = make(8, "NEW-WAVE Techno");
    check(first.soundStat.tags, ["new-wave", "industrial"], "legacy data/HTML");
    game.table = new Set([first, middle, last]);
    updTable();
    const snapshot = Array.from(game.table);
    const baseSum = cards => cards.reduce((sum, card) => sum + card.bonus, 0);
    game.player.score = baseSum(snapshot);
    game.player.genreBonus = 0;
    for (let i = 0; i < 4; i++) {
        updScore();
        const result = calculateLineup(game.table);
        check(game.totalScore, result.totalStrength, "idempotent HUD score");
        checkDom(tableNode, snapshot, result, "repeated scoreboard updates");
    }
    game.table.delete(middle);
    let result = calculateLineup(game.table);
    updateGenreHighlights(tableNode, result);
    const removed = tableNode.querySelector("#dne-card-" + middle.id);
    check([...removed.querySelectorAll(".card__bonus")].map(node => node.textContent), ["+6", "+6"], "clear a removed card");
    check(removed.querySelectorAll(".card__sound-genre--matched").length, 0, "clear removed genres");
    first.bonus = 9;
    game.table = new Set([last, first]);
    updTable();
    result = calculateLineup(game.table);
    checkDom(tableNode, [last, first], result, "reorder, base change and redraw");
    game.table.add(middle);
    game.table = new Set([last, middle, first]);
    updTable();
    checkDom(tableNode, [last, middle, first], calculateLineup(game.table), "add the middle card again");
    game.table = new Set([first]);
    updTable();
    checkDom(tableNode, [first], calculateLineup(game.table), "dissolved combination");
    check(first.bonus, 9, "renderer never writes the base value");

    const other = {id: "genre-fixture-invader", score: 7, genreBonus: 0};
    lobby.add(other);
    router.matchmaking = true;
    game.table = new Set([first, last]);
    game.player.score = baseSum([first, last]);
    game.player.genreBonus = 0;
    game.invasion = {host: game.player.id, invader: other.id, table: new Set([make(4, "Techno"), make(3, "Techno")])};
    const invaderNode = document.createElement("div");
    invaderNode.id = "table-invader";
    tableNode.parentElement.append(invaderNode);
    updTable();
    updScore();
    const hostResult = getGenreBonus(game.table);
    const invaderResult = calculateLineup(game.invasion.table);
    checkDom(tableNode, [...game.table], hostResult, "matchmaking host table");
    checkDom(invaderNode, [...game.invasion.table], invaderResult, "matchmaking invader table");
    check(other.score, invaderResult.totalStrength, "matchmaking invader score");
    check(game.totalScore, hostResult.totalStrength, "matchmaking host score");

    let eventLineup = document.querySelector("#lineup");
    if (!eventLineup) {
        eventLineup = document.createElement("div");
        eventLineup.id = "lineup";
        document.body.append(eventLineup);
    }
    eventLineup.replaceChildren();
    drawLootCards(game.table, "#lineup");
    checkDom(eventLineup, [...game.table], hostResult, "redraw for the event phase");
    return cases.map(([name]) => name).concat("mutations and redraw", "matchmaking and phase");
}

async function main() {
    const port = process.argv[2] ?? 9222;
    const origin = new URL(process.argv[3] ?? "http://localhost:3000").origin;
    const [target] = (await json("http://127.0.0.1:" + port + "/json/list"))
        .filter(target => target.type === "page" && target.url.startsWith(origin + "/game.html"));
    assert.ok(target, "Open local game.html in the test profile first");
    const page = await connect(target.webSocketDebuggerUrl);
    const evaluate = async expression => {
        const result = await page.send("Runtime.evaluate", {expression, awaitPromise: true, returnByValue: true});
        if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
        return result.result.value;
    };
    try {
        await page.send("Runtime.enable");
        const query = "?genre-test=" + Date.now();
        await page.send("Page.navigate", {url: origin + "/game.html" + query});
        let ready = false;
        for (let attempt = 0; attempt < 100 && !ready; attempt++) {
            ready = await evaluate(`location.search === ${JSON.stringify(query)} &&
                document.readyState === "complete" && typeof window.win77?.setCurrentDay === "function"`).catch(() => false);
            if (!ready) await new Promise(resolve => setTimeout(resolve, 100));
        }
        assert.ok(ready, "The game did not initialize");
        const cases = await evaluate(`(${checkGenres})()`);
        assert.deepEqual(page.exceptions.map(error => error.exception?.description ?? error.text), []);
        console.log("Chrome genre checks passed:", cases.join(", "));
    } finally {
        page.close();
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
