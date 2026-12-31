const STORAGE_KEY = "tt_pokedex_data_v1";
const MEMO_KEY = "tt_raid_memos_v1";

const DEFAULT_POKEMON = [
  { id: 1, name: "이상해씨" }, { id: 4, name: "파이리" }, { id: 7, name: "꼬부기" },
  { id: 25, name: "피카츄" }, { id: 94, name: "팬텀" }, { id: 130, name: "갸라도스" },
  { id: 133, name: "이브이" }, { id: 143, name: "잠만보" }, { id: 149, name: "망나뇽" },
  { id: 150, name: "뮤츠" }, { id: 248, name: "마기라스" }, { id: 249, name: "루기아" },
  { id: 250, name: "칠색조" }, { id: 282, name: "가디안" }, { id: 373, name: "보만다" },
  { id: 376, name: "메타그로스" }, { id: 382, name: "가이오가" }, { id: 383, name: "그란돈" },
  { id: 384, name: "레쿠쟈" }, { id: 445, name: "한카리아스" }, { id: 448, name: "루카리오" },
  { id: 473, name: "맘모꾸리" }, { id: 483, name: "디아루가" }, { id: 484, name: "펄기아" },
  { id: 487, name: "기라티나" }, { id: 643, name: "레시라무" }, { id: 644, name: "제크로무" },
  { id: 658, name: "개굴닌자" }, { id: 791, name: "솔가레오" }, { id: 792, name: "루나아라" }
];

const TYPES = [
  "노말", "불꽃", "물", "전기", "풀", "얼음", "격투", "독", "땅",
  "비행", "에스퍼", "벌레", "바위", "고스트", "드래곤", "악", "강철", "페어리"
];

// 방어 타입 기준 약점/내성 표 (포켓몬고 기준: 효과적 1.6, 덜효과 0.625, 이중내성 0.39)
const CHART = {
  노말: { w: ["격투"], r: [], i: ["고스트"] },
  불꽃: { w: ["물", "땅", "바위"], r: ["불꽃", "풀", "얼음", "벌레", "강철", "페어리"], i: [] },
  물: { w: ["전기", "풀"], r: ["불꽃", "물", "얼음", "강철"], i: [] },
  전기: { w: ["땅"], r: ["전기", "비행", "강철"], i: [] },
  풀: { w: ["불꽃", "얼음", "독", "비행", "벌레"], r: ["물", "전기", "풀", "땅"], i: [] },
  얼음: { w: ["불꽃", "격투", "바위", "강철"], r: ["얼음"], i: [] },
  격투: { w: ["비행", "에스퍼", "페어리"], r: ["벌레", "바위", "악"], i: [] },
  독: { w: ["땅", "에스퍼"], r: ["풀", "격투", "독", "벌레", "페어리"], i: [] },
  땅: { w: ["물", "풀", "얼음"], r: ["독", "바위"], i: ["전기"] },
  비행: { w: ["전기", "얼음", "바위"], r: ["풀", "격투", "벌레"], i: ["땅"] },
  에스퍼: { w: ["벌레", "고스트", "악"], r: ["격투", "에스퍼"], i: [] },
  벌레: { w: ["불꽃", "비행", "바위"], r: ["풀", "격투", "땅"], i: [] },
  바위: { w: ["물", "풀", "격투", "땅", "강철"], r: ["노말", "불꽃", "독", "비행"], i: [] },
  고스트: { w: ["고스트", "악"], r: ["독", "벌레"], i: ["노말", "격투"] },
  드래곤: { w: ["얼음", "드래곤", "페어리"], r: ["불꽃", "물", "전기", "풀"], i: [] },
  악: { w: ["격투", "벌레", "페어리"], r: ["고스트", "악"], i: ["에스퍼"] },
  강철: { w: ["불꽃", "격투", "땅"], r: ["노말", "풀", "얼음", "비행", "에스퍼", "벌레", "바위", "드래곤", "강철", "페어리"], i: ["독"] },
  페어리: { w: ["독", "강철"], r: ["격투", "벌레", "악"], i: ["드래곤"] }
};

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (raw && Array.isArray(raw.list)) return raw;
  } catch {}
  return {
    list: DEFAULT_POKEMON,
    records: {}
  };
}

