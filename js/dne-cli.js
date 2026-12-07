import { updateCounter } from "./hud/counter.hud.js";
import { HAND_LIMIT, drawableCount, takeTop, drawToHand, moveSound, checkDeckExhaustion } from "./cards/playerDeck.js";
import { getCardElement } from "./cards/template.cards.js";
import { getAchievement } from "./utils/initAchievements.js";
import { awardSouls, canStakeSoul } from "./cards/soulStakes.js";

class DNECli {
    constructor() {
        this.inQuestTime = 0;
        this.mm = null;
        this.budgetAccepted = false;
        this.lobby = new Set();
    }

    timer(h, m, s, maxSec, maxMin, maxHour) {
        return () => {
            if (s > maxSec) {
                m++;
                if (m > maxMin) {
                    h++;
                    if (h > maxHour) {
                        h = 0;
                        m = 0;
                        s = 0;
                    }
                    m = 0;
                }
                s = 0;
            }

            const node = document.querySelector(".time");
            node.innerHTML = `${h ? `${h}h` : ``} ${m ? `${m}m` : ``} ${s ? `${s}s` : ``}`;

            s++;

        };
    }

    log(command) {
        return console.log(command);
    }

    setGame(gameObj) {
        this.game = gameObj;
        this.game.bank = 10000000;
    }

    setPlayer(playerObj) {
        this.game.player = playerObj;
    }

    setTable() {
        this.game.table = new Set();
    }

    setLineup(min, lineup) {
        this.game.event.lineup = lineup;
        this.game.event.lineupLength = min;
    }

    setEventSettings(settingsObj) {
        this.game.event.settings = settingsObj;
    }

    findPlayerObj(id) {
        if (id === this.game.player.id) {
            return this.game.player;
        } else {
            return Array.from(this.lobby).find((player) => player.id === id);
        }
    }

    giveIncomeToPlayer(income) {
        this.game.player.balance.bankroll = this.game.player.balance.bankroll + income;
    }

    getCostFromPlayer(cost) {
        this.game.player.balance.bankroll = this.game.player.balance.bankroll - cost;
    }

    matchSnapshot() {
        const {game, router} = this;
        const {event} = game;
        const reward = event.rave?.reward;
        const cards = collection => [...(collection ?? [])].map(card => ({
            id: card.id, name: card.name, owner: card.ownerId, bonus: card.bonus,
            genres: card.soundStat?.tags, banger: Boolean(card.wasBanger)
        }));
        return {
            turn: game.turn, round: game.round, phase: router.currentPipe?.stepId,
            player: game.player.id, score: game.totalScore, expectation: game.versusScore,
            lineup: cards(game.table), invaderLineup: cards(game.invasion?.table),
            trends: cards(event.trends), jackpot: cards(game.jackpot),
            players: [game.player, ...this.lobby].map(player => ({
                id: player.id, score: player.score, genreBonus: player.genreBonus,
                matchedGenres: Object.keys(player.genreBonusObj ?? {}), hand: cards(player.hand),
                stakes: cards(player.stakes), deckSize: player.deck.length, balance: {...player.balance}
            })),
            rave: event.rave?.status,
            reward: reward && {
                owner: reward.owner.id,
                open: cards(reward.openCards), closed: cards(reward.closedCards),
                revealed: [...document.querySelectorAll("#cards-reward .reward-flip.--revealed [id]")]
                    .map(node => node.id)
            }
        };
    }

    updDeckHUD() {
        this.updateMatchRoster?.();
        const player = this.game.player;
        document.querySelectorAll(".js-deck-balance").forEach(node => {
            updateCounter(node, player.deck.length, player);
        });
    }

    updSoulStakeHUD() {
        this.updateMatchRoster?.();
        const souls = document.querySelector(".js-skill-points-balance");
        if (!souls) return;
        updateCounter(souls, this.game.player.balance.skillPoints, this.game.player);
        souls.disabled = Boolean(this.game.player.bot) || !canStakeSoul(this.game, this.router);
    }

    updBalanceHUD() {
        const body = document.querySelector("body");
        this.updSoulStakeHUD();
        body.querySelector(".js-energy-balance").textContent = win77.game.player.balance.energy;
        updateCounter(body.querySelector(".js-bankroll-balance"), this.game.player.balance.bankroll, this.game.player);
        this.updDeckHUD();
    }

    giveSkillPointsToPlayer(count) {
        return awardSouls(this.game.player, count);
    }

    giveSkillPointsTo(id, count) {
        const playerObj = this.findPlayerObj(id);
        return awardSouls(playerObj, count);
    }

    getSkillPointsFromPlayer(count) {
        this.game.player.balance.skillPoints = this.game.player.balance.skillPoints - count;
        this.game.player.balance.skillPoints < 0 ? this.game.player.balance.skillPoints = 0 : "";
    }

