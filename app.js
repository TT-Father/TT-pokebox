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
  const DEF_CHART
