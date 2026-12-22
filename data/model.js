/**
 * Reference model of the Screening Targets Planner: a plain ES module without dependencies.
 *
 * It turns the stored state of 2,000 simulations (sims.bin, laid out as sims.json describes) into each simulation's
 * gains for any invitation and participation targets on the 0.05 grid. It applies the rules of the study's model with
 * the same floating-point operations, in the same order, so its values equal the model's. Means for
 * display come from grid.json, which averages all 20,000 simulations; the values returned here give the approximate
 * 95% uncertainty intervals (2.5th and 97.5th percentiles over the 2,000 simulations).
 *
 * Targets: for each program an invitation target and a participation target between 0 and 1 in steps of 0.05, either
 * one number for every country or an object keyed by ISO3 code (countries left out keep their current values).
 * A target of 0 keeps the current value: invitation coverage becomes max(target, current) and so does participation.
 * In a country without a program, a new program invites the target share at max(participation target, reference
 * participation) and replaces opportunistic screening where it covers more.
 *
 * Usage:
 *   const sims = parseSims(simsJson, simsBinArrayBuffer);
 *   const r = simGains(sims, { breast: { invitation: 0.9, participation: 0 } });
 *   const eu = countryIndices(sims, constantsJson.aggregates["EU-27"]);
 *   const total = sumOverCountries(r.newScreening.breast, sims.n, eu);
 *   const { mean, lo, hi } = summarize(total);      // show grid.json's exact mean beside this interval
 */

export const PROGRAMS = Object.freeze(["breast", "cervical", "colorectal"]);
export const STEPS = 20;
export const NODES = Object.freeze(Array.from({ length: STEPS + 1 }, (_, k) => k / STEPS));
const SHARE_SCALE = 65535;

/** Step (0 to 20) of a target on the 0.05 grid; throws for a value off the grid. */
export function targetStep(x) {
  const k = Math.round(x * STEPS);
  if (!(k >= 0 && k <= STEPS) || Math.abs(x - NODES[k]) > 1e-9) throw new Error(`target ${x} is not on the 0.05 grid`);
  return k;
}

/** Index of the node (invitation, participation) in the arrays of grid.json. */
export function nodeIndex(invitation, participation) {
  return targetStep(invitation) * (STEPS + 1) + targetStep(participation);
}

/** Mean over the 20,000 simulations at a node: measure is new_screening_gain, colonoscopies, perforations or
 * bleeding (the last three for colorectal screening only). */
export function gridValue(grid, program, measure, iso3, invitation, participation) {
  return grid.programs[program][measure][iso3][nodeIndex(invitation, participation)];
}

/** Typed views of sims.bin. bytes: ArrayBuffer, or a Uint8Array or Node Buffer holding the file. */
export function parseSims(layout, bytes) {
  if (new Uint8Array(new Uint16Array([1]).buffer)[0] !== 1) throw new Error("sims.bin is little-endian; this platform is not");
  const ab = bytes instanceof ArrayBuffer ? bytes
    : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  if (ab.byteLength !== layout.total_bytes) throw new Error("sims.bin does not have the size sims.json gives");
  const raw = {};
  for (const b of layout.blocks) {
    const T = b.dtype === "float32" ? Float32Array : b.dtype === "uint16" ? Uint16Array : null;
    if (T === null) throw new Error(`unknown type ${b.dtype}`);
    raw[b.name] = new T(ab, b.offset, b.length);
  }
  const countries = layout.countries;
  const entries = {};
  layout.entries.forEach((e, k) => {
    if (!entries[e.program]) entries[e.program] = [];
    entries[e.program].push({ program: e.program, iso3: e.iso3, hasProgram: e.has_program, row: e.row, entry: k,
      c: countries.indexOf(e.iso3) });
  });
  const colonoscopyProgram = new Uint8Array(countries.length);
  for (const iso of layout.colonoscopy_program) colonoscopyProgram[countries.indexOf(iso)] = 1;
  return { n: layout.n_sims, countries, programs: layout.programs, entries, raw, colonoscopyProgram };
}

function perCountry(value, countries) {
  const out = new Float64Array(countries.length);
  if (value === undefined || value === null) return out;
  if (typeof value === "number") {
    targetStep(value);
    out.fill(value);
    return out;
  }
  for (const [iso, v] of Object.entries(value)) {
    const c = countries.indexOf(iso);
    if (c < 0) throw new Error(`unknown country ${iso}`);
    targetStep(v);
    out[c] = v;
  }
  return out;
}

/**
 * Per-simulation values for targets, each a Float64Array of countries x simulations (index c * n + s, countries in
 * sims.countries order):
 *   newScreening[program]   new-screening gain, deaths averted per year at full effect
 *   delayed[program]        delayed gain (the same under every target)
 *   colonoscopies, perforations, bleeding   added per year (colorectal screening)
 * Additional deaths averted = delayed + new-screening gain, within each simulation.
 */
