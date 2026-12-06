const openPopup = (id, callbacks) => {
    $.magnificPopup.open({
        items: {
            src: `${id}`,
        },
        type: 'inline',
        callbacks,
        callbacks
    });
}

const closePopup = () => {
    $.magnificPopup.close();
}

export { openPopup, closePopup };
