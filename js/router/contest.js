const contestSides = game => game.invasion?.sides ??
    (game.invasion ? new Map([[game.invasion.host, game.table], [game.invasion.invader, game.invasion.table]]) : new Map());

export { contestSides };
