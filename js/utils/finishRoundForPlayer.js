import { expireTrends, resetDJTurn, revealTrend } from "../cards/matchDJs.js";
import { draftForTurn } from "../cards/playerDeck.js";
import { win77 } from "../dne-cli.js";
import { updHand, updTable } from "../cards/dom.cards.js";
import { finishIfOutOfSound } from "../theday/finishParticipation.js";

const lightWalkingPlayer = () => {
    win77.mm.open();

    const squadCellNodes = document.querySelectorAll(`.js-squad-cell`);
    squadCellNodes.forEach((squadCellNode) => {
        squadCellNode.classList.remove("--walking");
        squadCellNode.dataset.playerId === win77.router.currentPlayer ? squadCellNode.classList.add("--walking") : "";
    });

    setTimeout(() => {
        win77.mm.close();
    }, 3000);
}

const startPlayerTurn = () => {
    const player = win77.findPlayerObj(win77.router.currentPlayerInQueue);
    if (!player || player.finished || win77.game.over) return;
    expireTrends();
    resetDJTurn(player);
    draftForTurn(player, win77.game.turn);
    revealTrend(player);
    win77.checkDeckAfterAction(player);
    updTable();
    updHand();
    finishIfOutOfSound(player);
};

const finishRoundForPlayer = () => {
    const { game, router } = win77;
    if (game.over || (game.event.rave && game.event.rave.status !== "complete")) return;
    game.turn++;
    if (router.matchmaking && win77.lobby.size > 0) {
        const queue = router.playersQueue;
        const currentIndex = queue.indexOf(router.currentPlayerInQueue);
        for (let offset = 1; offset <= queue.length; offset++) {
            const nextIndex = (currentIndex + offset) % queue.length;
            const next = win77.findPlayerObj(queue[nextIndex]);
            if (next.finished) continue;
            if (nextIndex <= currentIndex) game.round++;
            router.currentPlayerInQueue = next.id;
            if (game.player !== next) win77.switchPlayer(next.id);
            break;
        }
        document.querySelector(".js-round-left").textContent = game.round;

    } else {
        game.round++;
    }
    startPlayerTurn();
    if (router.matchmaking && !router.botMatch && win77.lobby.size && !game.player.finished) lightWalkingPlayer();
};


export { finishRoundForPlayer, lightWalkingPlayer, startPlayerTurn };
