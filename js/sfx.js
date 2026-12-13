const KEY = "haleia-sound";
const BEAD = {
    modes: [[1, 1, 1], [2.4, .45, .45], [4.2, .22, .28], [6.9, .1, .15]],
    att: .0008, dur: .15, exc: .9, wet: .14, tickHp: 2600
};
const S = { root: 72, iv: 5, bright: 1.1, len: 1, detune: 6, body: .12, right: .6, wrong: .45, done: .7, click: .35, master: .45 };

let ctx, master, comp, rv, nb;

function isSoundOn() {
    try { return localStorage.getItem(KEY) !== "off"; } catch (e) { return true; }
}

function setSoundOn(on) {
    try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (e) {}
}

function init() {
    if (ctx) {
        if (ctx.state === "suspended") ctx.resume();
        return;
    }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 4;
    comp.attack.value = .003;
    comp.release.value = .15;
    master = ctx.createGain();
    master.gain.value = S.master;
    master.connect(comp);
    comp.connect(ctx.destination);
    const rl = ctx.sampleRate * .45;
    const ir = ctx.createBuffer(2, rl, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        for (let i = 0; i < rl; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rl, 3.2);
    }
    rv = ctx.createConvolver();
    rv.buffer = ir;
    rv.connect(comp);
    nb = ctx.createBuffer(1, ctx.sampleRate * .2, ctx.sampleRate);
    const nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
}

function ready() {
    if (!isSoundOn()) return false;
    try { init(); } catch (e) { return false;}
    return true;
}

const mtof = m => 440 * Math.pow(2, (m - 69) / 12 );

function env(g, t, peak, att, dec) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + att + dec);
}

function hit(midi, t, o) {
    const f = mtof(midi);
    const dull = o.dull || 1;
    const jit = (Math.random() * 2 - 1) * S.detune;
    const pan = ctx.createStereoPanner();
    pan.pan.value = o.pan || 0;
    pan.connect(master);
    const w = ctx.createGain();
    w.gain.value = BEAD.wet * (o.wet === undefined ? 1 : o.wet);
    pan.connect(w);
    w.connect(rv);
    BEAD.modes.forEach(([r, g, dm], i) => {
        const fr = f * r;
        if (fr > 14000) return;
        const pg = g * (r > 1 ? Math.min(S.bright, 2) * Math.pow(dull, i) : 1);
        if (pg < .004) return;
        const os = ctx.createOscillator();
        const gn = ctx.createGain();
        os.frequency.value = fr;
        os.detune.value = jit;
        os.connect(gn);
        gn.connect(pan);
        const d = BEAD.dur * dm * S.len * (o.durMul || 1) * (r > 1 ? dull : 1);
        env(gn, t, pg * o.gain * .5, BEAD.att, d);
        os.start(t);
        os.stop(t + BEAD.att + d + .05);
    });
    const s = ctx.createBufferSource();
    const bp = ctx.createBiquadFilter();
    const eg = ctx.createGain();
    s.buffer = nb;
    bp.type = "bandpass";
    bp.frequency.value = Math.min(f * 3.2 * (.6 + S.bright * .4) * dull, 9000);
    bp.Q.value = 1.3;
    s.connect(bp);
    bp.connect(eg);
    eg.connect(pan);
    env(eg, t, o.gain * BEAD.exc * .9, .001, .012);
    s.start(t);
    s.stop(t + .04);
}

function thump(t, lvl, f0, f1, dur) {
    if (lvl <= 0) return;
    const os = ctx.createOscillator();
    const g = ctx.createGain();
    os.frequency.setValueAtTime(f0, t);
    os.frequency.exponentialRampToValueAtTime(f1, t + dur * .7);
    os.connect(g);
    g.connect(master);
    env(g, t, lvl, .004, dur);
    os.start(t);
    os.stop(t + dur + .05);
}

function tick(t, lvl) {
    const s = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    s.buffer = nb;
    f.type = "highpass";
    f.frequency.value = BEAD.tickHp;
    s.connect(f);
    f.connect(g);
    g.connect(master);
    env(g, t, lvl, .001, .018);
    s.start(t);
    s.stop(t + .05);
}

function playClick() {
    if (!ready()) return;
    const t = ctx.currentTime, l = S.click * .6;
    tick(t, l * .7);
    hit(S.root + 14, t, { gain: l * .5, durMul: .22, wet: .4 });
}

function playRight() {
    if (!ready()) return;
    const t = ctx.currentTime, l = S.right;
    hit(S.root, t, { gain: l * .6, pan: -.25 });
    hit(S.root + S.iv, t + .07, { gain: l, pan: .25, durMul: 1.3 });
    thump(t + .07, S.body * l * .6, 150, 80, .12);
}

function playWrong() {
    if (!ready()) return;
    const t = ctx.currentTime, l = S.wrong, m = S.root - 5;
    hit(m, t, { gain: l * .8, dull: .55, pan: .2, durMul: .7 });
    hit(m - S.iv, t + .1, { gain: l, dull: .47, pan: -.2, durMul: .8 });
    thump(t, S.body * l * .7, 100, 52, .13);
}

function playDone() {
    if (!ready()) return;
    const t = ctx.currentTime, l = S.done;
    const steps = [0, 4, 7, 12, 16];
    const times = [0, .085, .155, .21, .255];
    steps.forEach((x, i) => {
        hit(S.root + x, t + times[i], {
            gain: l * (i === 4 ? 1 : .5 + i * .1),
            pan: i % 2 ? .3 : -.3,
            durMul: i === 4 ? 2.6 : 1,
            wet: i === 4 ? 1.6 : 1
        });
    });
    thump(t, S.body * l * .8, 130, 62, .2);
}

export { isSoundOn, setSoundOn, playClick, playRight, playWrong, playDone };