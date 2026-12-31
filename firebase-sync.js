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

// 스타일 삽입 (컴팩트 UI, 모바일 하단 네비 회피)
const style = document.createElement("style");
style.textContent = `
  #tt-sync-fab {
    position: fixed; right: 14px; bottom: 76px; z-index: 9998;
    background: #2563eb; color: #fff; border: none; border-radius: 999px;
    padding: 9px 14px; font-size: 12px; font-weight: 700;
    box-shadow: 0 4px 12px rgba(37,99,235,.35); cursor: pointer;
  }
  @media (min-width: 768px) {
    #tt-sync-fab { bottom: 20px; }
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
  .tts-head h3 { margin: 0; font-size: 14px; font-weight: 700; }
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

document.querySelectorAll
