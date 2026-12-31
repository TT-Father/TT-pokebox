// firebase-sync.js (TT-pokebox 가족 실시간 공유 모듈)
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  onSnapshot,
  serverTimestamp,
  deleteField
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDLlOFRWuch9IAPaIXBZMyWpYIh-EPd_iA",
  authDomain: "tt-pokebox.firebaseapp.com",
  projectId: "tt-pokebox",
  storageBucket: "tt-pokebox.firebasestorage.app",
  messagingSenderId: "740205426937",
  appId: "1:740205426937:web:d18040ac209b79e3f08a28",
  measurementId: "G-3845QB4XH5"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const CFG_KEY = "tt_family_sync_cfg_v1";
const loadCfg = () => {
  try { return JSON.parse(localStorage.getItem(CFG_KEY)) || {}; }
  catch { return {}; }
};
const saveCfg = (cfg) => localStorage.setItem(CFG_KEY, JSON.stringify(cfg));

const parseNums = (str) => {
  if (!str) return [];
  return [...new Set(
    String(str)
      .split(/[,\s]+/)
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n > 0)
  )].sort((a, b) => a - b);
};

let currentUser = null;
let cfg = loadCfg();
let unsubs = [];
let membersData = [];
let tradesData = [];
let raidsData = [];
let syncTimer = null;

// 스타일 삽입 (컴팩트 UI)
const style = document.createElement("style");
style.textContent = `
  #tt-sync-fab {
    position: fixed; right: 14px; bottom: 16px; z-index: 9998;
    background: #2563eb; color: #fff; border: none; border-radius: 999px;
    padding: 9px 14px; font-size: 12px; font-weight: 700;
    box-shadow: 0 4px 12px rgba(37,99,235,.35); cursor: pointer;
  }
  #tt-sync-modal {
    display: none; position: fixed; inset: 0; z-index: 9999;
    background: rgba(15,23,42,.55); align-items: center; justify-content: center; padding: 12px;
  }
  #tt-sync-modal.open { display: flex; }
  #tt-sync-box {
    width: 100%; max-width: 480px; max-height: 88vh; overflow-y: auto;
    background: #fff; border-radius: 12px; padding: 14px; font-size: 12px; color: #1e293b;
    box-shadow: 0 12px 32px rgba(0,0,0,.22); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }
  .tts-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
  .tts-head h3 { margin: 0; font-size: 14px; }
  .tts-close { border: none; background: #e2e8f0; border-radius: 6px; padding: 4px 8px; cursor: pointer; font-size: 12px; }
  .tts-tabs { display: flex; gap: 4px; margin-bottom: 10px; }
  .tts-tab {
    flex: 1; padding: 6px 4px; border: 1px solid #cbd5e1; background: #f8fafc;
    border-radius: 6px; font-size: 11px; font-weight: 600; cursor: pointer; color: #475569;
  }
  .tts-tab.active { background: #2563eb; color: #fff; border-color: #2563eb; }
  .tts-pane { display: none; }
  .tts-pane.active { display: block; }
  .tts-row { display: flex; gap: 6px; margin-bottom: 6px; align-items: center; }
  .tts-input {
    width: 100%; box-sizing: border-box; padding: 6px 8px; font-size: 12px;
    border: 1px solid #cbd5e1; border-radius: 6px;
  }
  .tts-btn {
    padding: 6px 10px; border: none; border-radius: 6px; font-size: 11px; font-weight: 700;
    cursor: pointer; background: #2563eb; color: #fff; white-space: nowrap;
  }
  .tts-btn.sub { background: #64748b; }
  .tts-btn.ok { background: #16a34a; }
  .tts-btn.del { background: #dc2626; }
  .tts-table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 11px; }
  .tts-table th, .tts-table td {
    border: 1px solid #e2e8f0; padding: 4px 6px; text-align: left;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 120px;
  }
  .tts-table th { background: #f1f5f9; }
  .tts-badge { display: inline-block; padding: 1px 5px; border-radius: 4px; font-size: 10px; font-weight: 700; }
  .tts-b-pending { background: #fef3c7; color: #92400e; }
  .tts-b-accepted { background: #dcfce7; color: #166534; }
  .tts-b-done { background: #e2e8f0; color: #475569; }
  .tts-card {
    border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px; margin-top: 6px; background: #f8fafc;
  }
  .tts-status { font-size: 11px; color: #64748b; margin-top: 4px; }
`;
document.head.appendChild(style);

