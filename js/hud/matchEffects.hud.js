import { win77 } from "../dne-cli.js";
import { getSoundBack } from "../cards/template.cards.js";
import { djArtPath } from "../cards/djArt.js";
import { updateCounter } from "./counter.hud.js";
import { holdMatchClock } from "../router/matchTempo.js";

const reduced = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const motion = (node, frames, duration, easing = "ease-out") => {
    if (!node || reduced()) return Promise.resolve();
    return node.animate(frames, {duration, easing}).finished.catch(() => {});
};
const pause = ms => reduced() ? Promise.resolve() : new Promise(resolve => setTimeout(resolve, ms));
let queue = Promise.resolve();
const expectations = new Map();
const arrivingTrends = new WeakSet();

const expectationNode = () => document.querySelector("#versus-score");
const currentExpectationOwner = () => {
    const {player, event} = win77.game;
    const deal = [...(event.helpDeals?.values() ?? [])].find(candidate => candidate.helper === player.id);
    return win77.findPlayerObj(deal?.captain) ?? player;
};
const showExpectation = (owner, value, animate) => {
    if (currentExpectationOwner() === owner) updateCounter(expectationNode(), value, owner, {mode: "score", animate});
};

const renderMatchExpectation = (node, value, owner) => {
    if (!expectations.has(owner)) updateCounter(node, value, owner, {mode: "score", animate: true});
};

const enqueue = (player, run, initial) => {
    const state = win77.game.matchDJs;
    const turn = win77.game.turn;
    const release = holdMatchClock();
    const token = {};
    expectations.set(player, token);
    if (initial !== undefined) showExpectation(player, initial, false);
    const current = () => win77.game.matchDJs === state && win77.game.turn === turn && !win77.game.over;
    queue = queue.then(() => current() && run(current)).catch(console.warn).finally(() => {
        if (expectations.get(player) === token) {
            expectations.delete(player);
            if (current()) showExpectation(player, win77.game.versusScore, true);
        }
        release();
    });
    return queue;
};

const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const minus = (a, b) => a.map((value, i) => value - b[i]);
const cross = ([x,y,z], [a,b,c]) => [y*c-z*b, z*a-x*c, x*b-y*a];
const unit = a => a.map(value => value / Math.hypot(...a));
const matrix = (x, y, z, offset = [0,0,0]) =>
    `matrix3d(${[...x,0,...y,0,...z,0,...offset,1].map(value => value.toFixed(6)).join(",")})`;

const makeFace = (points, size) => {
    const center = points[0].map((_, axis) => points.reduce((sum, point) => sum + point[axis], 0) / points.length);
    const z = unit(center);
    const x = unit(minus(points[1], points[0]));
    const y = cross(z, x);
    const clip = points.map(point => {
        const delta = minus(point, center);
        return `${50 + dot(delta,x) * 100 / size}% ${50 + dot(delta,y) * 100 / size}%`;
    });
    return {
        clip: `polygon(${clip.join(",")})`, transform: matrix(x, y, z, center),
        front: matrix(...x.map((_, index) => [x[index], y[index], z[index]]))
    };
};

const d20Faces = () => {
    const phi = (1 + Math.sqrt(5)) / 2;
    const vertices = [];
    for (const a of [-1, 1]) for (const b of [-phi, phi]) {
        vertices.push([0,a,b], [b,0,a], [a,b,0]);
    }
    const faces = [];
    for (let i = 0; i < vertices.length; i++) for (let j = i+1; j < vertices.length; j++) {
        for (let k = j+1; k < vertices.length; k++) {
            const points = [vertices[i], vertices[j], vertices[k]];
            if (points.every((point, index) => Math.abs(Math.hypot(...minus(point, points[(index+1)%3])) - 2) < .001)) {
                faces.push(makeFace(points.map(point => point.map(value => value * 30)), 92));
            }
        }
    }
    return faces;
};

const d6Faces = () => {
    const faces = [];
    for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
        const points = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y]) => {
            const point = [0,0,0];
            point[axis] = side * 36;
            point[(axis+1)%3] = x * 36;
            point[(axis+2)%3] = y * 36;
            return point;
        });
        faces.push(makeFace(points, 92));
    }
    return faces;
};

