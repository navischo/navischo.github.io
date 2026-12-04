import {setSoundStat} from "./setSoundStat.js";

const uploadCustomCards = () => {
    const customCardsSet = new Set();
    const localStorageKeys = Object.keys(localStorage);
    localStorageKeys.forEach((localKey) => {
        // console.log("isItMy", localKey.slice(0, 3), localKey.slice(0, 3) === "my-");
        if (localKey.slice(0, 7) === "custom-") {
            const card = JSON.parse(localStorage[localKey]);
            if (card.type === "sound" || card.isHide === "sound") {
                card.type = "sound";
                if (card.isHide === "sound") card.isHide = false;
                setSoundStat(card);
            }
            customCardsSet.add(card);
        }
    });
    return customCardsSet;
}

export { uploadCustomCards }
