import { normalizeGenre, parseSoundLabels } from "../utils/setSoundStat.js";
import { soulStakeSlots } from "./soulStakes.js";

const LINEUP_LIMIT = 5;
const tagsOf = card => new Set((card.soundStat?.tags ?? parseSoundLabels(card.limits).genres)
    .map(normalizeGenre).filter(Boolean));

const commonTags = (tags, others) => [...tags].filter(tag => others.every(other => other.has(tag)));

const combinationOf = entries => {
    const cards = entries.map(entry => entry.card);
    if (cards.length === 1) return {type: "single", cards, halfSlots: 2};

    const [first, ...rest] = entries;
    const common = commonTags(first.tags, rest.map(entry => entry.tags)).length;
    if (cards.length === 2) {
        if (common >= 2) return {type: "stack", cards, halfSlots: 2};
        if (common === 1) return {type: "pair", cards, halfSlots: 3};
    } else if (common) {
        return {type: "stack", cards, halfSlots: 2};
    } else if (cards.length === 3) {
        const center = entries.find(entry => entries.every(other =>
            other === entry || commonTags(entry.tags, [other.tags]).length > 0));
        if (center) {
            const sides = entries.filter(entry => entry !== center).map(entry => entry.card);
            return {type: "bridge", cards: [center.card, ...sides], halfSlots: 4};
        }
    }
};

const layoutLineup = cards => {
    const entries = [...cards].map(card => ({card, tags: tagsOf(card)}));
    // With at most five cards, compare all disjoint partitions before rounding.
    const full = (1 << entries.length) - 1;
    const candidates = entries.map(() => []);
    for (let mask = 1; mask <= full; mask++) {
        const combination = combinationOf(entries.filter((_, index) => mask & (1 << index)));
        if (combination) candidates[Math.log2(mask & -mask)].push({mask, combination});
    }
    // At equal cost prefer a larger combination anchored on the first unplaced card.
    for (const list of candidates) {
        list.sort((a, b) => b.combination.cards.length - a.combination.cards.length);
    }

    const solutions = [{halfSlots: 0, combinations: []}];
    for (let mask = 1; mask <= full; mask++) {
        let best;
        for (const {mask: used, combination} of candidates[Math.log2(mask & -mask)]) {
            if ((used & mask) !== used) continue;
            const remaining = solutions[mask ^ used];
            const halfSlots = combination.halfSlots + remaining.halfSlots;
            if (!best || halfSlots < best.halfSlots) {
                best = {halfSlots, combinations: [combination, ...remaining.combinations]};
            }
        }
        solutions[mask] = best;
    }
    const {halfSlots, combinations} = solutions[full];
    return {halfSlots, combinations, paidSlots: Math.ceil(halfSlots / 2)};
};

const cardsForPlayer = (table, player, tableOwnerId) =>
    [...table].filter(card => (card.ownerId ?? tableOwnerId) === player.id);
const stakeDue = (table, player, card, tableOwnerId = player.id, partner) => {
    const lineup = partner ? [...table] : cardsForPlayer(table, player, tableOwnerId);
    const partnerSlots = partner ? partner.stakes.size + soulStakeSlots(partner) : 0;
    return Math.max(0, layoutLineup([...lineup, card]).paidSlots - player.stakes.size - soulStakeSlots(player) - partnerSlots);
};

export { LINEUP_LIMIT, layoutLineup, stakeDue };