    getSkillPointsFrom(id, count) {
        const playerObj = this.findPlayerObj(id);
        playerObj.balance.skillPoints = playerObj.balance.skillPoints - count;
        playerObj.balance.skillPoints < 0 ? playerObj.balance.skillPoints = 0 : "";
        return playerObj.balance.skillPoints;
    }

    putCardAtPlayersHand(count = 1) {
        return this.giveCardsTo(this.game.player.id, count);
    }

    giveCardsTo(id, count) {
        const player = this.findPlayerObj(id);
        if (!player) return [];
        const cards = drawToHand(player, count);
        this.checkDeckAfterAction(player);
        return cards;
    }

    fillPlayersHand(id = this.game.player.id) {
        const player = this.findPlayerObj(id);
        return player ? this.giveCardsTo(id, HAND_LIMIT - player.hand.size) : [];
    }

    moveSoundToPlayer(id, source, player, destination) {
        const card = [...source].find(card => card.id === id);
        if (!card || !moveSound(card, source, player, destination)) return false;
        this.updDeckHUD();
        return true;
    }

    stakeSound(count, player = this.game.player) {
        const rave = this.game.event.rave;
        if (this.game.over || player.finished || player.buyOffer || (rave && rave.status !== "complete")) return false;
        if (!Number.isSafeInteger(count) || count < 0 || count > drawableCount(player)) return false;
        for (const card of takeTop(player, count)) player.stakes.add(card);
        this.updDeckHUD();
        return true;
    }

    stakeSoul() {
        if (!canStakeSoul(this.game, this.router)) return false;
        const {player} = this.game;
        player.balance.skillPoints--;
        player.soulStakes = (player.soulStakes ?? 0) + 1;
        return true;
    }

    postPreRaveStake(player, minimum = 1) {
        const cards = Math.min(minimum, drawableCount(player));
        if (!this.stakeSound(cards, player)) return false;
        if (cards === minimum) return true;
        if (!player.balance.skillPoints) return false;
        player.balance.skillPoints--;
        player.soulStakes = (player.soulStakes ?? 0) + 1;
        this.updDeckHUD();
        return true;
    }

    discardLineup(table = this.game.table, winner) {
        for (const card of table) {
            const owner = winner ?? this.findPlayerObj(card.ownerId) ?? this.game.player;
            this.moveSoundToPlayer(card.id, table, owner, "discard");
        }
    }

    checkDeckAfterAction(player = this.game.player, options) {
        const pendingReward = Boolean(player.buyOffer || this.game.invasion ||
            player.stakes.size || [...(this.game.table ?? [])].some(card => card.ownerId === player.id) ||
            ["active", "settling", "reward"].includes(this.game.event.rave?.status));
        player.deckExhausted = checkDeckExhaustion(player, {pendingReward, ...options});
        this.updDeckHUD();
        return player.deckExhausted;
    }

    showCard(cardData) {
        const cardParent = document.querySelector("#card-popup");
        cardParent.innerHTML = ``;
        this.pokeButton.dia.drawCard(cardParent, getCardElement, cardData);
        console.log(cardData.id, cardParent);
    }

    getEnergyPointsFromPlayer(count) {
        this.game.player.balance.energy = this.game.player.balance.energy - count;
    }

    giveEnergyPointsToPlayer(count) {
        this.game.player.balance.energy = this.game.player.balance.energy + count;
    }

    getSocialPointsFromPlayer(count = 1) {
        const {rave, settings} = this.game.event;
        if (rave?.status !== "active" || !Number.isSafeInteger(count) || count < 1) {
            return;
        }
        const spent = Math.min(settings.socialPoints, count);
        settings.socialPoints -= spent;

        for (let i = 0; i < spent; i++) {
            const bar = document.querySelector(".js-player-social-points > *:last-child");
            bar?.remove();
        }
        rave.updateAvailability?.();
    }

    giveSocialPointToPlayer() {
        const {rave, settings} = this.game.event;
        if (rave?.status !== "active") {
            return;
        }
        settings.socialPoints++;

        const parent = document.querySelector(".js-player-social-points");
        const bar = document.createElement("div");
        bar.classList.add("squad-unit__bars-item");
        parent?.appendChild(bar);
        rave.updateAvailability?.();
    }

    getAchievement(id) {
        getAchievement(id);
    }

    clearAchievements() {
        localStorage.removeItem("achievements");
    }

    giveHeatTo(id, count) {
        const playerObj = this.findPlayerObj(id);
        playerObj.heat = playerObj.heat + count;
        playerObj.heat = playerObj.heat > 5 ? 5 : playerObj.heat;
        return playerObj.heat;
    }
}

const win77 = new DNECli();
window.win77 = win77;

export { win77 };
