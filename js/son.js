// Quelques sons fabriqués sur place : sonnerie, souffle de la ligne, combiné. Discrets, et coupables.
const Son = (() => {
  let ctx = null, souffle = null, sonne = 0;
  const actif = () => { try { return localStorage.getItem('atlas-son') != 'non' } catch { return true } };
  const pret = () => { if (!actif()) return null; try { ctx ||= new AudioContext(); if (ctx.state == 'suspended') ctx.resume(); return ctx } catch { return null } };
  const note = (f, t, d, v, type = 'sine') => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d);
  };
  const driing = () => { if (!pret()) return; for (let i = 0; i < 14; i++) note(i % 2 ? 1180 : 940, ctx.currentTime + i * .055, .16, .035, 'triangle') };
  return {
    actif,
    regler(oui) { try { localStorage.setItem('atlas-son', oui ? 'oui' : 'non') } catch { /* réglage non gardé */ } if (!oui) { this.silence(); ctx?.close(); ctx = null } },
    sonner() { if (sonne) return; driing(); sonne = setInterval(driing, 4200) },
    silence() { clearInterval(sonne); sonne = 0; if (souffle) { try { souffle.stop() } catch { /* déjà arrêté */ } souffle = null } },
    ligne() {
      this.silence(); if (!pret()) return;
      const b = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = b.getChannelData(0); let q = 0;
      for (let i = 0; i < d.length; i++) { q = q * .97 + (Math.random() * 2 - 1) * .03; d[i] = q }
      const f = ctx.createGain(); f.gain.value = .09; souffle = ctx.createBufferSource(); souffle.buffer = b; souffle.loop = true; souffle.connect(f).connect(ctx.destination); souffle.start();
    },
    declic() { this.silence(); if (pret()) { note(170, ctx.currentTime, .06, .12, 'square'); note(110, ctx.currentTime + .07, .08, .08, 'square') } },
    etoile(k) { if (pret()) note([392, 440, 523, 587, 659, 784][k % 6], ctx.currentTime, 2.2, .03) },
  };
})();
