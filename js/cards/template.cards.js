import {CARD_TYPES} from "./const.cards.js";
import {parseSoundLabels} from "../utils/setSoundStat.js";

const escapeGenre = genre => genre.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const getSoundInfo = (cardData, duration, genres, title, deck, flipped = false) => {
    const bonus = Number(cardData.bonus);
    const bonusOne = bonus + Math.round(bonus / 2);
    const bonusTwo = bonus * 2;
    const numericBonus = Number.isFinite(bonus);
    const mainBonus = numericBonus && bonus <= 0 ? bonus : `+${cardData.bonus}`;
    const genreSize = genres.length > 4 ? 9 : genres.length > 3 ? 11 : 15;
    // Allow enough room for a genre even when an upgraded bonus has more digits.
    const bonusWidth = 34 * Math.max(String(mainBonus).length, numericBonus ? String(bonusTwo).length + 1 : 0, 2);
    const genreWidth = 259 - bonusWidth;
    const compactRecord = title.length + duration.length > 28;

    return `
    <header class="card__sound-info${flipped ? " card__sound-info--flipped" : ""}"${flipped ? ' aria-hidden="true"' : ""}>
        <div class="card__sound-genres">
            ${genres.map(genre => `<span class="card__sound-genre" data-genre="${escapeGenre(genre)}" style="font-size: ${Math.min(genreSize, genreWidth / genre.length)}px">${escapeGenre(genre.toUpperCase())}</span>`).join("")}
        </div>
        <div class="card__sound-values">
            <b class="card__bonus" data-base-bonus="${numericBonus ? bonus : mainBonus}" data-bonus-one="${numericBonus ? bonusOne : ""}" data-bonus-two="${numericBonus ? bonusTwo : ""}">${mainBonus}</b>
            ${numericBonus ? `<span class="card__sound-bonus--half">${bonusOne}</span><span class="card__sound-bonus--double">${bonusTwo}</span>` : ""}
        </div>
        <div class="card__sound-record${compactRecord ? " card__sound-record--compact" : ""}">${duration ? `${duration} of ` : ""}<span>${title}</span></div>
        <span class="card__sound-deck"><span>${deck || "$"}</span></span>
        <div hidden>
            <small class="js card__id">#${cardData.id}</small>
            <h2 class="card__title">${cardData.name}</h2>
            <small class="card__limits">${cardData.limits ?? ""}</small>
        </div>
    </header>`;
};

const getSoundCardMarkup = (cardData) => {
    const {duration, genres} = parseSoundLabels(cardData.limits);
    // Some legacy titles used line breaks inside a word to fit the old layout.
    const title = String(cardData.name ?? "")
        .replace(/(Colourmein|Sleepwalk|Trop)<br\s*\/?>/gi, "$1")
        .replace(/<br\b[^>]*>/gi, " ")
        .replace(/<[^>]*>/g, "");
    const deck = ["D", "N", "E"].includes(cardData.deck) ? cardData.deck : "";

    return `
<article class="card --sound card--sound" data-deck="${deck}" data-multiplier="1"><!--${cardData.isHide ? "--hide" : ""}-->
    <div class="js-card-controls card__controls">
        <button>+</button>
    </div>
    ${getSoundInfo(cardData, duration, genres, title, deck)}
    <a class="card__preview" ${cardData.credits ? `href="${cardData.credits}" target="_blank" rel="noopener noreferrer"` : ""}>
        <img class="card__preview-img" ${cardData.img ? `src="${cardData.img}"` : "hidden"} alt="">
    </a>
    ${getSoundInfo(cardData, duration, genres, title, cardData.lowerDeck ?? deck, true)}
</article>`;
};

const getSoundBack = (tag = "div") => {
    const back = document.createElement(tag);
    back.className = "sound-card-back";
    return back;
};

const getCardElement = (cardData) => {
    const newCard = document.createElement("div");
    newCard.style.display = "block";
    newCard.id = `dne-card-${cardData.id}`;

    if (cardData.type === CARD_TYPES.sound) {
        newCard.innerHTML = getSoundCardMarkup(cardData);
        return newCard;
    }

    newCard.innerHTML = `
<article class="card --sound"><!--${cardData.isHide ? "--hide": ""}-->
    <div class="js-card-controls card__controls">
        <button>+</button>
    </div>
    <header class="card__header">
        <div class="card__header-left">
            <small class="js card__id">#${cardData.id}</small>
            <h2 class="card__title">${cardData.name}</h2><!-- data-advice-id="${cardData.type}" -->
            <small class="card__limits">${cardData.limits}</small>
        </div>
        <div class="card__header-right">
            ${
            cardData.bonus !== 0 ? 
            `<b class="card__bonus" ${cardData.type === CARD_TYPES.sound ? `data-bonus-one="${+cardData.bonus + (Math.round(+cardData.bonus / 2))}" data-bonus-two="${+cardData.bonus + +cardData.bonus}"` : ""}>+${cardData.bonus}</b>` 
            : ``}
        </div>
    </header>
    <a class="card__preview" ${cardData.credits ? `href="${cardData.credits}" target="_blank"` :  ``}>
        <img class="card__preview-img" src="${cardData.img}" alt="">
    </a>
    <header class="card__header --flip">
        <div class="card__header-left">
            <small class="js card__id">#${cardData.id}</small>
            <h2 class="card__title">${cardData.name}</h2><!-- data-advice-id="${cardData.type}" -->
            <small class="card__limits">${cardData.limits}</small>
        </div>
        <div class="card__header-right">
            ${
        cardData.bonus !== 0 ?
            `<b class="card__bonus" ${cardData.type === CARD_TYPES.sound ? `data-bonus-one="${+cardData.bonus + (Math.round(+cardData.bonus / 2))}" data-bonus-two="${+cardData.bonus + +cardData.bonus}"` : ""}>+${cardData.bonus}</b>`
            : ``}
        </div>
    </header>
</article>
`;

    return newCard;
}

const getDoorCardElement = (cardData) => {
    const newCard = document.createElement("div");
    newCard.style.display = "block";
    newCard.id = `dne-card-${cardData.id}`;

    newCard.innerHTML = `
    <article class="card card--door"><!--${cardData.isHide ? "--hide": ""}-->
        <div class="js-card-controls card__controls">
            <button>+</button>
        </div>
        <header class="card__header">
            <div class="card__header-left">
                <small class="js card__id">#${cardData.id}</small>
                <h2 class="card__title">${cardData.name}</h2>
                <small class="card__limits">Замовлення від ${cardData.client}</small>
            </div>
            <div class="card__header-right">
                ${cardData.level !== 0 ? `<b class="card__bonus">${cardData.level}</b>` : ``}
            </div>
        </header>
        <div class="card__preview">
            <img class="card__preview-img" src="" alt="">
        </div>
        <p class="card__description">${cardData.longline ? cardData.longline : cardData.description.slice(0, 50)}</p>
        <p class="card__summary">
            Ролі: <small class="card__roles">${cardData.roles}.</small>
            <span class="card__origins-wrap">Джерела прибутку: <small class="card__origins"></small></span>
            <span class="card__last-line">У разі провалу: <small class="card__penalty">${cardData.penalty}</small></span>
        </p>
        <footer class="card__footer">
                ${cardData.budget !== 0 ? `<b class="card__budget">${cardData.budget}</b>` : ``}
                <b class="card__profit">${cardData.profit}</b>
        </footer>
    </article>
    `;

    return newCard;
}

export { getCardElement, getSoundBack, getDoorCardElement };
