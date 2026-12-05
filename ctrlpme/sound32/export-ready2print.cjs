const assert = require("node:assert/strict");
const {spawn, spawnSync} = require("node:child_process");
const fs = require("node:fs/promises");
const {existsSync} = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {parseArgs} = require("node:util");
const WebSocket = require("ws");

const {values: options} = parseArgs({options: {
    chrome: {type: "string"}, python: {type: "string"}, cdp: {type: "string"},
    poppler: {type: "string"}, "keep-work": {type: "boolean"}, preview: {type: "boolean"}, pilot: {type: "boolean"}
}});
const output = path.join(__dirname, "ready2print");
assert.ok(!options.preview || !options.pilot, "Choose --preview or --pilot");
require("./sync-print-layout.cjs");
const runtime = path.join(os.homedir(), ".cache", "codex-runtimes", "codex-primary-runtime", "dependencies");
const chromeCandidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome", "/usr/bin/chromium"
];
const python = options.python ?? (existsSync(path.join(runtime, "python", "python.exe"))
    ? path.join(runtime, "python", "python.exe") : process.platform === "win32" ? "python" : "python3");
const poppler = options.poppler ?? path.join(runtime, "native", "poppler", "Library", "bin");
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function connect(url) {
    const socket = new WebSocket(url);
    const pending = new Map();
    let id = 0;
    await new Promise((resolve, reject) => socket.once("open", resolve).once("error", reject));
    socket.on("message", bytes => {
        const reply = JSON.parse(bytes);
        const call = pending.get(reply.id);
        if (!call) return;
        pending.delete(reply.id);
        if (reply.error) call.reject(new Error(reply.error.message));
        else call.resolve(reply.result);
    });
    socket.on("close", () => {
        for (const call of pending.values()) call.reject(new Error("Chrome DevTools disconnected"));
    });
    return {
        close: () => socket.close(),
        send(method, params = {}) {
            return new Promise((resolve, reject) => {
                pending.set(++id, {resolve, reject});
                socket.send(JSON.stringify({id, method, params}));
            });
        }
    };
}

async function launchChrome(profile) {
    const executable = options.chrome ?? chromeCandidates.find(file => file && existsSync(file));
    assert.ok(executable, "Set --chrome to the Chrome executable");
    const process = spawn(executable, [
        "--headless", "--no-first-run", "--disable-sync", "--disable-background-networking",
        "--disable-gpu", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"
    ], {windowsHide: true, stdio: "ignore"});
    const exited = new Promise(resolve => process.once("exit", resolve).once("error", resolve));
    for (let attempt = 0; attempt < 120; attempt++) {
        const portFile = await fs.readFile(path.join(profile, "DevToolsActivePort"), "utf8").catch(() => "");
        if (portFile) return {url: "http://127.0.0.1:" + portFile.split(/\r?\n/)[0], process, exited};
        if (process.exitCode !== null) break;
        await pause(100);
    }
    if (process.exitCode === null) process.kill();
    throw new Error("Chrome did not start. Use an isolated Chrome profile with DevTools and pass --cdp.");
}

const referenceIds = ["album-body-map", "album-slammer-weapons", "album-exulansis"];

const exportStyle = `
    @page { size: 60mm 90mm; margin: 0; }
    html, body[data-pdf-export] {
        margin: 0 !important;
        padding: 0 !important;
        min-height: 0 !important;
        width: 60mm;
        height: 90mm;
        overflow: hidden;
        background: #000 !important;
        print-color-adjust: exact;
    }
    body[data-pdf-export].background-single {
        background-image: none !important;
    }
    body[data-pdf-export] .export-page {
        position: relative;
        width: 60mm;
        height: 90mm;
        overflow: hidden;
        background: #000;
    }
    .export-page .js-cards-catalog > div {
        position: absolute;
        left: 2mm;
        top: calc(2mm + var(--trim-inset-y));
        transform: scale(var(--export-scale));
        transform-origin: top left;
        /* The clipped one-pixel perimeter is solid black, supplied by the same
           backdrop as the bleed. This avoids Chromium's compositing seam. */
        clip-path: inset(1px);
    }
    .export-page .card-catalog-wrap,
    .export-page .js-cards-catalog {
        position: static;
        margin: 0;
        background: transparent;
    }
`;

