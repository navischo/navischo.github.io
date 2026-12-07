import { win77 } from "../dne-cli.js";
import { normalizeGenre, parseSoundLabels } from "./setSoundStat.js";

const rolledSoundBonuses = new WeakMap();
const recordSoundRoll = (card, bonus) => rolledSoundBonuses.set(card, bonus);

const zeroEffect = card => win77.game?.event?.zeroEffects?.get(card);
const soundPoints = card => {
    const effect = zeroEffect(card);
    if (effect) return effect.boost ? 20 : 0;
    const bonus = card.bonus === "d6" ? rolledSoundBonuses.get(card) : Number(card.bonus);
    return Number.isFinite(bonus) ? bonus : 0;
};

const calculateLineup = (lineup, trends = [], genresEnabled = true) => {
    const cards = new Map();
    const cardsByGenre = new Map();

    const played = new Set(lineup);
    for (const card of new Set([...played, ...trends])) {
        const effect = zeroEffect(card);
        const baseBonus = soundPoints(card);
        const result = {
            cardId: card.id,
            baseBonus,
            effectiveBonus: baseBonus,
            multiplier: 1,
            matchedGenres: new Set()
        };
        if (played.has(card)) cards.set(card.id, result);
        const genreCard = effect?.boost ? effect.sound : card;
        const tags = effect && !effect.boost ? [] : genreCard.soundStat?.tags ?? parseSoundLabels(genreCard.limits).genres;
        for (const genre of new Set(genresEnabled ? tags.map(normalizeGenre) : [])) {
            if (!genre) continue;
            if (!cardsByGenre.has(genre)) cardsByGenre.set(genre, []);
            cardsByGenre.get(genre).push({card, result});
        }
    }

    const genres = Object.create(null);
    let totalBonus = 0;
    let incomeBonus = 0;
    const repeatedTags = [...cardsByGenre.values()].reduce((sum, group) => sum + group.length - 1, 0);
    for (const [genre, group] of cardsByGenre) {
        if (group.length < 2) continue;
        const increment = Math.min(group.length - 1, 2);
        const match = {cards: [], increment, sum: 0};
        for (const {card, result} of group) {
            if (!played.has(card)) continue;
            // The live score rounds each genre contribution separately.
            const bonus = Math.round(result.baseBonus / 2 * increment);
            const applied = zeroEffect(card)?.boost ? Math.min(bonus, 40 - result.effectiveBonus) : bonus;
            result.effectiveBonus += applied;
            // The card has two visual tiers. Effective strength can exceed the printed x2 value.
            result.multiplier = Math.min(2, result.multiplier + increment / 2);
            result.matchedGenres.add(genre);
            match.cards.push(card);
            match.sum += applied;
            // The existing payout uses the global repeat count and rounds only the total.
            incomeBonus += result.baseBonus / 2 * Math.min(repeatedTags, 2);
        }
        genres[genre] = match;
        totalBonus += match.sum;
    }

    const totalStrength = [...cards.values()].reduce((sum, card) => sum + card.effectiveBonus, 0);
    return {cards, genres, totalBonus, totalStrength, incomeBonus: Math.ceil(incomeBonus)};
};

const updateGenreHighlights = (container, lineup) => {
    if (!container) return;
    container.querySelectorAll(".card.card--sound").forEach(card => {
        const wrapper = card.closest("[id^='dne-card-']");
        const result = lineup.cards.get(wrapper.id.slice("dne-card-".length));
        const multiplier = result?.multiplier ?? 1;
        wrapper.classList.toggle("genre-half-matched", multiplier === 1.5);
        wrapper.classList.toggle("genre-matched", multiplier === 2);
        card.dataset.multiplier = multiplier;
        card.querySelectorAll(".card__sound-genre").forEach(label => {
            label.classList.toggle("card__sound-genre--matched", result?.matchedGenres.has(label.dataset.genre) ?? false);
        });

        card.querySelectorAll(".card__bonus").forEach(bonusNode => {
            const base = result?.baseBonus ?? Number(bonusNode.dataset.baseBonus);
            const effective = result?.effectiveBonus ?? base;
            const half = base + Math.round(base / 2);
            const double = base * 2;
            bonusNode.textContent = Number.isFinite(effective)
                ? (effective > 0 ? `+${effective}` : effective)
                : bonusNode.dataset.baseBonus;
            if (result) bonusNode.dataset.baseBonus = base;
            bonusNode.dataset.bonusOne = Number.isFinite(half) ? half : "";
            bonusNode.dataset.bonusTwo = Number.isFinite(double) ? double : "";
            const values = bonusNode.parentElement;
            const halfNode = values.querySelector(".card__sound-bonus--half");
            const doubleNode = values.querySelector(".card__sound-bonus--double");
            if (halfNode) halfNode.textContent = multiplier === 1.5 ? effective : half;
            if (doubleNode) doubleNode.textContent = multiplier === 2 ? effective : double;
        });
    });
};

const matchGenreBonus = lineup => calculateLineup(lineup).incomeBonus;

const matchPlayerLineup = (lineup, player) => {
    const {game} = win77;
    const genresEnabled = !game.matchDJs?.invited.some(visit => visit.player === player && visit.entry.card.name === "GROOFY");
    return calculateLineup(lineup, game.matchDJs ? game.event.trends : [], genresEnabled);
};

const getGenreBonus = (lineup, player = win77.game.player) => {
    const result = matchPlayerLineup(lineup, player);
    player.genreBonusObj = result.genres;
    player.genreBonus = result.totalBonus;
    const tableSelector = lineup === win77.game.invasion?.table ? "#table-invader" : "#table";
    updateGenreHighlights(document.querySelector(tableSelector), result);
    return result;
};

win77.resetGenreBonus = () => {
    win77.game.player.genreBonus = 0;
    win77.game.player.genreBonusObj = {};
};

export { soundPoints, zeroEffect, calculateLineup, matchPlayerLineup, getGenreBonus, matchGenreBonus, recordSoundRoll, updateGenreHighlights };
