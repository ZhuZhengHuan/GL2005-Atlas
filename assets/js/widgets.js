/* ==========================================================================
   GL2005 · Earth Science Atlas — interactive figures
   Every widget renders into a container element and manages its own state.
   ========================================================================== */
(function () {
  "use strict";
  var W = (window.GLWidgets = window.GLWidgets || {});
  var INK = "#1b1c1e", MUTE = "#6f6d68", PAPER = "#f7f2e7";
  var T1 = "#c0492b", T2 = "#146f69", T3 = "#4a4e9c", GOLD = "#9a6510";
  var OCEAN = "#a9cfda", OCEAN_D = "#6ea8b9", CONT = "#d8c09a", CONT_D = "#b8976a";
  var LITH = "#7d7060", LITH_D = "#5f554a", ASTH = "#efc29b", MAGMA = "#e0603a", CRUST = "#46525e";
  var OK = "#1f7a4d", BAD = "#b3362b";

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }
  function svgText(x, y, t, o) {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (o.anchor || "middle") + '" font-family="-apple-system,PingFang SC,sans-serif" font-size="' + (o.size || 11.5) + '" font-weight="' + (o.weight || 650) + '" fill="' + (o.fill || INK) + '">' + esc(t) + "</text>";
  }
  function arrow(x1, y1, x2, y2, color, w) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (color || INK) + '" stroke-width="' + (w || 2.5) + '" stroke-linecap="round" marker-end="url(#ah-' + (color || INK).replace("#", "") + ')"/>';
  }
  function defsArrow(color) {
    var id = "ah-" + (color || INK).replace("#", "");
    return '<marker id="' + id + '" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="' + (color || INK) + '"/></marker>';
  }
  function mountTabs(root, tabs, initial, paint) {
    // tabs: [{k, label}], paint(key) returns html for body
    var cur = initial || tabs[0].k;
    root.innerHTML = '<div class="w-tabs" role="tablist">' + tabs.map(function (t) {
      return '<button type="button" class="w-tab' + (t.k === cur ? " active" : "") + '" data-k="' + t.k + '" role="tab">' + esc(t.label) + "</button>";
    }).join("") + '</div><div class="w-panel"></div>';
    var panel = root.querySelector(".w-panel");
    function show(k) {
      cur = k;
      Array.prototype.forEach.call(root.querySelectorAll(".w-tab"), function (b) { b.classList.toggle("active", b.dataset.k === k); });
      panel.innerHTML = paint(k);
      panel.classList.remove("view-enter"); void panel.offsetWidth; panel.classList.add("view-enter");
      if (root._after) root._after(k, panel);
    }
    root.addEventListener("click", function (e) {
      var b = e.target.closest(".w-tab");
      if (b && root.contains(b)) show(b.dataset.k);
    });
    show(cur);
  }

  /* ======================================================================
     1. PLATE EXPLORER
     ====================================================================== */
  var PLATE = {
    "div-ocean": {
      label: "Divergent · ocean ridge",
      title: "Divergent boundary — the ocean ridge",
      motion: "Plates move apart (spreading)", effect: "Constructive — new oceanic lithosphere created",
      topo: "Mid-ocean ridge / rift valley", volc: "Yes", example: "Mid-Atlantic Ridge; Iceland",
      note: "Hot mantle rises into the gap; pressure drops (decompression melting); basaltic magma cools into new oceanic crust. Symmetrical magnetic stripes and young ages at the axis are the proof.",
      svg: function () {
        return '<rect width="560" height="260" fill="' + PAPER + '"/>' +
          '<rect x="0" y="28" width="560" height="44" fill="' + OCEAN + '" opacity=".75"/>' +
          '<rect x="0" y="128" width="560" height="132" fill="' + ASTH + '" opacity=".55"/>' +
          '<path d="M0 72 H244 L258 128 H0 Z" fill="' + LITH + '"/><path d="M560 72 H316 L302 128 H560 Z" fill="' + LITH + '"/>' +
          '<rect x="0" y="64" width="258" height="10" fill="' + CRUST + '"/><rect x="302" y="64" width="258" height="10" fill="' + CRUST + '"/>' +
          '<path d="M240 72 Q280 30 320 72 Z" fill="#6c7884"/>' +
          '<path d="M270 260 C266 190 268 150 272 112 L288 112 C292 150 294 190 290 260 Z" fill="' + MAGMA + '" opacity=".85"><animate attributeName="opacity" values=".55;.95;.55" dur="2.6s" repeatCount="indefinite"/></path>' +
          '<path d="M214 64 l14 3" stroke="' + MAGMA + '" stroke-width="3"/><path d="M320 66 l14-3" stroke="' + MAGMA + '" stroke-width="3"/>' +
          '<path d="M60 96 H190" stroke="' + INK + '" stroke-width="3" marker-end="url(#ah-plate)"/>' +
          '<path d="M500 96 H370" stroke="' + INK + '" stroke-width="3" marker-end="url(#ah-plate)"/>' +
          '<defs><marker id="ah-plate" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="' + INK + '"/></marker></defs>' +
          svgText(280, 22, "Mid-ocean ridge", { weight: 700 }) + svgText(280, 50, "▲ new oceanic crust (basalt)", { size: 10.5, fill: MUTE }) +
          svgText(70, 50, "Ocean", { size: 11, fill: "#2f5b66" }) +
          svgText(92, 118, "Lithosphere", { anchor: "middle", fill: "#f6f1e6" }) + svgText(468, 118, "Lithosphere", { fill: "#f6f1e6" }) +
          svgText(130, 250, "Asthenosphere — hot, ductile mantle", { fill: "#7a4a1e", size: 11 }) +
          svgText(390, 232, "Magma rises → decompression melting", { fill: "#8f2f15", size: 11 }) +
          svgText(130, 86, "← plate moves apart", { size: 10.5, weight: 600 }) + svgText(430, 86, "plate moves apart →", { size: 10.5, weight: 600 });
      }
    },
    "rift": {
      label: "Divergent · continental rift",
      title: "Continental rifting — an ocean is born",
      motion: "Continental plate stretched apart", effect: "Constructive — upwarping, rifting, new ocean basin",
      topo: "Rift valley; later a linear sea", volc: "Yes (within the rift)", example: "East African Rift; Red Sea",
      note: "Rising mantle upwarps and stretches the continental crust; normal faults drop a rift valley; continued rifting floods the axis to form a linear sea (Red Sea), then a mature ocean with a mid-ocean ridge.",
      svg: function () {
        return '<rect width="560" height="260" fill="' + PAPER + '"/>' +
          '<rect x="0" y="132" width="560" height="128" fill="' + ASTH + '" opacity=".55"/>' +
          '<path d="M0 80 Q120 70 210 60 L240 120 L252 132 L308 132 L320 120 L350 60 Q440 70 560 80 L560 132 L0 132 Z" fill="' + CONT + '"/>' +
          '<path d="M0 80 Q120 70 210 60 L240 120 L252 132 L308 132 L320 120 L350 60 Q440 70 560 80" fill="none" stroke="' + CONT_D + '" stroke-width="5"/>' +
          '<path d="M255 132 L265 132 L278 82 L282 82 Z" fill="#5b4a3a" opacity=".55"/>' +
          '<path d="M268 260 C264 200 264 160 270 128 L290 128 C296 160 296 200 292 260 Z" fill="' + MAGMA + '" opacity=".85"><animate attributeName="opacity" values=".5;.95;.5" dur="2.6s" repeatCount="indefinite"/></path>' +
          '<path d="M50 100 H170" stroke="' + INK + '" stroke-width="3" marker-end="url(#ah-rift)"/><path d="M510 100 H390" stroke="' + INK + '" stroke-width="3" marker-end="url(#ah-rift)"/>' +
          '<defs><marker id="ah-rift" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="' + INK + '"/></marker></defs>' +
          svgText(280, 34, "Upwarping → rift valley", { weight: 700 }) +
          svgText(100, 122, "Continental crust", { fill: "#4a3620" }) + svgText(460, 122, "Continental crust", { fill: "#4a3620" }) +
          svgText(280, 206, "↑ mantle upwelling", { fill: "#8f2f15", size: 11 }) +
          svgText(280, 250, "Normal faults drop the rift floor", { fill: "#7a4a1e", size: 11 });
      }
    },
    "ocean-ocean": {
      label: "Convergent · ocean–ocean",
      title: "Ocean–ocean convergence — trench and island arc",
      motion: "Two oceanic plates move together; one subducts", effect: "Destructive — oceanic lithosphere destroyed",
      topo: "Trench + island arc", volc: "Yes (island arc volcanoes)", example: "Tonga",
      note: "The denser plate bends down; water released from the slab triggers flux melting in the mantle wedge; buoyant magma rises to build a chain of volcanic islands.",
      svg: function () {
        return '<rect width="560" height="260" fill="' + PAPER + '"/>' +
          '<rect x="0" y="30" width="560" height="44" fill="' + OCEAN + '" opacity=".75"/>' +
          '<rect x="0" y="120" width="560" height="140" fill="' + ASTH + '" opacity=".55"/>' +
          '<path d="M0 64 H200 L214 74 H0 Z" fill="' + CRUST + '"/>' +
          '<path d="M0 74 H208 L300 250 L214 250 L150 110 L0 110 Z" fill="' + LITH + '"/>' +
          '<path d="M214 74 L300 250 L318 250 L240 74 Z" fill="' + CRUST + '"/>' +
          '<path d="M330 74 H560 V110 H330 Z" fill="' + CRUST + '"/><path d="M330 110 L560 110 V150 L380 150 Z" fill="' + LITH + '"/>' +
          '<path d="M366 74 Q410 20 454 74 Z" fill="#6c7884"/><path d="M404 30 q10 -16 4 -22 M414 28 q8 -14 2 -22" stroke="#9aa3ab" stroke-width="3" fill="none" stroke-linecap="round"><animate attributeName="opacity" values=".3;1;.3" dur="2.4s" repeatCount="indefinite"/></path>' +
          '<circle cx="410" cy="42" r="5" fill="' + MAGMA + '"/>' +
          '<g fill="' + MAGMA + '"><circle cx="232" cy="100" r="2.6"/><circle cx="252" cy="130" r="2.6"/><circle cx="270" cy="164" r="2.6"/><circle cx="288" cy="200" r="2.6"/><circle cx="302" cy="230" r="2.6"/></g>' +
          '<path d="M60 88 H170" stroke="' + INK + '" stroke-width="3" marker-end="url(#ah-oo)"/>' +
          '<defs><marker id="ah-oo" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="' + INK + '"/></marker></defs>' +
          svgText(200, 42, "Trench", { fill: "#1f4a55", weight: 700 }) +
          svgText(410, 16, "Island arc (e.g., Tonga)", { weight: 700 }) +
          svgText(110, 56, "Oceanic plate", { size: 10.5, fill: "#2f5b66" }) +
          svgText(256, 196, "Benioff zone", { anchor: "start", fill: "#8f2f15", size: 10.5 }) +
          svgText(80, 98, "subducting slab", { size: 10.5, fill: "#f6f1e6" }) +
          svgText(460, 226, "Asthenosphere", { fill: "#7a4a1e", size: 11 });
      }
    },
    "ocean-cont": {
      label: "Convergent · ocean–continent",
      title: "Ocean–continent convergence — trench, volcanic arc, mountains",
      motion: "Oceanic plate subducts beneath the continent", effect: "Destructive — oceanic lithosphere destroyed",
      topo: "Trench + coastal mountain range", volc: "Yes (volcanic arc on the continent)", example: "Andes; Cascades",
      note: "Oceanic lithosphere is denser, so it subducts. Partial melting above the slab feeds a volcanic arc; the continental edge is crumpled into a mountain range.",
      svg: function () {
        return '<rect width="560" height="260" fill="' + PAPER + '"/>' +
          '<rect x="0" y="30" width="230" height="44" fill="' + OCEAN + '" opacity=".75"/>' +
          '<rect x="0" y="120" width="560" height="140" fill="' + ASTH + '" opacity=".55"/>' +
          '<path d="M0 64 H150 L164 74 H0 Z" fill="' + CRUST + '"/>' +
          '<path d="M0 74 H158 L252 250 L166 250 L100 110 L0 110 Z" fill="' + LITH + '"/>' +
          '<path d="M164 74 L252 250 L270 250 L190 74 Z" fill="' + CRUST + '"/>' +
          '<path d="M160 74 L300 52 Q360 18 420 44 L560 60 V150 H300 L176 92 Z" fill="' + CONT + '"/>' +
          '<path d="M300 52 Q360 18 420 44 L560 60" fill="none" stroke="' + CONT_D + '" stroke-width="5"/>' +
          '<path d="M356 40 Q376 2 396 40 Z" fill="#6c7884"/><circle cx="376" cy="14" r="5" fill="' + MAGMA + '"><animate attributeName="r" values="4;6;4" dur="2s" repeatCount="indefinite"/></circle>' +
          '<g fill="' + MAGMA + '"><circle cx="182" cy="104" r="2.6"/><circle cx="202" cy="136" r="2.6"/><circle cx="222" cy="170" r="2.6"/><circle cx="240" cy="206" r="2.6"/></g>' +
          '<path d="M44 88 H130" stroke="' + INK + '" stroke-width="3" marker-end="url(#ah-oc)"/>' +
          '<defs><marker id="ah-oc" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="' + INK + '"/></marker></defs>' +
          svgText(158, 42, "Trench", { fill: "#1f4a55", weight: 700 }) +
          svgText(376, 54, "Volcanic arc", { weight: 700 }) + svgText(470, 86, "Continental crust", { fill: "#4a3620" }) +
          svgText(84, 56, "Oceanic plate", { size: 10.5, fill: "#2f5b66" }) +
          svgText(210, 200, "Benioff zone", { anchor: "start", fill: "#8f2f15", size: 10.5 }) +
          svgText(470, 226, "Asthenosphere", { fill: "#7a4a1e", size: 11 });
      }
    },
    "cont-cont": {
      label: "Convergent · continent–continent",
      title: "Continent–continent collision — the Himalayas",
      motion: "Two continents move together", effect: "Neither plate can subduct — weld and crumple",
      topo: "Great mountain chain + high plateau", volc: "No volcanic arc (collision)", example: "Himalayas; Alps",
      note: "Continental crust is thick and buoyant, so no plate can get subducted. The plates weld together and crumple; crust thickens into a deep root and a high mountain belt.",
      svg: function () {
        return '<rect width="560" height="260" fill="' + PAPER + '"/>' +
          '<rect x="0" y="10" width="560" height="250" fill="' + PAPER + '"/>' +
          '<rect x="0" y="150" width="560" height="110" fill="' + ASTH + '" opacity=".5"/>' +
          '<path d="M0 70 H170 L280 24 L390 70 H560 V140 Q440 170 380 200 Q280 240 180 200 Q120 170 0 140 Z" fill="' + CONT + '"/>' +
          '<path d="M0 70 H170 L280 24 L390 70 H560" fill="none" stroke="' + CONT_D + '" stroke-width="5"/>' +
          '<path d="M170 70 L280 24 L390 70" fill="none" stroke="#8a6b45" stroke-width="2" stroke-dasharray="4 4"/>' +
          '<path d="M280 24 L296 24 L318 62 L262 62 Z" fill="#f4efe6" opacity=".9"/>' +
          '<path d="M60 100 H190" stroke="' + INK + '" stroke-width="3" marker-end="url(#ah-cc)"/><path d="M500 100 H370" stroke="' + INK + '" stroke-width="3" marker-end="url(#ah-cc)"/>' +
          '<defs><marker id="ah-cc" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="' + INK + '"/></marker></defs>' +
          svgText(280, 14, "Himalayas — welded & crumpled", { weight: 700 }) +
          svgText(96, 126, "Continental plate A", { fill: "#4a3620" }) + svgText(464, 126, "Continental plate B", { fill: "#4a3620" }) +
          svgText(280, 244, "Thickened crust root — no subduction", { fill: "#7a4a1e", size: 11 });
      }
    },
    "transform": {
      label: "Transform · conservative",
      title: "Transform boundary — plates slide past each other",
      motion: "Lateral sliding along the fault", effect: "Conservative — lithosphere neither created nor destroyed",
      topo: "No major effect; offset rivers and fences", volc: "No", example: "San Andreas Fault, California",
      note: "Friction locks the fault, then releases as earthquakes. Rivers, roads and fences crossing the fault are offset. There is no volcanic activity at a transform margin.",
      svg: function () {
        return '<rect width="560" height="260" fill="' + PAPER + '"/>' +
          '<rect x="20" y="24" width="520" height="96" rx="4" fill="#d9c7a4"/><rect x="20" y="140" width="520" height="96" rx="4" fill="#cdb88f"/>' +
          '<line x1="20" y1="130" x2="540" y2="130" stroke="' + INK + '" stroke-width="4"/>' +
          '<path d="M240 24 Q250 70 262 130 Q252 180 236 236" fill="none" stroke="' + OCEAN_D + '" stroke-width="9" stroke-linecap="round"/>' +
          '<path d="M90 62 H230" stroke="' + INK + '" stroke-width="3.5" marker-end="url(#ah-tf)"/><path d="M470 198 H330" stroke="' + INK + '" stroke-width="3.5" marker-end="url(#ah-tf)"/>' +
          '<defs><marker id="ah-tf" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="' + INK + '"/></marker></defs>' +
          svgText(400, 52, "Pacific Plate →", { weight: 700 }) + svgText(130, 214, "← North American Plate", { weight: 700 }) +
          svgText(440, 118, "San Andreas Fault", { weight: 700 }) +
          svgText(320, 100, "offset river", { size: 10.5, fill: "#2f5b66" }) +
          svgText(280, 250, "Map view — no volcanoes, only earthquakes", { size: 10.5, fill: MUTE });
      }
    }
  };

  W["plate-explorer"] = function (root) {
    var keys = Object.keys(PLATE);
    mountTabs(root, keys.map(function (k) { return { k: k, label: PLATE[k].label }; }), "div-ocean", function (k) {
      var d = PLATE[k];
      return '<div class="w-split"><div class="w-svg-box"><svg class="w-svg" viewBox="0 0 560 260" role="img" aria-label="' + esc(d.title) + '">' + d.svg() + "</svg></div>" +
        '<div class="w-info"><h4>' + esc(d.title) + "</h4>" +
        '<dl class="w-kv"><dt>Motion</dt><dd>' + esc(d.motion) + "</dd><dt>Effect</dt><dd>" + esc(d.effect) + "</dd><dt>Topography</dt><dd>" + esc(d.topo) + "</dd>" +
        '<dt>Volcanism</dt><dd><span class="w-tag ' + (/^Yes/.test(d.volc) ? "yes" : "no") + '">' + esc(d.volc) + "</span></dd><dt>Example</dt><dd>" + esc(d.example) + "</dd></dl>" +
        '<p style="margin-top:12px">' + esc(d.note) + "</p></div></div>";
    });
  };

  /* ======================================================================
     2. SEISMIC LAB
     ====================================================================== */
  W["seismic-lab"] = function (root) {
    var lag = 300;
    function calcHtml() {
      var d = 8 * lag;
      return '<div class="se-grid">' +
        '<div class="se-readout"><div class="lbl">S–P arrival time lag (tS − tP)</div>' +
        '<div class="w-big" style="margin:6px 0 4px">' + lag + '<small>s</small></div>' +
        '<input class="w-range" type="range" min="10" max="600" step="5" value="' + lag + '" id="lagRange" aria-label="S-P time lag in seconds"/>' +
        '<div class="se-quick"><button type="button" class="w-mini-btn" data-lag="50">50 s</button><button type="button" class="w-mini-btn" data-lag="100">100 s</button><button type="button" class="w-mini-btn" data-lag="300">300 s (= 5 min)</button><button type="button" class="w-mini-btn" data-lag="450">450 s</button></div>' +
        '<div class="se-formula">d = 8 × (tS − tP)  →  8 × ' + lag + ' = ' + d.toLocaleString("en-US") + ' km</div></div>' +
        '<div class="w-info"><h4>Distance to the epicentre</h4><div class="w-big">' + d.toLocaleString("en-US") + '<small>km</small></div>' +
        '<p style="margin-top:10px">In the crust the lecture uses <b>(1/vS − 1/vP) = 1/8</b>, so every second between the P and S arrivals equals 8 km. Three stations with three distances (three circles) pinpoint the epicentre.</p>' +
        '<dl class="w-kv"><dt>P wave</dt><dd>~6 km/s · compressional · arrives first</dd><dt>S wave</dt><dd>~3 km/s · shear · solids only</dd><dt>Surface</dt><dd>~2 km/s · Love &amp; Rayleigh · largest amplitude</dd></dl></div></div>';
    }
    function chartHtml() {
      // velocity vs depth chart
      var X = function (v) { return 62 + v * 34; }, Y = function (dep) { return 24 + (dep / 6378) * 212; };
      var pPts = [[6, 0], [8.1, 30], [8.1, 410], [9.4, 660], [11.4, 2700], [13.6, 2880], [8.0, 2900], [9.4, 4000], [10.3, 5100], [11.2, 5100], [11.2, 6378]];
      var sPts = [[3.5, 0], [4.5, 30], [4.5, 410], [5.5, 660], [6.4, 2700], [7.2, 2880]];
      var pp = pPts.map(function (p) { return X(p[0]) + "," + Y(p[1]); }).join(" ");
      var ss = sPts.map(function (p) { return X(p[0]) + "," + Y(p[1]); }).join(" ");
      var bands = [[0, 30, "#d8c09a", "Crust"], [30, 410, "#e9dcc0", "Mantle"], [410, 660, "#dfd0b0", ""], [660, 2700, "#e9dcc0", ""], [2700, 2900, "#cfc3a8", "D″"], [2900, 5100, "#f3d2a6", "Outer core (liquid)"], [5100, 6378, "#f0b996", "Inner core (solid)"]];
      var bandSvg = bands.map(function (b) { return '<rect x="62" y="' + Y(b[0]) + '" width="424" height="' + (Y(b[1]) - Y(b[0])) + '" fill="' + b[2] + '" opacity=".8"/>' + (b[3] ? svgText(478, (Y(b[0]) + Y(b[1])) / 2 + 3, b[3], { anchor: "end", size: 10, fill: "#4d4a44" }) : ""); }).join("");
      var ticks = [0, 2000, 4000, 6000].map(function (d) { return svgText(56, Y(d) + 3, d, { anchor: "end", size: 9.5, fill: MUTE }) + '<line x1="62" x2="486" y1="' + Y(d) + '" y2="' + Y(d) + '" stroke="#cfc5b2" stroke-width=".6" stroke-dasharray="2 3"/>'; }).join("");
      var vticks = [2, 4, 6, 8, 10, 12].map(function (v) { return svgText(X(v), 250, v, { size: 9.5, fill: MUTE }); }).join("");
      var svg = '<rect width="520" height="262" rx="12" fill="' + PAPER + '"/>' + bandSvg + ticks +
        '<polyline points="' + pp + '" fill="none" stroke="' + T1 + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<polyline points="' + ss + '" fill="none" stroke="' + T2 + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<circle cx="' + X(8.0) + '" cy="' + Y(2900) + '" r="4" fill="' + T1 + '"/>' +
        svgText(X(11.5), Y(1200), "P wave", { fill: T1, size: 11 }) + svgText(X(6.6), Y(1500), "S wave", { fill: T2, size: 11 }) +
        svgText(X(3.6), Y(0) + 13, "S stops at the liquid outer core", { fill: T2, size: 10, anchor: "middle", weight: 700 }) +
        svgText(62, 16, "Velocity (km/s) →", { anchor: "start", size: 9.5, fill: MUTE }) + svgText(38, 140, "Depth (km)", { size: 9.5, fill: MUTE }) + vticks +
        svgText(62, 260, "P drops at the core–mantle boundary (D″); S vanishes in the outer core; P speeds up in the solid inner core.", { anchor: "start", size: 9.5, fill: MUTE });
      return '<div class="w-split"><div class="w-svg-box"><svg class="w-svg" viewBox="0 0 520 262" role="img" aria-label="P and S wave velocity versus depth">' + svg + '</svg></div>' +
        '<div class="w-info"><h4>What the waves reveal inside Earth</h4>' +
        '<ul class="w-points"><li>Both P and S speed up through the mantle, with jumps at the 410 km and 660 km transition zone.</li>' +
        '<li>At the core–mantle boundary (2,900 km, D″ layer) P waves drop sharply.</li>' +
        '<li><b>S waves disappear completely in the outer core</b> → the outer core is liquid.</li>' +
        '<li>P waves pass through the outer core and speed up again in the <b>solid inner core</b> (from 5,100 km).</li></ul>' +
        '<p class="w-note">Schematic after the lecture’s velocity–depth diagram. Read the exam graph for the three signatures: P drop, S ends, inner-core recovery.</p></div></div>';
    }
    var afterTab = function (k, panel) {
      if (k !== "calc" || panel._bound) return;
      panel._bound = true;
      var range = panel.querySelector("#lagRange");
      range.addEventListener("input", function () { lag = +range.value; panel.innerHTML = calcHtml(); });
      panel.addEventListener("click", function (e) {
        var b = e.target.closest("[data-lag]");
        if (b) { lag = +b.dataset.lag; panel.innerHTML = calcHtml(); }
      });
    };
    root._after = afterTab;
    mountTabs(root, [{ k: "calc", label: "S–P Lag Calculator" }, { k: "chart", label: "Velocity & Earth Layers" }], "calc", function (k) { return k === "calc" ? calcHtml() : chartHtml(); });
  };

  /* ======================================================================
     3. STRUCTURE LAB
     ====================================================================== */
  var STRATA = ["#e3c79f", "#cf9464", "#8fae9a", "#d9b25f", "#80709a", "#b9a58c"];
  function strataArches(kind) {
    var out = "";
    for (var i = 0; i < 6; i++) {
      var w = 16, o = i * 16;
      if (kind === "anticline") out += '<path d="M70 ' + (168 + o) + ' Q280 ' + (78 + o) + ' 490 ' + (168 + o) + '" fill="none" stroke="' + STRATA[i] + '" stroke-width="' + w + '"/>';
      else out += '<path d="M70 ' + (64 + o) + ' Q280 ' + (150 + o) + ' 490 ' + (64 + o) + '" fill="none" stroke="' + STRATA[i] + '" stroke-width="' + w + '"/>';
    }
    return out;
  }
  function blockLayers(x, y, w, off, flip) {
    var out = "";
    for (var i = 0; i < 5; i++) out += '<rect x="' + x + '" y="' + (y + i * 22 + off) + '" width="' + w + '" height="16" fill="' + STRATA[i] + '" stroke="#f7f2e7" stroke-width="1.5"/>';
    return out;
  }
  var STRUCT = {
    anticline: {
      label: "Anticline",
      title: "Anticline — oldest rocks in the core",
      stress: "Compression (shortening)", rule: "Strata arch upward; oldest rocks are in the core; limbs dip away from the axis.",
      note: "Assuming strata young upwards. Look at the age of the rocks in the core, not at the shape of the present-day ground.",
      svg: function () { return '<rect width="560" height="260" fill="' + PAPER + '"/>' + strataArches("anticline") +
        '<line x1="280" y1="40" x2="280" y2="230" stroke="' + INK + '" stroke-width="1.6" stroke-dasharray="6 5"/>' +
        '<circle cx="280" cy="86" r="5" fill="' + T1 + '"/>' +
        svgText(280, 32, "axial plane (hinge line)", { size: 10, fill: MUTE }) + svgText(288, 78, "hinge", { anchor: "start", size: 10.5, fill: T1 }) +
        svgText(110, 236, "limb", { size: 10.5, fill: MUTE }) + svgText(450, 236, "limb", { size: 10.5, fill: MUTE }) +
        svgText(280, 226, "oldest rocks in core", { size: 11, fill: T1, weight: 700 }) +
        '<path d="M190 120 l-22 -16" stroke="' + INK + '" stroke-width="2" marker-end="url(#ah-dip)"/><path d="M370 120 l22 -16" stroke="' + INK + '" stroke-width="2" marker-end="url(#ah-dip)"/>' +
        '<defs><marker id="ah-dip" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="' + INK + '"/></marker></defs>' +
        svgText(150, 96, "dip away", { size: 9.5, fill: MUTE }) + svgText(410, 96, "dip away", { size: 9.5, fill: MUTE }); }
    },
    syncline: {
      label: "Syncline",
      title: "Syncline — youngest rocks in the core",
      stress: "Compression (shortening)", rule: "Strata bend downward; youngest rocks are in the core; limbs dip toward the axis.",
      note: "A syncline and an anticline usually alternate; the pair is the signature of a folded mountain belt.",
      svg: function () { return '<rect width="560" height="260" fill="' + PAPER + '"/>' + strataArches("syncline") +
        '<line x1="280" y1="40" x2="280" y2="230" stroke="' + INK + '" stroke-width="1.6" stroke-dasharray="6 5"/>' +
        '<circle cx="280" cy="166" r="5" fill="' + T2 + '"/>' +
        svgText(280, 32, "axial plane (hinge line)", { size: 10, fill: MUTE }) + svgText(288, 158, "hinge", { anchor: "start", size: 10.5, fill: T2 }) +
        svgText(280, 222, "youngest rocks in core", { size: 11, fill: T2, weight: 700 }) +
        '<path d="M190 118 l22 14" stroke="' + INK + '" stroke-width="2" marker-end="url(#ah-dip2)"/><path d="M370 118 l-22 14" stroke="' + INK + '" stroke-width="2" marker-end="url(#ah-dip2)"/>' +
        '<defs><marker id="ah-dip2" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="' + INK + '"/></marker></defs>' +
        svgText(150, 100, "dip in", { size: 9.5, fill: MUTE }) + svgText(410, 100, "dip in", { size: 9.5, fill: MUTE }); }
    },
    normal: {
      label: "Normal fault",
      title: "Normal fault — hanging wall down (extension)",
      stress: "Extension (tension)", rule: "The hanging wall (block above the fault plane) moves DOWN the dip relative to the footwall.",
      note: "Normal faults build horsts and grabens — e.g., the Thingvellir graben on the Mid-Atlantic Ridge, Iceland.",
      svg: function () { return '<rect width="560" height="260" fill="' + PAPER + '"/>' +
        '<g>' + blockLayers(40, 70, 220, 0) + '</g>' + '<g>' + blockLayers(300, 70, 220, 34) + '</g>' +
        '<line x1="300" y1="20" x2="240" y2="250" stroke="' + INK + '" stroke-width="3.2"/>' +
        '<path d="M430 150 v34" stroke="' + BAD + '" stroke-width="3.2" marker-end="url(#ah-f)"/>' +
        '<path d="M120 150 v-0" stroke="' + OK + '" stroke-width="2"/>' +
        '<defs><marker id="ah-f" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="' + BAD + '"/></marker></defs>' +
        svgText(150, 48, "Footwall (FW)", { weight: 700 }) + svgText(420, 48, "Hanging wall (HW)", { weight: 700, fill: T1 }) +
        svgText(470, 168, "HW moves ↓", { anchor: "start", size: 10.5, fill: BAD, weight: 700 }) +
        svgText(280, 246, "fault plane dips to the right", { size: 10, fill: MUTE }) +
        '<path d="M80 40 h40 M470 40 h0" stroke="none"/>'; }
    },
    reverse: {
      label: "Reverse fault",
      title: "Reverse fault — hanging wall up (compression)",
      stress: "Compression", rule: "The hanging wall moves UP the dip relative to the footwall; the crust shortens.",
      note: "A low-angle reverse fault is a thrust fault. Reverse and thrust faults build fold-and-thrust mountain belts.",
      svg: function () { return '<rect width="560" height="260" fill="' + PAPER + '"/>' +
        '<g>' + blockLayers(40, 92, 220, 0) + '</g>' + '<g>' + blockLayers(300, 92, 220, -30) + '</g>' +
        '<line x1="300" y1="20" x2="240" y2="250" stroke="' + INK + '" stroke-width="3.2"/>' +
        '<path d="M430 110 v-34" stroke="' + T1 + '" stroke-width="3.2" marker-end="url(#ah-f2)"/>' +
        '<defs><marker id="ah-f2" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="' + T1 + '"/></marker></defs>' +
        svgText(150, 70, "Footwall (FW)", { weight: 700 }) + svgText(420, 46, "Hanging wall (HW)", { weight: 700, fill: T1 }) +
        svgText(470, 92, "HW moves ↑", { anchor: "start", size: 10.5, fill: T1, weight: 700 }) +
        svgText(280, 246, "fault plane dips to the right", { size: 10, fill: MUTE }); }
    },
    strikeslip: {
      label: "Strike-slip",
      title: "Strike-slip fault — right-lateral (dextral)",
      stress: "Horizontal shear", rule: "Slip is parallel to the strike of the fault plane; blocks slide past each other horizontally.",
      note: "Right-lateral = dextral; left-lateral = sinistral. Example: San Andreas Fault. Transform margins are conservative: no volcanoes.",
      svg: function () { return '<rect width="560" height="260" fill="' + PAPER + '"/>' +
        '<rect x="30" y="30" width="500" height="90" rx="4" fill="#d9c7a4"/><rect x="30" y="140" width="500" height="90" rx="4" fill="#cdb88f"/>' +
        '<line x1="30" y1="130" x2="530" y2="130" stroke="' + INK + '" stroke-width="4"/>' +
        '<path d="M236 30 Q246 74 256 130 Q246 184 230 230" fill="none" stroke="' + OCEAN_D + '" stroke-width="8" stroke-linecap="round"/>' +
        '<path d="M120 64 H240" stroke="' + INK + '" stroke-width="3.4" marker-end="url(#ah-ss)"/><path d="M440 196 H320" stroke="' + INK + '" stroke-width="3.4" marker-end="url(#ah-ss)"/>' +
        '<defs><marker id="ah-ss" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="' + INK + '"/></marker></defs>' +
        svgText(410, 58, "block moves right →", { weight: 700 }) + svgText(140, 214, "← block moves left", { weight: 700 }) +
        svgText(430, 118, "fault trace (map view)", { size: 10.5, fill: MUTE }) + svgText(320, 100, "offset river", { size: 10, fill: "#2f5b66" }); }
    },
    horstgraben: {
      label: "Horst & graben",
      title: "Horst and graben — extension in a block of crust",
      stress: "Extension", rule: "Normal faults drop blocks between them: the down-dropped block is a graben; the uplifted block is a horst.",
      note: "Classic localities: Thingvellir (Iceland), the Basin and Range (western USA), East African Rift.",
      svg: function () { return '<rect width="560" height="260" fill="' + PAPER + '"/>' +
        '<g>' + blockLayers(30, 80, 150, 0) + '</g>' +
        '<g>' + blockLayers(205, 80, 150, 34) + '</g>' +
        '<g>' + blockLayers(380, 80, 150, 0) + '</g>' +
        '<line x1="200" y1="40" x2="180" y2="246" stroke="' + INK + '" stroke-width="3"/><line x1="360" y1="40" x2="380" y2="246" stroke="' + INK + '" stroke-width="3"/>' +
        svgText(105, 66, "Horst (up)", { weight: 700, fill: T2 }) + svgText(280, 66, "Graben (down)", { weight: 700, fill: T1 }) + svgText(455, 66, "Horst (up)", { weight: 700, fill: T2 }) +
        svgText(280, 244, "two normal faults bound the down-dropped block", { size: 10, fill: MUTE }); }
    }
  };
  W["structure-lab"] = function (root) {
    var keys = Object.keys(STRUCT);
    mountTabs(root, keys.map(function (k) { return { k: k, label: STRUCT[k].label }; }), "anticline", function (k) {
      var d = STRUCT[k];
      return '<div class="w-split"><div class="w-svg-box"><svg class="w-svg" viewBox="0 0 560 260" role="img" aria-label="' + esc(d.title) + '">' + d.svg() + "</svg></div>" +
        '<div class="w-info"><h4>' + esc(d.title) + "</h4>" +
        '<dl class="w-kv"><dt>Stress</dt><dd>' + esc(d.stress) + "</dd><dt>Key rule</dt><dd>" + esc(d.rule) + "</dd></dl>" +
        '<p style="margin-top:12px">' + esc(d.note) + "</p></div></div>";
    });
  };

  /* ======================================================================
     4. VOLCANO LAB
     ====================================================================== */
  var VOLC = {
    shield: {
      label: "Shield volcano",
      title: "Shield volcano — low-silica basalt",
      silica: "Low silica (basalt)", viscosity: "Low viscosity — fluid lava", eruption: "Lava flows; frequent, less explosive",
      hazard: "Lava flows bury land and villages (Kalapana, 1990)", examples: "Mauna Loa, Kilauea (Hawaii); Icelandic ridges",
      note: "Low silica equals lower viscosity: gas escapes easily, so eruptions are regular and you can often walk away.",
      svg: function () {
        return '<rect width="360" height="230" fill="' + PAPER + '"/>' +
          '<path d="M20 190 Q180 60 340 190 Z" fill="#7d7060"/>' +
          '<path d="M60 176 Q180 100 300 176" fill="none" stroke="' + T1 + '" stroke-width="5" stroke-linecap="round" opacity=".9"/>' +
          '<path d="M92 160 Q180 118 268 160" fill="none" stroke="' + MAGMA + '" stroke-width="4" stroke-linecap="round" opacity=".8"/>' +
          '<path d="M150 96 Q172 70 190 96 Z" fill="#5f554a"/><ellipse cx="170" cy="96" rx="14" ry="5" fill="' + MAGMA + '"/>' +
          svgText(180, 40, "gentle slopes, huge base", { weight: 700 }) + svgText(180, 216, "broad dome built by thousands of lava flows", { size: 10, fill: MUTE }) +
          svgText(276, 140, "fluid lava flow", { size: 10, fill: T1, anchor: "start" });
      }
    },
    strato: {
      label: "Stratovolcano",
      title: "Stratovolcano (composite cone) — high-silica, explosive",
      silica: "Higher silica (andesite–rhyolite)", viscosity: "High viscosity — sticky lava, trapped gas", eruption: "Explosive: pyroclastic flows and falls",
      hazard: "Pyroclastic flows (Montserrat 1997), lateral blast (St Helens 1980), ash fall", examples: "Mt St Helens 1980; Pinatubo 1991; Andes; Cascades",
      note: "High silica equals higher viscosity; gas cannot escape, pressure builds, and the eruption is explosive. Typical of subduction zones.",
      svg: function () {
        return '<rect width="360" height="230" fill="' + PAPER + '"/>' +
          '<path d="M30 192 L150 70 L180 62 L210 70 L330 192 Z" fill="#6c7884"/>' +
          '<path d="M150 70 L180 62 L210 70" fill="none" stroke="' + T1 + '" stroke-width="4"/>' +
          '<path d="M180 60 q-8 -22 4 -36 q10 -14 2 -26" stroke="#9aa3ab" stroke-width="4" fill="none" stroke-linecap="round"><animate attributeName="opacity" values=".35;1;.35" dur="2.2s" repeatCount="indefinite"/></path>' +
          '<circle cx="186" cy="20" r="6" fill="' + MAGMA + '"/>' +
          '<path d="M60 192 Q120 160 150 120" fill="none" stroke="#d9b25f" stroke-width="5" opacity=".85"/>' +
          '<path d="M300 192 Q240 160 210 120" fill="none" stroke="#d9b25f" stroke-width="5" opacity=".85"/>' +
          svgText(180, 42, "steep cone; pyroclastic layers", { weight: 700 }) + svgText(180, 216, "explosive eruption column", { size: 10, fill: MUTE }) +
          svgText(282, 130, "pyroclastic flow", { size: 10, fill: GOLD, anchor: "start" });
      }
    },
    flood: {
      label: "Flood basalt",
      title: "Flood basalt province — low-silica, vast volume",
      silica: "Low silica (basalt)", viscosity: "Very low viscosity — runs far", eruption: "Gentle individually, but enormous volumes",
      hazard: "Regional to global effects; linked to mass extinctions (CO₂, SO₂)", examples: "Deccan Traps, India — 64–67 Ma, up to 2.5 km thick",
      note: "The lecture’s contrast: high-silica volcanoes act locally (pyroclastic flows); low-silica flood basalts have regional and even global effects.",
      svg: function () {
        return '<rect width="360" height="230" fill="' + PAPER + '"/>' +
          '<rect x="20" y="164" width="320" height="20" fill="#8a7a66"/><rect x="20" y="144" width="270" height="20" fill="#9b8a73"/><rect x="20" y="124" width="220" height="20" fill="#7d7060"/><rect x="20" y="104" width="170" height="20" fill="#9b8a73"/>' +
          '<path d="M150 104 Q200 118 214 132" fill="none" stroke="' + MAGMA + '" stroke-width="5" stroke-linecap="round"/>' +
          svgText(180, 48, "stacked lava flows (plateau)", { weight: 700 }) +
          svgText(180, 212, "Deccan Traps: 64–67 Ma, up to 2.5 km thick", { size: 10, fill: MUTE }) +
          svgText(60, 90, "flow", { size: 10, fill: MUTE });
      }
    },
    super: {
      label: "Supervolcano",
      title: "Supervolcano — very high magnitude, very low frequency",
      silica: "High silica (rhyolite)", viscosity: "Very high viscosity", eruption: "Voluminous explosive eruptions; caldera collapse",
      hazard: "Ash over a continent; global volcanic winter; impossible to mitigate", examples: "Yellowstone (~600 ka, ~1,000 km³); Toba (73 ka, >1,000 km³)",
      note: "Very high magnitude, low frequency. The lecture: it is impossible to mitigate — activity can only be monitored.",
      svg: function () {
        return '<rect width="360" height="230" fill="' + PAPER + '"/>' +
          '<path d="M20 190 Q90 150 130 168 L230 168 Q270 150 340 190 Z" fill="#7d7060"/>' +
          '<path d="M130 168 Q180 192 230 168 Z" fill="' + T1 + '" opacity=".75"/>' +
          '<path d="M180 168 q-14 -50 -4 -88 q12 -34 30 -56" stroke="#9aa3ab" stroke-width="9" fill="none" stroke-linecap="round" opacity=".7"/>' +
          '<circle cx="196" cy="26" r="16" fill="#b9b3a8" opacity=".6"/><circle cx="218" cy="18" r="11" fill="#b9b3a8" opacity=".5"/>' +
          svgText(180, 212, "caldera + continent-scale ash", { size: 10, fill: MUTE }) + svgText(180, 44, "eruption column", { weight: 700, anchor: "start" });
      }
    }
  };
  W["volcano-lab"] = function (root) {
    var keys = Object.keys(VOLC);
    mountTabs(root, keys.map(function (k) { return { k: k, label: VOLC[k].label }; }), "shield", function (k) {
      var d = VOLC[k];
      return '<div class="w-split w-split-3">' +
        '<div class="w-svg-box"><svg class="w-svg" viewBox="0 0 360 230" role="img" aria-label="' + esc(d.title) + '">' + d.svg() + "</svg></div>" +
        '<div class="w-info"><h4>' + esc(d.title) + "</h4><dl class=\"w-kv\"><dt>Silica</dt><dd>" + esc(d.silica) + "</dd><dt>Viscosity</dt><dd>" + esc(d.viscosity) + "</dd><dt>Eruption</dt><dd>" + esc(d.eruption) + "</dd></dl></div>" +
        '<div class="w-info"><dl class="w-kv"><dt>Hazard</dt><dd>' + esc(d.hazard) + "</dd><dt>Examples</dt><dd>" + esc(d.examples) + "</dd></dl><p style=\"margin-top:10px\">" + esc(d.note) + "</p></div></div>";
    });
  };

  /* ======================================================================
     5. ROCK CYCLE
     ====================================================================== */
  W["rock-cycle"] = function (root) {
    var cx = 280, cy = 236, R = 116, NR = 36;
    var nodes = [
      { id: "sediment", label: "Sediment", zh: "沉积物", angle: -90, color: "#e0c58c",
        title: "Sediment", text: "Loose clasts (rock fragments, quartz, unweathered feldspar, clays) produced by weathering and transported by water, wind, ice or gravity." },
      { id: "sed", label: "Sedimentary rock", zh: "沉积岩", angle: -18, color: "#c98d5f",
        title: "Sedimentary rock", text: "Formed when sediment is buried in a subsiding basin, compacted and cemented (SiO₂, calcite, Fe oxides) — lithification. E.g., sandstone, shale, limestone." },
      { id: "meta", label: "Metamorphic rock", zh: "变质岩", angle: 54, color: "#8fae9a",
        title: "Metamorphic rock", text: "Formed from any rock by heat and pressure in the solid state (no melting). E.g., slate, schist, gneiss, marble, quartzite." },
      { id: "magma", label: "Magma", zh: "岩浆", angle: 126, color: "#e0603a",
        title: "Magma (molten rock)", text: "Rock melts at depth (decompression, heating or flux melting). Magma rises because it is less dense than the surrounding rock." },
      { id: "ign", label: "Igneous rock", zh: "火成岩", angle: 198, color: "#6c7884",
        title: "Igneous rock", text: "Magma cools and crystallises underground (intrusive, coarse: granite, gabbro) or lava cools at the surface (extrusive, fine: basalt, rhyolite)." }
    ];
    var procs = [
      { id: "cool", from: "magma", to: "ign", label: "Cooling & crystallisation", short: "Cooling & crystallisation", color: T1, text: "Magma or lava cools and solidifies into an interlocking mosaic of crystals. Slow cooling = large crystals; fast cooling = small crystals or glass." },
      { id: "weather", from: "ign", to: "sediment", label: "Weathering, transport & deposition", short: "Weathering & deposition", color: T2, text: "Rocks at the surface break down in place (weathering), the clasts are moved by water, wind, ice or gravity, and dropped (deposition)." },
      { id: "lithify", from: "sediment", to: "sed", label: "Compaction & cementation (lithification)", short: "Compaction & cementation", color: T2, text: "Burial squeezes out pore space (compaction) and fluids precipitate cement (SiO₂, calcite, Fe oxides) that glues the clasts (cementation)." },
      { id: "metamorph", from: "sed", to: "meta", label: "Heat & pressure (metamorphism)", short: "Heat & pressure", color: T3, text: "At depth, temperature and pressure above ~200 °C rebuild minerals and textures in the solid state. Increased metamorphism moves slate → schist → gneiss." },
      { id: "melt", from: "meta", to: "magma", label: "Melting", short: "Melting", color: T1, text: "At still higher temperature the rock melts, returning to magma and closing the cycle." },
      { id: "ign-meta", from: "ign", to: "meta", inner: true, label: "Igneous → metamorphic (heat & pressure)", short: "Igneous → metamorphic", color: T3, text: "Igneous rocks can be metamorphosed directly: granite → gneiss, basalt → greenschist or amphibolite." },
      { id: "meta-sed", from: "meta", to: "sediment", inner: true, label: "Metamorphic → sediment (weathering)", short: "Metamorphic → sediment", color: T2, text: "Metamorphic rocks exposed at the surface are weathered, transported and deposited like any other rock." },
      { id: "sed-magma", from: "sed", to: "magma", inner: true, label: "Sedimentary → magma (melting)", short: "Sedimentary → magma", color: T1, text: "Sedimentary rocks buried deep enough melt, returning to magma." }
    ];
    var byId = {}; nodes.forEach(function (n) { byId[n.id] = n; });
    function pos(angle, r) { var a = angle * Math.PI / 180; return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }; }
    var outerSvg = procs.filter(function (p) { return !p.inner; }).map(function (p) {
      var a1 = byId[p.from].angle, a2 = byId[p.to].angle;
      if (a2 < a1) a2 += 360;
      var s1 = pos(a1 + 22, R), e1 = pos(a2 - 22, R), mid = (a1 + a2) / 2;
      var path = "M" + s1.x.toFixed(1) + " " + s1.y.toFixed(1) + " A" + R + " " + R + " 0 0 1 " + e1.x.toFixed(1) + " " + e1.y.toFixed(1);
      var lp = pos(mid, R + 46), c = Math.cos(mid * Math.PI / 180);
      var anchor = c > 0.25 ? "start" : c < -0.25 ? "end" : "middle";
      var lx = lp.x + (anchor === "start" ? 2 : anchor === "end" ? -2 : 0);
      return '<g class="rc-arrow" data-p="' + p.id + '"><path d="' + path + '" fill="none" stroke="' + p.color + '" stroke-width="2.6" marker-end="url(#rc-' + p.id + ')" opacity=".9"/><marker id="rc-' + p.id + '" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="' + p.color + '"/></marker></g>' +
        '<text x="' + lx.toFixed(1) + '" y="' + (lp.y + 3).toFixed(1) + '" text-anchor="' + anchor + '" class="rc-alab" style="fill:#3d3a35">' + p.short + "</text>";
    }).join("");
    var nodesSvg = nodes.map(function (n) {
      var p = pos(n.angle, R), parts = n.label.split(" ");
      return '<g class="rc-node" data-n="' + n.id + '" transform="translate(' + p.x.toFixed(1) + "," + p.y.toFixed(1) + ')"><circle class="rc-bg" r="' + NR + '" fill="' + n.color + '"/><text class="rc-txt" y="' + (parts[1] ? -3 : 3) + '" text-anchor="middle" style="fill:#1b1c1e">' + parts[0] + "</text>" + (parts[1] ? '<text class="rc-txt" y="9" text-anchor="middle" style="fill:#1b1c1e">' + parts[1] + "</text>" : "") + '<text class="rc-txt2" y="22" text-anchor="middle" style="fill:#4d4a44">' + n.zh + "</text></g>";
    }).join("");
    var cur = "weather";
    root.innerHTML = '<div class="rc-wrap"><div class="w-svg-box"><svg class="w-svg" viewBox="0 0 560 450" role="img" aria-label="The rock cycle">' + outerSvg + nodesSvg + "</svg></div>" +
      '<div class="w-info" id="rcInfo"></div></div><div class="w-btn-grid" id="rcBtns"></div>';
    var info = root.querySelector("#rcInfo"), btns = root.querySelector("#rcBtns");
    function paint() {
      btns.innerHTML = procs.map(function (p) { return '<button type="button" class="w-btn' + (p.id === cur ? " active" : "") + '" data-p="' + p.id + '">' + esc(p.label) + "</button>"; }).join("");
      var isNode = cur.indexOf("node:") === 0;
      if (isNode) {
        var n = byId[cur.slice(5)];
        info.innerHTML = "<h4>" + esc(n.title) + " <small data-zh style='font-weight:500;color:var(--ink-3);font-size:13px'>" + esc(n.zh) + "</small></h4><p>" + esc(n.text) + "</p>";
      } else {
        var p = procs.filter(function (x) { return x.id === cur; })[0];
        var a = byId[p.from], b = byId[p.to];
        info.innerHTML = '<h4>' + esc(p.label) + '</h4><p>' + esc(p.text) + '</p><div class="w-kv" style="display:flex;gap:8px;align-items:center;font-size:12.5px"><span class="w-tag" style="background:' + a.color + '33;color:var(--ink)">' + esc(a.label) + '</span><span>→</span><span class="w-tag" style="background:' + b.color + '33;color:var(--ink)">' + esc(b.label) + "</span></div>";
      }
      Array.prototype.forEach.call(root.querySelectorAll(".rc-arrow"), function (g) { g.classList.toggle("active", g.dataset.p === cur); });
      Array.prototype.forEach.call(root.querySelectorAll(".rc-node"), function (g) { g.classList.toggle("active", cur === "node:" + g.dataset.n); });
    }
    root.addEventListener("click", function (e) {
      var n = e.target.closest(".rc-node"); if (n) { cur = "node:" + n.dataset.n; paint(); return; }
      var p = e.target.closest("[data-p]"); if (p) { cur = p.dataset.p; paint(); }
    });
    paint();
  };

  /* ======================================================================
     6. BOWEN LAB
     ====================================================================== */
  var BOWEN = {
    olivine: { name: "Olivine", zh: "橄榄石", order: 1, branch: "Discontinuous series", temp: "Highest temperature — first to crystallise", rocks: "Ultramafic: peridotite / komatiite", cls: "hot", fact: "Island silicate (no shared oxygens). (Mg,Fe)₂SiO₄." },
    pyroxene: { name: "Pyroxene", zh: "辉石", order: 2, branch: "Discontinuous series", temp: "High temperature", rocks: "Mafic: gabbro / basalt", cls: "hot", fact: "Single-chain silicate; Mg, Fe, Ca (e.g., diopside CaMg(Si₂O₆))." },
    amphibole: { name: "Amphibole (hornblende)", zh: "角闪石", order: 3, branch: "Discontinuous series", temp: "Intermediate temperature", rocks: "Intermediate: diorite / andesite", cls: "mid", fact: "Double-chain silicate; adds Na, K and OH (e.g., tremolite)." },
    biotite: { name: "Biotite mica", zh: "黑云母", order: 4, branch: "Discontinuous series", temp: "Intermediate–low temperature", rocks: "Intermediate–felsic: diorite → granite", cls: "cool", fact: "Sheet silicate with perfect cleavage; K, Mg, Fe, Al." },
    plag_ca: { name: "Ca-rich plagioclase", zh: "富钙斜长石", order: "1 (continuous)", branch: "Continuous series", temp: "High temperature", rocks: "Mafic → intermediate", cls: "hot", fact: "Plagioclase changes gradually in composition from calcium-rich to sodium-rich." },
    plag_na: { name: "Na-rich plagioclase", zh: "富钠斜长石", order: "2 (continuous)", branch: "Continuous series", temp: "Intermediate–low temperature", rocks: "Intermediate → felsic", cls: "cool", fact: "Same structure as Ca-plagioclase, sodium substituting for calcium." },
    kfeldspar: { name: "Potassium feldspar", zh: "钾长石", order: 7, branch: "After the two series", temp: "Low temperature", rocks: "Felsic: granite / rhyolite", cls: "cool", fact: "Framework silicate; K, Al. Often pink in granite." },
    muscovite: { name: "Muscovite mica", zh: "白云母", order: 8, branch: "After the two series", temp: "Low temperature", rocks: "Felsic: granite / rhyolite", cls: "cool", fact: "Sheet silicate with perfect cleavage; K, Al; pearly lustre." },
    quartz: { name: "Quartz", zh: "石英", order: 9, branch: "After the two series", temp: "Lowest temperature — last to crystallise", rocks: "Felsic: granite / rhyolite", cls: "cold", fact: "Pure SiO₂ framework silicate; no cleavage, conchoidal fracture, hardness 7." }
  };
  W["bowen-lab"] = function (root) {
    var cur = "olivine";
    function box(id) { var d = BOWEN[id]; return '<button type="button" class="bw-box ' + d.cls + (cur === id ? " active" : "") + '" data-b="' + id + '"><span>' + esc(d.name) + '</span><small>' + esc(d.zh) + "</small></button>"; }
    root.innerHTML = '<div class="bw-wrap"><div class="bw-ladder"><div class="bw-axis"><span>HIGH temperature (first to crystallise)</span><span>1,200 °C</span></div>' +
      '<div class="bw-cols"><div><div class="bw-col-title">Discontinuous series</div>' + box("olivine") + '<div class="bw-arrow">↓</div>' + box("pyroxene") + '<div class="bw-arrow">↓</div>' + box("amphibole") + '<div class="bw-arrow">↓</div>' + box("biotite") + "</div>" +
      '<div><div class="bw-col-title">Continuous series</div>' + box("plag_ca") + '<div style="height:52px"></div>' + box("plag_na") + '<div style="height:96px"></div></div></div>' +
      '<div class="bw-arrow" style="margin:8px 0">both series converge ↓ low temperature</div>' + box("kfeldspar") + '<div class="bw-arrow">↓</div>' + box("muscovite") + '<div class="bw-arrow">↓</div>' + box("quartz") +
      '<div class="bw-axis" style="margin-top:4px"><span>LOW temperature (last to crystallise)</span><span>~700 °C</span></div></div>' +
      '<div class="w-info" id="bwInfo"></div></div>';
    var info = root.querySelector("#bwInfo");
    function paint() {
      var d = BOWEN[cur];
      info.innerHTML = '<h4>' + esc(d.name) + ' <small data-zh style="font-weight:500;color:var(--ink-3);font-size:13px">' + esc(d.zh) + '</small></h4><dl class="w-kv"><dt>Order</dt><dd>' + esc(String(d.order)) + '</dd><dt>Branch</dt><dd>' + esc(d.branch) + '</dd><dt>Temperature</dt><dd>' + esc(d.temp) + '</dd><dt>Rock types</dt><dd>' + esc(d.rocks) + '</dd></dl><p style="margin-top:10px">' + esc(d.fact) + '</p><p class="w-note">The series assumes an ideal magma whose crystals stay in the melt and keep reacting. If crystals are removed (crystal fractionation), the magma’s composition changes.</p>';
      Array.prototype.forEach.call(root.querySelectorAll(".bw-box"), function (b) { b.classList.toggle("active", b.dataset.b === cur); });
    }
    root.addEventListener("click", function (e) { var b = e.target.closest(".bw-box"); if (b) { cur = b.dataset.b; paint(); } });
    paint();
  };

  /* ======================================================================
     7. MINERAL LAB
     ====================================================================== */
  var SILICATES = {
    island: { label: "Island", name: "Olivine", zh: "橄榄石", cations: "Mg²⁺, Fe²⁺", formula: "(Mg,Fe)₂SiO₄", habit: "Granular; poor cleavage; transparent green", share: "No oxygens shared — each tetrahedron stands alone",
      svg: function () { return '<rect width="300" height="200" fill="' + PAPER + '"/><polygon points="150,52 118,112 182,112" fill="' + T2 + '" opacity=".85"/><circle cx="150" cy="96" r="12" fill="#f7f2e7"/><circle cx="104" cy="80" r="11" fill="' + T1 + '"/><circle cx="196" cy="80" r="11" fill="' + T1 + '"/><circle cx="150" cy="142" r="11" fill="' + T1 + '"/>' + svgText(150, 36, "SiO₄⁴⁻ tetrahedron (isolated)", { size: 10.5, fill: MUTE }) + svgText(104, 64, "Mg²⁺/Fe²⁺", { size: 9, fill: T1, anchor: "middle" }) + svgText(150, 175, "cations balance the 4− charge", { size: 10, fill: MUTE }); } },
    chain1: { label: "Single chain", name: "Pyroxene", zh: "辉石", cations: "Mg, Fe, Ca", formula: "CaMg(Si₂O₆)", habit: "Elongated prismatic habit; two cleavages", share: "Tetrahedra share oxygens along one chain",
      svg: function () { var t = ""; for (var i = 0; i < 4; i++) { var x = 50 + i * 52; t += '<polygon points="' + x + ',74 ' + (x + 16) + ',112 ' + (x + 44) + ',112" fill="' + T2 + '"/><polygon points="' + (x + 30) + ',74 ' + (x + 46) + ',112 ' + (x + 74) + ',112" fill="' + T2 + '" opacity=".55"/>'; } return '<rect width="300" height="200" fill="' + PAPER + '"/>' + t + svgText(150, 44, "single chain — shared oxygens", { size: 10.5, fill: MUTE }) + svgText(150, 148, "→ prismatic habit", { size: 10.5, fill: MUTE }) + '<path d="M40 160 H260" stroke="' + INK + '" stroke-width="1.4" stroke-dasharray="4 4"/>'; } },
    chain2: { label: "Double chain", name: "Amphibole", zh: "角闪石", cations: "Mg, Fe, Ca, Na, K", formula: "Ca₂Mg₅[Si₈O₂₂(OH)₂]", habit: "Prismatic to needle-like; two cleavages", share: "Two chains linked into a ribbon or band",
      svg: function () { var t = ""; for (var i = 0; i < 3; i++) { var x = 62 + i * 58; t += '<polygon points="' + x + ',58 ' + (x + 14) + ',92 ' + (x + 40) + ',92" fill="' + T2 + '"/><polygon points="' + (x + 22) + ',58 ' + (x + 48) + ',92 ' + (x + 74) + ',92" fill="' + T2 + '" opacity=".65"/><polygon points="' + x + ',148 ' + (x + 14) + ',114 ' + (x + 40) + ',114" fill="' + T2 + '"/><polygon points="' + (x + 22) + ',148 ' + (x + 48) + ',114 ' + (x + 74) + ',114" fill="' + T2 + '" opacity=".65"/>'; } return '<rect width="300" height="200" fill="' + PAPER + '"/>' + t + '<line x1="60" y1="103" x2="240" y2="103" stroke="' + T1 + '" stroke-width="2" stroke-dasharray="3 4"/>' + svgText(150, 36, "double chain — ribbon", { size: 10.5, fill: MUTE }) + svgText(150, 176, "two chains linked together", { size: 10, fill: MUTE }); } },
    sheet: { label: "Sheet", name: "Mica (biotite, muscovite)", zh: "云母", cations: "Mg, Fe, K, Al (biotite); K, Al (muscovite)", formula: "K(Mg,Fe)₃AlSi₃O₁₀(F,OH)₂", habit: "Foliated, leaf-like; perfect cleavage", share: "Oxygens shared in 2 dimensions — a flat sheet",
      svg: function () { var t = ""; for (var i = 0; i < 5; i++) { for (var j = 0; j < 3; j++) { t += '<polygon points="' + (56 + i * 38) + ',' + (62 + j * 28) + " " + (75 + i * 38) + "," + (62 + j * 28 + 14) + " " + (56 + i * 38) + "," + (62 + j * 28 + 28) + '" fill="' + T2 + '" opacity="' + (0.55 + 0.08 * j) + '"/>'; } } return '<rect width="300" height="200" fill="' + PAPER + '"/>' + t + svgText(150, 38, "2-D sheet of tetrahedra", { size: 10.5, fill: MUTE }) + svgText(150, 176, "→ splits along the sheets (perfect cleavage)", { size: 10, fill: MUTE }); } },
    framework: { label: "Framework", name: "Feldspars & quartz", zh: "长石与石英", cations: "Feldspars: K, Na, Ca, Al; quartz: pure SiO₂", formula: "KAlSi₃O₈; SiO₂", habit: "Tabular blocky (feldspar); no cleavage, conchoidal (quartz)", share: "Oxygens shared in 3 dimensions — a 3-D network",
      svg: function () { var t = ""; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) { var x = 58 + i * 62 + (j % 2) * 14, y = 54 + j * 34; t += '<polygon points="' + x + ',' + (y + 14) + " " + (x + 26) + "," + y + " " + (x + 26) + "," + (y + 28) + '" fill="' + T2 + '" opacity=".8"/><polygon points="' + (x + 26) + ',' + y + " " + (x + 52) + "," + (y + 14) + " " + (x + 26) + "," + (y + 28) + '" fill="' + T2 + '" opacity=".5"/>'; } return '<rect width="300" height="200" fill="' + PAPER + '"/>' + t + svgText(150, 36, "3-D network of tetrahedra", { size: 10.5, fill: MUTE }) + svgText(150, 184, "feldspar (most abundant in crust) & quartz", { size: 10, fill: MUTE }); } }
  };
  var MOHS = [
    [1, "Talc"], [2, "Gypsum"], [3, "Calcite"], [4, "Fluorite"], [5, "Apatite"], [6, "Orthoclase"], [7, "Quartz"], [8, "Topaz"], [9, "Corundum"], [10, "Diamond"]
  ];
  var OBJECTS = [["Fingernail", 2.5], ["Copper coin", 3.5], ["Glass", 5.0], ["Steel blade", 5.5], ["Steel nail", 6.5], ["Masonry drill bit", 8.5]];
  W["mineral-lab"] = function (root) {
    var curSil = "island", curMohs = 7;
    root._after = null;
    mountTabs(root, [{ k: "sil", label: "Silicate structures" }, { k: "mohs", label: "Mohs hardness" }], "sil", function (k) {
      if (k === "sil") {
        return '<div class="w-btn-grid" id="silBtns">' + Object.keys(SILICATES).map(function (id) { return '<button type="button" class="w-btn' + (id === curSil ? " active" : "") + '" data-sil="' + id + '">' + esc(SILICATES[id].label) + "<small>" + esc(SILICATES[id].name) + "</small></button>"; }).join("") + '</div><div class="sil-grid" id="silBody"></div>';
      }
      return '<div class="mohs-list">' + MOHS.map(function (m) {
        var obj = ""; for (var i = 0; i < OBJECTS.length; i++) if (Math.abs(OBJECTS[i][1] - m[0]) < 0.8) obj = OBJECTS[i][0];
        return '<button type="button" class="mohs-row' + (m[0] === curMohs ? " active" : "") + '" data-mohs="' + m[0] + '"><span class="h">' + m[0] + '</span><span>' + m[1] + '</span><span class="bar"><i style="width:' + (m[0] * 10) + '%"></i></span><span class="obj">' + esc(obj || "—") + "</span></button>";
      }).join("") + '</div><div class="w-info" id="mohsInfo" style="margin-top:12px"></div>';
    });
    root.addEventListener("click", function (e) {
      var sb = e.target.closest("[data-sil]");
      if (sb) {
        curSil = sb.dataset.sil;
        Array.prototype.forEach.call(root.querySelectorAll("[data-sil]"), function (b) { b.classList.toggle("active", b.dataset.sil === curSil); });
        paintSil(); return;
      }
      var mb = e.target.closest("[data-mohs]");
      if (mb) {
        curMohs = +mb.dataset.mohs;
        Array.prototype.forEach.call(root.querySelectorAll("[data-mohs]"), function (b) { b.classList.toggle("active", +b.dataset.mohs === curMohs); });
        paintMohs();
      }
    });
    function paintSil() {
      var el = root.querySelector("#silBody"); if (!el) return;
      var d = SILICATES[curSil];
      el.innerHTML = '<div class="w-svg-box"><svg class="w-svg" viewBox="0 0 300 200" role="img" aria-label="' + esc(d.name) + '">' + d.svg() + '</svg></div><div class="w-info"><h4>' + esc(d.name) + ' <small data-zh style="font-weight:500;color:var(--ink-3);font-size:13px">' + esc(d.zh) + '</small></h4><dl class="w-kv"><dt>Sharing</dt><dd>' + esc(d.share) + '</dd><dt>Cations</dt><dd>' + esc(d.cations) + '</dd><dt>Formula</dt><dd>' + esc(d.formula) + '</dd><dt>Habit</dt><dd>' + esc(d.habit) + '</dd></dl></div>';
    }
    function paintMohs() {
      var el = root.querySelector("#mohsInfo"); if (!el) return;
      var m = MOHS.filter(function (x) { return x[0] === curMohs; })[0];
      var scratches = OBJECTS.filter(function (o) { return m[0] > o[1]; }).map(function (o) { return o[0] + " (" + o[1] + ")"; });
      var cannot = OBJECTS.filter(function (o) { return m[0] <= o[1]; }).map(function (o) { return o[0] + " (" + o[1] + ")"; });
      el.innerHTML = "<h4>" + m[0] + " · " + esc(m[1]) + "</h4><p><b>Scratches:</b> " + esc(scratches.join(", ") || "nothing in the kit") + "</p><p><b>Cannot scratch:</b> " + esc(cannot.join(", ") || "none — harder than every object") + "</p>";
    }
    var panel = root.querySelector(".w-panel");
    paintSil(); paintMohs();
    // re-paint when tab switches
    root.addEventListener("click", function (e) { var t = e.target.closest(".w-tab"); if (t) setTimeout(function () { paintSil(); paintMohs(); }, 0); });
    void panel;
  };

  /* ======================================================================
     8. SED LAB
     ====================================================================== */
  var SED = [
    { id: "boulder", nm: "Boulder", zh: "巨砾", d: "> 256 mm", rock: "Conglomerate / Breccia", cls: "Coarse-grained (rudaceous)", w: 100, note: "Gravel-grade clasts. Rounded clasts → conglomerate (longer transport); angular clasts → breccia (short transport)." },
    { id: "cobble", nm: "Cobble", zh: "卵石", d: "64–256 mm", rock: "Conglomerate / Breccia", cls: "Coarse-grained (rudaceous)", w: 82, note: "Still gravel grade: the same two rock names depend on rounding." },
    { id: "pebble", nm: "Pebble", zh: "砾石", d: "2–64 mm", rock: "Conglomerate / Breccia", cls: "Coarse-grained (rudaceous)", w: 62, note: "Deposited in alluvial fans, river channels and floodplains." },
    { id: "sand", nm: "Sand", zh: "砂", d: "1/16–2 mm", rock: "Sandstone", cls: "Medium-grained (arenaceous)", w: 42, note: "Sandstone types by composition: quartz arenite (>90% quartz), arkose (feldspar + quartz, red), greywacke (>15% mud matrix), sandstone (rock fragments)." },
    { id: "silt", nm: "Silt", zh: "粉砂", d: "1/256–1/16 mm", rock: "Siltstone", cls: "Fine-grained (argillaceous)", w: 22, note: "Slightly coarser than shale and lacks fissility." },
    { id: "mud", nm: "Mud / clay", zh: "泥 / 黏土", d: "< 1/256 mm", rock: "Shale / Mudstone", cls: "Fine-grained (argillaceous)", w: 10, note: "Shale is fissile (splits into thin layers) and impermeable — a cap rock for oil and gas. Mudstone is massive/blocky and acts as an aquiclude." }
  ];
  W["sed-lab"] = function (root) {
    var cur = "sand";
    root.innerHTML = '<div class="sed-rows" id="sedRows"></div><div class="w-info" id="sedInfo" style="margin-top:14px"></div>';
    function paint() {
      root.querySelector("#sedRows").innerHTML = SED.map(function (s) {
        return '<button type="button" class="sed-row' + (s.id === cur ? " active" : "") + '" data-s="' + s.id + '"><span class="nm">' + esc(s.nm) + "<small>" + esc(s.zh) + " · " + esc(s.d) + '</small></span><span class="sed-bar" style="width:' + s.w + '%"></span><span class="rk">' + esc(s.rock) + "</span></button>";
      }).join("");
      var s = SED.filter(function (x) { return x.id === cur; })[0];
      root.querySelector("#sedInfo").innerHTML = "<h4>" + esc(s.nm) + " · " + esc(s.d) + " → " + esc(s.rock) + '</h4><p>' + esc(s.cls) + '. ' + esc(s.note) + '</p><p class="w-note">Long-distance transport = well-rounded, well-sorted. Short-distance transport = angular, poorly sorted.</p>';
    }
    root.addEventListener("click", function (e) { var b = e.target.closest("[data-s]"); if (b) { cur = b.dataset.s; paint(); } });
    paint();
  };

  /* ======================================================================
     9. METAMORPHIC LAB
     ====================================================================== */
  var METAM = {
    shale: { label: "Shale", zh: "页岩", stops: [
      { n: "Slate", zh: "板岩", t: "Low grade", m: "Mica, quartz, clay minerals", sw: "linear-gradient(135deg,#5c6470,#8a94a0)", note: "Microscopic grains; slaty cleavage perpendicular to compression; splits into roofing sheets." },
      { n: "Phyllite", zh: "千枚岩", t: "Low–intermediate", m: "Tiny micas, quartz", sw: "linear-gradient(135deg,#7b8696,#b7c0c8)", note: "Clay minerals neocrystallise into tiny micas — silky phyllitic lustre." },
      { n: "Schist", zh: "片岩", t: "Intermediate", m: "Quartz, feldspar, biotite & muscovite", sw: "linear-gradient(135deg,#7d8f7c,#c6cdb4)", note: "Larger visible micas define schistosity; forms at higher T than phyllite." },
      { n: "Gneiss", zh: "片麻岩", t: "High grade", m: "Quartz, feldspar, biotite, amphibole, garnet", sw: "repeating-linear-gradient(115deg,#3d4450 0 10px,#d9d2c3 10px 22px,#8a6f5a 22px 24px,#d9d2c3 24px 36px)", note: "Light felsic and dark mafic bands; banding may be original layering, shearing or metamorphic differentiation." },
      { n: "Migmatite", zh: "混合岩", t: "Highest grade", m: "Partially melted gneiss", sw: "repeating-linear-gradient(115deg,#3d4450 0 8px,#e7b98a 8px 20px,#d9d2c3 20px 30px)", note: "Felsic bands melt first — features of both igneous and metamorphic rocks." }
    ] },
    limestone: { label: "Limestone", zh: "石灰岩", stops: [
      { n: "Marble", zh: "大理岩", t: "Low–intermediate", m: "Calcite (CaCO₃)", sw: "linear-gradient(135deg,#e9e4da,#f7f4ec)", note: "Recrystallisation begins: tiny clasts grow into larger interlocking calcite grains." },
      { n: "Marble", zh: "大理岩", t: "Intermediate", m: "Calcite", sw: "linear-gradient(135deg,#e3ddd0,#f7f4ec)", note: "Interlocking calcite crystals; original textures are being erased." },
      { n: "Marble", zh: "大理岩", t: "Intermediate–high", m: "Calcite", sw: "linear-gradient(135deg,#ddd5c6,#f2ede2)", note: "Coarsely crystalline; fossils and primary structures obliterated." },
      { n: "Marble", zh: "大理岩", t: "High", m: "Calcite", sw: "linear-gradient(135deg,#d6ccbb,#efe8da)", note: "A favourite stone for sculpture; many colours, may show colour banding." },
      { n: "Marble", zh: "大理岩", t: "Very high", m: "Calcite", sw: "linear-gradient(135deg,#cfc3b0,#ebe1cf)", note: "Still marble — limestone stays calcite; the change is entirely textural (recrystallisation)." }
    ] },
    sandstone: { label: "Sandstone", zh: "砂岩", stops: [
      { n: "Quartzite", zh: "石英岩", t: "Low–intermediate", m: "Quartz (SiO₂)", sw: "linear-gradient(135deg,#b9b2a6,#ded8cc)", note: "Sand grains begin to recrystallise and fuse." },
      { n: "Quartzite", zh: "石英岩", t: "Intermediate", m: "Quartz", sw: "linear-gradient(135deg,#aea799,#d6d0c3)", note: "Hard, glassy, resistant; breaks with a conchoidal fracture through grains." },
      { n: "Quartzite", zh: "石英岩", t: "Intermediate–high", m: "Quartz", sw: "linear-gradient(135deg,#a49d90,#cfc9bc)", note: "Almost pure quartz in composition; contact metamorphism of sandstone." },
      { n: "Quartzite", zh: "石英岩", t: "High", m: "Quartz", sw: "linear-gradient(135deg,#9a9387,#c9c2b5)", note: "Fracture cuts across the original sand grains — not around them (the sandstone test)." },
      { n: "Quartzite", zh: "石英岩", t: "Very high", m: "Quartz", sw: "linear-gradient(135deg,#918a7e,#c2bbb0)", note: "Remains quartzite — no foliation because quartz is equant, not platy." }
    ] },
    basalt: { label: "Basalt", zh: "玄武岩", stops: [
      { n: "Greenschist", zh: "绿片岩", t: "Low grade (low T, moderate P)", m: "Chlorite, epidote, actinolite, albite", sw: "linear-gradient(135deg,#4f7a5e,#8fb394)", note: "Mafic minerals hydrate to green chlorite and epidote." },
      { n: "Greenschist", zh: "绿片岩", t: "Low–intermediate", m: "Chlorite, actinolite, epidote", sw: "linear-gradient(135deg,#46705a,#82a98b)", note: "Typical of regional metamorphism of basaltic protoliths." },
      { n: "Amphibolite", zh: "角闪岩", t: "Intermediate", m: "Hornblende (amphibole) + plagioclase", sw: "linear-gradient(135deg,#2f3a3f,#5e6d70)", note: "Non-foliated (or weakly foliated) dark rock, rich in amphibole and plagioclase." },
      { n: "Granulite", zh: "麻粒岩", t: "High grade (high P, high T)", m: "Pyroxene, garnet, plagioclase", sw: "linear-gradient(135deg,#5a4a44,#8d7666)", note: "Granulite facies — deep, hot metamorphism; high-pressure/high-temperature zone." },
      { n: "Partial melting", zh: "部分熔融", t: "Very high grade", m: "Melt + residue", sw: "linear-gradient(135deg,#7a3a2a,#d07a4c)", note: "Beyond the solidus, partial melting of the crust begins (migmatite zone)." }
    ] }
  };
  W["metamorphic-lab"] = function (root) {
    var curP = "shale", curG = 0;
    root.innerHTML = '<div class="w-btn-grid" id="mmProts"></div><div class="mm-grid"><div><div style="display:flex;justify-content:space-between;font-size:12px;color:var(--ink-3);font-weight:650"><span>Low grade</span><span>High grade</span></div><input class="w-range" id="mmRange" type="range" min="0" max="4" step="1" value="0" aria-label="Metamorphic grade"/><div class="mm-stops"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span></div><p class="w-note">Metamorphism is solid-state: the protolith never melts. Any rock can be metamorphosed.</p></div><div class="mm-result" id="mmRes"></div></div>';
    root.querySelector("#mmProts").innerHTML = Object.keys(METAM).map(function (k) { return '<button type="button" class="w-btn' + (k === curP ? " active" : "") + '" data-p="' + k + '">' + esc(METAM[k].label) + "<small>" + esc(METAM[k].zh) + "</small></button>"; }).join("");
    var range = root.querySelector("#mmRange");
    function paint() {
      var p = METAM[curP], s = p.stops[curG];
      var names = p.stops.map(function (x, i) { return (i === curG ? "● " : "") + x.n; }).join(" → ");
      root.querySelector("#mmRes").innerHTML = '<div style="font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-3)">' + esc(p.label) + " (" + esc(p.zh) + ") · " + esc(s.t) + '</div><div class="mm-stone">' + esc(s.n) + "<small>" + esc(s.zh) + '</small></div><div class="mm-swatch" style="background:' + s.sw + '"></div><dl class="w-kv"><dt>Main minerals</dt><dd>' + esc(s.m) + '</dd><dt>Sequence</dt><dd style="font-size:12px;color:var(--ink-3)">' + esc(names) + "</dd></dl><p style=\"margin-top:10px\">" + esc(s.note) + "</p>";
      Array.prototype.forEach.call(root.querySelectorAll("[data-p]"), function (b) { b.classList.toggle("active", b.dataset.p === curP); });
    }
    root.addEventListener("input", function (e) { if (e.target === range) { curG = +range.value; paint(); } });
    root.addEventListener("click", function (e) { var b = e.target.closest("[data-p]"); if (b) { curP = b.dataset.p; paint(); } });
    paint();
  };

  /* ======================================================================
     10. FACIES LAB
     ====================================================================== */
  var FACIES = {
    zeolite: { name: "Zeolite / Prehnite–pumpellyite", short: "Zeolite", zh: "沸石相 / 葡萄石—绿纤石相", cond: "Very low grade — low T, low P", setting: "Shallow burial", rock: "Zeolite-bearing rocks", x: [200, 300], d: [0, 10], fill: "#e3d6b8",
      note: "The lowest-grade metamorphic field, just beyond diagenesis." },
    hornfels: { name: "Hornfels", short: "Hornfels", zh: "角岩相", cond: "High T, low P", setting: "Contact metamorphism around plutons", rock: "Hornfels (from mudstone, sandstone…)", x: [300, 800], d: [0, 10], fill: "#f3c9b5",
      note: "Heat from an intrusion baked the country rock: a zoned aureole with high grade near the pluton. Typical of volcanic arcs and shallow plutons." },
    greenschist: { name: "Greenschist", short: "Greenschist", zh: "绿片岩相", cond: "Low–moderate T, moderate P", setting: "Regional / continental arc; plate interior", rock: "Greenschist", x: [300, 500], d: [10, 24], fill: "#cfe3cf",
      note: "Chlorite, epidote and actinolite give the rock its green colour. Common in regional metamorphism of basalt." },
    blueschist: { name: "Blueschist", short: "Blueschist", zh: "蓝片岩相", cond: "High P, low T", setting: "Subduction zone / accretionary prism", rock: "Blueschist", x: [200, 300], d: [10, 40], fill: "#c7d2ee",
      note: "Pressure rises faster than temperature along a subducting slab — the high-P, low-T corner of the diagram." },
    amphibolite: { name: "Amphibolite", short: "Amphibolite", zh: "角闪岩相", cond: "Moderate–high T, medium P", setting: "Collisional mountain belt; continental arc", rock: "Amphibolite", x: [500, 700], d: [10, 30], fill: "#dcd3bd",
      note: "Hornblende + plagioclase; typical of regional metamorphism in mountain belts." },
    eclogite: { name: "Eclogite", short: "Eclogite", zh: "榴辉岩相", cond: "Very high P, moderate T", setting: "Deep subduction", rock: "Eclogite", x: [300, 500], d: [24, 40], fill: "#e2c4cf",
      note: "Basalt has been transformed to the dense eclogite at depth — hydrated forearc mantle and deep subduction." },
    granulite: { name: "Granulite", short: "Granulite", zh: "麻粒岩相", cond: "High P, high T", setting: "Deep continental crust / arc", rock: "Granulite", x: [700, 800], d: [10, 40], fill: "#f0deb0",
      note: "The high-P, high-T zone of the lower crust; partial melting of crust may begin nearby." },
    melt: { name: "Partial melting", short: "Melting", zh: "部分熔融区", cond: "Very high T", setting: "Deep crust / migmatite zone", rock: "Migmatite (partially melted gneiss)", x: [800, 900], d: [0, 40], fill: "#f2b39b",
      note: "Beyond the solidus: felsic minerals melt first. Not metamorphism anymore — the gateway to igneous rocks." }
  };
  W["facies-lab"] = function (root) {
    var cur = "blueschist";
    var x0 = 66, y0 = 30, Wd = 412, Ht = 244;
    function X(T) { return x0 + (T - 200) / 700 * Wd; }
    function Y(d) { return y0 + d / 40 * Ht; }
    function zoneSvg(id, d) {
      var x = X(d.x[0]), w = X(d.x[1]) - X(d.x[0]), y = Y(d.d[0]), h = Y(d.d[1]) - Y(d.d[0]);
      var small = w < 70;
      var label = d.short || d.name.split(" ")[0].split("–")[0];
      return '<g class="fc-zone' + (id === cur ? " active" : "") + '" data-f="' + id + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + d.fill + '" stroke="#f7f2e7" stroke-width="2" rx="3"/>' +
        (small ? '' : '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 3) + '" text-anchor="middle" class="fc-lab" style="fill:#1b1c1e;font-size:' + (small ? 9.5 : 10.5) + 'px">' + esc(label) + "</text>") +
        "</g>" + (small ? '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 3) + '" text-anchor="middle" class="fc-lab" style="fill:#1b1c1e;font-size:9px">' + esc(label) + "</text>" : "");
    }
    var svg = '<rect width="520" height="300" rx="12" fill="' + PAPER + '"/>' + Object.keys(FACIES).map(function (k) { return zoneSvg(k, FACIES[k]); }).join("") +
      [200, 400, 600, 800].map(function (T) { return svgText(X(T), y0 + Ht + 16, T + "°C", { size: 9.5, fill: MUTE }); }).join("") +
      [0, 10, 20, 30, 40].map(function (d) { return svgText(x0 - 8, Y(d) + 3, d, { anchor: "end", size: 9.5, fill: MUTE }) + '<line x1="' + x0 + '" x2="' + (x0 + Wd) + '" y1="' + Y(d) + '" y2="' + Y(d) + '" stroke="#cfc5b2" stroke-width=".6"/>'; }).join("") +
      svgText(x0, 18, "Temperature →", { anchor: "start", size: 9.5, fill: MUTE }) + svgText(x0 + Wd, 18, "Pressure increases downward · schematic P–T fields", { anchor: "end", size: 9, fill: MUTE }) +
      '<text x="14" y="' + (y0 + Ht / 2) + '" transform="rotate(-90 14 ' + (y0 + Ht / 2) + ')" text-anchor="middle" font-family="-apple-system,PingFang SC,sans-serif" font-size="9.5" fill="' + MUTE + '">Depth (km) ↓</text>';
    root.innerHTML = '<div class="fc-wrap"><div class="w-svg-box"><svg class="w-svg" viewBox="0 0 520 300" role="img" aria-label="Metamorphic facies pressure temperature diagram">' + svg + '</svg></div><div class="w-info" id="fcInfo"></div></div>';
    function paint() {
      var d = FACIES[cur];
      root.querySelector("#fcInfo").innerHTML = "<h4>" + esc(d.name) + ' <small data-zh style="font-weight:500;color:var(--ink-3);font-size:12.5px">' + esc(d.zh) + '</small></h4><dl class="w-kv"><dt>Conditions</dt><dd>' + esc(d.cond) + '</dd><dt>Setting</dt><dd>' + esc(d.setting) + '</dd><dt>Characteristic rock</dt><dd>' + esc(d.rock) + '</dd></dl><p style="margin-top:10px">' + esc(d.note) + '</p><p class="w-note">Metamorphic facies = a set of rocks formed under the same P–T conditions, named for a dominant mineral. Divergent boundaries → hydrothermal metamorphism; convergent boundaries → contact and regional.</p>';
      Array.prototype.forEach.call(root.querySelectorAll(".fc-zone"), function (g) { g.classList.toggle("active", g.dataset.f === cur); });
    }
    root.addEventListener("click", function (e) { var z = e.target.closest(".fc-zone"); if (z) { cur = z.dataset.f; paint(); } });
    paint();
  };

  /* ======================================================================
     11. DATING LAB
     ====================================================================== */
  var ISO = [
    { id: "U-238", half: 4.5e9, label: "Uranium-238", halfTxt: "4.5 billion years" },
    { id: "K-40", half: 1.25e9, label: "Potassium-40", halfTxt: "1.25 billion years" },
    { id: "C-14", half: 5730, label: "Carbon-14", halfTxt: "5.73 thousand years" }
  ];
  W["dating-lab"] = function (root) {
    var curI = 0, t = 1; // t in half-lives
    root.innerHTML = '<div id="dtTop"></div><div class="dt-grid"><div class="w-svg-box" id="dtChart"></div><div><div class="se-readout"><div class="lbl">Elapsed time</div><input class="w-range" id="dtRange" type="range" min="0" max="5" step="0.05" value="1" aria-label="Time in half-lives"/><div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink-3);font-family:var(--font-mono)"><span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5 half-lives</span></div><div class="w-big" id="dtBig" style="margin-top:8px"></div><div id="dtFormula" class="se-formula"></div><div class="dt-stats" id="dtStats"></div></div></div></div>';
    var range = root.querySelector("#dtRange");
    function fmtAge(iso, tl) {
      var years = tl * iso.half;
      if (iso.id === "C-14") {
        if (years < 1000) return Math.round(years) + " years";
        return Math.round(years / 100) / 10 + " thousand years";
      }
      return (Math.round(years / 1e7) / 100) + " billion years";
    }
    function paintChart() {
      var iso = ISO[curI];
      var W = 480, H = 250, px0 = 46, py0 = 18, pw = 410, ph = 190;
      function X(v) { return px0 + v / 5 * pw; } function Y(p) { return py0 + (1 - p / 100) * ph; }
      var pts = [], dpts = [];
      for (var i = 0; i <= 50; i++) { var v = i / 10; var p = 100 * Math.pow(0.5, v); pts.push(X(v).toFixed(1) + "," + Y(p).toFixed(1)); dpts.push(X(v).toFixed(1) + "," + Y(100 - p).toFixed(1)); }
      var curP = 100 * Math.pow(0.5, t);
      var grid = [0, 25, 50, 75, 100].map(function (p) { return svgText(px0 - 8, Y(p) + 3, p + "%", { anchor: "end", size: 9.5, fill: MUTE }) + '<line x1="' + px0 + '" x2="' + (px0 + pw) + '" y1="' + Y(p) + '" y2="' + Y(p) + '" stroke="#cfc5b2" stroke-width=".6"/>'; }).join("");
      var xt = [0, 1, 2, 3, 4, 5].map(function (v) { return svgText(X(v), py0 + ph + 16, v, { size: 9.5, fill: MUTE }); }).join("");
      var svg = '<rect width="' + W + '" height="' + H + '" rx="12" fill="' + PAPER + '"/>' + grid + xt +
        '<polyline points="' + pts.join(" ") + '" fill="none" stroke="' + T1 + '" stroke-width="2.6"/>' +
        '<polyline points="' + dpts.join(" ") + '" fill="none" stroke="' + T2 + '" stroke-width="2" stroke-dasharray="5 4"/>' +
        '<line x1="' + X(t) + '" y1="' + py0 + '" x2="' + X(t) + '" y2="' + (py0 + ph) + '" stroke="' + INK + '" stroke-width="1.2" stroke-dasharray="3 3"/>' +
        '<circle cx="' + X(t) + '" cy="' + Y(curP) + '" r="5.5" fill="' + T1 + '" stroke="' + PAPER + '" stroke-width="2"/>' +
        '<circle cx="' + X(t) + '" cy="' + Y(100 - curP) + '" r="4.5" fill="' + T2 + '" stroke="' + PAPER + '" stroke-width="2"/>' +
        svgText(px0 + pw / 2, H - 6, "time in half-lives →", { size: 9.5, fill: MUTE });
      var leg = '<div class="pe-legend" style="padding:0 4px 2px"><span><i style="background:' + T1 + '"></i>parent remaining</span><span><i style="background:' + T2 + '"></i>daughter produced</span></div>';
      root.querySelector("#dtChart").innerHTML = leg + '<svg class="w-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Radioactive decay curve">' + svg + "</svg>";
      void iso;
    }
    function paint() {
      var iso = ISO[curI];
      var parent = 100 * Math.pow(0.5, t), daughter = 100 - parent;
      root.querySelector("#dtTop").innerHTML = '<div class="w-tabs">' + ISO.map(function (x, i) { return '<button type="button" class="w-tab' + (i === curI ? " active" : "") + '" data-i="' + i + '">' + esc(x.id) + " · " + esc(x.halfTxt) + "</button>"; }).join("") + "</div>";
      root.querySelector("#dtBig").textContent = fmtAge(iso, t) + " old";
      root.querySelector("#dtFormula").textContent = "parent remaining = 100% × (1/2)^" + t.toFixed(2) + " = " + parent.toFixed(1) + "%   ·   daughter = " + daughter.toFixed(1) + "%";
      root.querySelector("#dtStats").innerHTML = '<div class="dt-stat"><span>Half-life</span><b style="font-size:13px">' + esc(iso.halfTxt) + '</b></div><div class="dt-stat"><span>Half-lives</span><b>' + t.toFixed(2) + '</b></div><div class="dt-stat"><span>Parent left</span><b>' + parent.toFixed(1) + "%</b></div>";
      paintChart();
    }
    root.addEventListener("input", function (e) { if (e.target === range) { t = +range.value; paint(); } });
    root.addEventListener("click", function (e) { var b = e.target.closest("[data-i]"); if (b) { curI = +b.dataset.i; paint(); } });
    paint();
  };

  /* ======================================================================
     12. TIMESCALE LAB
     ====================================================================== */
  var GEOL = [
    { era: "Precambrian", color: "#6b6f78", periods: [{ id: "prec", name: "Precambrian", base: "4600 Ma → 570 Ma", ev: "Hadean, Archean, Proterozoic (88% of Earth history). Volcanic, hot, anoxic; meteorite bombardment; plate tectonics and oceans; bacteria and algal cells; Ediacara soft-bodied animals ~600 Ma." }] },
    { era: "Palaeozoic", color: "#146f69", periods: [
      { id: "cambrian", name: "Cambrian", base: "570–500 Ma", ev: "Cambrian explosion ~545 Ma: threshold of preservability crossed, mineralised exoskeletons, fossils abundant (Burgess Shale). Early life all marine invertebrates." },
      { id: "ordovician", name: "Ordovician", base: "500–430 Ma", ev: "Marine invertebrates diversify; end-Ordovician extinction (~447–444 Ma) is one of the Big Five." },
      { id: "silurian", name: "Silurian", base: "430–395 Ma", ev: "Trilobites (Calymene, ~430 Ma); reefs; early vascular plants begin to colonise land." },
      { id: "devonian", name: "Devonian", base: "395–350 Ma", ev: "Fish → amphibians: rhipidistian fish → Ichthyostega (Upper Devonian). Tetrapod trackway on Valentia Island (385 Ma). Early land plants <1 m; Late Devonian trees >15 m." },
      { id: "carboniferous", name: "Carboniferous", base: "350–290 Ma", ev: "Coal swamps: tropical rainforest vegetation, large amphibians >3 m (e.g., Sphenopteris, 330 Ma)." },
      { id: "permian", name: "Permian", base: "290–245 Ma", ev: "Pangaea assembles. End-Permian mass extinction (~251 Ma): Siberian Traps, CO₂ 500 → 4,000 ppm, +10 °C, ocean +6 °C, 50% marine genera lost." }
    ] },
    { era: "Mesozoic", color: "#bf4628", periods: [
      { id: "triassic", name: "Triassic", base: "245–208 Ma", ev: "Dinosaurs appear (245 Ma). Pangaea begins to break into Laurasia + Gondwana across the Tethys Sea. End-Triassic extinction (~201 Ma): 20% of marine families, 35% of animal groups." },
      { id: "jurassic", name: "Jurassic", base: "208–145 Ma", ev: "Dinosaurs diversify; ammonites and belemnites dominate the seas. Toarcian Ocean Anoxia Event (183 Ma). Rifting and flooding of the North Atlantic." },
      { id: "cretaceous", name: "Cretaceous", base: "145–65 Ma", ev: "High seas, chalk and carbonate platforms; scleractinian corals. Ends at 65 Ma with the Chicxulub impact (~10 km asteroid) + Deccan Traps volcanism: dinosaurs, ammonites, pterosaurs, ichthyosaurs, plesiosaurs, inoceramids, rudistids die out." }
    ] },
    { era: "Cenozoic", color: "#4a4e9c", periods: [
      { id: "tertiary", name: "Tertiary", base: "65–1.8 Ma", ev: "Age of Mammals. PETM (55.8 Ma): +6 °C over 20,000 years, >3,000 GtC methane hydrates, ice-free globe. Late Cenozoic cooling; Isthmus of Panama closes in the Miocene; ice sheets grow; hominins appear." },
      { id: "quaternary", name: "Quaternary", base: "1.8 Ma–present", ev: "Ice ages; Homo appears. The Anthropocene (Crutzen & Stoermer, 2000) and the question of a sixth mass extinction." }
    ] }
  ];
  W["timescale-lab"] = function (root) {
    var cur = "cretaceous";
    var all = [];
    GEOL.forEach(function (g) { g.periods.forEach(function (p) { all.push(p); p.era = g.era; p.color = g.color; }); });
    var map = {}; all.forEach(function (p) { map[p.id] = p; });
    var colHtml = GEOL.map(function (g) {
      return '<div class="ts-era"><div class="ts-era-name" style="background:' + g.color + '">' + esc(g.era) + '</div><div class="ts-periods">' + g.periods.map(function (p) {
        return '<button type="button" class="ts-p' + (p.id === cur ? " active" : "") + '" data-p="' + p.id + '">' + esc(p.name) + "<small>" + esc(p.base) + "</small></button>";
      }).join("") + "</div></div>";
    }).join("");
    root.innerHTML = '<div class="ts-wrap"><div class="ts-col" id="tsCol">' + colHtml + '</div><div class="ts-info" id="tsInfo"></div></div><div class="w-note">Boundary ages follow the lecture’s geological column (570, 500, 430, 395, 350, 290, 245, 208, 145, 65, 1.8 Ma; base 4600 Ma). Modern international charts differ slightly (e.g., 541 / 252 / 66 Ma).</div>';
    function paint() {
      var p = map[cur];
      root.querySelector("#tsInfo").innerHTML = '<div style="font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:' + p.color + '">' + esc(p.era) + '</div><h4>' + esc(p.name) + '</h4><div class="ts-ages">' + esc(p.base) + "</div><p>" + esc(p.ev) + "</p>";
      Array.prototype.forEach.call(root.querySelectorAll(".ts-p"), function (b) { b.classList.toggle("active", b.dataset.p === cur); });
    }
    root.addEventListener("click", function (e) { var b = e.target.closest(".ts-p"); if (b) { cur = b.dataset.p; paint(); } });
    paint();
  };

  /* ======================================================================
     13. EXPLORER (generic tabs from content config)
     ====================================================================== */
  W["explorer"] = function (root, cfg) {
    var tabs = (cfg && cfg.tabs) || [];
    if (!tabs.length) { root.innerHTML = '<div class="w-note">No content.</div>'; return; }
    mountTabs(root, tabs.map(function (t) { return { k: t.id, label: t.label + (t.labelZh && !document.body.classList.contains("zh-off") ? " · " + t.labelZh : "") }; }), tabs[0].id, function (k) {
      var t = tabs.filter(function (x) { return x.id === k; })[0];
      return '<div class="w-info"><h4>' + esc(t.titleEn) + ' <small data-zh style="font-weight:500;color:var(--ink-3);font-size:13px">' + esc(t.titleZh || "") + '</small></h4><ul class="w-points">' + (t.points || []).map(function (p) { return "<li>" + esc(p.en) + (p.zh ? '<span class="zh">' + esc(p.zh) + "</span>" : "") + "</li>"; }).join("") + "</ul></div>";
    });
  };

  /* ======================================================================
     14. STEPPER (generic config)
     ====================================================================== */
  W["stepper"] = function (root, cfg) {
    var stops = (cfg && cfg.stops) || [];
    if (!stops.length) { root.innerHTML = '<div class="w-note">No content.</div>'; return; }
    var cur = 0;
    function paint() {
      var s = stops[cur];
      root.innerHTML = '<div class="w-tabs" style="margin-bottom:12px">' + stops.map(function (x, i) { return '<button type="button" class="w-tab' + (i === cur ? " active" : "") + '" data-k="' + i + '">' + esc(x.label) + "</button>"; }).join("") + '</div>' +
        '<div style="background:var(--surface-2);border-radius:14px;padding:18px 20px;min-height:120px"><h4 style="font-family:var(--font-display);font-size:22px;margin:0 0 2px">' + esc(s.titleEn) + '</h4><div class="zh" style="font-size:13px;color:var(--ink-3);margin-bottom:8px">' + esc(s.titleZh || "") + '</div><p style="margin:0;font-size:14.5px;line-height:1.6">' + esc(s.textEn) + '</p><p class="zh" style="font-size:13px;color:var(--ink-3);margin-top:6px;line-height:1.6">' + esc(s.textZh || "") + "</p></div>" +
        '<div class="w-step-nav"><button type="button" class="w-mini-btn" data-dir="-1"' + (cur === 0 ? " disabled" : "") + '>← 上一步</button><div class="w-dots">' + stops.map(function (x, i) { return '<span class="w-dot' + (i === cur ? " on" : "") + '"></span>'; }).join("") + '</div><button type="button" class="w-mini-btn" data-dir="1"' + (cur === stops.length - 1 ? " disabled" : "") + ">下一步 →</button></div>";
    }
    root.addEventListener("click", function (e) {
      var t = e.target.closest("[data-k]"); if (t) { cur = +t.dataset.k; paint(); return; }
      var d = e.target.closest("[data-dir]"); if (d) { cur = Math.max(0, Math.min(stops.length - 1, cur + +d.dataset.dir)); paint(); }
    });
    paint();
  };

  /* ======================================================================
     dispatcher
     ====================================================================== */
  W.render = function (el, type, cfg) {
    var fn = W[type];
    if (!fn) { el.innerHTML = '<div class="w-note">This figure is not available.</div>'; return; }
    el._after = null;
    el.innerHTML = "";
    try { fn.call(W, el, cfg || {}); } catch (err) { el.innerHTML = '<div class="w-note">Figure error: ' + esc(err && err.message) + "</div>"; }
  };
})();
