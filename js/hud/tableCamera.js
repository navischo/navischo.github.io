const cameras = new WeakMap();
const DEFAULT_ZOOM = .62;

const createCamera = viewport => {
    const world = viewport.querySelector(".table-world");
    const controls = document.createElement("div");
    controls.className = "table-camera-controls";
    viewport.append(controls);
    const camera = {x: 0, y: 0, zoom: DEFAULT_ZOOM};
    const paint = () => {
        world.style.transform = `translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`;
    };
    const zoomAt = (factor, x, y) => {
        const zoom = Math.max(.22, Math.min(1.5, camera.zoom * factor));
        const ratio = zoom / camera.zoom;
        camera.x = x - (x - camera.x) * ratio;
        camera.y = y - (y - camera.y) * ratio;
        camera.zoom = zoom;
        paint();
    };
    camera.reveal = (group, center) => {
        if (!group) return;
        const view = viewport.getBoundingClientRect();
        if (!view.width || !view.height) return;
        const row = group.getBoundingClientRect();
        const subject = !center && group.querySelector(".table-dj-face[data-arriving]:not([hidden])") ||
            group.querySelector(".table-lineup-combination") || group.querySelector(".table-dj-carousel");
        const first = subject?.getBoundingClientRect() ?? row;
        const pad = 16;
        if (center) {
            camera.x += (view.left + view.right - first.left - first.right) / 2;
            camera.y += (view.top + view.bottom - row.top - row.bottom) / 2;
            camera.centered = true;
        } else {
            if (first.left < view.left + pad || first.right > view.right - pad) {
                camera.x += (view.left + view.right - first.left - first.right) / 2;
            }
            if (row.top < view.top + pad || row.height > view.height - 2 * pad) camera.y += view.top + pad - row.top;
            else if (row.bottom > view.bottom - pad) camera.y += view.bottom - pad - row.bottom;
        }
        paint();
    };
    for (const [symbol, label, action] of [
        ["−", "Zoom out", () => zoomAt(1 / 1.25, viewport.clientWidth / 2, viewport.clientHeight / 2)],
        ["+", "Zoom in", () => zoomAt(1.25, viewport.clientWidth / 2, viewport.clientHeight / 2)],
        ["⌖", "Center table", () => camera.reveal(camera.first, true)],
        ["Ⅱ", "Pause match", toggleMatchPause],
        ["⏱", "Reaction timer", toggleReactionTimer],
        ["⏩", "Next match step", stepMatch]
    ]) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = symbol;
        button.title = label;
        button.setAttribute("aria-label", label);
        button.addEventListener("click", action);
        controls.append(button);
    }
    const [pause, timer, next] = [...controls.children].slice(-3);
    let unobserve;
    unobserve = observeMatchTempo((paused, pending, reactionTimerEnabled) => {
        if (!controls.isConnected) {
            unobserve?.();
            return;
        }
        pause.textContent = paused ? "▶" : "Ⅱ";
        pause.title = paused ? "Resume match" : "Pause match";
        pause.setAttribute("aria-label", pause.title);
        pause.setAttribute("aria-pressed", String(paused));
        timer.setAttribute("aria-pressed", String(reactionTimerEnabled));
        timer.title = reactionTimerEnabled ? "Disable 3-second reaction timer" : "Enable 3-second reaction timer";
        next.disabled = !paused || !pending;
    });
    viewport.addEventListener("wheel", event => {
        if (event.target.closest("button, .card__sound-genres")) return;
        event.preventDefault();
        const view = viewport.getBoundingClientRect();
        zoomAt(Math.exp(-event.deltaY * .002), event.clientX - view.left, event.clientY - view.top);
    }, {passive: false});
    let drag;
    let suppressClick = false;
    viewport.addEventListener("pointerdown", event => {
        if (event.button !== 0 || !event.isPrimary || controls.contains(event.target) ||
            event.target.closest(".table-dj-carousel")) return;
        suppressClick = false;
        drag = {id: event.pointerId, x: event.clientX, y: event.clientY, left: camera.x, top: camera.y};
    });
    viewport.addEventListener("pointermove", event => {
        if (drag?.id !== event.pointerId) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (!drag.moving && Math.hypot(dx, dy) < 5) return;
        if (!drag.moving) {
            drag.moving = true;
            viewport.setPointerCapture(event.pointerId);
            viewport.classList.add("table-panning");
        }
        camera.x = drag.left + dx;
        camera.y = drag.top + dy;
        paint();
    });
    const stop = event => {
        if (drag?.id !== event.pointerId) return;
        suppressClick = Boolean(drag.moving);
        drag = undefined;
        viewport.classList.remove("table-panning");
    };
    viewport.addEventListener("pointerup", stop);
    viewport.addEventListener("pointercancel", stop);
    viewport.addEventListener("lostpointercapture", stop);
    viewport.addEventListener("pointerleave", event => { if (!drag?.moving) stop(event); });
    viewport.addEventListener("dragstart", event => event.preventDefault());
    viewport.addEventListener("click", event => {
        if (!suppressClick || !event.detail || controls.contains(event.target)) return;
        suppressClick = false;
        event.preventDefault();
        event.stopImmediatePropagation();
    }, true);
    paint();
    return camera;
};

const updateTableCamera = (viewport, first, focus) => {
    const camera = cameras.get(viewport) ?? createCamera(viewport);
    cameras.set(viewport, camera);
    camera.first = first;
    if (first && !camera.centered) camera.reveal(first, true);
    else if (focus && !viewport.classList.contains("table-panning")) camera.reveal(focus, false);
};

export { updateTableCamera };
import { observeMatchTempo, stepMatch, toggleMatchPause, toggleReactionTimer } from "../router/matchTempo.js";

