// Start npm run dne and a separate Chrome profile with a local DevTools port.
// Run: node test/rave-browser.cjs [DevTools port] [game origin]
const assert = require("node:assert/strict");
const WebSocket = require("ws");
const {get} = require("node:http");

const devtools = "http://127.0.0.1:" + (process.argv[2] ?? 9222);
const origin = new URL(process.argv[3] ?? "http://localhost:3000").origin;

const json = url => new Promise((resolve, reject) => {
    get(url, response => {
        let body = "";
        response.setEncoding("utf8").on("data", chunk => { body += chunk; });
        response.on("end", () => {
            try { resolve(JSON.parse(body)); } catch (error) { reject(error); }
        });
    }).on("error", reject);
});

async function connect(url) {
    const socket = new WebSocket(url);
    await new Promise((resolve, reject) => socket.once("open", resolve).once("error", reject));
    const pending = new Map();
    const exceptions = [];
    let id = 0;
    socket.on("message", raw => {
        const message = JSON.parse(raw);
        if (message.method === "Runtime.exceptionThrown") exceptions.push(message.params.exceptionDetails);
        if (!pending.has(message.id)) return;
        const {resolve, reject} = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result);
    });
    return {
        exceptions, close: () => socket.close(),
        send(method, params = {}) {
            return new Promise((resolve, reject) => {
                pending.set(++id, {resolve, reject});
                socket.send(JSON.stringify({id, method, params}));
            });
        }
    };
}

