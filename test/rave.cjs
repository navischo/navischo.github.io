// Run with: node --experimental-vm-modules test/rave.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function makeClock() {
    const jobs = new Map();
    let now = 0;
    let id = 0;
    const schedule = (fn, delay, repeats) => {
        jobs.set(++id, {fn, at: now + delay, delay, repeats});
        return id;
    };
    const cancel = id => jobs.delete(id);
    return {
        jobs,
        setInterval: (fn, delay) => schedule(fn, delay, true),
        setTimeout: (fn, delay) => schedule(fn, delay, false),
        clearInterval: cancel,
        clearTimeout: cancel,
        tick(ms) {
            const end = now + ms;
            for (;;) {
                const entries = [...jobs.entries()].filter(([, job]) => job.at <= end);
                if (!entries.length) break;
                const [id, job] = entries.sort((a, b) => a[1].at - b[1].at)[0];
                now = job.at;
                if (job.repeats) job.at += job.delay;
                else cancel(id);
                job.fn();
            }
            now = end;
        }
    };
}

function makeNode() {
    const classes = new Set();
    const listeners = new Map();
    return {
        children: [],
        dataset: {},
        removeAttribute() {},
        style: {},
        textContent: "",
        classList: {
            add: (...names) => names.forEach(name => classes.add(name)),
            remove: name => classes.delete(name),
            contains: name => classes.has(name),
            toggle: (name, on) => on ? classes.add(name) : classes.delete(name)
        },
        appendChild(node) {
            this.children.push(node);
            node.parentNode = this;
        },
        remove() {
            if (this.parentNode) {
                const siblings = this.parentNode.children;
                siblings.splice(siblings.indexOf(this), 1);
            }
        },
        querySelector: () => makeNode(),
        querySelectorAll(selector) {
            assert.equal(selector, "button");
            return this.buttons ??= [makeNode(), makeNode()];
        },
        addEventListener(name, listener) {
            const callbacks = listeners.get(name) ?? new Set();
            callbacks.add(listener);
            listeners.set(name, callbacks);
        },
        click() { listeners.get("click")?.forEach(fn => fn({clientX: 0, clientY: 0})); }
    };
}

