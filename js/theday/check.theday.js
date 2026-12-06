const drawCheck = (data, parent = "body", {final = false, onClose} = {}) => {
    const screen = document.createElement("section");
    screen.className = final ? "check-screen check-screen--final" : "check-screen";
    for (let index = 0; index < 4; index++) {
        const layer = document.createElement("div");
        layer.className = "check-clone check-clone-" + index + " --glitch";
        if (index) layer.setAttribute("aria-hidden", "true");
        const keys = document.createElement("div");
        const points = document.createElement("div");
        points.className = "check-clone__points";
        (Array.isArray(data) ? data : Object.entries(data)).forEach(([key, value], row) => {
            [final ? key : key.toUpperCase(), value].forEach((text, column) => {
                const cell = document.createElement("p");
                cell.className = "check-clone__text-" + index + " fw-ad-" + (row + 1);
                cell.textContent = text;
                (column ? points : keys).append(cell);
            });
        });
        layer.append(keys, points);
        screen.append(layer);
    }
    const backdrop = document.createElement("div");
    backdrop.className = "check-screen__sky-and-ocean";
    backdrop.innerHTML = getSkyAndOceanMarkup();
    screen.append(backdrop);
    document.querySelector(parent).append(screen);

    const close = () => {
        if (!screen.isConnected) return;
        screen.remove();
        onClose?.();
    };
    screen.tabIndex = 0;
    screen.addEventListener("click", close, {once: true});
    screen.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            close();
        }
    });
    screen.focus();
    return screen;
};

const getSkyAndOceanMarkup = () =>
`
<div id="sky" class="sky">
    <div id="sun" class="sun"></div>
    <div class="trees"></div>
    <div class="trees-reverse"></div>
    <div class="trees-bg"></div>
</div>

<div class="ocean">
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
    <div class="line-1"></div>
</div>`;

export { drawCheck };
