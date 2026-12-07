const counters = new WeakMap();
const signed = value => value > 0 ? `+${value}` : String(value);
const reducedMotion = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const updateCounter = (node, value, owner, {mode = "resource", animate = true, prefix = ""} = {}) => {
    if (!node) return;
    const previous = counters.get(node);
    const sameOwner = previous?.owner === owner;
    if (sameOwner && previous.target === value) return;
    if (previous?.frame) cancelAnimationFrame(previous.frame);
    const start = sameOwner ? previous.shown : value;
    const state = {owner, target: value, shown: start};
    counters.set(node, state);
    const clear = () => {
        node.textContent = prefix + value;
        state.shown = value;
        delete node.dataset.counterDelta;
        delete node.dataset.counterAnimation;
        delete node.dataset.counterDirection;
        delete node.dataset.counterBlink;
        node.removeAttribute("aria-label");
    };
    if (!animate || start === value || reducedMotion()) {
        clear();
        return;
    }

    const change = value - start;
    node.classList.add("animated-counter");
    node.dataset.counterAnimation = mode;
    node.dataset.counterDirection = change > 0 ? "up" : "down";
    delete node.dataset.counterBlink;
    node.dataset.counterDelta = signed(change);
    node.setAttribute("aria-label", prefix + value);
    const began = performance.now();
    const frame = now => {
        if (counters.get(node) !== state || !node.isConnected) return;
        const progress = Math.min(1, (now - began) / 300);
        if (progress >= 1) {
            clear();
            return;
        }
        state.shown = start + Math.round(change * progress ** 2);
        node.textContent = prefix + state.shown;
        node.dataset.counterDelta = signed(value - state.shown);
        if (mode === "score") node.style.setProperty("--score-delta-progress", progress);
        state.frame = requestAnimationFrame(frame);
    };

    node.textContent = prefix + start;
    node.style.setProperty("--score-delta-progress", 0);
    state.frame = requestAnimationFrame(frame);
};

export { updateCounter };
