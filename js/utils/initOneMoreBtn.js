import { canBuySound, openSoundBuy } from "../hud/soundBuy.hud.js";

const initOneMoreBtn = () => {
    const parent = document.querySelector("#one-more");
    parent.replaceChildren();
    if (!canBuySound()) return;

    const button = document.createElement("button");
    button.textContent = "+";
    button.title = "Buy sound for one soul";
    button.addEventListener("click", openSoundBuy);
    parent.append(button);
};

export { initOneMoreBtn };