async function waitForAssets() {
    for (const family of ["Press Start 2P", "JetBrains Mono"]) {
        if (!(await document.fonts.load('12px "' + family + '"')).some(font => font.status === "loaded")) {
            throw new Error("Font not loaded: " + family);
        }
    }
    await document.fonts.ready;
    await Promise.all([...document.images].map(async image => {
        await image.decode();
        if (!image.naturalWidth) throw new Error("Missing cover: " + image.src);
    }));
}

function captureCards() {
    return [...document.querySelectorAll(".js-cards-catalog .card--sound")].map(card => ({
        id: card.parentElement.id.slice("dne-card-".length),
        deck: card.querySelector(".card__sound-deck").textContent.trim(),
        bottom: card.querySelector(".sound32-corner--lower").textContent.trim(),
        nominal: card.querySelector(".card__bonus").textContent.trim(),
        genres: [...card.querySelectorAll(".card__sound-info:first-of-type .card__sound-genre")]
            .map(node => node.textContent.trim()),
        text: [...card.querySelectorAll(".card__sound-genre,.card__bonus,.card__sound-bonus--half,.card__sound-bonus--double,.card__sound-record,.card__sound-deck")]
            .map(node => node.textContent.trim().toUpperCase()),
        html: card.parentElement.outerHTML, reference: inspectCard(card)
    }));
}

function inspectCard(card) {
    const trim = card.getBoundingClientRect();
    const selector = ".card__sound-info,.card__sound-genres,.card__sound-genre,.card__sound-values,.card__bonus,.card__sound-bonus--half,.card__sound-bonus--double,.card__sound-record,.card__sound-deck,.card__sound-deck > span,.card__preview,.card__preview-img";
    const properties = ["fontFamily", "fontSize", "fontWeight", "lineHeight", "transform", "transformOrigin",
        "clipPath", "whiteSpace", "padding", "gap", "objectFit", "objectPosition", "color", "backgroundColor"];
    const measure = rect => [rect.left - trim.left, rect.top - trim.top, rect.width, rect.height].map(n => n * 56 / trim.width);
    const boxes = [...card.querySelectorAll(selector)].map(node => {
        const css = getComputedStyle(node);
        const range = document.createRange();
        range.selectNodeContents(node);
        const rect = measure(node.getBoundingClientRect());
        const leaf = node.matches(".card__sound-genre,.card__bonus,.card__sound-bonus--half,.card__sound-bonus--double,.card__sound-record,.card__sound-deck > span");
        const textRects = leaf ? [...range.getClientRects()].map(measure) : [];
        const genrePanel = node.closest(".card__sound-genres");
        const [gx, gy, gw, gh] = genrePanel ? measure(genrePanel.getBoundingClientRect()) : [0, 0, 56, 86];
        const clipped = textRects.some(([x, y, w, h]) => x < gx - 0.2 || y < gy - 0.2 ||
            x + w > gx + gw + 0.2 || y + h > gy + gh + 0.2);
        return {
            role: node.className || "index glyph",
            style: properties.map(name => css[name]),
            rect,
            textRects,
            clipped,
            text: leaf ? node.textContent.trim() : ""
        };
    });
    const cover = card.querySelector("img");
    return {width: trim.width, height: trim.height, x: trim.x, y: trim.y, boxes,
        sourceDpi: Math.min(cover.naturalWidth, cover.naturalHeight) * 25.4 / (cover.getBoundingClientRect().width * 56 / trim.width),
        cover: [cover.naturalWidth, cover.naturalHeight]};
}

function installCard(html, css, width, height) {
    for (const style of document.querySelectorAll("head > style")) {
        if (style.textContent.includes("@page")) style.remove();
    }
    const style = document.createElement("style");
    style.textContent = css;
    document.head.append(style);
    document.body.setAttribute("data-pdf-export", "");
    document.body.innerHTML = '<main class="export-page"><div class="card-catalog-wrap swiper-page custom-scrollbar --y"><div class="js-cards-catalog">' + html + '</div></div></main>';
    // The temporary link rectangle is a measurable vector registration anchor.
    document.querySelector(".card__preview").href = "https://example.invalid/dne-pdf-registration";
    const page = document.querySelector(".export-page");
    page.style.setProperty("--export-scale", 56 * 96 / 25.4 / width);
    page.style.setProperty("--trim-inset-y", (86 - height * 56 / width) / 2 + "mm");
}

