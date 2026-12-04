import { win77 } from "../dne-cli.js";
import { closePopup } from "../popup/dom.popup.jquery.js";
import { settings } from "./const.theday.js";
import { drawTheday, initTheday } from "./init.theday.js";
import { PLATFORMS } from "../router/const.router.js";
import { getSoundDuration } from "../utils/setSoundStat.js";

const canStartRave = () => {
    const rave = win77.game.event.rave;
    const router = win77.router;
    return (!rave || rave.status === "complete") &&
        (!router.matchmaking || router.currentPipe?.stepId === "easy-lineup");
};

const setupTheday = (budget = 5000) => {
    if (!canStartRave()) {
        return false;
    }

    const lineup = Array.from(win77.game.table, card => ({line: card, time: getSoundDuration(card)}));
    let lineupLength = lineup.reduce((total, {time}) => Math.min(total + time, Number.MAX_SAFE_INTEGER), 0);
    const maxTime = Number(win77.game.options?.maxTime);
    if (Number.isFinite(maxTime) && maxTime > 0) {
        lineupLength = win77.game.options.platform === PLATFORMS.tabletop ? maxTime : Math.min(lineupLength, maxTime);
    }

    win77.setLineup(lineupLength, lineup);
    document.querySelector("#dne-page-up")?.classList.add("js-open");
    closePopup();

    const potentialSocialPoints = Number(budget) / 1000;
    win77.setEventSettings({
        ...settings,
        socialPoints: Number.isFinite(potentialSocialPoints) ? Math.max(0, Math.min(9, Math.ceil(potentialSocialPoints))) : 0,
        guests: {...settings.guests, set: new Set()}
    });
    win77.game.event.rave = {
        status: "active",
        pending: new Set(),
        interval: null,
        deadlineReached: false
    };
    win77.game.event.settings.dungeObj = Array.from(win77.locationsSet).find((dungeObj) => dungeObj.name === win77.game.event.settings.dungeName);
    if (win77.setting) {
        win77.game.event.settings.setting = win77.setting;
        console.log(win77.game.event.settings);
    }
    document.querySelector(".js-toggle-catalog-controls").classList.add("fw-d-none-i");

    console.log(`Starting event..`, win77.game.event);
    drawTheday();
    initTheday();
    return true;
}

export { canStartRave, setupTheday };