export function simGains(sims, targets) {
  const { n, countries, raw } = sims;
  const C = countries.length;
  const out = { nSims: n, countries, newScreening: {}, delayed: {} };
  const rise = new Float64Array(C * n);     // added effective coverage of colorectal screening
  for (const prog of sims.programs) {
    const t = (targets && targets[prog]) || {};
    const it = perCountry(t.invitation, countries);
    const pt = perCountry(t.participation, countries);
    const ns = new Float64Array(C * n);
    const dl = new Float64Array(C * n);
    const colorectal = prog === "colorectal";
    for (const e of sims.entries[prog]) {
      const c = e.c;
      const a0 = e.entry * n;
      const r0 = e.row * n;
      const b0 = c * n;
      for (let s = 0; s < n; s++) dl[b0 + s] = raw.delayed_gain[a0 + s];
      if (e.hasProgram) {
        for (let s = 0; s < n; s++) {
          const i = raw.invitation[r0 + s] / SHARE_SCALE;
          const p = raw.participation[r0 + s] / SHARE_SCALE;
          const lo = raw.lambda_o[r0 + s] / SHARE_SCALE;
          const ip = i * p;
          const uCur = ip + lo * (1 - ip);
          const ipS = Math.max(it[c], i) * Math.max(pt[c], p);
          const uS = ipS + lo * (1 - ipS);
          const du = Math.max(uS, uCur) - uCur;
          ns[b0 + s] = raw.A[a0 + s] * du;
          if (colorectal) rise[b0 + s] = du;
        }
      } else {
        for (let s = 0; s < n; s++) {
          const lsv = raw.survey_lambda[r0 + s] / SHARE_SCALE;
          const pref = raw.reference_participation[r0 + s] / SHARE_SCALE;
          const uS = Math.max(lsv, it[c] * Math.max(pt[c], pref));
          const du = Math.max(uS, lsv) - lsv;
          ns[b0 + s] = raw.A[a0 + s] * du;
          if (colorectal) rise[b0 + s] = du;
        }
      }
    }
    out.newScreening[prog] = ns;
    out.delayed[prog] = dl;
  }
  if (out.newScreening.colorectal) {
    const col = new Float64Array(C * n);
    const perf = new Float64Array(C * n);
    const bleed = new Float64Array(C * n);
    for (let c = 0; c < C; c++) {
      const w = sims.colonoscopyProgram[c] ? n : 0;   // row 1: screening colonoscopy; row 0: follow-up colonoscopy
      for (let s = 0; s < n; s++) {
        const k = c * n + s;
        const v = rise[k] * raw.colonoscopy_load[k];
        col[k] = v;
        perf[k] = v * raw.perforation_rate[w + s];
        bleed[k] = v * raw.bleeding_rate[w + s];
      }
    }
    out.colonoscopies = col;
    out.perforations = perf;
    out.bleeding = bleed;
  }
  return out;
}

/** Indices in sims.countries of a list of ISO3 codes (for example constants.aggregates["EU-27"]). */
export function countryIndices(sims, isos) {
  return isos.map((iso) => {
    const c = sims.countries.indexOf(iso);
    if (c < 0) throw new Error(`unknown country ${iso}`);
    return c;
  });
}

/** Per-simulation sum over countries (within each simulation, so that intervals of totals are right). */
export function sumOverCountries(values, n, indices) {
  const out = new Float64Array(n);
  for (const c of indices) for (let s = 0; s < n; s++) out[s] += values[c * n + s];
  return out;
}

/** Per-simulation sum of several arrays of equal length (for example the three programs, or delayed + new). */
export function addArrays(...arrays) {
  const out = new Float64Array(arrays[0].length);
  for (const a of arrays) for (let s = 0; s < out.length; s++) out[s] += a[s];
  return out;
}

/** Quantile q (0 to 1) of sorted values by linear interpolation, as numpy.percentile computes it. */
export function quantileSorted(x, q) {
  const n = x.length;
  const vi = (n - 1) * q;
  if (vi >= n - 1) return x[n - 1];
  if (vi < 0) return x[0];
  const lo = Math.floor(vi);
  const t = vi - lo;
  const a = x[lo];
  const d = x[lo + 1] - a;
  return t >= 0.5 ? x[lo + 1] - d * (1 - t) : a + d * t;
}

/** Mean with the 2.5th and 97.5th percentiles; values that are not finite are left out (none are expected). */
export function summarize(values) {
  const v = Float64Array.from(values).filter(Number.isFinite);
  if (v.length === 0) return { mean: NaN, lo: NaN, hi: NaN, n: 0 };
  let sum = 0;
  for (const x of v) sum += x;
  v.sort();
  return { mean: sum / v.length, lo: quantileSorted(v, 2.5 / 100), hi: quantileSorted(v, 97.5 / 100), n: v.length };
}

/** Harms per death averted, as the study computes them: within each simulation with a gain above 0, the ratio of the
 * harm total to the gain total, then summarized over those simulations. */
export function summarizePerDeath(harmTotals, gainTotals) {
  const r = [];
  for (let s = 0; s < gainTotals.length; s++) {
    if (gainTotals[s] > 0) r.push(harmTotals[s] / Math.max(gainTotals[s], 1e-9));
  }
  return summarize(r);
}