function compareLayout(reference, actual, id) {
    assert.ok(Math.abs(actual.width * 25.4 / 96 - 56) < 0.02 &&
        Math.abs(actual.height * 25.4 / 96 - reference.height * 56 / reference.width) < 0.02,
        `${id}: browser ${reference.width}×${reference.height} px, export ${actual.width}×${actual.height} px`);
    assert.equal(reference.boxes.length, actual.boxes.length, id);
    const warnings = [];
    for (const [i, expected] of reference.boxes.entries()) {
        const item = actual.boxes[i];
        assert.deepEqual(item.style, expected.style, id + " " + item.role);
        assert.deepEqual(item.text, expected.text, id + " " + item.role);
        assert.equal(item.textRects.length, expected.textRects.length, id + " " + item.text);
        assert.equal(item.clipped, expected.clipped, id + " " + item.text);
        const parts = [item.rect, ...item.textRects];
        const originals = [expected.rect, ...expected.textRects];
        for (const [j, rect] of parts.entries()) {
            assert.ok(rect.every((value, k) => Math.abs(value - originals[j][k]) < 0.02), id + " layout " + item.role);
        }
        if (item.textRects.length) {
            // Include the visual transform for rotated labels and flipped panels.
            const [x, y, width, height] = item.rect;
            const distance = Math.min(x, y, 56 - x - width, 86 - y - height);
            if (distance < 3) warnings.push({element: item.role, text: item.text, distance_mm: +distance.toFixed(2)});
        }
    }
    return warnings;
}

