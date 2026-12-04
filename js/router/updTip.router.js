const updTipRouter = (text) => {
    const tipNode = document.querySelector(".js-timing-tip");
    if (tipNode) {
        tipNode.textContent = text;
    }
}

export { updTipRouter };
