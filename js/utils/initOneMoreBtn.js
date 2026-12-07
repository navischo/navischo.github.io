import { canBuySound, openSoundBuy } from "../hud/soundBuy.hud.js";
import { addOptionalNextBtn } from "../router/addOptionalNextBtn.js";

const initOneMoreBtn = () => {
    const button = document.querySelector("#buy-sound");
    if (canBuySound()) {
        if (!button) {
            addOptionalNextBtn("buy-sound", openSoundBuy);
            document.querySelector("#buy-sound").textContent = "BUY";
        }
    } else button?.remove();
};

export { initOneMoreBtn };
