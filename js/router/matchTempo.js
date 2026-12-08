let pending;
let paused = false;
let presentations = 0;
let stepQueued = false;
let reactionTimerEnabled = false;
const listeners = new Set();

const notify = () => listeners.forEach(listener => listener(paused, Boolean(pending), reactionTimerEnabled));

const stopClock = job => {
    if (job.timer == null) return;
    clearTimeout(job.timer);
    job.timer = null;
    job.remaining = Math.max(0, job.remaining - (performance.now() - job.started));
    job.progress?.pause();
};

const complete = job => {
    if (pending !== job) return;
    stopClock(job);
    pending = undefined;
    stepQueued = false;
    job.bar?.remove();
    job.progress?.cancel();
    notify();
    job.run();
};

const startClock = () => {
    if (!pending || presentations) return;
    const job = pending;
    if (stepQueued) {
        complete(job);
        return;
    }
    if (paused || job.timer != null) return;
    job.started = performance.now();
    job.progress?.play();
    job.timer = setTimeout(() => complete(job), job.remaining);
};

const cancelMatchStep = () => {
    if (!pending) return;
    stopClock(pending);
    pending.bar?.remove();
    pending.progress?.cancel();
    pending = undefined;
    stepQueued = false;
    notify();
};

const scheduleMatchStep = (run, remaining, showProgress = false) => {
    cancelMatchStep();
    const job = {run, remaining, timer: null};
    if (showProgress) {
        const bar = document.createElement("div");
        bar.className = "match-reaction-progress";
        bar.setAttribute("role", "progressbar");
        bar.setAttribute("aria-label", "Time to react");
        const fill = bar.appendChild(document.createElement("div"));
        document.body.append(bar);
        job.bar = bar;
        job.progress = fill.animate([{transform: "scaleX(0)"}, {transform: "scaleX(1)"}], {
            duration: remaining, fill: "both"
        });
        job.progress.pause();
    }
    pending = job;
    notify();
    startClock();
};

const toggleMatchPause = () => {
    paused = !paused;
    if (paused && pending) stopClock(pending);
    if (!paused) startClock();
    notify();
};

const scheduleRaveReaction = (run, isBot) => {
    const duration = isBot ? 2000 : reactionTimerEnabled ? 3000 : 0;
    scheduleMatchStep(run, duration, duration > 0);
    pending.requiredReaction = Boolean(isBot);
};

const toggleReactionTimer = () => {
    reactionTimerEnabled = !reactionTimerEnabled;
    if (!reactionTimerEnabled && pending?.bar && !pending.requiredReaction) {
        stopClock(pending);
        pending.bar.remove();
        pending.progress.cancel();
        delete pending.bar;
        delete pending.progress;
        pending.remaining = 0;
        startClock();
    }
    notify();
};

const stepMatch = () => {
    if (!pending) return;
    stepQueued = true;
    startClock();
};

const observeMatchTempo = listener => {
    listeners.add(listener);
    listener(paused, Boolean(pending), reactionTimerEnabled);
    return () => listeners.delete(listener);
};

const holdMatchClock = () => {
    presentations++;
    if (pending) stopClock(pending);
    return () => {
        presentations--;
        startClock();
    };
};

export { scheduleMatchStep, scheduleRaveReaction, cancelMatchStep, toggleMatchPause, toggleReactionTimer,
    stepMatch, observeMatchTempo, holdMatchClock };
