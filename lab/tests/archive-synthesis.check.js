"use strict";
// Offline PCM check. Uses the bundled synth, but no audio device or recorded clips.
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const lab = { K: (_touch, desktop) => desktop, desktop: true, ITEMS: {}, PARTS: [] };
const location = { href: "file:///lab/index.html", pathname: "/lab/index.html" };
const window = { LAB: lab, location, encodeURIComponent };
const document = {
  currentScript: { src: "file:///lab/espeak/espeak-ng.js" },
  getElementById: () => null, createElement: () => ({}),
  head: { appendChild(script) { load(script.src); script.onload(); } }
};
const ctx = vm.createContext({
  window, document, location, self: window, console, TextDecoder, TextEncoder, atob, btoa,
  URL, performance, setTimeout, clearTimeout, requestAnimationFrame: () => {}
});
function load(file) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), ctx, { filename: file });
}
// Match the game's catalogue order, including authors shared with other media.
const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const catalogues = Array.from(html.matchAll(/src="js\/(locale[^"]+)\.js"/g), m => m[1]);
for (const name of ["data", "world", "engine", "texts", "library_texts", "annex_texts", "annex_gen", ...catalogues, "library"]) {
  load("js/" + name + ".js");
}
const speech = lab.Speech;
lab.AE.ensure = () => true;
lab.AE.ctx = {
  createBuffer(channels, length, sampleRate) {
    const samples = new Float32Array(length);
    return { sampleRate, getChannelData: () => samples };
  }
};
async function check() {
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Synth load timed out")), 30000);
    speech._pump = () => {
      clearTimeout(timeout);
      if (speech.espSt === "ready") resolve();
      else reject(new Error("Synth failed to load"));
    };
    speech.loadESpeak();
  });
  const cards = lab.LIB.items.filter(q => q.kind === "cage").map(q => q.id);
  const ids = [...cards, "kf_001", "a_b01", "a_b02", "a_b03", "a_b04", "a_b08", "a_b09", "a_b10", "a_b19", "rka_d01","rka_d02","rka_d03","rka_d04","rka_d05","rka_d06","rka_d07","rka_d08","rka_d09","rka_d10","rka_d11","rka_d12","rka_d13","rka_d14","rka_d15","rka_d16","rkb_d01","rkb_d02","rkb_d03","rkb_d04","rkb_d05","rkb_d06","rkb_d07","rkb_d08","rkb_d09","rkb_d10","rkb_d11","rkb_d12","rkb_d13","rkb_d14","rkb_d15","rkb_d16","rm_d01","rm_d02","rm_d03","rm_d04","rm_d05","rm_d06","rm_d07","rm_d08","rm_d09","rm_d10","rm_d11","rm_d12","rm_d13","rm_d14","rm_d15","rm_d16","ro_d01","ro_d02","ro_d03","ro_d04","ro_d05","ro_d06","ro_d07","ro_d08","ro_d09","ro_d10","ro_d11","ro_d12","ro_d13","ro_d14","ro_d15","ro_d16","rp_d01","rp_d02","rp_d03","rp_d04","rp_d05","rp_d06","rp_d07","rp_d08","rp_d09","rp_d10","rp_d11","rp_d12","rp_d13","rp_d14","rp_d15","rp_d16","rc_d01","rc_d02","rc_d03","rc_d04","rc_d05","rc_d06","rc_d07","rc_d08","rc_d09","rc_d10","rc_d11","rc_d12","rc_d13","rc_d14","rc_d15","rc_d16","p_d01", "p_d02", "p_d03", "p_d04", "p_d05", "p_d06", "p_d07", "p_d08", "p_d09", "p_d10", "p_d11", "p_d12", "p_d13", "p_d14", "p_d15", "p_d16", "p_d17", "p_d18", "p_d19", "p_d20", "p_d21", "p_d22", "kd_001", "kd_002", "kd_003", "kd_004", "kd_005", "kd_006", "kd_007", "kd_008", "kd_009", "kd_010", "kd_011", "kd_012", "kd_013", "kd_014", "kd_015", "kd_016", "kd_017", "kd_018", "kd_019", "kd_020", "kd_021", "kd_022", "kd_029", "kd_030", "kd_031", "kd_032", "kd_035", "kd_036", "kd_037", "kd_038", "kd_039", "kd_040", "kd_041", "kd_042", "kd_043", "kd_044", "kd_045", "kd_046", "kd_047", "kd_048", "kd_049", "kd_050", "kd_051", "kd_052", "kd_053", "kd_054", "kd_055", "kd_056", "kd_057", "kd_058", "kd_059", "kd_061", "kd_062", "kd_063", "kd_064", "m_d09", "m_d10", "m_d13", "m_d14", "m_d15", "m_d16", "m_d05", "m_d06", "m_d07", "m_d08", "m_d11", "m_d12", "m_d01", "m_d02", "m_d03", "m_d04", "kd_068", "kd_069", "kd_070", "kd_065", "kd_066", "kd_067", "kd_060", "o_d01", "o_d02", "o_d03", "o_d04", "o_d05", "o_d14", "o_d07", "o_d08", "o_d09", "o_d10", "o_d11", "o_d12", "o_d13", "o_d06", "kd_033", "kd_034", "kd_026", "kd_027", "kd_028", "kd_023", "kd_024", "kd_025", "ri_d07", "ri_d08", "ri_d09", "ri_d10", "ri_d11", "ri_d12", "ri_d13", "ri_d14", "ri_d15", "ri_d16", "i_d01", "i_d02", "i_d03", "i_d04", "i_d05", "i_d06", "i_d07", "i_d08", "i_d09", "i_d10", "o_b01", "o_b02", "o_b03", "o_b04", "o_b05", "o_b06", "o_b07", "o_b08", "o_b09", "o_b10", "o_b11", "o_b12", "o_b13", "o_b14", "o_b15", "o_b16", "o_b17", "o_b18", "o_b19", "o_b20", "o_b21", "o_b22", "o_b23", "o_b24", "i_b04", "i_b05", "m_b01", "m_b02", "m_b03", "m_b04", "m_b05", "m_b06", "m_b07", "m_b08", "m_b09", "m_b10", "m_b11", "m_b12", "m_b13", "m_b14", "m_b15", "m_b16", "m_b17", "m_b18", "m_b19", "m_b20", "m_b21", "m_b22", "m_b23", "m_b24", "p_b01", "p_b02", "p_b03", "p_b04", "p_b05", "p_b06", "p_b07", "p_b08", "p_b09", "p_b10", "p_b11", "p_b12", "p_b13", "p_b14", "p_b15", "p_b16", "p_b17", "p_b18", "p_b19", "p_b20", "p_b21", "p_b22"];
  const samplesToCheck = process.argv.length > 2 ? process.argv.slice(2) : ids;
  for (const lang of ["ru", "en", "uk", "zh"]) {
    lab.settings.language = lang;
    let count = 0;
    for (const id of samplesToCheck) {
      const q = lab.library.byId(id);
      assert.ok(q, "Unknown archive sample: " + id);
      const fields = [q.t, q.a, q.hid].filter(Boolean);
      if (!q.tpl) fields.push(q.x);
      const readings = fields.map(field => {
        const text = lab.i18n.text(field);
        // These proper names have exactly the same spelling in Russian and Ukrainian.
        const sameByline = lang === "uk" && ((id === "o_b01" && field === "Лариса Обухова") || (id === "m_b15" && field === "Лев Ярцев") ||
          (id === "a_b08" && field === "Всеволод Корх") || (id === "rkb_d05" && field === q.a && field === "ОКО") ||
          (q.kind === "cage" && field === q.a && field === "Форпост «Альфа»"));
        if (lang !== "ru" && !sameByline) assert.notEqual(text, field, id + " " + lang);
        if (sameByline) {
          assert.ok(lab.i18n.hasExact(field),id);
          assert.equal(text, field);
        }
        return lab.library.hasVerse(id) ? lab.library.verseSpeech(text) : text;
      });
      if (q.tpl) {
        const person = (offset, role) => lab.agen.personByG(77, lab.floorNo(q.era === "O" ? 49 : q.era === "P" ? 19 : q.era === "K" ? 3 : q.era === "M" ? 70 : 84, 3) * 512 + offset, role, q.era);
        for (const i of [0, 1]) {
          const c = { au: person(i, "оператор"), to: person(1-i, "врач"), s3: person(2, "техник"), n1: 37, n2: 16, wd: 5, tm: q.era === "P" ? 125 : 605, rn: "Кладовая" };
          const author = lab.localizedArchiveBylines[id]?.(c.to, lang);
          if (author && !readings.includes(author)) readings.push(author);
          readings.push(lang === "ru" ? lab.agen.render(q.x, c) : lab.localizedArchiveTemplates[id](c));
        }
      }
      for (const text of readings) {
        const chunks = speech._chunk(text, lang);
        assert.ok(chunks.length, id);
        for (const chunk of chunks) {
          const buffer = speech.espBuffer(chunk, false, lang);
          const samples = buffer && buffer.getChannelData(0);
          assert.ok(buffer && buffer.sampleRate > 0 && samples.every(Number.isFinite) &&
            samples.some(v => Math.abs(v) > 0.001), id + " " + lang + " " + chunk.slice(0, 40));
          count++;
        }
      }
    }
    console.log("OK: %s, %d non-silent archive chunks", lang, count);
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
