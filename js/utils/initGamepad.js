// Gamepad input is deliberately a UI adapter, not a second game rules engine.
const DEAD_ZONE = 0.20;
const SPEED = 850;
const SCROLL_SPEED = 1050;
const axis = value => {
    const n = Number.isFinite(value) ? value : 0;
    return Math.abs(n) <= DEAD_ZONE ? 0 :
        Math.sign(n) * (Math.abs(n) - DEAD_ZONE) / (1 - DEAD_ZONE);
};
const pressed = (pad, index) => Boolean(pad.buttons[index]?.pressed);
const clamp = (n, max) => Math.max(0, Math.min(n, Math.max(0, max - 1)));

let initialized = false;

export function initGamepad() {
    if (initialized || typeof navigator.getGamepads !== "function") return;
    initialized = true;

    const cursor = document.createElement("div");
    cursor.setAttribute("aria-hidden", "true");
    Object.assign(cursor.style, {
        position: "fixed", width: "18px", height: "18px",
        border: "2px solid #fff", borderRadius: "50%",
        boxShadow: "0 0 0 2px #000, 0 0 12px #fff",
        transform: "translate(-50%, -50%)", pointerEvents: "none",
        zIndex: "2147483647", display: "none", boxSizing: "border-box"
    });
    document.body.append(cursor);

    const hint = document.createElement("div");
    hint.setAttribute("aria-hidden", "true");
    hint.textContent = "GAMEPAD | LS / D-PAD: MOVE | A / CROSS: SELECT | B / CIRCLE: BACK | RS: SCROLL | LB / RB: SLIDES | START: MENU";
    Object.assign(hint.style, {
        position: "fixed", bottom: "8px", left: "50%", transform: "translateX(-50%)",
        background: "#111e", color: "#fff", border: "1px solid #888",
        padding: "6px 10px", font: "11px monospace", maxWidth: "90vw",
        textAlign: "center", pointerEvents: "none", zIndex: "2147483646",
        display: "none"
    });
    document.body.append(hint);

    let x = innerWidth / 2, y = innerHeight / 2;
    let activeIndex = null, previous = [], lastTime = 0, hintUntil = 0;
    let active = false;
    let armed = false;
    const hide = () => {
        active = false;
        cursor.style.display = "none";
        hint.style.display = "none";
    };
    const show = now => {
        if (!active) {
            active = true;
            hintUntil = now + 5500;
        }
        cursor.style.display = "block";
        cursor.style.left = x + "px";
        cursor.style.top = y + "px";
        hint.style.display = now < hintUntil ? "block" : "none";
    };
    const targetAtCursor = () => document.elementFromPoint(x, y);

    const clickAtCursor = () => {
        const target = targetAtCursor();
        if (!target || target.closest(":disabled, [aria-disabled='true'], [inert]")) return;
        // SVG and HTML descendants both bubble to the existing delegated click handlers.
        const focusable = target.closest("input, textarea, select, button, a[href], [tabindex]");
        if (focusable && typeof focusable.focus === "function") {
            focusable.focus({preventScroll: true});
        }
        target.dispatchEvent(new MouseEvent("click", {
            bubbles: true, cancelable: true, composed: true,
            view: window, button: 0, detail: 1, clientX: x, clientY: y
        }));
    };

    const escape = () => {
        const popup = window.jQuery?.magnificPopup?.instance;
        if (popup?.isOpen) {
            popup.close();
            return;
        }
        // Use the same guard and menu handling as the real Escape key.
        (document.activeElement || document.body).dispatchEvent(new KeyboardEvent("keydown", {
            key: "Escape", code: "Escape", bubbles: true, cancelable: true
        }));
    };

    const visible = node => {
        if (!node?.isConnected || !node.getClientRects().length) return false;
        const r = node.getBoundingClientRect();
        if (r.bottom <= 0 || r.right <= 0 || r.top >= innerHeight || r.left >= innerWidth) return false;
        for (let p = node; p; p = p.parentElement) {
            const style = getComputedStyle(p);
            if (style.visibility === "hidden" || style.display === "none" || Number(style.opacity) === 0) return false;
        }
        return true;
    };

    const slide = direction => {
        // Reward stacks are modal; never move a background carousel through them.
        const reward = document.querySelector("#cards-reward");
        const root = reward?.querySelector(".reward-stack") ||
            targetAtCursor()?.closest(".swiper");
        if (reward && !reward.contains(root)) return;
        const swiper = root?.swiper;
        if (!visible(root) || !swiper || swiper.destroyed || swiper.animating) return;
        if (direction < 0) swiper.slidePrev();
        else swiper.slideNext();
    };

    const scroll = (dx, dy) => {
        let target = targetAtCursor();
        while (target && target !== document.body) {
            const style = getComputedStyle(target);
            const canX = dx && /auto|scroll|overlay/.test(style.overflowX) &&
                target.scrollWidth > target.clientWidth + 1 &&
                (dx < 0 ? target.scrollLeft > 0 : target.scrollLeft + target.clientWidth < target.scrollWidth - 1);
            const canY = dy && /auto|scroll|overlay/.test(style.overflowY) &&
                target.scrollHeight > target.clientHeight + 1 &&
                (dy < 0 ? target.scrollTop > 0 : target.scrollTop + target.clientHeight < target.scrollHeight - 1);
            if (canX || canY) {
                target.scrollBy(canX ? dx : 0, canY ? dy : 0);
                return;
            }
            target = target.parentElement;
        }
        if (!document.querySelector("#cards-reward, .mfp-wrap, .dj-modal[open]")) window.scrollBy(dx, dy);
    };

    document.addEventListener("pointermove", event => {
        if (!event.isTrusted) return;
        x = clamp(event.clientX, innerWidth);
        y = clamp(event.clientY, innerHeight);
        hide();
    }, {passive: true});
    document.addEventListener("keydown", event => {
        if (event.isTrusted) hide();
    });
    window.addEventListener("blur", () => {
        armed = false;
        hide();
    });
    document.addEventListener("visibilitychange", () => {
        armed = false;
        if (document.hidden) hide();
    });

    const tick = now => {
        requestAnimationFrame(tick);
        const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
        lastTime = now;

        let pads;
        try { pads = Array.from(navigator.getGamepads()).filter(p => p?.connected && p.mapping === "standard"); }
        catch { hide(); return; }
        const pad = pads.find(p => p.index === activeIndex) || pads[0];
        if (!pad) {
            activeIndex = null;
            previous = [];
            armed = false;
            hide();
            return;
        }
        const buttons = pad.buttons.map(b => b.pressed);
        const lx = axis(pad.axes[0]), ly = axis(pad.axes[1]);
        const rx = axis(pad.axes[2]), ry = axis(pad.axes[3]);
        if (activeIndex !== pad.index) {
            activeIndex = pad.index;
            previous = buttons;
            armed = false;
        }
        if (document.hidden || !document.hasFocus()) {
            previous = buttons;
            armed = false;
            hide();
            return;
        }
        // Require neutral input on connection/focus to avoid an accidental card play.
        if (!armed) {
            armed = !buttons.some(Boolean) && !lx && !ly && !rx && !ry;
            previous = buttons;
            return;
        }
        const edge = i => buttons[i] && !previous[i];
        const dx = lx || Number(pressed(pad, 15)) - Number(pressed(pad, 14));
        const dy = ly || Number(pressed(pad, 13)) - Number(pressed(pad, 12));
        const input = dx || dy || rx || ry || buttons.some(Boolean);
        if (input || active) {
            x = clamp(x + dx * SPEED * dt, innerWidth);
            y = clamp(y + dy * SPEED * dt, innerHeight);
            show(now);
            if (rx || ry) scroll(rx * SCROLL_SPEED * dt, ry * SCROLL_SPEED * dt);
            if (edge(1) || edge(9)) escape();
            else if (edge(4)) slide(-1);
            else if (edge(5)) slide(1);
            else if (edge(0)) clickAtCursor();
        }
        previous = buttons;
    };
    requestAnimationFrame(tick);
}
