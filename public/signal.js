// A deterministic teaching animation in arbitrary units, not clinical data.
const Signal = (() => {
  const rates = [72, 118, 83];
  const hz = 250;
  const seconds = 6;
  function sample(time, mode) {
    const phase = (time * rates[mode] / 60) % 1;
    const peak = (center, width) => Math.exp(-(((phase - center) / width) ** 2));
    const beat = 0.105 * peak(.16,.038) - .16 * peak(.295,.014)
      + .98 * peak(.33,.013) - .28 * peak(.36,.015) + .23 * peak(.615,.071);
    const offset = mode === 2 ? .22 * peak(.456,.087) : 0;
    const motion = mode === 1 ? .035 * Math.sin(time * 11) + .012 * Math.sin(time * 96) : 0;
    return beat + offset + motion + .012 * Math.sin(time * 2.2);
  }
  function csv(end, mode) {
    const tag = ['rest','exercise','change'][mode];
    const rows = ['synthetic_scenario,elapsed_s,amplitude_au,heart_rate_bpm'];
    for (let i=0; i<seconds*hz; i++) {
      const t = i/hz;
      rows.push([tag, t.toFixed(3),sample(end-seconds+t,mode).toFixed(5),rates[mode]].join(','));
    }
    return rows.join('\r\n') + '\r\n';
  }
  return { sample, csv, rates, seconds, hz };
})();
if (typeof module !== 'undefined') module.exports = Signal;