async function installScenario() {
    const {setupTheday} = await import("/js/theday/setup.theday.js");
    const {initNextBtn} = await import("/js/router/router.module.js");
    const {dialog} = await import("/js/hud/dialog.hud.js");
    const {setSoundStat} = await import("/js/utils/setSoundStat.js");
    const {getGenreBonus} = await import("/js/utils/matchGenreBonus.js");
    const cards = new Map([...win77.game.catalog.all].map(card => [card.id, card]));
    const zero = setSoundStat({...cards.get("album-diffractions"), id: "test-zero", limits: "0m", bonus: 0, soundStat: null});
    const {game, router} = win77;
    const event = game.event;
    const check = (condition, label) => { if (!condition) throw new Error(label); };
    const get = selector => document.querySelector(selector);
    const pending = () => [...event.rave.pending];
    const award = () => get(".check-screen");
    const original = {setInterval, clearInterval, setTimeout, clearTimeout, random: Math.random};
    const jobs = new Map();
    let now = 0;
    let id = -1;
    let seed = 1;
    let forcedType;
    let realGuestTimer = false;
    Math.random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        if (forcedType !== undefined && new Error().stack.includes("at inviteGuest")) return forcedType;
        return seed / 2 ** 32;
    };
    const schedule = (fn, delay, repeats, args) => {
        if (typeof fn !== "function" || delay < 400 || delay > 10000 || (realGuestTimer && repeats && delay >= 3000)) {
            return (repeats ? original.setInterval : original.setTimeout).call(window, fn, delay, ...args);
        }
        jobs.set(--id, {fn, deadline: now + delay, delay, repeats, args});
        return id;
    };
    window.setInterval = (fn, delay, ...args) => schedule(fn, delay, true, args);
    window.setTimeout = (fn, delay, ...args) => schedule(fn, delay, false, args);
    window.clearInterval = id => id < -1 ? jobs.delete(id) : original.clearInterval.call(window, id);
    window.clearTimeout = id => id < -1 ? jobs.delete(id) : original.clearTimeout.call(window, id);
    const tick = ms => {
        const end = now + ms;
        for (;;) {
            const [entry] = [...jobs].filter(([, job]) => job.deadline <= end)
                .sort((a, b) => a[1].deadline - b[1].deadline);
            if (!entry) break;
            const [id, job] = entry;
            now = job.deadline;
            if (job.repeats) job.deadline += job.delay;
            else jobs.delete(id);
            job.fn(...job.args);
        }
        now = end;
    };

    let runs = 0;
    game.options = {...game.options, enableGuestPhase: true, platform: "screen"};
    router.stopEventTiming();
    const start = (points, matchmaking, lineup, maxTime = matchmaking ? 1 : null) => {
        seed = ++runs;
        game.options.maxTime = maxTime;
        if (matchmaking) {
            initNextBtn();
            router.nextPageIndex = 1;
            router.nextStep();
        }
        router.matchmaking = matchmaking;
        game.player.balance.bankroll = 100000;
        game.table = new Set(lineup);
        game.totalScore = game.versusScore + 1;
        dialog.init(dialog.DIALOG_ID.start);
        get("#event-budget").value = points * 1000;
        const startButton = get("#dialog-popup .js-answer");
        startButton.click();
        const portal = get(".js-rick-portal");
        check(event.rave?.status === "active", "Rave launch");
        startButton.click();
        check(game.player.balance.bankroll === 100000 - points * 1000, "Single budget debit");
        check(event.settings.socialPoints === points, "Initial social points");
        check(!setupTheday(points * 1000), "Duplicate setup");
        win77.pokeButton.dia.useSmithsCards();
        check(realGuestTimer ? event.rave.interval > 0 :
            [...jobs].filter(([, job]) => job.repeats && job.delay >= 3000).length === 1, "One guest interval");
        portal.click();
        check(!award(), "Cannot close before any guest");
        return portal;
    };
    const resolve = (guest, accept) => guest.querySelectorAll("button")[accept ? 0 : 1].click();
    const finish = (portal, matchmaking) => {
        const player = game.player;
        const reserve = player.hand.size === 5 ? [...player.hand][0] : null;
        if (reserve) win77.moveSoundToPlayer(reserve.id, player.hand, player, "sound");
        const beforeSettlement = player.deck.length;
        const handBeforeSettlement = [...player.hand];
        portal.click();
        check(event.rave.status === "reward" && award(), "Settlement and receipt");
        check(player.deck.length === beforeSettlement && player.hand.size === handBeforeSettlement.length &&
            handBeforeSettlement.every(card => player.hand.has(card)), "Rave settlement does not draft");
        if (reserve) win77.moveSoundToPlayer(reserve.id, player.sound, player, "hand");
        const receipt = award();
        const balance = {...game.player.balance};
        portal.click();
        win77.reloadTheday();
        check(Object.entries(balance).every(([key, value]) => game.player.balance[key] === value), "No duplicate payout");
        receipt.click();
        receipt.click();
        check(!get("#cards-reward") && event.rave.status === "complete", "Empty reward completed without a stack");
        if (matchmaking) {
            router.nextStep();
            check(router.currentPipe.stepId === "easy-admin", "Router advances after the reward");
        }
        check(event.rave.interval === null && ![...jobs.values()].some(job => job.repeats && job.delay >= 3000), "No retired interval");
        get("#shop")?.remove();
    };

    window.raveBrowserTest = {
        tick, start, finish, resolve, pending, cards, zero,
        useRealGuestTimer() { realGuestTimer = true; },
        runMatrix() {
            const diffractions = cards.get("album-diffractions");
            const exulansis = cards.get("album-exulansis");
            for (let i = 0; i < 120; i++) {
                const matchmaking = i % 2 === 0;
                const points = [1, 5, 9][i % 3];
                const lineup = i === 0 ? [zero] : i === 1 ? [diffractions] : i === 3 ? [exulansis] : [diffractions, exulansis, zero];
                const expected = matchmaking ? Math.min(1, lineup.reduce((sum, card) => sum + card.soundStat.duration, 0))
                    : lineup.reduce((sum, card) => sum + card.soundStat.duration, 0);
                const portal = start(points, matchmaking, lineup);
                check(event.lineupLength === expected, "Lineup duration");
                if (i === 5) {
                    getGenreBonus(game.table);
                    check(game.player.genreBonus > 0, "Genre combination");
                }
                tick(1000 + 6000 * points);
                check(pending().length === points && event.settings.socialPoints === 0, "One point per guest");
                if (matchmaking) check(router.currentPipe.stepId === "easy-event" && event.rave.deadlineReached, "Timeout waits in event");
                tick(12000);
                portal.click();
                check(!award(), "Unresolved guests block settlement");
                pending().forEach((guest, index) => {
                    resolve(guest, index === 0);
                    resolve(guest, false);
                });
                finish(portal, matchmaking);
            }
            forcedType = 0;
            const portal = start(2, false, [diffractions, exulansis]);
            tick(12000);
            pending().forEach(guest => resolve(guest, true));
            check(event.settings.socialPoints === 1, "Matching guests restore a point");
            tick(6000);
            check(pending().length === 1 && event.settings.socialPoints === 0, "Generator resumes after zero");
            resolve(pending()[0], false);
            check(portal.classList.contains("--exit-label"), "Portal available when exhausted");
            win77.giveSocialPointToPlayer();
            check(!portal.classList.contains("--exit-label"), "New point cancels exit");
            tick(6000);
            resolve(pending()[0], false);
            finish(portal, false);
            forcedType = undefined;
            return runs;
        },
        restore() {
            Object.assign(window, {setInterval: original.setInterval, clearInterval: original.clearInterval,
                setTimeout: original.setTimeout, clearTimeout: original.clearTimeout});
            Math.random = original.random;
            delete window.raveBrowserTest;
        }
    };
}