async function run() {
    const clock = makeClock();
    const nodes = new Map();
    const node = selector => {
        if (!nodes.has(selector)) nodes.set(selector, makeNode());
        return nodes.get(selector);
    };
    const document = {
        createElement: makeNode,
        querySelector: node,
        querySelectorAll(selector) {
            assert.ok(!selector.startsWith("#table"), "Lineup duration must never inspect the DOM");
            return [];
        }
    };
    let randomState = 1;
    let forcedType;
    let checks = 0;
    const noop = () => {};
    const swiper = {slideTo: noop};
    const context = vm.createContext({
        ...clock, document, localStorage: {getItem: () => null}, window: {},
        console: {log: noop}, Swiper: function () {}
    });

    const root = path.resolve(__dirname, "../js");
    const mocks = {
        "utils/getCardById.js": {
            getRandomInt(max) {
                if (max === 6 && forcedType !== undefined) return forcedType;
                randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
                return Math.floor(randomState / 2 ** 32 * max);
            },
            moveCardById: noop, moveCardBackAfterRent: noop
        },
        "hud/counter.hud.js": {updateCounter: noop},
        "cards/template.cards.js": {getCardElement: noop, getSoundBack: noop},
        "utils/initAchievements.js": {getAchievement: noop},
        "inInteraction/interface.inInteraction.js": {DUNGE_NAMES: ["test"]},
        "cards/dom.cards.js": {drawLootCards: noop, updTable: noop, updHand: noop, playSound: noop},
        "hud/matchDJs.hud.js": {renderTrends: noop},
        "theday/init.theday.js": {
            drawTheday() {
                for (const selector of ["#queue", "#lineup", ".js-rick-portal"]) nodes.delete(selector);
            },
            initTheday() { context.window.win77.pokeButton.dia.useSmithsCards(); }
        },
        "utils/giveCardsReward.js": {
            drawCardsReward() { checks++; }
        },
        "hud/score.hud.js": {initScore: noop, updScore: noop},
        "hud/dom.hud.js": {hudMarkup: noop},
        "hud/inventory.hud.js": {initInventory: noop},
        "hud/table.hud.js": {updExecutive: noop},
        "catalog/dom.catalog.js": {initCatalog: noop},
        "popup/dom.popup.jquery.js": {openPopup: noop, closePopup: noop},
        "utils/finishRoundForPlayer.js": {finishRoundForPlayer: noop, startPlayerTurn: noop},
        "router/callFriend.js": {callInvader: noop, updNokiaLobby: noop},
        "router/botMatch.js": {botAction: noop, canHumanInvade: noop, humanInvade: noop, afterMatchReward: noop, tryVoluntaryBotStake: noop},
        "hud/dialog.hud.js": {abandonLineup: noop, dialog: {}},
        "theday/finishParticipation.js": {finishIfOutOfSound: noop, finishMatchIfReady: noop, finishOnCompulsoryStake: noop},
        "router/addOptionalNextBtn.js": {addOptionalNextBtn: noop},
        "utils/goToCards.js": {goToCards: noop},
        "swiper/swiper.module.js": {swiper}
    };
    const modules = new Map();
    function load(filename) {
        if (!modules.has(filename)) {
            const mock = mocks[path.relative(root, filename).replaceAll(path.sep, "/")];
            const options = {identifier: filename, context};
            modules.set(filename, mock
                ? new vm.SyntheticModule(Object.keys(mock), function () {
                    for (const [name, value] of Object.entries(mock)) this.setExport(name, value);
                }, options)
                : new vm.SourceTextModule(fs.readFileSync(filename, "utf8"), options));
        }
        return modules.get(filename);
    }
    const entry = new vm.SourceTextModule(`
        import { win77 } from "./dne-cli.js";
        import { initSoundCards } from "./cards/dataSound.cards.js";
        import { getSoundDuration, setSoundStat } from "./utils/setSoundStat.js";
        import { getGenreBonus } from "./utils/matchGenreBonus.js";
        win77.pokeButton = {dia: {}};
        win77.locationsSet = new Set([{name: "test"}]);
        win77.VFX = {brake: [{play() {}}]};
        win77.setGame({
            event: {settings: {}, result: {income: 0, cashOnEnter: 0, cashOnBar: 0, impactBonus: 0}},
            options: {enableGuestPhase: true}, catalog: {all: new Set(), _custom: new Set()}, monsters: [], round: 0, versusScore: 0, totalScore: 1,
            final: false,
            player: {id: "test", balance: {skillPoints: 0, energy: 0, bankroll: 0}, score: 0,
                hand: new Set(), avatar: new Set(), loot: new Set(), npc: new Set(), cardsInRentIdSet: new Set()}
        });
        export {initSoundCards, getSoundDuration, setSoundStat, getGenreBonus};
    `, {identifier: path.join(root, "rave-test-entry.js"), context});
    const linker = (specifier, from) => load(path.resolve(path.dirname(from.identifier), specifier));
    await entry.link(linker);
    await entry.evaluate();
    const {win77} = context.window;
    win77.game.player.class = new Set();
    Object.assign(win77, {finishDay: noop, setCurrentDay: noop, resetSetting: noop});
    for (const filename of ["./router/router.module.js", "./theday/setup.theday.js"]) {
        const mod = load(path.resolve(root, filename));
        if (mod.status === "unlinked") await mod.link(linker);
        if (mod.status === "linked") await mod.evaluate();
    }
    const {initNextBtn} = load(path.join(root, "router/router.module.js")).namespace;
    const {setupTheday} = load(path.join(root, "theday/setup.theday.js")).namespace;
    const {initSoundCards, getSoundDuration, setSoundStat} = entry.namespace;
    const sound = initSoundCards();
    const diffractions = setSoundStat(sound.find(card => card.id === "album-diffractions"));
    const exulansis = setSoundStat(sound.find(card => card.id === "album-exulansis"));
    const zero = setSoundStat({id: "zero", limits: "<b>0m</b>", bonus: 0});
    assert.equal(diffractions.soundStat.duration, 46);
    assert.equal(exulansis.soundStat.duration, 31);
    assert.equal(zero.soundStat.duration, 0);
    assert.equal(getSoundDuration({limits: "Демо, <b>12m</b><br>Techno"}), 12);
    assert.equal(getSoundDuration({limits: "unknown", soundStat: {duration: "2m"}}), 2);
    assert.equal(getSoundDuration({limits: "<br>16m\nof EBM"}), 16);
    for (const duration of [Infinity, NaN, -5, undefined]) {
        assert.equal(getSoundDuration({soundStat: {duration}}), 0);
    }
    assert.deepEqual([...diffractions.soundStat.tags], ["industrial", "downtempo", "synthwave"]);
    assert.deepEqual([...exulansis.soundStat.tags], ["industrial", "synthpunk", "downtempo"]);

    const event = win77.game.event;
    const portal = () => node(".js-rick-portal");
    const guests = () => [...event.rave.pending];
    const assertOneGenerator = () => assert.equal([...clock.jobs.values()].filter(job => job.repeats && job.delay >= 3000).length, 1);
    const prepareMatch = () => {
        initNextBtn();
        win77.router.nextPageIndex = 1;
        win77.router.nextStep();
        win77.game.totalScore = 1;
    };
    const enterEvent = () => {
        win77.budgetAccepted = true;
        win77.router.nextStep();
        assert.equal(win77.router.currentPipe.stepId, "easy-event");
    };
    const complete = matchmaking => {
        assert.equal(event.rave.status, "reward");
        event.rave.status = "complete"; // Model the UI acknowledging its reward.
        if (matchmaking) {
            win77.router.nextStep();
            assert.equal(win77.router.currentPipe.stepId, "easy-admin");
        }
    };

    for (let run = 0; run < 120; run++) {
        randomState = run + 1;
        const matchmaking = run % 2 === 0;
        if (matchmaking) prepareMatch();
        win77.router.matchmaking = matchmaking;
        const points = [1, 5, 9][run % 3];
        win77.game.options.maxTime = matchmaking ? 1 : null;
        win77.game.table = new Set([diffractions, exulansis, zero]);
        const previousChecks = checks;
        win77.game.totalScore = 1;
        assert.equal(setupTheday(points * 1000), true);
        const stalePortal = portal();
        assert.equal(setupTheday(points * 1000), false);
        win77.pokeButton.dia.useSmithsCards();
        assertOneGenerator();
        assert.equal(event.lineupLength, matchmaking ? 1 : 77);
        assert.equal(event.lineup.length, 3);
        assert.equal(event.settings.socialPoints, points);
        if (matchmaking) enterEvent();
        stalePortal.click();
        assert.equal(win77.reloadTheday(), false);
        clock.tick(1000);
        assert.equal(event.settings.socialPoints, points);
        assert.equal(checks, previousChecks);
        clock.tick(6000 * points);
        assert.equal(guests().length, points);
        assert.equal(event.settings.socialPoints, 0);
        clock.tick(14000);
        stalePortal.click();
        assert.equal(checks, previousChecks);
        const [accepted, ...rejected] = guests();
        accepted.buttons[0].click();
        accepted.buttons[0].click();
        assert.equal(event.settings.guests.set.size, matchmaking && points === 1 ? 0 : 1);
        for (const guest of rejected) {
            guest.buttons[1].click();
            guest.buttons[0].click();
        }
        if (!matchmaking) stalePortal.click();
        assert.equal(checks, previousChecks + 1);
        assert.equal(win77.reloadTheday(), false);
        stalePortal.click();
        assert.equal(checks, previousChecks + 1);
        assert.equal([...clock.jobs.values()].filter(job => job.repeats && job.delay >= 3000).length, 0);
        complete(matchmaking);
    }

    forcedType = 0;
    win77.router.matchmaking = false;
    win77.game.options.maxTime = Infinity;
    win77.game.table = new Set([exulansis]);
    assert.equal(setupTheday(2000), true);
    assert.equal(event.lineupLength, 31);
    clock.tick(12000);
    const [first, second] = guests();
    first.buttons[0].click();
    second.buttons[0].click(); // A matching guest restores a point from zero.
    assert.equal(event.settings.socialPoints, 1);
    clock.tick(6000);
    assert.equal(guests().length, 1);
    assert.equal(event.settings.socialPoints, 0);
    guests()[0].buttons[1].click();
    assert.ok(portal().classList.contains("--exit-label"));
    win77.giveSocialPointToPlayer();
    assert.ok(!portal().classList.contains("--exit-label"));
    portal().click();
    assert.equal(event.rave.status, "active");
    clock.tick(6000);
    assert.equal(guests().length, 1);
    guests()[0].buttons[1].click();
    portal().click();
    complete(false);

    const old = portal();
    win77.game.table = new Set([zero]);
    setupTheday(1000);
    assert.equal(event.lineupLength, 0);
    old.click();
    second.buttons[0].click();
    assert.equal(event.settings.guests.set.size, 0);
    clock.tick(6000);
    assert.equal(guests().length, 1);
    guests()[0].buttons[1].click();
    portal().click();
    complete(false);
    assert.equal(checks, 122);
    win77.game.options.enableGuestPhase = false;
    prepareMatch();
    win77.game.table = new Set([exulansis]);
    assert.equal(setupTheday(5000), true);
    assert.equal(event.rave.guestPhase, false);
    assert.equal(event.rave.interval, null);
    win77.budgetAccepted = true;
    win77.router.nextStep();
    assert.equal(win77.router.currentPipe.stepId, "easy-lineup");
    assert.equal(event.rave.status, "reward");
    assert.equal(win77.reloadTheday(), false);
    complete(true);
    assert.equal(checks, 123);
    console.log("123 deterministic rave runs passed, including the no-guest branch.");
}

run().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
