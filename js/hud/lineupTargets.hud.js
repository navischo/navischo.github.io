import { getCardElement } from "../cards/template.cards.js";
import { djArtPath } from "../cards/djArt.js";

const chooseLineupTarget = (title, targets, choose) => {
    if (!targets.length) return false;
    const dialog = document.createElement("dialog");
    dialog.className = "dj-modal lineup-target-dialog";
    dialog.setAttribute("aria-label", title);
    const heading = document.createElement("h2");
    heading.textContent = title;
    const grid = document.createElement("div");
    grid.className = "lineup-targets";
    dialog.append(heading, grid);
    for (const target of targets) {
        const entry = target.entry;
        const card = entry?.card ?? target;
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("aria-label", card.name.replace(/<[^>]*>/g, ""));
        if (entry) {
            const image = document.createElement("img");
            image.src = djArtPath(card, false);
            image.alt = card.name;
            button.append(image);
        } else {
            const face = getCardElement(card);
            face.removeAttribute("id");
            for (const link of face.querySelectorAll("a[href]")) link.removeAttribute("href");
            button.append(face);
        }
        button.addEventListener("click", () => {
            if (!dialog.open) return;
            dialog.close();
            choose(target);
        });
        grid.append(button);
    }
    dialog.addEventListener("close", () => dialog.remove(), {once: true});
    document.body.append(dialog);
    dialog.showModal();
    return true;
};

export { chooseLineupTarget };