async function main() {
    const [target] = (await json(devtools + "/json/list")).filter(target => target.type === "page" && target.url.startsWith(origin + "/game.html"));
    assert.ok(target, "Open local game.html in the test profile first");
    const page = await connect(target.webSocketDebuggerUrl);
    const browser = await connect((await json(devtools + "/json/version")).webSocketDebuggerUrl);
    const evaluate = async expression => {
        const result = await page.send("Runtime.evaluate", {
            expression, awaitPromise: true, returnByValue: true, timeout: 90000, userGesture: true
        });
        if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
        return result.result.value;
    };
    try {
        const query = "?rave-test=" + Date.now();
        await page.send("Page.navigate", {url: origin + "/game.html" + query});
        let ready = false;
        for (let attempt = 0; attempt < 100 && !ready; attempt++) {
            ready = await evaluate(`location.search === ${JSON.stringify(query)} &&
                document.readyState === "complete" && typeof window.win77?.setCurrentDay === "function"`).catch(() => false);
            if (!ready) await new Promise(resolve => setTimeout(resolve, 100));
        }
        assert.ok(ready, "The game did not initialize");
        await page.send("Runtime.enable");
        await evaluate(`(${installScenario})()`);
        assert.equal(await evaluate("raveBrowserTest.runMatrix()"), 121);
        await evaluate(`raveBrowserTest.useRealGuestTimer();
            window.tabTestPortal = raveBrowserTest.start(1, false, [raveBrowserTest.zero]);
            window.raveVisibility = [];
            document.addEventListener("visibilitychange", () => raveVisibility.push(document.visibilityState));`);
        const {targetId} = await browser.send("Target.createTarget", {url: "about:blank"});
        try {
            await browser.send("Target.activateTarget", {targetId});
            let guestInBackground = false;
            for (let attempt = 0; attempt < 50 && !guestInBackground; attempt++) {
                guestInBackground = await evaluate('document.hidden && raveBrowserTest.pending().length === 1');
                if (!guestInBackground) await new Promise(resolve => setTimeout(resolve, 200));
            }
            assert.ok(guestInBackground, "The guest did not arrive while the tab was in the background");
            await browser.send("Target.activateTarget", {targetId: target.id});
            const history = await evaluate(`raveBrowserTest.resolve(raveBrowserTest.pending()[0], false);
                raveBrowserTest.finish(tabTestPortal, false); raveVisibility`);
            assert.ok(history.includes("hidden") && history.includes("visible"), JSON.stringify(history));
        } finally {
            await browser.send("Target.closeTarget", {targetId});
        }
        assert.deepEqual(page.exceptions, []);
        console.log("122 Chrome rave runs passed (60 matchmaking), including a visibility change and reward clicks.");
    } catch (error) {
        for (const exception of page.exceptions.slice(0, 3)) {
            console.error(exception.exception?.description ?? exception.text);
        }
        throw error;
    } finally {
        await evaluate("window.raveBrowserTest?.restore()").catch(() => {});
        page.close();
        browser.close();
    }
}

if (require.main === module) {
    main().catch(error => {
        console.error(error);
        process.exitCode = 1;
    });
}

module.exports = {connect, json};