async function main() {
    const temporary = await fs.mkdtemp(path.join(os.tmpdir(), "dne-print-"));
    let browser, page, target, launched;
    try {
        launched = options.cdp ? null : await launchChrome(path.join(temporary, "chrome"));
        const base = options.cdp ?? launched.url;
        const version = await (await fetch(base + "/json/version")).json();
        browser = await connect(version.webSocketDebuggerUrl);
        target = await browser.send("Target.createTarget", {url: "about:blank"});
        const tabs = await (await fetch(base + "/json/list")).json();
        page = await connect(tabs.find(tab => tab.id === target.targetId).webSocketDebuggerUrl);
        const evaluate = async expression => {
            const reply = await page.send("Runtime.evaluate", {expression, awaitPromise: true, returnByValue: true});
            if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.exception?.description ?? reply.exceptionDetails.text);
            return reply.result.value;
        };
        const call = (fn, ...args) => evaluate(`(${fn})(${args.map(arg => JSON.stringify(arg)).join(",")})`);
        const print = async name => {
            const response = await page.send("Page.printToPDF", {
                preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false, scale: 1,
                marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0
            });
            await fs.writeFile(path.join(temporary, name), Buffer.from(response.data, "base64"));
        };
        await page.send("Emulation.setEmulatedMedia", {media: "print"});
        const files = (await fs.readdir(__dirname)).filter(file => /^sound32-\d\d\.html$/.test(file)).sort();
        assert.equal(files.length, 11);
        const counts = {D: 0, N: 0, E: 0}, transfers = {D: 0, N: 0, E: 0};
        const ids = new Set();
        const manifest = {cards: [], sheets: [], preview: Boolean(options.preview), pilot: Boolean(options.pilot)};
        const orderedFiles = options.pilot ? ["corner-pilot.html"]
            : options.preview ? ["sound32-06.html", "sound32-03.html"] : files;
        for (const file of orderedFiles) {
            const index = files.indexOf(file);
            await page.send("Emulation.setEmulatedMedia", {media: "screen"});
            await page.send("Emulation.setDeviceMetricsOverride", {width: 1200, height: 1500, deviceScaleFactor: 2, mobile: false});
            const url = pathToFileURL(path.join(__dirname, file)).href;
            await page.send("Page.navigate", {url});
            let ready = false;
            for (let attempt = 0; attempt < 100 && !ready; attempt++) {
                ready = await evaluate(`location.href===${JSON.stringify(url)} && document.readyState==="complete"`).catch(() => false);
                if (!ready) await pause(50);
            }
            assert.ok(ready, file);
            await call(waitForAssets);
            // Inspect the unmodified, non-hovered browser card before switching to PDF media.
            const cards = await evaluate(`(() => { const inspectCard = ${inspectCard}; return (${captureCards})(); })()`);
            assert.equal(cards.length, index === 10 ? 6 : 9, file);
            const selected = options.preview ? referenceIds.map(id => cards.find(card => card.id === id)).filter(Boolean) : cards;
            if (options.preview || options.pilot) {
                for (const {id, reference} of selected) {
                    const {x, y, width, height} = reference;
                    const shot = await page.send("Page.captureScreenshot", {format: "png", captureBeyondViewport: true,
                        clip: {x, y, width, height, scale: 1}});
                    await fs.writeFile(path.join(temporary, id + "-browser.png"), Buffer.from(shot.data, "base64"));
                    if (options.pilot) {
                        const one = await page.send("Page.captureScreenshot", {format: "png", captureBeyondViewport: true,
                            clip: {x, y, width, height, scale: 0.5}});
                        await fs.writeFile(path.join(temporary, id + "-browser-1x.png"), Buffer.from(one.data, "base64"));
                    }
                }
            }
            await page.send("Emulation.setEmulatedMedia", {media: "print"});
            if (!options.preview && !options.pilot) {
                const sheet = file.replace(/\.html$/, ".pdf");
                await print(sheet);
                manifest.sheets.push(sheet);
            }
            for (const {id, deck, bottom, nominal, genres, text, html, reference} of selected) {
                assert.match(id, /^[a-z0-9-]+$/);
                assert.ok(Object.hasOwn(counts, deck) && (bottom === deck || bottom === "$"));
                assert.ok(!ids.has(id), id);
                ids.add(id);
                if (bottom === "$") transfers[deck]++;
                const name = (options.pilot ? deck + "-" : "") + String(++counts[deck]).padStart(2, "0") + "_" + id + ".pdf";
                await call(installCard, html, exportStyle, reference.width, reference.height);
                await call(waitForAssets);
                const actual = await evaluate(`(${inspectCard})(document.querySelector(".card--sound"))`);
                const nearTrim = compareLayout(reference, actual, id);
                await print(name);
                const sourceClipping = [...new Set(reference.boxes.filter(item => item.clipped)
                    .map(item => item.text.toUpperCase()))];
                const coverPosition = reference.boxes.find(item => item.role === "card__preview").rect;
                manifest.cards.push({name, deck, id, bottom, nominal, genres, text, nearTrim, sourceClipping,
                    coverPosition, trimInsetY: (86 - reference.height * 56 / reference.width) / 2,
                    cover: actual.cover, sourceDpi: actual.sourceDpi});
            }
            console.log("Rendered " + file);
        }
        if (options.pilot) {
            assert.deepEqual(counts, {D: 3, N: 3, E: 3});
            assert.deepEqual(transfers, {D: 1, N: 0, E: 1});
        } else if (options.preview) assert.deepEqual([...ids], referenceIds);
        else {
            assert.deepEqual(counts, {D: 32, N: 32, E: 32});
            assert.deepEqual(transfers, {D: 8, N: 8, E: 8});
        }
        await fs.writeFile(path.join(temporary, "manifest.json"), JSON.stringify(manifest));
        const result = spawnSync(python, [path.join(__dirname, "verify-ready2print.py"), temporary, output, poppler], {
            stdio: "inherit", windowsHide: true
        });
        if (result.error) throw result.error;
        assert.equal(result.status, 0, "PDF verification failed");
    } finally {
        page?.close();
        if (target) await browser.send("Target.closeTarget", {targetId: target.targetId}).catch(() => {});
        if (launched && browser) await browser.send("Browser.close").catch(() => {});
        browser?.close();
        if (launched) await Promise.race([launched.exited, pause(2000)]);
        if (options["keep-work"]) console.log("Temporary files: " + temporary);
        else await fs.rm(temporary, {recursive: true, force: true, maxRetries: 4, retryDelay: 200});
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
