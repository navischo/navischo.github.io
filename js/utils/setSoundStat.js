const soundText = value => String(value ?? "")
    .replace(/<br\b[^>]*>|&nbsp;|&#160;/gi, " ")
    .replace(/<[^>]*>/g, "")
    .trim();

const parseMinutes = (value) => {
    const text = soundText(value);
    const match = text.match(/^(?:[^,]+,\s*)?(\d+(?:[.,]\d+)?)\s*m(?=\s|$)/i) ??
        text.match(/^(\d+(?:[.,]\d+)?)$/);
    const minutes = match ? Number(match[1].replace(",", ".")) : NaN;
    return Number.isSafeInteger(Math.ceil(minutes)) && minutes >= 0 ? minutes : undefined;
};

const normalizeGenre = genre => genre.normalize("NFKC").toLowerCase()
    .replace(/[‐‑–—]/g, "-")
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

const parseSoundLabels = (limits) => {
    const text = soundText(limits).replace(/&amp;/gi, "&");
    const [, duration = "", genreText = text] =
        text.match(/^(?:[^,]+?,\s*)?(\d+(?:[.,]\d+)?\s*m|0)(?:\s+of\b\s*|\s+|$)([\s\S]*)$/i) ?? [];
    const genres = genreText.split(/[\s,;/]+/).map(normalizeGenre).filter(Boolean);
    return {duration, genres};
};

const getSoundDuration = (card) => {
    const duration = card.soundStat?.duration;
    if (typeof duration === "number" && Number.isSafeInteger(Math.ceil(duration)) && duration >= 0) {
        return duration;
    }
    return parseMinutes(card.limits) ?? parseMinutes(duration) ?? 0;
};

const setSoundStat = (cardObj) => {
    const str = String(cardObj.limits ?? "");
    const parsedStr = str.split(" ");
    cardObj.soundStat = {
        type: parsedStr[0].replace(/[\s,]/g, ''),
        duration: getSoundDuration(cardObj),
        tags: str.trim() ? parseSoundLabels(str).genres : (cardObj.soundStat?.tags ?? []).map(normalizeGenre)
    };
    // console.log("setSoundStat", str, parsedStr, cardObj);
    return cardObj;
}

export { getSoundDuration, normalizeGenre, parseSoundLabels, setSoundStat };