let state = loadState();

function saveState(syncToFamily = true) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  updateSummary();
  if (syncToFamily && window.TTFamilySync) {
    const caught = [], shiny = [], tradeOut = [], tradeIn = [];
    for (const [idStr, rec] of Object.entries(state.records)) {
      const id = Number(idStr);
      if (rec.caught) caught.push(id);
      if (rec.shiny) shiny.push(id);
      if (rec.trade === "out") tradeOut.push(id);
      if (rec.trade === "in") tradeIn.push(id);
    }
    window.TTFamilySync.scheduleMemberSync({ caught, shiny, tradeOut, tradeIn });
  }
}

function getRec(id) {
  if (!state.records[id]) {
    state.records[id] = { caught: false, shiny: false, shadow: false, lucky: false, iv: "", trade: "" };
  }
  return state.records[id];
}

function updateSummary() {
  let caught = 0, shiny = 0;
  for (const r of Object.values(state.records)) {
    if (r.caught) caught++;
    if (r.shiny) shiny++;
  }
  document.getElementById("summary-badge").textContent = `보유 ${caught} / 이로치 ${shiny}`;
}

function renderDex() {
  const q = document.getElementById("search-input").value.trim().toLowerCase();
  const filter = document.getElementById("filter-status").value;
  const tbody = document.getElementById("dex-tbody");

  const filtered = state.list
    .slice()
    .sort((a, b) => a.id - b.id)
    .filter((p) => {
      if (q && !String(p.id).includes(q) && !p.name.toLowerCase().includes(q)) return false;
      const r = getRec(p.id);
      if (filter === "caught") return r.caught;
      if (filter === "missing") return !r.caught;
      if (filter === "shiny") return r.shiny;
      if (filter === "shadow") return r.shadow;
      if (filter === "lucky") return r.lucky;
      if (filter === "tradeOut") return r.trade === "out";
      if (filter === "tradeIn") return r.trade === "in";
      return true;
    });

  tbody.innerHTML = filtered.map((p) => {
    const r = getRec(p.id);
    return `
      <tr>
        <td>${p.id}</td>
        <td title="${p.name}">${p.name}</td>
        <td><button class="chk-btn ${r.caught ? "on" : ""}" data-id="${p.id}" data-k="caught">O</button></td>
        <td><button class="chk-btn shiny ${r.shiny ? "on" : ""}" data-id="${p.id}" data-k="shiny">✨</button></td>
        <td><button class="chk-btn shadow ${r.shadow ? "on" : ""}" data-id="${p.id}" data-k="shadow">S</button></td>
        <td><button class="chk-btn lucky ${r.lucky ? "on" : ""}" data-id="${p.id}" data-k="lucky">L</button></td>
        <td>
          <select class="iv-sel" data-id="${p.id}" data-k="iv">
            <option value="" ${r.iv === "" ? "selected" : ""}>-</option>
            <option value="0" ${r.iv === "0" ? "selected" : ""}>0성</option>
            <option value="1" ${r.iv === "1" ? "selected" : ""}>1성</option>
            <option value="2" ${r.iv === "2" ? "selected" : ""}>2성</option>
            <option value="3" ${r.iv === "3" ? "selected" : ""}>3성</option>
            <option value="4" ${r.iv === "4" ? "selected" : ""}>4성</option>
          </select>
        </td>
        <td>
          <select class="tr-sel" data-id="${p.id}" data-k="trade">
            <option value="" ${r.trade === "" ? "selected" : ""}>-</option>
            <option value="out" ${r.trade === "out" ? "selected" : ""}>줄수</option>
            <option value="in" ${r.trade === "in" ? "selected" : ""}>구함</option>
          </select>
        </td>
      </tr>
    `;
  }).join("");

  tbody.querySelectorAll(".chk-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const k = btn.dataset.k;
      const r = getRec(id);
      r[k] = !r[k];
      if (k !== "caught" && r[k]) r.caught = true;
      saveState(true);
      renderDex();
    });
  });

  tbody.querySelectorAll("select").forEach((sel) => {
    sel.addEventListener("change", () => {
      const r = getRec(sel.dataset.id);
      r[sel.dataset.k] = sel.value;
      saveState(true);
    });
  });
}

