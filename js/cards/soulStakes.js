const SOUL_SLOT_COUNT = 3;
const SOUL_LIMIT = 9;

const ownedSouls = player => player.balance.skillPoints + (player.soulStakes ?? 0);
const soulStakeSlots = player => SOUL_SLOT_COUNT * (player.soulStakes ?? 0);
const hasStake = player => player.stakes.size + soulStakeSlots(player) > 0;
const soulRoom = player => Math.max(0, SOUL_LIMIT - ownedSouls(player));

const awardSouls = (player, count) => {
    player.balance.skillPoints += Math.min(count, soulRoom(player));
    return player.balance.skillPoints;
};

const canStakeSoul = (game, router) => {
    const {player, event} = game;
    const phase = router?.currentPipe?.stepId;
    const inLineup = router?.matchmaking
        ? phase === "easy-prepare" || phase === "easy-lineup"
        : router?.currentPage === "hud" || router?.currentPage === "play";
    return inLineup && !game.over && !player.finished && !player.buyOffer && player.balance.skillPoints >= 1 &&
        (!event.rave || event.rave.status === "complete");
};

const returnSoulStakes = players => {
    let total = 0;
    for (const player of players) {
        const reserved = player.soulStakes ?? 0;
        player.soulStakes = 0;
        player.balance.skillPoints += reserved;
        total += reserved;
    }
    return total;
};

export { SOUL_LIMIT, SOUL_SLOT_COUNT, ownedSouls, soulStakeSlots, hasStake, soulRoom, awardSouls, canStakeSoul, returnSoulStakes };
