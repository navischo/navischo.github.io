const canFinishRave = (event, rave) =>
    !!rave && event.rave === rave && rave.status === "active" &&
    rave.pending.size === 0 && (rave.guestPhase === false || event.settings.socialPoints === 0);

export { canFinishRave };