const dice = new Map([[20, d20Faces()], [6, d6Faces()]]);
const rollDie = async (sides, value) => {
    const faces = dice.get(sides);
    if (!faces?.[value - 1]) return;
    const scene = document.createElement("div");
    scene.className = `match-die match-die--d${sides}`;
    scene.setAttribute("role", "img");
    scene.setAttribute("aria-label", `d${sides}: ${value}`);
    const solid = scene.appendChild(document.createElement("div"));
    solid.className = "match-die-solid";
    faces.forEach(({clip, transform}, index) => {
        const face = solid.appendChild(document.createElement("span"));
        face.style.clipPath = clip;
        face.style.transform = transform;
        face.textContent = index + 1;
    });
    const front = faces[value - 1].front;
    solid.style.transform = front;
    document.body.append(scene);
    await Promise.all([
        motion(scene, [{transform:"translate(-50%, -75vh) scale(.72)"}, {transform:"translate(-50%, 12px)",offset:.72},
            {transform:"translate(-50%, -10px)",offset:.86}, {transform:"translate(-50%, 0)"}], 740),
        motion(solid, [{transform:"rotateX(0deg) rotateY(0deg) rotateZ(0deg)"},
            {transform:"rotateX(420deg) rotateY(-330deg) rotateZ(170deg)",offset:.74}, {transform:front}], 740)
    ]);
    await pause(360);
    scene.remove();
};

const flyTrend = async card => {
    const back = getSoundBack();
    back.classList.add("match-flying-card");
    document.body.append(back);
    await motion(back, [{transform:"translate(-50%, 32vh) rotate(-9deg)"}, {transform:"translate(-50%, calc(-100% - 24px))"}], 380, "ease-in");
    back.remove();
    arrivingTrends.delete(card);
    win77.renderMatchTable?.();
    const face = [...document.querySelectorAll("#top-trends .trend-slot > div")].find(node => node.id === `dne-card-${card.id}`);
    await motion(face, [{transform:"translateY(-65px)"}, {transform:"translateY(0)"}], 520);
};

const flashSector = drawn => {
    win77.flashMatchDJSector?.(drawn);
    return pause(300);
};

const flyDJ = async (visit, drawn) => {
    if (drawn) {
        await rollDie(6, drawn.roll);
        await flashSector(drawn);
    }
    win77.renderMatchTable?.(visit.player.id);
    const card = document.createElement("img");
    card.className = "match-flying-card";
    card.src = djArtPath(visit.entry.card, false);
    card.alt = "";
    document.body.append(card);
    const target = [...document.querySelectorAll(".table-dj-face[data-arriving]")].find(node =>
        node.dataset.arriving === visit.entry.card.name && !node.hidden);
    const bounds = target?.getBoundingClientRect();
    const x = bounds?.width ? bounds.left : innerWidth * .34;
    const y = bounds?.height ? bounds.top : innerHeight * .25;
    const scale = bounds?.width ? bounds.width / card.offsetWidth : .62;
    await motion(card, [{transform:`translate(-110%, ${innerHeight * .25}px) rotate(-12deg)`},
        {transform:`translate(${x}px, ${y}px) scale(${scale})`}], 520, "cubic-bezier(.2,.72,.3,1)");
    card.remove();
    delete visit.presenting;
    win77.renderMatchTable?.();
};

const presentMatchTurn = (player, roll, stages) => {
    for (const {card} of stages) if (card) arrivingTrends.add(card);
    return enqueue(player, async current => {
        await rollDie(20, roll);
        if (!current()) return;
        showExpectation(player, roll, true);
        await pause(310);
        for (const {card, visit, value} of stages) {
            if (!current()) return;
            if (card) await flyTrend(card);
            if (visit) await flyDJ(visit);
            if (current()) showExpectation(player, value, true);
            await pause(310);
        }
    }, 0).finally(() => {
        for (const {card, visit} of stages) {
            if (card) arrivingTrends.delete(card);
            if (visit) delete visit.presenting;
        }
        win77.renderMatchTable?.();
    });
};

const presentMatchDJ = (visit, drawn, value) => enqueue(visit.player, async current => {
    await flyDJ(visit, drawn);
    if (current()) showExpectation(visit.player, value, true);
    await pause(310);
}).finally(() => {
    delete visit.presenting;
    win77.renderMatchTable?.();
});

const presentPendingDJ = drawn => {
    const release = holdMatchClock();
    queue = queue.then(async () => {
        await rollDie(6, drawn.roll);
        await flashSector(drawn);
    }).catch(console.warn).finally(release);
};

export { presentMatchTurn, presentMatchDJ, presentPendingDJ, renderMatchExpectation, arrivingTrends };