// UI 생성
const fab = document.createElement("button");
fab.id = "tt-sync-fab";
fab.textContent = "가족 공유";
document.body.appendChild(fab);

const modal = document.createElement("div");
modal.id = "tt-sync-modal";
modal.innerHTML = `
  <div id="tt-sync-box">
    <div class="tts-head">
      <h3>가족 공유 (비교 · 교환 · 레이드)</h3>
      <button class="tts-close" id="tts-close">닫기</button>
    </div>
    <div class="tts-tabs">
      <button class="tts-tab active" data-tab="cfg">설정·내정보</button>
      <button class="tts-tab" data-tab="members">구성원</button>
      <button class="tts-tab" data-tab="trades">교환</button>
      <button class="tts-tab" data-tab="raids">레이드</button>
    </div>

    <div class="tts-pane active" id="tts-pane-cfg">
      <div class="tts-row">
        <input class="tts-input" id="tts-code" placeholder="가족 코드 (6자 이상, 예: KANG27)" />
      </div>
      <div class="tts-row">
        <input class="tts-input" id="tts-nick" placeholder="닉네임 (예: 아빠, 엄마, 태희, 태경)" />
      </div>
      <div class="tts-row">
        <input class="tts-input" id="tts-caught" placeholder="보유 도감 번호 (예: 1, 4, 25, 150)" />
      </div>
      <div class="tts-row">
        <input class="tts-input" id="tts-shiny" placeholder="이로치 번호 (예: 25, 133)" />
      </div>
      <div class="tts-row">
        <input class="tts-input" id="tts-out" placeholder="교환 가능(줄 수 있음) 번호" />
      </div>
      <div class="tts-row">
        <input class="tts-input" id="tts-in" placeholder="구하는(받고 싶은) 번호" />
      </div>
      <div class="tts-row">
        <button class="tts-btn" id="tts-save-btn">저장 및 실시간 연결</button>
      </div>
      <div class="tts-status" id="tts-conn-status">상태: 연결 대기 중</div>
    </div>

    <div class="tts-pane" id="tts-pane-members">
      <div id="tts-members-list">가족 코드를 먼저 저장해 주세요.</div>
    </div>

    <div class="tts-pane" id="tts-pane-trades">
      <div class="tts-row">
        <input class="tts-input" id="tts-tr-to" placeholder="대상 닉네임" />
        <input class="tts-input" id="tts-tr-offer" placeholder="줄 번호" />
        <input class="tts-input" id="tts-tr-req" placeholder="받을 번호" />
        <button class="tts-btn" id="tts-tr-add">제안</button>
      </div>
      <div id="tts-trades-list"></div>
    </div>

    <div class="tts-pane" id="tts-pane-raids">
      <div class="tts-row">
        <input class="tts-input" id="tts-rd-boss" placeholder="보스명 (예: 레쿠쟈)" />
        <input class="tts-input" id="tts-rd-time" placeholder="일시 (예: 1/6 18:00)" />
        <button class="tts-btn" id="tts-rd-add">등록</button>
      </div>
      <div id="tts-raids-list"></div>
    </div>
  </div>
`;
document.body.appendChild(modal);

const $ = (id) => document.getElementById(id);

// 초기값 채우기
$("tts-code").value = cfg.familyCode || "";
$("tts-nick").value = cfg.nickname || "";
$("tts-caught").value = (cfg.caught || []).join(", ");
$("tts-shiny").value = (cfg.shiny || []).join(", ");
$("tts-out").value = (cfg.tradeOut || []).join(", ");
$("tts-in").value = (cfg.tradeIn || []).join(", ");

fab.addEventListener("click", () => modal.classList.add("open"));
$("tts-close").addEventListener("click", () => modal.classList.remove("open"));
modal.addEventListener("click", (e) => {
  if (e.target === modal) modal.classList.remove("open");
});

document.querySelectorAll(".tts-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tts-tab").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tts-pane").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    $("tts-pane-" + btn.dataset.tab).classList.add("active");
  });
});

function setStatus(msg) {
  $("tts-conn-status").textContent = "상태: " + msg;
}

function clearUnsubs() {
  unsubs.forEach((fn) => fn());
  unsubs = [];
}