// 탭 전환
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-pane").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
  });
});

document.getElementById("search-input").addEventListener("input", renderDex);
document.getElementById("filter-status").addEventListener("change", renderDex);
document.getElementById("add-btn").addEventListener("click", () => {
  const id = parseInt(document.getElementById("add-id").value, 10);
  const name = document.getElementById("add-name").value.trim();
  if (!id || !name) return alert("번호와 이름을 모두 입력해 주세요.");
  const exists = state.list.find((p) => p.id === id);
  if (exists) exists.name = name;
  else state.list.push({ id, name });
  saveState(false);
  renderDex();
  document.getElementById("add-id").value = "";
  document.getElementById("add-name").value = "";
});

// 상성 계산기
function initTypeCalc() {
  const s1 = document.getElementById("def-type1");
  const s2 = document.getElementById("def-type2");
  s1.innerHTML = TYPES.map((t) => `<option value="${t}">${t}</option>`).join("");
  s2.innerHTML = `<option value="">없음</option>` + TYPES.map((t) => `<option value="${t}">${t}</option>`).join("");
  s1.value = "드래곤";
  s2.value = "비행";

  const calc = () => {
    const t1 = s1.value;
    const t2 = s2.value === t1 ? "" : s2.value;
    const mult = {};
    TYPES.forEach((atk) => {
      let m = 1;
      [t1, t2].filter(Boolean).forEach((def) => {
        if (CHART[def].w.includes(atk)) m *= 1.6;
        else if (CHART[def].r.includes(atk)) m *= 0.625;
        else if (CHART[def].i.includes(atk)) m *= 0.390625;
      });
      mult[atk] = m;
    });
    const weak2 = TYPES.filter((t) => mult[t] > 2.0);
    const weak1 = TYPES.filter((t) => mult[t] > 1.2 && mult[t] <= 2.0);
    const res = TYPES.filter((t) => mult[t] < 0.8);
    const chips = (arr, cls) => arr.length ? arr.map((t) => `<span class="t-chip ${cls}">${t}</span>`).join("") : "-";
    document.getElementById("type-result").innerHTML = `
      <div class="type-group"><b>이중 약점 (2.56x):</b> ${chips(weak2, "t-weak")}</div>
      <div class="type-group"><b>약점 (1.6x):</b> ${chips(weak1, "t-weak")}</div>
      <div class="type-group"><b>내성:</b> ${chips(res, "t-res")}</div>
    `;
  };
  s1.addEventListener("change", calc);
  s2.addEventListener("change", calc);
  calc();
}

// 레이드 개인 메모
function renderMemos() {
  const memos = JSON.parse(localStorage.getItem(MEMO_KEY) || "[]");
  const el = document.getElementById("raid-memo-list");
  el.innerHTML = memos.map((m, i) => `
    <div class="memo-item">
      <span>${m}</span>
      <button class="memo-del" data-i="${i}">삭제</button>
    </div>
  `).join("");
  el.querySelectorAll(".memo-del").forEach((btn) => {
    btn.addEventListener("click", () => {
      memos.splice(Number(btn.dataset.i), 1);
      localStorage.setItem(MEMO_KEY, JSON.stringify(memos));
      renderMemos();
    });
  });
}

document.getElementById("raid-save-btn").addEventListener("click", () => {
  const v = document.getElementById("raid-memo").value.trim();
  if (!v) return;
  const memos = JSON.parse(localStorage.getItem(MEMO_KEY) || "[]");
  memos.unshift(v);
  localStorage.setItem(MEMO_KEY, JSON.stringify(memos));
  document.getElementById("raid-memo").value = "";
  renderMemos();
});

updateSummary();
renderDex();
initTypeCalc();
renderMemos();
