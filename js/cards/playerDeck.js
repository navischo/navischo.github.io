import { SOUND_DECKS } from "./dataSound.cards.js";

import { DOLLAR_MATCH_DECKS } from "./dollarDecks.js";

const HAND_LIMIT = 5;
const DECK_IDS = Object.keys(SOUND_DECKS);

const shuffle = cards => {
    for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
};

const createSoundInstance = (template, ownerId, id = template.id) => ({
    ...template,
    id,
    templateId: template.id,
    ownerId
});

const initPlayerDeck = (player, catalog, deckId, dollarMatch = deckId === "$") => {
    if (player.deckId && (!dollarMatch || player.dollarMatchDeck)) return;
    if (deckId !== "S" && deckId !== "$" && !DECK_IDS.includes(deckId)) throw new RangeError("Unknown sound deck: " + deckId);
    const templates = [...catalog];
    const zero = templates.find(card => card.id === "demo-dimensional");
    if (!zero) throw new Error("Missing DIMENSIONAL sound template");
    let selected;
    if (deckId === "S") {
        const assigned = new Set(dollarMatch ? Object.values(DOLLAR_MATCH_DECKS).flat().map(([id]) => id) : []);
        selected = shuffle(templates.filter(card => card !== zero && !card.deck && !assigned.has(card.id) &&
            Number(card.bonus) >= 2 && Number(card.bonus) <= 9)).slice(0, 24);
    } else if (dollarMatch) {
        const byId = new Map(templates.map(card => [card.id, card]));
        selected = DOLLAR_MATCH_DECKS[deckId].map(([id, bonus, printedDeck]) => {
            const card = byId.get(id);
            if (!card) throw new Error("Missing printed sound card: " + id);
            return {...card, bonus, deck: printedDeck ?? deckId, lowerDeck: deckId};
        });
    } else {
        selected = templates.filter(card => card.deck === deckId);
    }
    const cards = selected.map(card => createSoundInstance(card, player.id,
        deckId === "S" ? `${card.id}-S` : card.id));
    shuffle(cards);
    player.deckId = deckId;
    player.dollarMatchDeck = dollarMatch && deckId !== "S";
    player.deck = cards; // Top at index 0, bottom at the end.
    player.discard = new Set();
    player.stakes = new Set();
    player.soulStakes = 0;
    player.deckPhase = "first";
    player.lastDraftTurn = null;
    player.deckExhausted = false;
    player.hand = new Set(cards.splice(0, HAND_LIMIT));

    cards.push(createSoundInstance(zero, player.id, `${zero.id}-${deckId}`));
};

const refillDeck = player => {
    if (player.deck.length === 0 && player.deckPhase === "first" && player.discard.size) {
        player.deck.push(...shuffle([...player.discard]));
        player.discard.clear();
        player.deckPhase = "final";
    }
};

const drawableCount = player => player.deck.length + (player.deckPhase === "first" ? player.discard.size : 0);

const takeTop = (player, count) => {
    const cards = [];
    if (count <= 0) return cards;
    refillDeck(player);
    while (cards.length < count && player.deck.length) {
        cards.push(player.deck.shift());
        refillDeck(player);
    }
    return cards;
};

const drawToHand = (player, count) => {
    if (!Number.isSafeInteger(count) || count <= 0) return [];
    const cards = takeTop(player, Math.min(count, HAND_LIMIT - player.hand.size));
    cards.forEach(card => player.hand.add(card));
    return cards;
};

const draftForTurn = (player, turn) => {
    if (player.lastDraftTurn === turn) return [];
    player.lastDraftTurn = turn;
    return drawToHand(player, 2);
};

const moveSound = (card, source, owner, destination) => {
    if (destination === "hand" && owner.hand.size >= HAND_LIMIT) return false;
    if (Array.isArray(source)) {
        const index = source.indexOf(card);
        if (index < 0) return false;
        source.splice(index, 1);
    } else if (!source.delete(card)) {
        return false;
    }
    card.ownerId = owner.id;
    if (destination === "deck") {
        refillDeck(owner);
        owner.deck.push(card);
    } else {
        owner[destination].add(card);
    }
    return true;
};

const checkDeckExhaustion = (player, {requiredCards = 1, pendingReward = false, availableCards} = {}) => {
    if (pendingReward) return false;
    refillDeck(player);
    const attached = [...(player.soundUnderDJs?.values() ?? [])]
        .reduce((count, cards) => count + cards.size, 0);
    const resources = availableCards ?? (player.hand.size + player.sound.size + player.deck.length + attached);
    if (!player.deck.length && !player.discard.size && resources === 0) player.deckPhase = "final";
    return player.deckPhase === "final" && resources < requiredCards;
};

export { DECK_IDS, HAND_LIMIT, shuffle, createSoundInstance, initPlayerDeck, drawableCount, takeTop, drawToHand, draftForTurn, moveSound, checkDeckExhaustion };
