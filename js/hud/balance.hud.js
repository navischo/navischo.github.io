import { win77 } from "../dne-cli.js";
import { updTable } from "../cards/dom.cards.js";

const body = document.querySelector("body");

const markup = `
<div class="js-balance">
    <button type="button" class="js-skill-points-balance units-skill" title="Stake one soul for three lineup slots" disabled>3</button>
    <a class="js-bankroll-balance units-bankroll" data-advice-id="bankroll">12000</a>
    <span class="units-deck" title="Cards in deck">🃏 <span class="js-deck-balance"></span></span>
    <span class="units-deck" title="Cards in hand">✋ <span class="js-hand-balance"></span></span>
    <a class="js-energy-balance units-energy fw-d-none" data-advice-id="energy">7</a>
 </div>
<div class="controls">

</div>
`;

const showEnergy = () => {
    if (win77.game.player.lvl >= 3 && win77.game.player.dia.size > 0) {
        body.querySelector(".js-energy-balance").classList.remove("fw-d-none");
    }
}

const createBalanceNode = () => {
    const newBalance = document.createElement("div");
    newBalance.classList.add("units");
    newBalance.innerHTML = markup;
    body.appendChild(newBalance);
    newBalance.querySelector(".js-skill-points-balance").addEventListener("click", () => {
        if (!win77.stakeSoul()) return;
        updBalanceNode();
        updTable();
    });

    showEnergy();
}

const updBalanceNode = () => {
    win77.updBalanceHUD();

    showEnergy();
}

createBalanceNode();
win77.updBalanceHUD();

export { updBalanceNode };
