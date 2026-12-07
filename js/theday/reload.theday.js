import { initScore, updScore } from "../hud/score.hud.js";
import { initInventory } from "../hud/inventory.hud.js";
import { win77 } from "../dne-cli.js";
import { updTable, updHand } from "../cards/dom.cards.js";
import { moveCardBackAfterRent } from "../utils/getCardById.js";
import { matchEventIncome, matchLootBonus, matchCrewBonus } from "./const.theday.js";
import { DJ_FINISH_SOULS, settleMatchDJs } from "../cards/matchDJs.js";
import { collectSoundReward, settleFinalSoundReward } from "../utils/selectCardToSave.js";
import { drawCardsReward } from "../utils/giveCardsReward.js";
import { isSetHasId } from "../utils/isSetHasId.js";
import { matchGenreBonus } from "../utils/matchGenreBonus.js";
import { giveIncomeTo } from "../utils/giveIncomeTo.js";
import { updExecutive } from "../hud/table.hud.js";
import { canFinishRave } from "./rave.theday.js";
import { awardSouls, ownedSouls, returnSoulStakes } from "../cards/soulStakes.js";
import { finishMatchIfReady } from "./finishParticipation.js";

const reloadTheday = (rave = win77.game.event.rave) => {
    if (!canFinishRave(win77.game.event, rave)) {
        return false;
    }
    rave.status = "settling";
    const {player, table, event} = win77.game;
    const winningLineupSize = [...table].filter(card => card.type === "sound" && !event.defeatedLineup?.has(card) &&
        (!event.zeroEffects?.has(card) || event.zeroEffects.get(card).boost)).length;
    const stakedSouls = returnSoulStakes([player, ...win77.lobby]);
    awardSouls(player, stakedSouls);
    clearInterval(rave.interval);
    rave.interval = null;
    rave.stopAnimation?.();
    win77.router.stopEventTiming?.();
    win77.VFX.brake[0].play()?.catch(error => {
        if (error.name !== "NotAllowedError" && error.name !== "AbortError") {
            console.warn("Could not play the end-of-rave sound", error);
        }
    });
    console.log("win77.game.event.result", win77.game.event.result);
    Array.from(win77.game.event.settings.guests.set).forEach((smithsCard) => {
        matchEventIncome(smithsCard);
    });

    console.log(`Event is finished. You archive ${win77.game.event.result.income} income and some sound to play next time`, win77.game.event);

    const GENRE_BONUS = matchGenreBonus(win77.game.table);
    const LOOT_BONUS = matchLootBonus();
    const CREW_BONUS = matchCrewBonus();
    console.log(`Client expectation was on level ${win77.game.versusScore}.`, win77.game.event);
    console.log(`But with base(${win77.game.player.score})+bonus of your loot(+${LOOT_BONUS}), your crew(+${CREW_BONUS}) and combination of genres(+${GENRE_BONUS}) you blow up on ${win77.game.player.score + GENRE_BONUS + LOOT_BONUS + CREW_BONUS}!`, win77.game.event);
    console.log(`Now, receive ${win77.game.player.score - win77.game.versusScore + GENRE_BONUS + LOOT_BONUS + CREW_BONUS}% more income by Impact bonus!`, win77.game.event);

    if (isSetHasId(win77.game.player.loot, "chaos-green") && isSetHasId(win77.game.player.npc, "shadow")) {
        const insertedIncome = win77.game.event.result.income;
        win77.game.event.result.income = insertedIncome * 3;
        console.log(`Holy shit! Your income was tripled! ${insertedIncome} => ${win77.game.event.result.income}`);
    } else if (isSetHasId(win77.game.player.loot, "chaos-green") && !isSetHasId(win77.game.player.npc, "shadow")) {
        const insertedIncome = win77.game.event.result.income;
        win77.game.event.result.income = insertedIncome * 2;
        console.log(`God damn! Your income was doubled! ${insertedIncome} => ${win77.game.event.result.income}`);
    }

    document.querySelector("body").classList.remove("background-single");

    document.querySelectorAll(".js-monster-table").forEach((monsterTable) => {
        monsterTable.remove();
    });
    document.querySelector("#dne-page-up").classList.remove("js-open");
    document.querySelector("#dne-page-up").innerHTML = "";

    const inRent = win77.game.player.cardsInRentIdSet;
    if (inRent) {
        inRent.forEach((cardId) => {
            moveCardBackAfterRent(cardId);
        });
    }

    if (win77.game.alliance) {
        const saviorReward = Math.round(win77.game.event.result.income / 100 * win77.game.alliance.reward);
        win77.giveIncomeToPlayer(win77.game.event.result.income - saviorReward);
        awardSouls(player, 1);
        giveIncomeTo(win77.game.alliance.savior, saviorReward);
        awardSouls(win77.findPlayerObj(win77.game.alliance.savior), 1);
        win77.game.alliance = false;
        document.querySelector("#savior-score").remove();
        document.querySelector(".js-phone").classList.remove("fw-d-none-i");
        updExecutive();
    } else {
        win77.giveIncomeToPlayer(win77.game.event.result.income);
        awardSouls(player, 2);
    }

    const monsterCards = new Set();
    if (win77.game.monsters.length) {
        let soulsCount = 0;
        let soundCount = 0;
        win77.game.monsters.forEach((monsterObj) => {
            win77.giveHeatTo(win77.game.player.id, monsterObj.card.level / 10);
            awardSouls(player, monsterObj.card.souls);
            soulsCount = soulsCount + monsterObj.card.souls;
            for (const card of monsterObj.hand) {
                monsterObj.hand.delete(card);
                card.ownerId = win77.game.player.id;
                monsterCards.add(card);
                soundCount++;
            }
            console.log(`${win77.game.player} achieve level of heat ${win77.game.player.heat}`);
        });
        win77.game.monsters = [];
        console.log(`You receive ${soulsCount} souls and ${soundCount} sound cards from monsters`);
    }

    win77.giveEnergyPointsToPlayer(1);
    if (win77.router.botMatch) {
        for (const card of settleMatchDJs(player)) monsterCards.add(card);
    }
    rave.reward = collectSoundReward(winningLineupSize);
    rave.reward.monsterCards = monsterCards;
    const result = {...win77.game.event.result};
    initScore();
    updScore();
    // win77.pokeButton.dia.clearSmithsSet();
    win77.game.event.lineupLength = 0;
    win77.game.event.settings.guests.set.clear();
    win77.game.event.result.income = 0;
    win77.game.event.result.cashOnEnter = 0;
    win77.game.event.result.cashOnBar = 0;
    win77.game.event.result.impactBonus = 0;
    win77.game.event.settings.guests.manCount = 0;
    win77.game.event.settings.guests.womanCount = 0;
    win77.budgetAccepted = false;
    win77.game.rareGuestsSet.forEach((guest) => {
        guest.isOnBoard = false;
    });

    // win77.playlist.upTrack();

    win77.updBalanceHUD();
    initInventory();
    updTable();
    updHand();

    document.querySelector(".js-toggle-catalog-controls").classList.remove("fw-d-none-i");

    win77.finishDay(result.income);
    win77.setCurrentDay();
    win77.resetSetting?.();
    win77.getAchievement("fortune");
    if (win77.router.botMatch && ownedSouls(player) >= DJ_FINISH_SOULS) {
        settleFinalSoundReward(rave.reward);
        rave.status = "complete";
        win77.updDeckHUD();
        finishMatchIfReady();
        return true;
    }
    rave.status = "reward";
    drawCardsReward(rave);
    return true;
}

win77.reloadTheday = reloadTheday;

export { reloadTheday };
