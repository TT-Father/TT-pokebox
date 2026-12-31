(() => {
  "use strict";

  const TOTAL_POKEMON = 1025;
  const PAGE_SIZE = 48;
  const STORAGE_KEY = "tt_pokebox_state_v2";
  const CACHE_KEY = "tt_pokebox_meta_v2";
  const QUIZ_KEY = "tt_pokebox_quiz_v2";

  const GENS = [
    [1, 1, 151], [2, 152, 251], [3, 252, 386],
    [4, 387, 493], [5, 494, 649], [6, 650, 721],
    [7, 722, 809], [8, 810, 905], [9, 906, 1025]
  ];

  const TYPE_LIST = [
    { en: "normal", ko: "노말", bg: "#a8a77a" },
    { en: "fire", ko: "불꽃", bg: "#ee8130" },
    { en: "water", ko: "물", bg: "#6390f0" },
    { en: "electric", ko: "전기", bg: "#f7d02c", dark: true },
    { en: "grass", ko: "풀", bg: "#7ac74c" },
    { en: "ice", ko: "얼음", bg: "#96d9d6", dark: true },
    { en: "fighting", ko: "격투", bg: "#c22e28" },
    { en: "poison", ko: "독", bg: "#a33ea1" },
    { en: "ground", ko: "땅", bg: "#e2bf65", dark: true },
    { en: "flying", ko: "비행", bg: "#a98ff3" },
    { en: "psychic", ko: "에스퍼", bg: "#f95587" },
    { en: "bug", ko: "벌레", bg: "#a6b91a" },
    { en: "rock", ko: "바위", bg: "#b6a136" },
    { en: "ghost", ko: "고스트", bg: "#735797" },
    { en: "dragon", ko: "드래곤", bg: "#6f35fc" },
    { en: "dark", ko: "악", bg: "#705746" },
    { en: "steel", ko: "강철", bg: "#b7b7ce", dark: true },
    { en: "fairy", ko: "페어리", bg: "#d685ad" }
  ];
  const TYPE_MAP = Object.fromEntries(TYPE_LIST.map((t) => [t.en, t]));

  // 방어 타입 기준 배율 (포켓몬 본가/일반 4배·2배 계산용)
  const DEF_CHART = {
    normal: { w: ["fighting"], r: [], i: ["ghost"] },
    fire: { w: ["water", "ground", "rock"], r: ["fire", "grass", "ice", "bug", "steel", "fairy"], i: [] },
    water: { w: ["electric", "grass"], r: ["fire", "water", "ice", "steel"], i: [] },
    electric: { w: ["ground"], r: ["electric", "flying", "steel"], i: [] },
    grass: { w: ["fire", "ice", "poison", "flying", "bug"], r: ["water", "electric", "grass", "ground"], i: [] },
    ice: { w: ["fire", "fighting", "rock", "steel"], r: ["ice"], i: [] },
    fighting: { w: ["flying", "psychic", "fairy"], r: ["bug", "rock", "dark"], i: [] },
    poison: { w: ["ground", "psychic"], r: ["grass", "fighting", "poison", "bug", "fairy"], i: [] },
    ground: { w: ["water", "grass", "ice"], r: ["poison", "rock"], i: ["electric"] },
    flying: { w: ["electric", "ice", "rock"], r: ["grass", "fighting", "bug"], i: ["ground"] },
    psychic: { w: ["bug", "ghost", "dark"], r: ["fighting", "psychic"], i: [] },
    bug: { w: ["fire", "flying", "rock"], r: ["grass", "fighting", "ground"], i: [] },
    rock: { w: ["water", "grass", "fighting", "ground", "steel"], r: ["normal", "fire", "poison", "flying"], i: [] },
    ghost: { w: ["ghost", "dark"], r: ["poison", "bug"], i: ["normal", "fighting"] },
    dragon: { w: ["ice", "dragon", "fairy"], r: ["fire", "water", "electric", "grass"], i: [] },
    dark: { w: ["fighting", "bug", "fairy"], r: ["ghost", "dark"], i: ["psychic"] },
    steel: { w: ["fire", "fighting", "ground"], r: ["normal", "grass", "ice", "flying", "psychic", "bug", "rock", "dragon", "steel", "fairy"], i: ["poison"] },
    fairy: { w: ["poison", "steel"], r: ["fighting", "bug", "dark"], i: ["dragon"] }
  };

  // 기본 한글 이름 및 타입 (초기 로딩 & 퀴즈·레이드용)
  const SEED_NAMES = {
    1: "이상해씨", 2: "이상해풀", 3: "이상해꽃", 4: "파이리", 5: "리자드", 6: "리자몽",
    7: "꼬부기", 8: "어니부기", 9: "거북왕", 25: "피카츄", 26: "라이츄", 39: "푸린",
    52: "나옹", 54: "고라파덕", 65: "후딘", 68: "괴력몬", 94: "팬텀", 130: "갸라도스",
    131: "라프라스", 133: "이브이", 134: "샤미드", 135: "쥬피썬더", 136: "부스터",
    143: "잠만보", 144: "프리져", 145: "썬더", 146: "파이어", 149: "망나뇽", 150: "뮤츠",
    151: "뮤", 196: "에브이", 197: "블래키", 212: "핫삼", 243: "라이코", 244: "앤테이",
    245: "스이쿤", 248: "마기라스", 249: "루기아", 250: "칠색조", 257: "번치코",
    260: "대짱이", 282: "가디안", 306: "보스로라", 373: "보만다", 376: "메타그로스",
    380: "라티아스", 381: "라티오스", 382: "가이오가", 383: "그란돈", 384: "레쿠쟈",
    386: "테오키스", 445: "한카리아스", 448: "루카리오", 464: "거대코뿌리", 466: "에레키블",
    467: "마그마번", 473: "맘모꾸리", 483: "디아루가", 484: "펄기아", 485: "히드런",
    487: "기라티나", 491: "다크라이", 534: "노보청", 609: "샹델라", 635: "삼삼드래",
    639: "테라키온", 643: "레시라무", 644: "제크로무", 646: "큐레무", 658: "개굴닌자",
    700: "님피아", 716: "제르네아스", 717: "이벨타르", 791: "솔가레오", 792: "루나아라",
    800: "네크로즈마", 888: "자시안", 889: "자마젠타", 906: "나오하", 909: "뜨아거", 912: "꾸왁스"
  };

  const SEED_TYPES = {
    3: ["grass", "poison"], 6: ["fire", "flying"], 9: ["water"], 25: ["electric"],
    65: ["psychic"], 68: ["fighting"], 94: ["ghost", "poison"], 130: ["water", "flying"],
    133: ["normal"], 143: ["normal"], 144: ["ice", "flying"], 145: ["electric", "flying"],
    146: ["fire", "flying"], 149: ["dragon", "flying"], 150: ["psychic"], 212: ["bug", "steel"],
    248: ["rock", "dark"], 249: ["psychic", "flying"], 250: ["fire", "flying"],
    257: ["fire", "fighting"], 260: ["water", "ground"], 282: ["psychic", "fairy"],
    373: ["dragon", "flying"], 376: ["steel", "psychic"], 380: ["dragon", "psychic"],
    381: ["dragon", "psychic"], 382: ["water"], 383: ["ground"], 384: ["dragon", "flying"],
    445: ["dragon", "ground"], 448: ["fighting", "steel"], 464: ["ground", "rock"],
    473: ["ice", "ground"], 483: ["steel", "dragon"], 484: ["water", "dragon"],
    485: ["fire", "steel"], 487: ["ghost", "dragon"], 491: ["dark"], 534: ["fighting"],
    609: ["ghost", "fire"], 635: ["dark", "dragon"], 639: ["rock", "fighting"],
    643: ["dragon", "fire"], 644: ["dragon", "electric"], 646: ["dragon", "ice"],
    658: ["water", "dark"], 716: ["fairy"], 717: ["dark", "flying"], 791: ["psychic", "steel"],
    792: ["psychic", "ghost"], 888: ["fairy", "steel"], 889: ["fighting", "steel"]
  };

  // 레이드 일정 예시 데이터
  const RAID_BOSSES = [
    { id: 384, name: "레쿠쟈", tier: "legendary", status: "active", date: "진행 중", types: ["dragon", "flying"] },
    { id: 646, name: "큐레무", tier: "legendary", status: "upcoming", date: "1월 예정", types: ["dragon", "ice"] },
    { id: 150, name: "뮤츠", tier: "shadow", status: "active", date: "주말 그림자", types: ["psychic"] },
    { id: 448, name: "메가 루카리오", tier: "mega", status: "upcoming", date: "1월 예정", types: ["fighting", "steel"] },
    { id: 248, name: "메가 마기라스", tier: "mega", status: "active", date: "진행 중", types: ["rock", "dark"] },
    { id: 382, name: "가이오가", tier: "legendary", status: "upcoming", date: "1월 예정", types: ["water"] }
  ];

  const WEEKLY_EVENTS = [
    { title: "스포트라이트 아워", date: "매주 화요일 18:00~19:00", desc: "특정 포켓몬 대량 발생 및 보너스 적용" },
    { title: "레이드 아워", date: "매주 수요일 18:00~19:00", desc: "5성 전설 레이드 집중 출현 (가족 파티 추천)" },
    { title: "그림자 레이드", date: "매주 토·일요일", desc: "5성 그림자 전설 레이드 등장" },
    { title: "커뮤니티 데이", date: "월 1회 주말 오후", desc: "이로치 확률 대폭 상승 및 특별 기술 습득" }
  ];

  const TOP_COUNTERS = [
    { id: 150, name: "뮤츠", types: ["psychic"], power: 98 },
    { id: 384, name: "레쿠쟈", types: ["dragon", "flying"], power: 97 },
    { id: 383, name: "그란돈", types: ["ground"], power: 95 },
    { id: 382, name: "가이오가", types: ["water"], power: 94 },
    { id: 448, name: "루카리오", types: ["fighting", "steel"], power: 93 },
    { id: 473, name: "맘모꾸리", types: ["ice", "ground"], power: 91 },
    { id: 248, name: "마기라스", types: ["rock", "dark"], power: 90 },
    { id: 376, name: "메타그로스", types: ["steel", "psychic"], power: 92 },
    { id: 445, name: "한카리아스", types: ["dragon", "ground"], power: 91 },
    { id: 639, name: "테라키온", types: ["rock", "fighting"], power: 93 },
    { id: 643, name: "레시라무", types: ["dragon", "fire"], power: 94 },
    { id: 644, name: "제크로무", types: ["dragon", "electric"], power: 94 },
    { id: 609, name: "샹델라", types: ["ghost", "fire"], power: 88 },
    { id: 282, name: "가디안", types: ["psychic", "fairy"], power: 87 },
    { id: 94, name: "팬텀", types: ["ghost", "poison"], power: 86 },
    { id: 534, name: "노보청", types: ["fighting"], power: 86 },
    { id: 464, name: "거대코뿌리", types: ["ground", "rock"], power: 89 }
  ];

  // 상태 로드/저장
  function emptyProfile() { return {}; }
  function loadState() {
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (s && s.profiles) return s;
    } catch {}
    return { activeProfile: "tahee", profiles: { tahee: emptyProfile(), taegyeong: emptyProfile() } };
  }
  function loadMeta() {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY)) || {}; }
    catch { return {}; }
  }
  function loadQuiz() {
    try { return JSON.parse(localStorage.getItem(QUIZ_KEY)) || { streak: 0, best: 0, score: 0 }; }
    catch { return { streak: 0, best: 0, score: 0 }; }
  }

  let state = loadState();
  let metaCache = loadMeta(); // { [id]: { ko, types: [] } }
  let quizStats = loadQuiz();

  let currentTab = "dex";
  let globalShiny = false;
  let visibleCount = PAGE_SIZE;
  let currentDetailId = 1;
  let detailViewShiny = false;
  let currentRaidSub = "boss";
  let currentRaidFilter = "all";
  let currentCompareFilter = "all";
  let calcSelectedTypes = [];
  let quizCurrent = null;
  let quizAnswered = false;
  let preloadAbort = false;
  let confirmCallback = null;
  let toastTimer = null;

  const $ = (id) => document.getElementById(id);

  function getGen(id) {
    for (const [g, s, e] of GENS) if (id >= s && id <= e) return g;
    return 1;
  }
  function spriteUrl(id, shiny = false) {
    return shiny
      ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${id}.png`
      : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
  }
  function cryUrl(id) {
    return `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${id}.ogg`;
  }
  function getName(id) {
    return metaCache[id]?.ko || SEED_NAMES[id] || `포켓몬 #${id}`;
  }
  function getTypes(id) {
    return metaCache[id]?.types || SEED_TYPES[id] || [];
  }
  function getProfile(key = state.activeProfile) {
    if (!state.profiles[key]) state.profiles[key] = {};
    return state.profiles[key];
  }
  function getRec(id, key = state.activeProfile) {
    const p = getProfile(key);
    if (!p[id]) {
      p[id] = { normal: false, shiny: false, shadow: false, favorite: false, evolved: false, cp: 0, star: "", power: 0, instances: [] };
    }
    if (!Array.isArray(p[id].instances)) p[id].instances = [];
    return p[id];
  }
  function isOwned(rec) {
    return Boolean(rec && (rec.normal || rec.shiny || rec.shadow || (rec.instances && rec.instances.length > 0)));
  }

  function saveState(sync = true) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    updateHeaderStats();
    if (sync && window.TTFamilySync) {
      const p = getProfile();
      const caught = [], shiny = [];
      for (const [idStr, rec] of Object.entries(p)) {
        const id = Number(idStr);
        if (isOwned(rec)) caught.push(id);
        if (rec.shiny) shiny.push(id);
      }
      window.TTFamilySync.scheduleMemberSync({
        nickname: state.activeProfile === "tahee" ? "태희" : "태경",
        caught,
        shiny
      });
    }
  }
  function saveMeta() {
    localStorage.setItem(CACHE_KEY, JSON.stringify(metaCache));
  }
  function saveQuiz() {
    localStorage.setItem(QUIZ_KEY, JSON.stringify(quizStats));
  }

  function showToast(msg) {
    $("toastText").textContent = msg;
    const t = $("toast");
    t.classList.remove("opacity-0");
    t.classList.add("opacity-100");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      t.classList.remove("opacity-100");
      t.classList.add("opacity-0");
    }, 1800);
  }

  function openModal(id) {
    $(id).classList.remove("hidden");
  }
  function closeModal(id) {
    $(id).classList.add("hidden");
  }

  function askConfirm(title, msg, onOk) {
    $("confirmTitle").textContent = title;
    $("confirmMsg").textContent = msg;
    confirmCallback = onOk;
    openModal("confirmModal");
  }

  function calcDefenseMults(types) {
    const mult = {};
    for (const t of TYPE_LIST) {
      let m = 1;
      for (const def of types) {
        const c = DEF_CHART[def];
        if (!c) continue;
        if (c.w.includes(t.en)) m *= 2;
        else if (c.r.includes(t.en)) m *= 0.5;
        else if (c.i.includes(t.en)) m *= 0;
      }
      mult[t.en] = m;
    }
    return mult;
  }

  function typeBadgeHtml(typeEn, extra = "") {
    const t = TYPE_MAP[typeEn];
    if (!t) return "";
    const color = t.dark ? "#1e293b" : "#ffffff";
    return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold ${extra}" style="background:${t.bg};color:${color}">${t.ko}</span>`;
  }

  // PokeAPI 단일 메타데이터 조회 (캐시)
  async function fetchMeta(id) {
    if (metaCache[id]?.ko && metaCache[id]?.types?.length) return metaCache[id];
    try {
      const [pRes, sRes] = await Promise.all([
        fetch(`https://pokeapi.co/api/v2/pokemon/${id}`),
        fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}`)
      ]);
      const p = pRes.ok ? await pRes.json() : null;
      const s = sRes.ok ? await sRes.json() : null;
      const koName = s?.names?.find((n) => n.language?.name === "ko")?.name || SEED_NAMES[id] || p?.name || `포켓몬 #${id}`;
      const types = p?.types?.map((x) => x.type.name) || SEED_TYPES[id] || [];
      metaCache[id] = { ko: koName, types };
      saveMeta();
      return metaCache[id];
    } catch {
      return metaCache[id] || { ko: getName(id), types: getTypes(id) };
    }
  }

  // 헤더 & 프로필 UI
  function updateHeaderStats() {
    const isT = state.activeProfile === "tahee";
    const bt = $("btnProfileTahee");
    const bg = $("btnProfileTaegyeong");
    bt.className = `btn-tap py-1.5 px-2.5 rounded-xl border-2 text-xs font-extrabold flex items-center justify-center gap-1 ${isT ? "bg-pink-50 border-pink-400 text-pink-800 shadow-sm" : "bg-white border-slate-200 text-slate-500"}`;
    bg.className = `btn-tap py-1.5 px-2.5 rounded-xl border-2 text-xs font-extrabold flex items-center justify-center gap-1 ${!isT ? "bg-amber-50 border-amber-400 text-amber-800 shadow-sm" : "bg-white border-slate-200 text-slate-500"}`;

    $("globalShinyLabel").textContent = globalShiny ? "일반 보기" : "이로치 보기";
    $("btnGlobalShiny").className = `btn-tap h-8 px-2.5 rounded-xl border text-[11px] font-extrabold flex items-center gap-1 ${globalShiny ? "border-amber-500 bg-amber-400 text-white" : "border-amber-300 bg-amber-50 text-amber-800"}`;

    const p = getProfile();
    let owned = 0, normal = 0, shiny = 0, shadow = 0;
    for (const r of Object.values(p)) {
      if (isOwned(r)) owned++;
      if (r.normal) normal++;
      if (r.shiny) shiny++;
      if (r.shadow) shadow++;
    }
    const pct = ((owned / TOTAL_POKEMON) * 100).toFixed(1);
    $("headerProgressText").textContent = `보유 ${owned.toLocaleString()} / ${TOTAL_POKEMON.toLocaleString()}`;
    $("headerProgressPct").textContent = `${pct}%`;
    $("headerProgressBar").style.width = `${Math.min(100, Number(pct))}%`;
    $("statNormal").textContent = normal;
    $("statShiny").textContent = shiny;
    $("statShadow").textContent = shadow;
  }

  function updateTabButtons() {
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      const active = btn.dataset.tab === currentTab;
      if (btn.closest("#mobileNav")) {
        btn.className = `btn-tap flex flex-col items-center gap-0.5 py-1 rounded-xl ${active ? "bg-red-50 text-[#ef5350]" : "text-slate-500"}`;
      } else {
        btn.className = `btn-tap px-3.5 py-1.5 rounded-xl border text-xs font-extrabold ${active ? "bg-[#ef5350] border-[#ef5350] text-white" : "bg-white border-slate-200 text-slate-600"}`;
      }
    });
    $("viewDex").classList.toggle("hidden", currentTab !== "dex");
    $("viewRaid").classList.toggle("hidden", currentTab !== "raid");
    $("viewType").classList.toggle("hidden", currentTab !== "type");
    $("viewQuiz").classList.toggle("hidden", currentTab !== "quiz");
    $("viewCompare").classList.toggle("hidden", currentTab !== "compare");
  }

  function switchTab(tab) {
    currentTab = tab;
    updateTabButtons();
    if (tab === "dex") renderDex();
    if (tab === "raid") renderRaid();
    if (tab === "type") renderTypeCalc();
    if (tab === "quiz") {
      updateQuizScoreUI();
      if (!quizCurrent) nextQuizQuestion();
    }
    if (tab === "compare") renderCompare();
  }

  // ==================== 1. 도감 ====================
  function initTypeFilter() {
    const sel = $("typeFilter");
    sel.innerHTML = `<option value="all">타입: 전체</option>` +
      TYPE_LIST.map((t) => `<option value="${t.en}">${t.ko}</option>`).join("");
  }

  function getFilteredIds() {
    const q = $("searchInput").value.trim().toLowerCase();
    const gen = $("genFilter").value;
    const status = $("statusFilter").value;
    const type = $("typeFilter").value;
    const p = getProfile();

    $("btnClearSearch").classList.toggle("hidden", !q);
    $("btnResetFilters").classList.toggle("hidden", !q && gen === "all" && status === "all" && type === "all");
    $("typeFilterHint").classList.toggle("hidden", type === "all");

    const ids = [];
    for (let id = 1; id <= TOTAL_POKEMON; id++) {
      if (gen !== "all" && getGen(id) !== Number(gen)) continue;
      if (q) {
        const name = getName(id).toLowerCase();
        if (!String(id).includes(q) && !name.includes(q)) continue;
      }
      const r = p[id];
      if (status === "owned" && !isOwned(r)) continue;
      if (status === "unowned" && isOwned(r)) continue;
      if (status === "normal" && !r?.normal) continue;
      if (status === "shiny" && !r?.shiny) continue;
      if (status === "shadow" && !r?.shadow) continue;
      if (status === "favorite" && !r?.favorite) continue;
      if (status === "evolved" && !r?.evolved) continue;
      if (type !== "all" && !getTypes(id).includes(type)) continue;
      ids.push(id);
    }
    return ids;
  }

  function renderDex() {
    const ids = getFilteredIds();
    $("resultCount").textContent = ids.length.toLocaleString();
    const grid = $("pokedexGrid");
    const empty = $("dexEmpty");
    const wrap = $("loadMoreWrap");

    if (!ids.length) {
      grid.innerHTML = "";
      empty.classList.remove("hidden");
      wrap.classList.add("hidden");
      return;
    }
    empty.classList.add("hidden");
    const slice = ids.slice(0, visibleCount);
    wrap.classList.toggle("hidden", ids.length <= visibleCount);
    $("btnLoadMore").textContent = `더 보기 (${slice.length} / ${ids.length})`;

    const p = getProfile();
    grid.innerHTML = slice.map((id) => {
      const r = p[id] || {};
      const owned = isOwned(r);
      const name = getName(id);
      const numStr = "#" + String(id).padStart(4, "0");
      return `
        <div class="bg-white rounded-2xl border ${owned ? "border-red-300 shadow-sm" : "border-slate-200"} p-2.5 flex flex-col gap-1.5 cursor-pointer hover:shadow-md transition" data-open-detail="${id}">
          <div class="flex items-center justify-between text-[10px] font-extrabold">
            <span class="text-slate-400">${numStr}</span>
            <button type="button" data-quick="${id}" data-field="favorite" class="text-sm leading-none">${r.favorite ? "⭐" : "☆"}</button>
          </div>
          <div class="h-24 flex items-center justify-center bg-[#fff8f0] rounded-xl p-1 relative">
            <img src="${spriteUrl(id, globalShiny)}" alt="${name}" loading="lazy" class="w-20 h-20 object-contain ${owned ? "" : "opacity-55 grayscale-[30%]"}"/>
            ${globalShiny ? `<span class="absolute top-1 right-1 text-[10px]">✨</span>` : ""}
          </div>
          <div class="text-xs font-extrabold text-slate-800 text-center truncate">${name}</div>
          <div class="grid grid-cols-3 gap-1">
            <button type="button" data-quick="${id}" data-field="normal" class="btn-tap py-1 rounded-lg text-[10px] font-extrabold border ${r.normal ? "bg-blue-500 text-white border-blue-500" : "bg-slate-50 text-slate-500 border-slate-200"}">일반</button>
            <button type="button" data-quick="${id}" data-field="shiny" class="btn-tap py-1 rounded-lg text-[10px] font-extrabold border ${r.shiny ? "bg-amber-400 text-white border-amber-400" : "bg-slate-50 text-slate-500 border-slate-200"}">이로치</button>
            <button type="button" data-quick="${id}" data-field="shadow" class="btn-tap py-1 rounded-lg text-[10px] font-extrabold border ${r.shadow ? "bg-purple-600 text-white border-purple-600" : "bg-slate-50 text-slate-500 border-slate-200"}">그림자</button>
          </div>
        </div>
      `;
    }).join("");

    grid.querySelectorAll("[data-quick]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = Number(btn.dataset.quick);
        const f = btn.dataset.field;
        const r = getRec(id);
        r[f] = !r[f];
        saveState(true);
        renderDex();
      });
    });

    grid.querySelectorAll("[data-open-detail]").forEach((card) => {
      card.addEventListener("click", () => openDetailModal(Number(card.dataset.openDetail)));
    });
  }

  // ==================== 상세정보 모달 ====================
  async function openDetailModal(id) {
    currentDetailId = Math.max(1, Math.min(TOTAL_POKEMON, id));
    detailViewShiny = globalShiny;
    openModal("detailModal");
    renderDetailModal();
    const meta = await fetchMeta(currentDetailId);
    if (meta && !$("detailModal").classList.contains("hidden") && currentDetailId === id) {
      renderDetailModal();
    }
  }

  function renderDetailModal() {
    const id = currentDetailId;
    const r = getRec(id);
    const name = getName(id);
    const types = getTypes(id);

    $("detailNum").textContent = "#" + String(id).padStart(4, "0");
    $("detailName").textContent = name;
    $("detailGen").textContent = `${getGen(id)}세대`;
    $("detailImg").src = spriteUrl(id, detailViewShiny);
    $("detailShinyMark").classList.toggle("hidden", !detailViewShiny);

    $("btnDetailViewNormal").className = `btn-tap px-2.5 py-1.5 rounded-xl border text-xs font-bold ${!detailViewShiny ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200"}`;
    $("btnDetailViewShiny").className = `btn-tap px-2.5 py-1.5 rounded-xl border text-xs font-bold ${detailViewShiny ? "bg-amber-400 text-white border-amber-400" : "bg-white text-amber-700 border-amber-200"}`;
    $("btnDetailFavorite").textContent = r.favorite ? "⭐ 즐겨찾기됨" : "☆ 즐겨찾기";
    $("btnDetailFavorite").className = `btn-tap px-2.5 py-1.5 rounded-xl border text-xs font-bold ${r.favorite ? "bg-yellow-100 text-yellow-800 border-yellow-300" : "bg-white text-slate-600 border-slate-200"}`;

    $("detailTypes").innerHTML = types.length
      ? types.map((t) => typeBadgeHtml(t)).join("")
      : `<span class="text-[11px] text-slate-400">타입 정보 불러오는 중...</span>`;

    $("btnDetailCatchNormal").className = `btn-tap py-2 rounded-xl border text-xs font-extrabold ${r.normal ? "bg-blue-500 text-white border-blue-500" : "bg-white text-slate-600 border-slate-200"}`;
    $("btnDetailCatchShiny").className = `btn-tap py-2 rounded-xl border text-xs font-extrabold ${r.shiny ? "bg-amber-400 text-white border-amber-400" : "bg-white text-slate-600 border-slate-200"}`;
    $("btnDetailCatchShadow").className = `btn-tap py-2 rounded-xl border text-xs font-extrabold ${r.shadow ? "bg-purple-600 text-white border-purple-600" : "bg-white text-slate-600 border-slate-200"}`;

    $("detailCpInput").value = r.cp || "";
    $("detailStarSelect").value = r.star === undefined ? "" : String(r.star);
    $("detailPowerVal").textContent = r.power || 0;
    $("btnDetailEvolved").className = `btn-tap py-1.5 rounded-xl border text-xs font-extrabold ${r.evolved ? "bg-emerald-500 text-white border-emerald-500" : "bg-white text-slate-600 border-slate-200"}`;

    renderInstances(r);

    // 약점 요약
    const wEl = $("detailWeakness");
    if (!types.length) {
      wEl.innerHTML = `<span class="text-slate-400">타입 데이터를 불러오면 약점이 표시됩니다.</span>`;
    } else {
      const m = calcDefenseMults(types);
      const x4 = TYPE_LIST.filter((t) => m[t.en] >= 4).map((t) => typeBadgeHtml(t.en)).join(" ");
      const x2 = TYPE_LIST.filter((t) => m[t.en] === 2).map((t) => typeBadgeHtml(t.en)).join(" ");
      wEl.innerHTML = `
        <div><b>4배 약점:</b> ${x4 || "-"}</div>
        <div><b>2배 약점:</b> ${x2 || "-"}</div>
      `;
    }
  }

  function renderInstances(r) {
    const list = r.instances || [];
    $("instCount").textContent = list.length;
    const maxCp = list.reduce((m, x) => Math.max(m, Number(x.cp) || 0), 0);
    const badge = $("instMaxCpBadge");
    badge.classList.toggle("hidden", !maxCp);
    if (maxCp) badge.textContent = `최고 CP ${maxCp}`;

    const el = $("instList");
    if (!list.length) {
      el.innerHTML = `<div class="text-[11px] text-slate-500">아직 등록된 개별 개체가 없어요. [+ 개체 추가]로 CP와 성급을 기록해 보세요.</div>`;
      return;
    }
    el.innerHTML = list.map((inst, i) => `
      <div class="bg-white rounded-xl p-2 border border-sky-200 flex flex-wrap items-center gap-1.5 text-[11px]">
        <input type="number" data-inst-cp="${i}" value="${inst.cp || ""}" placeholder="CP" class="w-16 h-7 px-1.5 rounded-lg border border-slate-200 text-right font-bold" />
        <select data-inst-star="${i}" class="h-7 px-1 rounded-lg border border-slate-200 font-bold">
          <option value="" ${inst.star === "" ? "selected" : ""}>성급</option>
          <option value="0" ${inst.star === "0" ? "selected" : ""}>0성</option>
          <option value="1" ${inst.star === "1" ? "selected" : ""}>1성</option>
          <option value="2" ${inst.star === "2" ? "selected" : ""}>2성</option>
          <option value="3" ${inst.star === "3" ? "selected" : ""}>3성</option>
          <option value="4" ${inst.star === "4" ? "selected" : ""}>4성</option>
        </select>
        <label class="flex items-center gap-0.5"><input type="checkbox" data-inst-shiny="${i}" ${inst.shiny ? "checked" : ""}/>✨</label>
        <label class="flex items-center gap-0.5"><input type="checkbox" data-inst-shadow="${i}" ${inst.shadow ? "checked" : ""}/>그</label>
        <input type="text" data-inst-memo="${i}" value="${inst.memo || ""}" placeholder="메모" class="flex-1 min-w-[70px] h-7 px-1.5 rounded-lg border border-slate-200" />
        <button type="button" data-inst-del="${i}" class="px-2 h-7 rounded-lg bg-rose-50 text-rose-600 font-bold">삭제</button>
      </div>
    `).join("");

    el.querySelectorAll("[data-inst-cp]").forEach((inp) => inp.addEventListener("change", () => {
      r.instances[inp.dataset.instCp].cp = Number(inp.value) || 0;
      saveState(true); renderInstances(r);
    }));
    el.querySelectorAll("[data-inst-star]").forEach((sel) => sel.addEventListener("change", () => {
      r.instances[sel.dataset.instStar].star = sel.value;
      saveState(true);
    }));
    el.querySelectorAll("[data-inst-shiny]").forEach((chk) => chk.addEventListener("change", () => {
      r.instances[chk.dataset.instShiny].shiny = chk.checked;
      saveState(true);
    }));
    el.querySelectorAll("[data-inst-shadow]").forEach((chk) => chk.addEventListener("change", () => {
      r.instances[chk.dataset.instShadow].shadow = chk.checked;
      saveState(true);
    }));
    el.querySelectorAll("[data-inst-memo]").forEach((inp) => inp.addEventListener("change", () => {
      r.instances[inp.dataset.instMemo].memo = inp.value;
      saveState(false);
    }));
    el.querySelectorAll("[data-inst-del]").forEach((btn) => btn.addEventListener("click", () => {
      r.instances.splice(Number(btn.dataset.instDel), 1);
      saveState(true); renderInstances(r); renderDex();
    }));
  }

  // ==================== 2. 레이드 ====================
  function renderRaid() {
    $("btnRaidSubBoss").className = `btn-tap py-2 rounded-xl border text-xs font-extrabold ${currentRaidSub === "boss" ? "bg-orange-500 text-white border-orange-500" : "bg-white text-slate-600 border-slate-200"}`;
    $("btnRaidSubWeekly").className = `btn-tap py-2 rounded-xl border text-xs font-extrabold ${currentRaidSub === "weekly" ? "bg-orange-500 text-white border-orange-500" : "bg-white text-slate-600 border-slate-200"}`;
    $("raidFilterBar").classList.toggle("hidden", currentRaidSub !== "boss");

    document.querySelectorAll("[data-raid-filter]").forEach((btn) => {
      const active = btn.dataset.raidFilter === currentRaidFilter;
      btn.className = `btn-tap shrink-0 px-3 py-1 rounded-full border text-xs font-bold ${active ? "bg-orange-500 text-white border-orange-500" : "bg-white text-slate-600 border-slate-200"}`;
    });

    const el = $("raidContent");
    if (currentRaidSub === "weekly") {
      el.innerHTML = WEEKLY_EVENTS.map((ev) => `
        <div class="bg-white rounded-2xl border border-orange-200 p-3.5 shadow-sm space-y-1">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-extrabold text-slate-900">${ev.title}</h3>
            <span class="px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 text-[10px] font-bold">${ev.date}</span>
          </div>
          <p class="text-xs text-slate-600">${ev.desc}</p>
        </div>
      `).join("");
      return;
    }

    const filtered = RAID_BOSSES.filter((b) => {
      if (currentRaidFilter === "all") return true;
      if (currentRaidFilter === "active") return b.status === "active";
      if (currentRaidFilter === "upcoming") return b.status === "upcoming";
      return b.tier === currentRaidFilter;
    });

    el.innerHTML = filtered.map((b) => {
      const tierLabel = b.tier === "mega" ? "메가 레이드" : b.tier === "shadow" ? "그림자 레이드" : "5성 전설";
      return `
        <div class="bg-white rounded-2xl border border-orange-200 p-3 shadow-sm flex items-center gap-3 cursor-pointer hover:shadow-md transition" data-raid-id="${b.id}">
          <div class="w-16 h-16 rounded-2xl bg-[#fff8f0] border border-orange-100 flex items-center justify-center shrink-0">
            <img src="${spriteUrl(b.id)}" alt="${b.name}" class="w-14 h-14 object-contain" />
          </div>
          <div class="flex-1 min-w-0 space-y-1">
            <div class="flex items-center gap-1.5">
              <span class="px-2 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-extrabold">${tierLabel}</span>
              <span class="text-[10px] font-bold text-slate-500">${b.date}</span>
            </div>
            <div class="text-sm font-extrabold text-slate-900">${b.name}</div>
            <div class="flex flex-wrap gap-1">${b.types.map((t) => typeBadgeHtml(t)).join("")}</div>
          </div>
          <span class="text-xs font-extrabold text-orange-600 shrink-0">TOP 6 ▶</span>
        </div>
      `;
    }).join("");

    el.querySelectorAll("[data-raid-id]").forEach((card) => {
      card.addEventListener("click", () => {
        const boss = RAID_BOSSES.find((b) => b.id === Number(card.dataset.raidId));
        if (boss) openRaidDetail(boss);
      });
    });
  }

  function openRaidDetail(boss) {
    $("rdTierBadge").textContent = boss.tier === "mega" ? "메가 레이드" : boss.tier === "shadow" ? "그림자 레이드" : "5성 전설";
    $("rdBossName").textContent = boss.name;
    $("rdBossImg").src = spriteUrl(boss.id);
    $("rdStatusBadge").textContent = boss.status === "active" ? "진행 중" : "예정";
    $("rdStatusBadge").className = `px-2 py-0.5 rounded-full text-[10px] font-extrabold ${boss.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`;
    $("rdDateText").textContent = boss.date;
    $("rdBossTypes").innerHTML = boss.types.map((t) => typeBadgeHtml(t)).join("");
    $("rdMyProfileBadge").textContent = state.activeProfile === "tahee" ? "태희 도감" : "태경 도감";

    const mults = calcDefenseMults(boss.types);
    const weakList = TYPE_LIST.filter((t) => mults[t.en] >= 2).sort((a, b) => mults[b.en] - mults[a.en]);
    $("rdWeakBadges").innerHTML = weakList.map((t) => typeBadgeHtml(t.en) + `<span class="text-[10px] font-bold text-rose-600 mr-1">${mults[t.en]}x</span>`).join("");

    $("btnRdOpenDex").onclick = () => {
      closeModal("raidDetailModal");
      openDetailModal(boss.id);
    };

    // 내 보유 포켓몬 TOP 6
    const p = getProfile();
    const myPool = [];
    for (const [idStr, r] of Object.entries(p)) {
      if (!isOwned(r)) continue;
      const id = Number(idStr);
      const types = getTypes(id);
      const bestMult = types.length ? Math.max(...types.map((t) => mults[t] || 1)) : 1;
      const maxCp = Math.max(Number(r.cp) || 0, ...(r.instances || []).map((i) => Number(i.cp) || 0));
      const starNum = r.star === "" ? 0 : Number(r.star);
      const shadowBonus = r.shadow ? 1.15 : 1;
      const score = (bestMult * 1000 + starNum * 80 + maxCp * 0.25) * shadowBonus;
      myPool.push({ id, name: getName(id), maxCp, bestMult, shadow: r.shadow, star: r.star, score });
    }
    myPool.sort((a, b) => b.score - a.score);
    const myTop6 = myPool.slice(0, 6);
    $("rdMyTop6").innerHTML = myTop6.length
      ? myTop6.map((m, idx) => `
          <div class="bg-white rounded-xl p-2 border border-sky-200 flex items-center justify-between text-xs cursor-pointer" data-rd-dex="${m.id}">
            <div class="flex items-center gap-2">
              <span class="font-extrabold text-sky-700 w-4">${idx + 1}</span>
              <img src="${spriteUrl(m.id)}" class="w-8 h-8 object-contain" alt=""/>
              <div><b>${m.name}</b> ${m.shadow ? "<span class='text-[10px] text-purple-600 font-bold'>그림자</span>" : ""}</div>
            </div>
            <div class="text-right text-[10px] text-slate-600 font-bold">
              ${m.maxCp ? `CP ${m.maxCp}` : "CP -"} / ${m.star !== "" ? `★${m.star}` : "★-"} / ${m.bestMult}x
            </div>
          </div>
        `).join("")
      : `<div class="text-xs text-slate-500">아직 보유 체크된 포켓몬이 없습니다. 도감에서 먼저 체크해 주세요!</div>`;

    // 전체 추천 TOP 6
    const allTop6 = TOP_COUNTERS
      .map((c) => ({ ...c, mult: Math.max(...c.types.map((t) => mults[t] || 1)) }))
      .sort((a, b) => (b.mult * 100 + b.power) - (a.mult * 100 + a.power))
      .slice(0, 6);
    $("rdAllTop6").innerHTML = allTop6.map((c, idx) => `
      <div class="bg-white rounded-xl p-2 border border-amber-200 flex items-center justify-between text-xs cursor-pointer" data-rd-dex="${c.id}">
        <div class="flex items-center gap-2">
          <span class="font-extrabold text-amber-700 w-4">${idx + 1}</span>
          <img src="${spriteUrl(c.id)}" class="w-8 h-8 object-contain" alt=""/>
          <div><b>${c.name}</b> <span class="ml-1">${c.types.map((t) => typeBadgeHtml(t)).join(" ")}</span></div>
        </div>
        <span class="text-[10px] font-extrabold text-rose-600">${c.mult}배</span>
      </div>
    `).join("");

    $("raidDetailModal").querySelectorAll("[data-rd-dex]").forEach((el) => {
      el.addEventListener("click", () => {
        closeModal("raidDetailModal");
        openDetailModal(Number(el.dataset.rdDex));
      });
    });
    openModal("raidDetailModal");
  }

  // ==================== 3. 18타입 상성 계산기 ====================
  function renderTypeCalc() {
    $("calcSelected").innerHTML = calcSelectedTypes.length
      ? calcSelectedTypes.map((t) => typeBadgeHtml(t)).join(" ")
      : `<span class="text-slate-500">타입을 선택하세요 (최대 2개)</span>`;

    $("calcTypeButtons").innerHTML = TYPE_LIST.map((t) => {
      const sel = calcSelectedTypes.includes(t.en);
      return `<button type="button" data-calc-t="${t.en}" class="btn-tap py-1.5 px-2 rounded-xl text-xs font-extrabold border-2 ${sel ? "border-slate-900 scale-95" : "border-transparent"}" style="background:${t.bg};color:${t.dark ? "#1e293b" : "#fff"}">${t.ko}</button>`;
    }).join("");

    $("calcTypeButtons").querySelectorAll("[data-calc-t]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const t = btn.dataset.calcT;
        if (calcSelectedTypes.includes(t)) calcSelectedTypes = calcSelectedTypes.filter((x) => x !== t);
        else if (calcSelectedTypes.length < 2) calcSelectedTypes.push(t);
        else calcSelectedTypes = [calcSelectedTypes[1], t];
        renderTypeCalc();
      });
    });

    const res = $("calcResult");
    if (!calcSelectedTypes.length) {
      res.innerHTML = `<div class="text-slate-500">위에서 방어 타입을 선택하면 약점과 내성이 계산됩니다.</div>`;
      return;
    }
    const m = calcDefenseMults(calcSelectedTypes);
    const group = (fn) => TYPE_LIST.filter((t) => fn(m[t.en])).map((t) => typeBadgeHtml(t.en)).join(" ") || "-";
    res.innerHTML = `
      <div><b class="text-rose-700">4배 약점:</b> ${group((v) => v >= 4)}</div>
      <div><b class="text-orange-600">2배 약점:</b> ${group((v) => v === 2)}</div>
      <div><b class="text-emerald-700">반감(0.5배):</b> ${group((v) => v === 0.5)}</div>
      <div><b class="text-sky-700">이중반감(0.25배):</b> ${group((v) => v === 0.25)}</div>
      <div><b class="text-slate-600">무효(0배):</b> ${group((v) => v === 0)}</div>
    `;
  }

  // ==================== 4. 실루엣 퀴즈 ====================
  function updateQuizScoreUI() {
    $("quizStreak").textContent = quizStats.streak;
    $("quizBest").textContent = quizStats.best;
    $("quizScore").textContent = quizStats.score;
  }

  function nextQuizQuestion() {
    quizAnswered = false;
    const pool = Object.keys(SEED_NAMES).map(Number);
    const ansId = pool[Math.floor(Math.random() * pool.length)];
    const options = [ansId];
    while (options.length < 4) {
      const r = pool[Math.floor(Math.random() * pool.length)];
      if (!options.includes(r)) options.push(r);
    }
    options.sort(() => Math.random() - 0.5);
    quizCurrent = { ansId, options };

    const img = $("quizImg");
    img.src = spriteUrl(ansId);
    img.classList.add("silhouette");
    $("quizMsg").textContent = "이 포켓몬은 누구일까요?";
    $("btnQuizNext").classList.add("hidden");

    const optEl = $("quizOptions");
    optEl.innerHTML = options.map((id) => `
      <button type="button" data-qopt="${id}" class="btn-tap py-2.5 px-2 rounded-xl border-2 border-violet-200 bg-violet-50 hover:bg-violet-100 text-xs font-extrabold text-slate-800">${getName(id)}</button>
    `).join("");

    optEl.querySelectorAll("[data-qopt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (quizAnswered) return;
        quizAnswered = true;
        const pick = Number(btn.dataset.qopt);
        img.classList.remove("silhouette");
        if (pick === ansId) {
          quizStats.streak++;
          quizStats.score += 10;
          if (quizStats.streak > quizStats.best) quizStats.best = quizStats.streak;
          btn.className = "btn-tap py-2.5 px-2 rounded-xl border-2 border-emerald-500 bg-emerald-500 text-xs font-extrabold text-white";
          $("quizMsg").textContent = `정답! ${getName(ansId)}!`;
        } else {
          quizStats.streak = 0;
          btn.className = "btn-tap py-2.5 px-2 rounded-xl border-2 border-rose-500 bg-rose-500 text-xs font-extrabold text-white";
          $("quizMsg").textContent = `아쉽네요! 정답은 ${getName(ansId)}입니다.`;
        }
        saveQuiz();
        updateQuizScoreUI();
        $("btnQuizNext").classList.remove("hidden");
      });
    });
  }

  // ==================== 5. 태희·태경 비교 ====================
  function renderCompare() {
    document.querySelectorAll("[data-compare-filter]").forEach((btn) => {
      const active = btn.dataset.compareFilter === currentCompareFilter;
      btn.className = `btn-tap shrink-0 px-3 py-1.5 rounded-full border text-xs font-bold ${active ? "bg-pink-500 text-white border-pink-500" : "bg-white text-slate-600 border-slate-200"}`;
    });

    const pT = getProfile("tahee");
    const pG = getProfile("taegyeong");
    const t2g = [], g2t = [], bothMissing = [], bothHave = [];

    for (let id = 1; id <= TOTAL_POKEMON; id++) {
      const hT = isOwned(pT[id]);
      const hG = isOwned(pG[id]);
      if (hT && hG) bothHave.push(id);
      else if (hT && !hG) t2g.push(id);
      else if (!hT && hG) g2t.push(id);
      else bothMissing.push(id);
    }

    const chipList = (arr, color) => arr.length
      ? `<div class="flex flex-wrap gap-1.5 mt-2">${arr.slice(0, 40).map((id) => `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${color}">#${id} ${getName(id)}</span>`).join("")}${arr.length > 40 ? `<span class="text-[11px] text-slate-400">외 ${arr.length - 40}마리</span>` : ""}</div>`
      : `<div class="text-xs text-slate-400 mt-1">해당하는 포켓몬이 없습니다.</div>`;

    const el = $("compareContent");
    if (currentCompareFilter === "all") {
      el.innerHTML = `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div class="bg-white rounded-2xl p-3 border border-pink-200 text-center"><div class="text-[11px] text-slate-500">태희→태경</div><div class="text-lg font-extrabold text-pink-600">${t2g.length}</div></div>
          <div class="bg-white rounded-2xl p-3 border border-amber-200 text-center"><div class="text-[11px] text-slate-500">태경→태희</div><div class="text-lg font-extrabold text-amber-600">${g2t.length}</div></div>
          <div class="bg-white rounded-2xl p-3 border border-emerald-200 text-center"><div class="text-[11px] text-slate-500">함께 보유</div><div class="text-lg font-extrabold text-emerald-600">${bothHave.length}</div></div>
          <div class="bg-white rounded-2xl p-3 border border-slate-200 text-center"><div class="text-[11px] text-slate-500">함께 미보유</div><div class="text-lg font-extrabold text-slate-600">${bothMissing.length}</div></div>
        </div>
        <div class="bg-white rounded-2xl p-3 border border-pink-200"><b class="text-xs text-pink-700">태희 → 태경 교환 가능 (${t2g.length})</b>${chipList(t2g, "bg-pink-50 text-pink-800")}</div>
        <div class="bg-white rounded-2xl p-3 border border-amber-200"><b class="text-xs text-amber-700">태경 → 태희 교환 가능 (${g2t.length})</b>${chipList(g2t, "bg-amber-50 text-amber-800")}</div>
      `;
    } else if (currentCompareFilter === "recommended") {
      el.innerHTML = `
        <div class="bg-white rounded-2xl p-3 border border-pink-200"><b class="text-xs text-pink-700">태희 → 태경 추천 (${t2g.length})</b>${chipList(t2g, "bg-pink-50 text-pink-800")}</div>
        <div class="bg-white rounded-2xl p-3 border border-amber-200"><b class="text-xs text-amber-700">태경 → 태희 추천 (${g2t.length})</b>${chipList(g2t, "bg-amber-50 text-amber-800")}</div>
      `;
    } else if (currentCompareFilter === "t2g") {
      el.innerHTML = `<div class="bg-white rounded-2xl p-3 border border-pink-200"><b class="text-xs text-pink-700">태희 → 태경 교환 가능 (${t2g.length})</b>${chipList(t2g, "bg-pink-50 text-pink-800")}</div>`;
    } else if (currentCompareFilter === "g2t") {
      el.innerHTML = `<div class="bg-white rounded-2xl p-3 border border-amber-200"><b class="text-xs text-amber-700">태경 → 태희 교환 가능 (${g2t.length})</b>${chipList(g2t, "bg-amber-50 text-amber-800")}</div>`;
    } else {
      el.innerHTML = `<div class="bg-white rounded-2xl p-3 border border-slate-200"><b class="text-xs text-slate-700">함께 미보유 (${bothMissing.length})</b>${chipList(bothMissing, "bg-slate-100 text-slate-700")}</div>`;
    }
  }

  // ==================== 부모님 설정 ====================
  function parseBulkIds(text) {
    const out = new Set();
    text.split(/[\s,]+/).forEach((tok) => {
      if (!tok) return;
      const m = tok.match(/^(\d+)-(\d+)$/);
      if (m) {
        const a = Math.max(1, Math.min(TOTAL_POKEMON, Number(m[1])));
        const b = Math.max(1, Math.min(TOTAL_POKEMON, Number(m[2])));
        for (let i = Math.min(a, b); i <= Math.max(a, b); i++) out.add(i);
      } else if (/^\d+$/.test(tok)) {
        const n = Number(tok);
        if (n >= 1 && n <= TOTAL_POKEMON) out.add(n);
      }
    });
    return [...out];
  }

  function applyBulk(flag) {
    const ids = parseBulkIds($("bulkInput").value);
    const field = $("bulkField").value;
    if (!ids.length) return showToast("올바른 번호를 입력해 주세요.");
    ids.forEach((id) => { getRec(id)[field] = flag; });
    saveState(true);
    renderDex();
    showToast(`${ids.length}마리 일괄 ${flag ? "체크" : "해제"} 완료`);
  }

  async function runPreload() {
    preloadAbort = false;
    $("btnPreloadStart").classList.add("hidden");
    $("btnPreloadStop").classList.remove("hidden");
    $("preloadWrap").classList.remove("hidden");
    for (let id = 1; id <= TOTAL_POKEMON; id++) {
      if (preloadAbort) break;
      await fetchMeta(id);
      if (id % 10 === 0 || id === TOTAL_POKEMON) {
        const pct = (id / TOTAL_POKEMON) * 100;
        $("preloadBar").style.width = `${pct}%`;
        $("preloadStatus").textContent = `${id} / ${TOTAL_POKEMON}`;
      }
    }
    $("btnPreloadStart").classList.remove("hidden");
    $("btnPreloadStop").classList.add("hidden");
    renderDex();
    showToast(preloadAbort ? "불러오기를 중지했습니다." : "한글 이름 불러오기 완료!");
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // ==================== 이벤트 바인딩 ====================
  $("btnGlobalShiny").addEventListener("click", () => {
    globalShiny = !globalShiny;
    updateHeaderStats();
    renderDex();
  });
  $("btnOpenParent").addEventListener("click", () => openModal("parentModal"));
  $("btnProfileTahee").addEventListener("click", () => { state.activeProfile = "tahee"; saveState(false); renderDex(); if (currentTab === "compare") renderCompare(); });
  $("btnProfileTaegyeong").addEventListener("click", () => { state.activeProfile = "taegyeong"; saveState(false); renderDex(); if (currentTab === "compare") renderCompare(); });

  document.querySelectorAll("[data-tab]").forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));
  $("searchInput").addEventListener("input", () => { visibleCount = PAGE_SIZE; renderDex(); });
  $("btnClearSearch").addEventListener("click", () => { $("searchInput").value = ""; visibleCount = PAGE_SIZE; renderDex(); });
  ["genFilter", "statusFilter", "typeFilter"].forEach((id) => $(id).addEventListener("change", () => { visibleCount = PAGE_SIZE; renderDex(); }));

  function resetFilters() {
    $("searchInput").value = "";
    $("genFilter").value = "all";
    $("statusFilter").value = "all";
    $("typeFilter").value = "all";
    visibleCount = PAGE_SIZE;
    renderDex();
  }
  $("btnResetFilters").addEventListener("click", resetFilters);
  $("btnEmptyReset").addEventListener("click", resetFilters);
  $("btnLoadMore").addEventListener("click", () => { visibleCount += PAGE_SIZE; renderDex(); });

  // 레이드 탭
  $("btnRaidSubBoss").addEventListener("click", () => { currentRaidSub = "boss"; renderRaid(); });
  $("btnRaidSubWeekly").addEventListener("click", () => { currentRaidSub = "weekly"; renderRaid(); });
  document.querySelectorAll("[data-raid-filter]").forEach((btn) => btn.addEventListener("click", () => {
    currentRaidFilter = btn.dataset.raidFilter;
    renderRaid();
  }));

  // 상성 & 퀴즈 & 비교
  $("btnCalcReset").addEventListener("click", () => { calcSelectedTypes = []; renderTypeCalc(); });
  $("btnQuizCry").addEventListener("click", () => { if (quizCurrent) new Audio(cryUrl(quizCurrent.ansId)).play().catch(() => {}); });
  $("btnQuizNext").addEventListener("click", nextQuizQuestion);
  document.querySelectorAll("[data-compare-filter]").forEach((btn) => btn.addEventListener("click", () => {
    currentCompareFilter = btn.dataset.compareFilter;
    renderCompare();
  }));

  // 상세 모달 버튼
  $("btnDetailViewNormal").addEventListener("click", () => { detailViewShiny = false; renderDetailModal(); });
  $("btnDetailViewShiny").addEventListener("click", () => { detailViewShiny = true; renderDetailModal(); });
  $("btnDetailFavorite").addEventListener("click", () => { const r = getRec(currentDetailId); r.favorite = !r.favorite; saveState(true); renderDetailModal(); renderDex(); });
  $("btnDetailCry").addEventListener("click", () => new Audio(cryUrl(currentDetailId)).play().catch(() => {}));
  $("btnDetailCatchNormal").addEventListener("click", () => { const r = getRec(currentDetailId); r.normal = !r.normal; saveState(true); renderDetailModal(); renderDex(); });
  $("btnDetailCatchShiny").addEventListener("click", () => { const r = getRec(currentDetailId); r.shiny = !r.shiny; saveState(true); renderDetailModal(); renderDex(); });
  $("btnDetailCatchShadow").addEventListener("click", () => { const r = getRec(currentDetailId); r.shadow = !r.shadow; saveState(true); renderDetailModal(); renderDex(); });
  $("detailCpInput").addEventListener("change", () => { getRec(currentDetailId).cp = Number($("detailCpInput").value) || 0; saveState(true); });
  $("detailStarSelect").addEventListener("change", () => { getRec(currentDetailId).star = $("detailStarSelect").value; saveState(true); });
  $("btnDetailPowerDown").addEventListener("click", () => { const r = getRec(currentDetailId); r.power = Math.max(0, (r.power || 0) - 1); saveState(false); renderDetailModal(); });
  $("btnDetailPowerUp").addEventListener("click", () => { const r = getRec(currentDetailId); r.power = Math.min(50, (r.power || 0) + 1); saveState(false); renderDetailModal(); });
  $("btnDetailEvolved").addEventListener("click", () => { const r = getRec(currentDetailId); r.evolved = !r.evolved; saveState(false); renderDetailModal(); });
  $("btnAddInst").addEventListener("click", () => { getRec(currentDetailId).instances.push({ cp: 0, star: "", shiny: false, shadow: false, memo: "" }); saveState(true); renderInstances(getRec(currentDetailId)); renderDex(); });
  $("btnDetailPrev").addEventListener("click", () => openDetailModal(currentDetailId > 1 ? currentDetailId - 1 : TOTAL_POKEMON));
  $("btnDetailNext").addEventListener("click", () => openDetailModal(currentDetailId < TOTAL_POKEMON ? currentDetailId + 1 : 1));

  // 부모님 설정
  $("btnBulkOn").addEventListener("click", () => applyBulk(true));
  $("btnBulkOff").addEventListener("click", () => applyBulk(false));
  $("btnPreloadStart").addEventListener("click", runPreload);
  $("btnPreloadStop").addEventListener("click", () => { preloadAbort = true; });
  $("btnExportCsv").addEventListener("click", () => {
    const p = getProfile();
    const rows = ["번호,이름,일반,이로치,그림자,CP,성급,즐겨찾기"];
    for (let id = 1; id <= TOTAL_POKEMON; id++) {
      const r = p[id] || {};
      rows.push(`${id},"${getName(id)}",${r.normal ? 1 : 0},${r.shiny ? 1 : 0},${r.shadow ? 1 : 0},${r.cp || 0},${r.star || ""},${r.favorite ? 1 : 0}`);
    }
    downloadFile("\uFEFF" + rows.join("\n"), `pokebox_${state.activeProfile}.csv`, "text/csv;charset=utf-8");
  });
  $("btnExportJson").addEventListener("click", () => {
    downloadFile(JSON.stringify(state, null, 2), "tt_pokebox_backup.json", "application/json");
  });
  $("inputImportJson").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (parsed && parsed.profiles) {
          state = parsed;
          saveState(true);
          renderDex();
          showToast("백업 복원 완료!");
        }
      } catch {
        showToast("잘못된 JSON 파일입니다.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  });
  $("btnResetProfile").addEventListener("click", () => {
    askConfirm("프로필 초기화", "현재 프로필의 모든 도감 기록을 지우시겠습니까?", () => {
      state.profiles[state.activeProfile] = {};
      saveState(true);
      renderDex();
      showToast("초기화되었습니다.");
    });
  });

  // 모달 닫기 & 확인
  document.querySelectorAll("[data-close]").forEach((btn) => btn.addEventListener("click", () => closeModal(btn.dataset.close)));
  document.querySelectorAll("[data-backdrop='true']").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) m.classList.add("hidden"); }));
  $("btnConfirmCancel").addEventListener("click", () => closeModal("confirmModal"));
  $("btnConfirmOk").addEventListener("click", () => {
    closeModal("confirmModal");
    if (confirmCallback) confirmCallback();
    confirmCallback = null;
  });

  // 초기 실행
  initTypeFilter();
  updateHeaderStats();
  updateTabButtons();
  renderDex();
})();
