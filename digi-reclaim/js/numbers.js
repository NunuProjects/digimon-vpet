(function (global) {
  function n(value) {
    const x = Number(value);
    return Number.isFinite(x) ? x : 0;
  }

  function format(value, mode) {
    const x = n(value);
    if (mode === "scientific" && Math.abs(x) >= 1000) return x.toExponential(2);
    const sign = x < 0 ? "-" : "";
    let v = Math.abs(x);
    const units = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc"];
    let u = 0;
    while (v >= 1000 && u < units.length - 1) {
      v /= 1000;
      u += 1;
    }
    const digits = v >= 100 || u === 0 ? 0 : v >= 10 ? 1 : 2;
    return sign + v.toFixed(digits) + units[u];
  }

  global.DigiNumbers = { n, format };
})(window);
