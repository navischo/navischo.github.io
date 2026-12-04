import { win77 } from "../dne-cli.js";

const initLineup = () => {
    const duration = win77.game.event.lineupLength;
    const lineupNode = document.querySelector("#lineup");
    lineupNode.style.animation = `slideLineup ${duration}s linear`;
}

export { initLineup };
