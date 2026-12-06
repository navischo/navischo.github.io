import { normalizeGenre, parseSoundLabels } from "../utils/setSoundStat.js";

const LINEUP_LIMIT = 5;
const tagsOf = card => new Set((card.soundStat?.tags ?? parseSoundLabels(card.limits).genres)
    .map(normalizeGenre).filter(Boolean));

const layoutLineup = cards => {
    const placements = [];
    let halfSlots = 0;
    for (const card of cards) {
        const tags = tagsOf(card);
        let matchIndex = -1;
        let shared = 0;
        for (const [index, previous] of placements.entries()) {
            const common = [...tags].filter(tag => previous.tags.has(tag)).length;
            if (common > 0 && common >= shared) {
                matchIndex = index;
                shared = common;
            }
        }
        const cost = 2 - Math.min(2, shared);
        halfSlots += cost;
        // Keep each overlapping face next to the card that earned the discount.
        const position = matchIndex < 0 ? placements.length : matchIndex + 1;
        placements.splice(position, 0, {card, tags, cost});
    }
    return {placements, paidSlots: Math.ceil(halfSlots / 2)};
};

const cardsForPlayer = (table, player) => [...table].filter(card => card.ownerId === player.id);
const stakeDue = (table, player, card) =>
    Math.max(0, layoutLineup([...cardsForPlayer(table, player), card]).paidSlots - player.stakes.size);

export { LINEUP_LIMIT, layoutLineup, stakeDue };