function renderMembers() {
  const el = $("tts-members-list");
  if (!membersData.length) {
    el.innerHTML = "<div class='tts-status'>아직 등록된 가족 구성원이 없습니다.</div>";
    return;
  }
  const rows = membersData.map((m) => `
    <tr>
      <td><b>${m.nickname || "익명"}</b></td>
      <td>${(m.caught || []).length}종</td>
      <td>${(m.shiny || []).length}종</td>
      <td title="${(m.tradeOut || []).join(", ")}">${(m.tradeOut || []).join(",") || "-"}</td>
      <td title="${(m.tradeIn || []).join(", ")}">${(m.tradeIn || []).join(",") || "-"}</td>
    </tr>
  `).join("");
  el.innerHTML = `
    <table class="tts-table">
      <thead><tr><th>닉네임</th><th>보유</th><th>이로치</th><th>줄 수 있음</th><th>구함</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function renderTrades() {
  const el = $("tts-trades-list");
  if (!tradesData.length) {
    el.innerHTML = "<div class='tts-status'>등록된 교환 제안이 없습니다.</div>";
    return;
  }
  el.innerHTML = tradesData.map((t) => {
    const bCls = t.status === "accepted" ? "tts-b-accepted" : (t.status === "done" ? "tts-b-done" : "tts-b-pending");
    const sLabel = t.status === "accepted" ? "수락됨" : (t.status === "done" ? "완료" : "대기중");
    return `
      <div class="tts-card">
        <div class="tts-row" style="justify-content:space-between;margin-bottom:4px;">
          <span><b>${t.fromName}</b> → <b>${t.toName}</b></span>
          <span class="tts-badge ${bCls}">${sLabel}</span>
        </div>
        <div>줄 포켓몬: #${t.offerId} / 받을 포켓몬: #${t.requestId}</div>
        <div class="tts-row" style="margin-top:6px;margin-bottom:0;">
          ${t.status === "pending" ? `<button class="tts-btn ok" data-act="accept" data-id="${t.id}">수락</button>` : ""}
          ${t.status !== "done" ? `<button class="tts-btn sub" data-act="done" data-id="${t.id}">완료</button>` : ""}
          <button class="tts-btn del" data-act="del" data-id="${t.id}">삭제</button>
        </div>
      </div>
    `;
  }).join("");

  el.querySelectorAll("button[data-act]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!cfg.familyCode) return;
      const ref = doc(db, "families", cfg.familyCode, "trades", btn.dataset.id);
      if (btn.dataset.act === "accept") await updateDoc(ref, { status: "accepted" });
      if (btn.dataset.act === "done") await updateDoc(ref, { status: "done" });
      if (btn.dataset.act === "del") await deleteDoc(ref);
    });
  });
}

function renderRaids() {
  const el = $("tts-raids-list");
  if (!raidsData.length) {
    el.innerHTML = "<div class='tts-status'>예정된 레이드 파티가 없습니다.</div>";
    return;
  }
  const myUid = currentUser?.uid;
  el.innerHTML = raidsData.map((r) => {
    const members = r.members || {};
    const names = Object.values(members).map((v) => v.name).join(", ") || "없음";
    const joined = myUid && Boolean(members[myUid]);
    return `
      <div class="tts-card">
        <div class="tts-row" style="justify-content:space-between;margin-bottom:4px;">
          <span><b>${r.bossName}</b> (${r.schedule})</span>
          <span class="tts-status" style="margin:0;">주최: ${r.hostName}</span>
        </div>
        <div>참여자(${Object.keys(members).length}): ${names}</div>
        <div class="tts-row" style="margin-top:6px;margin-bottom:0;">
          <button class="tts-btn ${joined ? "sub" : "ok"}" data-ract="${joined ? "leave" : "join"}" data-id="${r.id}">
            ${joined ? "참여 취소" : "참여하기"}
          </button>
          <button class="tts-btn del" data-ract="del" data-id="${r.id}">삭제</button>
        </div>
      </div>
    `;
  }).join("");

  el.querySelectorAll("button[data-ract]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!cfg.familyCode || !currentUser) return;
      const ref = doc(db, "families", cfg.familyCode, "raids", btn.dataset.id);
      if (btn.dataset.ract === "join") {
        await updateDoc(ref, {
          [`members.${currentUser.uid}`]: { name: cfg.nickname || "익명" }
        });
      } else if (btn.dataset.ract === "leave") {
        await updateDoc(ref, {
          [`members.${currentUser.uid}`]: deleteField()
        });
      } else if (btn.dataset.ract === "del") {
        await deleteDoc(ref);
      }
    });
  });
}

function subscribeFamily(familyCode) {
  clearUnsubs();
  if (!currentUser || !familyCode || familyCode.length < 6) return;

  unsubs.push(
    onSnapshot(collection(db, "families", familyCode, "members"), (snap) => {
      membersData = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderMembers();
    }, (err) => setStatus("구성원 구독 오류: " + err.message))
  );

  unsubs.push(
    onSnapshot(collection(db, "families", familyCode, "trades"), (snap) => {
      tradesData = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderTrades();
    }, (err) => setStatus("교환 구독 오류: " + err.message))
  );

  unsubs.push(
    onSnapshot(collection(db, "families", familyCode, "raids"), (snap) => {
      raidsData = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderRaids();
    }, (err) => setStatus("레이드 구독 오류: " + err.message))
  );

  setStatus(`연결됨 (${familyCode})`);
}

async function pushMySnapshot(override) {
  if (!currentUser || !cfg.familyCode || cfg.familyCode.length < 6) return;
  const payload = {
    nickname: override?.nickname ?? cfg.nickname ?? "익명",
    caught: override?.caught ?? cfg.caught ?? [],
    shiny: override?.shiny ?? cfg.shiny ?? [],
    tradeOut: override?.tradeOut ?? cfg.tradeOut ?? [],
    tradeIn: override?.tradeIn ?? cfg.tradeIn ?? [],
    updatedAt: serverTimestamp()
  };
  await setDoc(doc(db, "families", cfg.familyCode, "members", currentUser.uid), payload, { merge: true });
}

$("tts-save-btn").addEventListener("click", async () => {
  const code = $("tts-code").value.trim().toUpperCase();
  if (code.length < 6) {
    alert("가족 코드는 6자 이상 입력해 주세요.");
    return;
  }
  cfg = {
    familyCode: code,
    nickname: $("tts-nick").value.trim() || "익명",
    caught: parseNums($("tts-caught").value),
    shiny: parseNums($("tts-shiny").value),
    tradeOut: parseNums($("tts-out").value),
    tradeIn: parseNums($("tts-in").value)
  };
  saveCfg(cfg);
  try {
    subscribeFamily(cfg.familyCode);
    await pushMySnapshot();
    setStatus(`저장 및 동기화 완료 (${cfg.familyCode})`);
  } catch (e) {
    setStatus("저장 오류: " + e.message);
  }
});

$("tts-tr-add").addEventListener("click", async () => {
  if (!currentUser || !cfg.familyCode) return alert("먼저 설정 탭에서 가족 코드를 저장해 주세요.");
  const toName = $("tts-tr-to").value.trim();
  const offerId = parseInt($("tts-tr-offer").value, 10);
  const requestId = parseInt($("tts-tr-req").value, 10);
  if (!toName || !Number.isFinite(offerId) || !Number.isFinite(requestId)) {
    return alert("대상 닉네임, 줄 번호, 받을 번호를 모두 입력해 주세요.");
  }
  await addDoc(collection(db, "families", cfg.familyCode, "trades"), {
    fromUid: currentUser.uid,
    fromName: cfg.nickname || "익명",
    toName,
    offerId,
    requestId,
    status: "pending",
    createdAt: serverTimestamp()
  });
  $("tts-tr-offer").value = "";
  $("tts-tr-req").value = "";
});

$("tts-rd-add").addEventListener("click", async () => {
  if (!currentUser || !cfg.familyCode) return alert("먼저 설정 탭에서 가족 코드를 저장해 주세요.");
  const bossName = $("tts-rd-boss").value.trim();
  const schedule = $("tts-rd-time").value.trim();
  if (!bossName || !schedule) return alert("보스명과 일시를 입력해 주세요.");
  await addDoc(collection(db, "families", cfg.familyCode, "raids"), {
    bossName,
    schedule,
    hostName: cfg.nickname || "익명",
    members: { [currentUser.uid]: { name: cfg.nickname || "익명" } },
    createdAt: serverTimestamp()
  });
  $("tts-rd-boss").value = "";
  $("tts-rd-time").value = "";
});

// 외부 app.js 연동용 전역 API (2초 디바운스)
window.TTFamilySync = {
  scheduleMemberSync(partial) {
    cfg = { ...cfg, ...partial };
    saveCfg(cfg);
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { pushMySnapshot().catch(console.error); }, 2000);
  }
};

// 익명 로그인 자동 시작
onAuthStateChanged(auth, (user) => {
  if (user) {
    currentUser = user;
    if (cfg.familyCode && cfg.familyCode.length >= 6) {
      subscribeFamily(cfg.familyCode);
    }
  } else {
    signInAnonymously(auth).catch((err) => setStatus("인증 오류: " + err.message));
  }
});
