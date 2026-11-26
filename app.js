(() => {
  "use strict";

  const data = window.EXAM_DATA;
  Object.assign(data.glossary, window.HISTORICAL_GLOSSARY || {});
  Object.assign(data.glossary, window.DOCX_GLOSSARY || {});
  const supplements = window.EXAM_SUPPLEMENTS || {};
  const offlineDictionary = window.OFFLINE_DICTIONARY || {};
  const clozeFallbackTranslations = window.CLOZE_FALLBACK_TRANSLATIONS || {};
  const offlinePhraseIndex = {};
  Object.entries(offlineDictionary).forEach(([phrase, entry]) => {
    if (!entry.phrase || !entry.senses?.length) return;
    phrase.split(/\s+/).map(normalizeWord).filter(Boolean).forEach(word => {
      (offlinePhraseIndex[word] ||= []).push(phrase);
    });
  });
  const exams = {...(window.HISTORICAL_EXAMS || {}), ...(window.DOCX_EXAMS || {}), "2025": {year: 2025, sections: data.sections, source: "2025年全国硕士研究生招生考试英语（一）试题"}};
  Object.entries(window.PARAGRAPH_TRANSLATIONS || {}).forEach(([year, sections]) => {
    const exam = exams[year];
    if (!exam) return;
    Object.entries(sections).forEach(([sectionIndex, paragraphs]) => {
      const section = exam.sections?.[Number(sectionIndex)];
      if (!section) return;
      Object.entries(paragraphs).forEach(([paragraphIndex, translation]) => {
        const paragraph = section.paragraphs?.[Number(paragraphIndex)];
        if (paragraph?.en && !paragraph.zh && translation) paragraph.zh = translation;
      });
    });
  });
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const paper = $("#paper");
  const nav = $("#sectionNav");
  const popover = $("#wordPopover");
  const storageKey = "yanci-2025-vocabulary";
  const phoneticStorageKey = "yanci-phonetic-cache";
  const dictionaryStorageKey = "yanci-dictionary-cache-v4";
  const sentenceTranslationStorageKey = "yanci-sentence-translation-cache";
  const readingPreferencesStorageKey = "yanci-reading-preferences";
  const studyIntervals = [0, 1, 2, 4, 7, 15, 30].map(days => days * 86400000);
  const autoKeyWords = new Set(`abstractly inevitable accumulation associated decline possibility lifestyle immunity excess attributable aerobic mediterranean processed justify fares grimly ritual imposing burden inflation successive subsidise commute stockbroker travails infrastructure trumpeting substantial compensation disruption pledged indefinitely cramped incompetently nationalisation vengeance deforestation turnaround antipoverty conditional inequality alleviation degradation causality instituted tropical satellite makeshift inclement harvests transferability commonalities historian reevaluate preoccupied ancestors prudery portraiture sitters stiffly absently exposure notoriously daguerreotype limbs contemplate instantaneous spontaneous dignity cheesy maxim dentistry hygiene toothy gnashers tramps damning broadband advocates incentive affiliated lifeblood pushback regulatory resolution neutrality eliminated authority conglomerate expense imposed caps unanimously upheld deregulating concurring unhinged intervene anachronism preempt undermine abdication meddling sinister upend automation impending unconscious bias analytics optimize outperform premiums assess watershed enrollment fascism expansion manifests proportion peculiar governance socialization faculty predominantly postgraduate norms apprenticeship empowerment caravanserais roadside inns enclosed pilgrims merchant restoration thieves subjected strategically informal commodities wares ruins sympathises sector resisting standards panic dispute dismiss misguided strategist policymakers curricula prominent consensus slanted sponsored regulate rentals inventory urgency developers swaths vacancy unchecked legislature coalition affordable cyclical crux bypass mandates levy registration retailer thriller standoff credit retiring spokesperson availability stock surpassed midlist merger unaligned bidding advances conformity concentration cartels agencies clout negotiate consolidating plurality casualty recordkeepers perceived citations accumulates prestige conspire inflate algorithm suspicious disproportionately predatory consultancies contributors outlets accrue insidious rampant criterion malpractice oblige renowned landscape iconic expedition basin meteorologist zoologist mineralogist preserving exploiting settlers conservation magnificence vivid capitalize reproductions visualization collodion portable darkroom crude majestic portraits traversed flora fauna entourage astounding legislation designation preferences celebrities emotionally subsequent interpersonal creativity narrative simulate accessible regulated automated restricted nonintrusive banners frequency sensitive critical`.split(/\s+/));
  const examPhrases = ["have to do with", "levels out", "be associated with", "be attributable to", "as the years went by", "on the grounds that", "bear the cost", "with a vengeance", "in short order", "break the cycle of", "be correlated with", "cause and effect", "regardless of", "make up", "allude to", "at the expense of", "in the wake of", "once and for all", "in relation to", "cut down on", "give rise to", "place strains on", "as well as", "apart from", "instead of", "such as", "along with", "so that", "even if", "in case", "as a result", "with regard to", "in spite of", "in line with", "stock up on", "take off", "buy up", "make money off", "rein in", "do one's utmost", "rely on", "in terms of", "take on", "steer clear of", "rather than", "capitalize on", "in quick succession", "play a key role", "put out", "lead to"];

  // ── 两档标亮词表（highlight-lexicon.js：2010—2025 全语料统计 + 离线词典分级生成） ──
  const highlightLexicon = window.HIGHLIGHT_LEXICON || {};
  const splitLexicon = value => String(value || "").split(/\s+/).filter(Boolean);
  const coreLexicon = new Set(splitLexicon(highlightLexicon.core));
  const hardLexicon = new Set(splitLexicon(highlightLexicon.hard));
  const beWordForms = new Set(["be", "am", "is", "are", "was", "were", "been", "being"]);
  const possessiveWordForms = new Set(["one's", "my", "your", "his", "her", "its", "our", "their"]);
  const phraseFormCache = new Map();
  const phraseIndex = new Map();
  function phraseWordForms(word) {
    if (beWordForms.has(word)) return beWordForms;
    if (possessiveWordForms.has(word)) return possessiveWordForms;
    let forms = phraseFormCache.get(word);
    if (!forms) {
      forms = new Set([word, `${word}s`, `${word}es`, `${word}ed`, `${word}ing`, `${word.replace(/e$/, "")}ing`, `${word.replace(/e$/, "")}ed`]);
      phraseFormCache.set(word, forms);
    }
    return forms;
  }
  function indexPhrase(phrase, tier) {
    const words = String(phrase).toLowerCase().replace(/[’]/g, "'").split(/\s+/).filter(Boolean);
    if (words.length < 2) return;
    const bucket = phraseIndex.get(words[0]) || [];
    bucket.push({words, tier});
    phraseIndex.set(words[0], bucket);
  }
  (highlightLexicon.phrases?.core || []).forEach(phrase => indexPhrase(phrase, "core"));
  (highlightLexicon.phrases?.hard || []).forEach(phrase => indexPhrase(phrase, "hard"));
  examPhrases.forEach(phrase => indexPhrase(phrase, "core"));

  const commonUsage = {
    communities: ["local communities：当地社区", "rural communities：农村社区", "many communities：许多社区", "small communities：小型社区", "religious communities：宗教团体", "community initiatives：社区倡议", "sustainable communities：可持续社区", "community-based prevention：社区预防"],
    community: ["local community：当地社区", "rural community：农村社区", "community services：社区服务", "community initiatives：社区倡议", "community development：社区发展", "community-based prevention：社区预防"],
    survey: ["conduct / carry out a survey：开展调查", "a scientific survey：科学勘察", "survey data：调查数据", "survey results：调查结果", "survey respondents：调查对象", "survey the site / area：勘测现场 / 地区"],
    erode: ["erode trust / confidence：削弱信任 / 信心", "erode the foundation：侵蚀基础", "be eroded by：被……侵蚀", "gradually erode：逐渐削弱"],
    eroded: ["have eroded：已经侵蚀 / 削弱", "be eroded by：被……侵蚀", "eroded a natural barrier：侵蚀了一道天然屏障", "eroded trust / confidence：削弱了信任 / 信心"],
    relatively: ["relatively speaking：相对而言", "relatively easy / inexpensive：相对容易 / 便宜", "relative to：相对于；与……有关"],
    relevant: ["be relevant to：与……有关", "highly / directly relevant：高度 / 直接相关", "relevant information：相关信息"],
    prone: ["be prone to sth / doing：容易……；有……倾向", "error-prone：容易出错的", "accident-prone：易出事故的"],
    ensure: ["ensure that ...：确保……", "ensure the safety / quality of：确保……的安全 / 质量", "ensure access to：确保有机会获得 / 使用……", "ensure compliance with：确保遵守……"],
    available: ["be available to sb：可供某人使用", "be available for：可用于……", "readily / widely available：容易获得 / 广泛可得"],
    alien: ["be alien to：与……格格不入；为……所不熟悉", "alien species：外来物种"],
    suspended: ["suspend sth：暂停 / 中止某事", "be suspended from：被暂停参加；被停职 / 停学", "suspend judgment：暂不作判断", "suspended sentence：缓刑"],
    transferred: ["transfer A to B：把 A 转移到 B", "be transferred to：被调往；被转移到"],
    resumed: ["resume work / talks：恢复工作 / 会谈", "resume doing：重新开始做"],
    canceled: ["cancel an order / appointment：取消订单 / 预约", "be canceled due to：因……被取消"],
    preserved: ["preserve sth from：保护……免受", "well-preserved：保存完好的"],
    preserve: ["preserve cultural heritage：保护文化遗产", "preserve sth from：保护……免受"],
    comprised: ["be comprised of：由……组成", "comprise sth：包含；构成（通常不用 of）"],
    dependent: ["be dependent on：依赖；取决于", "financially dependent：经济上依赖的"],
    robust: ["robust evidence / system：有力证据 / 稳健系统", "robust growth：强劲增长"],
    diverse: ["a diverse range of：多种多样的", "culturally diverse：文化多元的"],
    marginal: ["marginal effect / improvement：轻微影响 / 改善", "marginal cost：边际成本"],
    associated: ["be associated with：与……相关", "associate A with B：把 A 与 B 联系起来"],
    attributable: ["be attributable to：可归因于……", "attribute A to B：把 A 归因于 B"],
    decline: ["a decline in：……的下降", "decline to do：拒绝做", "decline by / to：下降了 / 降至"],
    effect: ["have an effect on：对……有影响", "take effect：生效", "in effect：实际上；生效中"],
    altered: ["alter the way / structure：改变方式 / 结构", "remain largely unaltered：基本保持不变"],
    suggesting: ["suggest that ...：表明 / 建议……", "suggest doing：建议做（不用 suggest to do）"],
    predicting: ["predict that ...：预测……", "be predicted to：据预测将……"],
    isolated: ["be isolated from：与……隔绝", "an isolated incident：孤立事件"],
    under: ["under construction / pressure：在建设中 / 在压力下", "under the surface：在表面之下"],
    via: ["via email / the Internet：通过邮件 / 网络", "travel via：经由……旅行"]
  };
  const localPhonetics = {...(window.OFFLINE_PHONETICS || {}),
    relatively:"/ˈrelətɪvli/", relevant:"/ˈreləvənt/", prone:"/proʊn/", available:"/əˈveɪləbəl/", alien:"/ˈeɪliən/",
    accidentally:"/ˌæksɪˈdentəli/", frequently:"/ˈfriːkwəntli/", gradually:"/ˈɡrædʒuəli/", temporarily:"/ˌtempəˈrerəli/",
    disguised:"/dɪsˈɡaɪzd/", submerged:"/səbˈmɜːrdʒd/", relocated:"/ˌriːloʊˈkeɪtɪd/", isolated:"/ˈaɪsəleɪtɪd/",
    legends:"/ˈledʒəndz/", programs:"/ˈproʊɡræmz/", remains:"/rɪˈmeɪnz/", surroundings:"/səˈraʊndɪŋz/",
    across:"/əˈkrɔːs/", off:"/ɔːf/", under:"/ˈʌndər/", via:"/ˈvaɪə/", currents:"/ˈkɜːrənts/", rivers:"/ˈrɪvərz/", seasons:"/ˈsiːzənz/", winds:"/wɪndz/",
    elevated:"/ˈeləveɪtɪd/", separated:"/ˈsepəreɪtɪd/", comprised:"/kəmˈpraɪzd/", protected:"/prəˈtektɪd/",
    gathering:"/ˈɡæðərɪŋ/", restoring:"/rɪˈstɔːrɪŋ/", updating:"/ˌʌpˈdeɪtɪŋ/", supplying:"/səˈplaɪɪŋ/",
    when:"/wen/", until:"/ənˈtɪl/", after:"/ˈæftər/", once:"/wʌns/", belongings:"/bɪˈlɔːŋɪŋz/", resources:"/ˈriːsɔːrsɪz/", products:"/ˈprɑːdʌkts/", structures:"/ˈstrʌktʃərz/",
    preserve:"/prɪˈzɜːrv/", select:"/sɪˈlekt/", display:"/dɪˈspleɪ/", examining:"/ɪɡˈzæmɪnɪŋ/", despite:"/dɪˈspaɪt/", unlike:"/ˌʌnˈlaɪk/", besides:"/bɪˈsaɪdz/", among:"/əˈmʌŋ/",
    unchallenged:"/ʌnˈtʃælɪndʒd/", unknown:"/ˌʌnˈnoʊn/", unorganized:"/ʌnˈɔːrɡənaɪzd/", undisturbed:"/ˌʌndɪˈstɜːrbd/",
    suspended:"/səˈspendɪd/", transferred:"/trænsˈfɜːrd/", resumed:"/rɪˈzuːmd/", canceled:"/ˈkænsəld/",
    policies:"/ˈpɑːləsiz/", theories:"/ˈθɪəriz/", documents:"/ˈdɑːkjəmənts/", techniques:"/tekˈniːks/",
    ordered:"/ˈɔːrdərd/", provided:"/prəˈvaɪdɪd/", employed:"/ɪmˈplɔɪd/", adjusted:"/əˈdʒʌstɪd/",
    effect:"/ɪˈfekt/", light:"/laɪt/", reality:"/riˈæləti/", mind:"/maɪnd/", crossed:"/krɔːst/", connected:"/kəˈnektɪd/", blocked:"/blɑːkt/", altered:"/ˈɔːltərd/",
    expecting:"/ɪkˈspektɪŋ/", suggesting:"/səˈdʒestɪŋ/", predicting:"/prɪˈdɪktɪŋ/", recalling:"/rɪˈkɔːlɪŋ/",
    robust:"/roʊˈbʌst/", diverse:"/daɪˈvɜːrs/", marginal:"/ˈmɑːrdʒɪnəl/", dependent:"/dɪˈpendənt/"
  };
  const localDefinitions = {
    relatively: [{part:"adverb", text:"To a certain degree when compared with something else; comparatively."}],
    relevant: [{part:"adjective", text:"Closely connected with the subject or situation being discussed."}],
    suspended: [{part:"verb / adjective", text:"Temporarily stopped, delayed, or prevented from continuing or being in force."}],
    survey: [{part:"noun / verb", text:"A detailed examination or investigation; to examine and record the features or opinions of a group, place, or subject."}],
    community: [{part:"noun", text:"A group of people living in the same place or sharing a particular characteristic."}],
    communities: [{part:"plural noun", text:"Groups of people who live in the same area or share common interests, identities, or characteristics."}],
    erode: [{part:"verb", text:"To wear away gradually, or to weaken something such as trust, power, or confidence over time."}],
    eroded: [{part:"verb", text:"Gradually wore away or weakened something over time."}]
  };

  const hashMatch = location.hash.match(/#(20\d{2})-section-(\d+)/);
  let currentYear = hashMatch && exams[hashMatch[1]] ? hashMatch[1] : "2025";
  let currentExam = exams[currentYear];
  let sectionIndex = Math.max(0, Math.min(currentExam.sections.length - 1, hashMatch ? Number(hashMatch[2]) : 0));
  let selectedWord = null;
  let savedWords = loadWords();
  let phoneticCache = loadJson(phoneticStorageKey);
  let dictionaryCache = loadJson(dictionaryStorageKey);
  let sentenceTranslationCache = loadJson(sentenceTranslationStorageKey);
  const dictionaryRequests = new Map();
  let glossVisible = true;
  let translationVisible = true;
  let paragraphUsageVisibleAll = false;
  let optionTranslationVisible = false;
  let studyQueue = [];
  let studyPosition = 0;
  let dictationQueue = [];
  let dictationPosition = 0;
  let dictationMode = "keyboard";
  let dictationDirection = "zh-en";
  let readingQueue = [];
  let readingPosition = 0;
  let readingActive = false;
  let drawing = false;
  const fontScaleSteps = [0.9, 1, 1.1, 1.2, 1.3];
  const fontScaleLabels = ["较小", "标准", "较大", "大", "特大"];
  let readingPreferences = loadJson(readingPreferencesStorageKey);
  let fontScaleIndex = Math.max(0, fontScaleSteps.indexOf(Number(readingPreferences.fontScale)));
  if (!fontScaleSteps.includes(Number(readingPreferences.fontScale))) fontScaleIndex = 1;
  let darkTheme = readingPreferences.theme === "dark";

  function applyReadingPreferences(shouldSave = false) {
    const scale = fontScaleSteps[fontScaleIndex];
    document.documentElement.style.setProperty("--reading-scale", String(scale));
    document.documentElement.dataset.theme = darkTheme ? "dark" : "light";
    $("#fontSizeValue").textContent = fontScaleLabels[fontScaleIndex];
    $("#fontDecrease").disabled = fontScaleIndex === 0;
    $("#fontIncrease").disabled = fontScaleIndex === fontScaleSteps.length - 1;
    const themeButton = $("#toggleTheme");
    $("span", themeButton).textContent = darkTheme ? "开" : "关";
    themeButton.setAttribute("aria-pressed", String(darkTheme));
    themeButton.setAttribute("aria-label", darkTheme ? "切换到日间模式" : "切换到夜间模式");
    if (shouldSave) {
      readingPreferences = {fontScale: scale, theme: darkTheme ? "dark" : "light"};
      try { localStorage.setItem(readingPreferencesStorageKey, JSON.stringify(readingPreferences)); }
      catch { /* 隐私模式下仍保持本次设置 */ }
    }
  }

  applyReadingPreferences();

  function escapeHtml(value = "") {
    return String(value).replace(/[&<>'"]/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[char]));
  }

  function normalizeWord(word = "") {
    return word.toLowerCase().replace(/[’]/g, "'").replace(/^[^a-z]+|[^a-z-]+$/g, "");
  }

  // 词形还原：与生成词表时的口径一致，避免 -s/-ed/-ing 变形词静默漏标
  function lemmaOf(word = "") {
    const raw = normalizeWord(word);
    if (!raw) return "";
    if (raw.endsWith("'s")) return raw.slice(0, -2);
    if (raw.endsWith("ies") && raw.length > 4) return `${raw.slice(0, -3)}y`;
    if (raw.endsWith("ied") && raw.length > 4) return `${raw.slice(0, -3)}y`;
    const candidates = [];
    if (raw.endsWith("ing") && raw.length > 5) {
      const stem = raw.slice(0, -3);
      candidates.push(stem, `${stem}e`, stem.replace(/([b-df-hj-np-tv-z])\1$/, "$1"));
    }
    if (raw.endsWith("ed") && raw.length > 4) {
      const stem = raw.slice(0, -2);
      candidates.push(stem, `${stem}e`, stem.replace(/([b-df-hj-np-tv-z])\1$/, "$1"));
    }
    if (raw.endsWith("es") && raw.length > 3) candidates.push(raw.slice(0, -2));
    if (raw.endsWith("s") && raw.length > 3 && !raw.endsWith("ss")) candidates.push(raw.slice(0, -1));
    for (const candidate of candidates) {
      if (candidate && getOfflineEntry(candidate)) return candidate;
    }
    if (raw.endsWith("ly") && getOfflineEntry(raw.slice(0, -2))) return raw.slice(0, -2);
    return raw;
  }

  function vocabularyTier(word = "", paragraph = {}) {
    const raw = normalizeWord(word);
    const lemma = lemmaOf(word);
    if (coreLexicon.has(raw) || coreLexicon.has(lemma)) return "core";
    if (hardLexicon.has(raw) || hardLexicon.has(lemma)) return "hard";
    const marked = (paragraph.marked || []).some(item => normalizeWord(item) === raw);
    if (marked || autoKeyWords.has(raw) || autoKeyWords.has(lemma)) return "core";
    return "";
  }

  // 短语命中：按词位匹配，首词允许 be 各式与动词变形，"one's" 允许任意物主代词
  function computePhraseSpans(tokens, extraPhrases = []) {
    const hits = new Map();
    const words = [];
    tokens.forEach((token, index) => {
      if (/^[A-Za-z]/.test(token)) words.push({index, key: normalizeWord(token)});
    });
    const buckets = new Map();
    phraseIndex.forEach((entries, first) => buckets.set(first, [...entries]));
    extraPhrases.forEach(phrase => {
      const parts = String(phrase).toLowerCase().replace(/[’]/g, "'").split(/\s+/).filter(Boolean).map(normalizeWord);
      if (parts.length < 2) return;
      const bucket = buckets.get(parts[0]) || [];
      bucket.push({words: parts, tier: "core"});
      buckets.set(parts[0], bucket);
    });
    for (let position = 0; position < words.length; position++) {
      const candidates = buckets.get(words[position].key);
      if (!candidates) continue;
      candidates.forEach(({words: phraseWords, tier}) => {
        if (position + phraseWords.length > words.length) return;
        let matched = true;
        for (let offset = 0; offset < phraseWords.length; offset++) {
          const key = words[position + offset].key;
          if (offset === 0) {
            if (!phraseWordForms(phraseWords[0]).has(key)) { matched = false; break; }
          } else if (key !== phraseWords[offset]) {
            matched = false;
            break;
          }
        }
        if (!matched) return;
        for (let offset = 0; offset < phraseWords.length; offset++) {
          const tokenIndex = words[position + offset].index;
          const previous = hits.get(tokenIndex);
          if (!previous || (previous !== "hard" && tier === "hard")) hits.set(tokenIndex, tier);
        }
      });
    }
    return hits;
  }

  function usablePhonetic(value = "") {
    return Boolean(value && !/不可用|暂无|加载/.test(value));
  }

  function loadJson(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
  }

  function getOfflineEntry(word = "") {
    const key = String(word).toLowerCase().replace(/[’]/g, "'").trim().replace(/\s+/g, " ");
    return offlineDictionary[key] || null;
  }

  function offlineEntryWithLemma(word = "") {
    const raw = normalizeWord(word);
    const exact = getOfflineEntry(raw);
    if (exact) return exact;
    const candidates = [];
    if (raw.endsWith("'s")) candidates.push(raw.slice(0, -2));
    if (raw.endsWith("ies")) candidates.push(raw.slice(0, -3) + "y");
    if (raw.endsWith("ied")) candidates.push(raw.slice(0, -3) + "y");
    if (raw.endsWith("ing")) {
      const stem = raw.slice(0, -3);
      candidates.push(stem, `${stem}e`, stem.replace(/([b-df-hj-np-tv-z])\1$/, "$1"));
    }
    if (raw.endsWith("ed")) {
      const stem = raw.slice(0, -2);
      candidates.push(stem, raw.slice(0, -1), stem.replace(/([b-df-hj-np-tv-z])\1$/, "$1"));
    }
    if (raw.endsWith("es")) candidates.push(raw.slice(0, -2), raw.slice(0, -1));
    if (raw.endsWith("s")) candidates.push(raw.slice(0, -1));
    if (raw.endsWith("er")) candidates.push(raw.slice(0, -2), raw.slice(0, -1));
    if (raw.endsWith("est")) candidates.push(raw.slice(0, -3), raw.slice(0, -2));
    if (raw.endsWith("ly")) candidates.push(raw.slice(0, -2));
    if (raw.includes("-")) candidates.push(...raw.split("-").reverse());
    for (const candidate of [...new Set(candidates)].filter(Boolean)) {
      const entry = getOfflineEntry(candidate);
      if (entry) return entry;
    }
    return null;
  }

  function compoundPhonetic(word = "") {
    const pieces = normalizeWord(word).split("-").filter(Boolean);
    if (pieces.length < 2) return "";
    const phonetics = pieces.map(piece => localPhonetics[piece] || (getOfflineEntry(piece)?.phonetic ? `/${getOfflineEntry(piece).phonetic.replace(/^\/+|\/+$/g, "")}/` : ""));
    if (phonetics.some(value => !value)) return "";
    return `/${phonetics.map(value => value.replace(/^\/+|\/+$/g, "")).join(" ")}/`;
  }

  function entryChinese(entry) {
    return entry?.senses?.map(item => item.meaning).filter(Boolean).join("；") || "";
  }

  function compactContextMeaning(value = "", limit = 3) {
    const parts = String(value)
      .replace(/[\r\n]+/g, " ")
      .split(/[；;，,]/)
      .map(item => item.trim())
      .filter(Boolean);
    return [...new Set(parts)].slice(0, limit).join("；");
  }

  function lookup(word, local = {}) {
    const raw = normalizeWord(word);
    if (!raw) return "";
    if (local[raw]) return compactContextMeaning(local[raw]);
    if (data.glossary[raw]) return compactContextMeaning(data.glossary[raw]);
    const directEntry = getOfflineEntry(raw);
    if (entryChinese(directEntry)) return compactContextMeaning(entryChinese(directEntry), 1);
    const candidates = [];
    if (raw.endsWith("'s")) candidates.push(raw.slice(0, -2));
    if (raw.endsWith("ies")) candidates.push(raw.slice(0, -3) + "y");
    if (raw.endsWith("es")) candidates.push(raw.slice(0, -2));
    if (raw.endsWith("s")) candidates.push(raw.slice(0, -1));
    if (raw.endsWith("ing")) candidates.push(raw.slice(0, -3), raw.slice(0, -3) + "e");
    if (raw.endsWith("ed")) candidates.push(raw.slice(0, -2), raw.slice(0, -1));
    for (const key of candidates) {
      if (local[key]) return compactContextMeaning(local[key]);
      if (data.glossary[key]) return compactContextMeaning(data.glossary[key]);
      const entry = getOfflineEntry(key);
      if (entryChinese(entry)) return compactContextMeaning(entryChinese(entry), 1);
    }
    return "";
  }

  function wordHTML(word, paragraph = {}, context = "", example = "", exampleTranslation = "", phraseTier = "") {
    const key = normalizeWord(word);
    const meaning = lookup(word, paragraph.gloss || {});
    const tier = vocabularyTier(word, paragraph);
    const saved = Boolean(savedWords[key]);
    const classes = ["word-wrap"];
    if (phraseTier) {
      classes.push("phrase");
      if (phraseTier === "hard") classes.push("hard-phrase");
    } else if (tier === "core") {
      classes.push("marked");
    } else if (tier === "hard") {
      classes.push("hard");
    }
    if (saved) classes.push("saved");
    const className = classes.join(" ");
    return `<span class="${className}" tabindex="0" role="button" data-word="${escapeHtml(word)}" data-key="${escapeHtml(key)}" data-meaning="${escapeHtml(meaning)}" data-context="${escapeHtml(context)}" data-example="${escapeHtml(example)}" data-example-translation="${escapeHtml(exampleTranslation)}"><span class="word">${escapeHtml(word)}</span><span class="gloss">${escapeHtml(meaning)}</span></span>`;
  }

  function renderWords(text, paragraph = {}, context = "", forcedExample = "", forcedExampleTranslation = "") {
    const source = String(text);
    const enrichedParagraph = {...paragraph};
    const sentences = splitSentences(source);
    const chineseSentences = splitChineseSentences(paragraph.zh || "");
    const tokens = String(text).match(/[A-Za-z]+(?:[’'\-][A-Za-z]+)*|\d+(?:[,.]\d+)*(?:st|nd|rd|th)?|[^A-Za-z\d\s]+/g) || [];
    const phraseSpans = computePhraseSpans(tokens, paragraph.phrases || []);
    return tokens.map((token, index) => {
      if (/^[A-Za-z]/.test(token)) {
        const key = normalizeWord(token);
        const sentenceIndex = forcedExample ? -1 : sentences.findIndex(sentence => new RegExp(`\\b${key.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}\\b`, "i").test(sentence));
        const example = forcedExample || sentences[sentenceIndex] || source.slice(0, 420);
        const exampleTranslation = forcedExampleTranslation || (sentenceIndex >= 0 ? chineseSentences[sentenceIndex] || "" : "");
        return wordHTML(token, enrichedParagraph, context, example, exampleTranslation, phraseSpans.get(index) || "");
      }
      if (/^\d/.test(token)) return `<span class="word-wrap"><span class="word">${escapeHtml(token)}</span><span class="gloss"></span></span>`;
      return `<span class="punct">${escapeHtml(token)}</span>`;
    }).join(" ");
  }

  const syntaxSignals = {
    that: "名词性从句或定语从句标记",
    which: "非限定/限定性定语从句标记",
    who: "指人的定语从句标记",
    whose: "所属关系定语从句标记",
    where: "地点状语或定语从句标记",
    when: "时间状语或定语从句标记",
    while: "时间、让步或对比关系",
    although: "让步关系：虽然",
    though: "让步关系：尽管",
    because: "原因关系：因为",
    since: "原因或时间起点",
    if: "条件关系：如果",
    unless: "条件关系：除非",
    whether: "是否；让步选择结构",
    as: "时间、原因、方式或比较关系",
    but: "转折关系",
    and: "并列或递进关系",
    yet: "转折关系",
    however: "转折衔接",
    therefore: "因果结论",
    despite: "让步关系",
    by: "方式；by doing 常表示手段"
  };

  function splitSentences(text) {
    const sourceText = String(text);
    const protectedText = sourceText
      .replace(/\b(?:[A-Za-z]\.){2,}/g, (match, offset) => {
        const followedByNewSentence = /^\s+[A-Z]/.test(sourceText.slice(offset + match.length));
        const body = followedByNewSentence ? match.slice(0, -1) : match;
        return body.replace(/\./g, "§") + (followedByNewSentence ? "." : "");
      })
      .replace(/\b(Mr|Mrs|Ms|Dr|Prof|St|vs|etc)\./gi, match => match.replace(".", "§"));
    return protectedText.match(/[^.!?]+(?:[.!?]+[”"']?|$)/g)?.map(sentence => sentence.replace(/§/g, ".").trim()).filter(Boolean) || [];
  }

  function splitChineseSentences(text) {
    return String(text).match(/[^。！？；]+[。！？；]?/g)?.map(sentence => sentence.trim()).filter(Boolean) || [];
  }

  function sentenceSignals(sentence) {
    const lower = sentence.toLowerCase();
    return Object.keys(syntaxSignals).filter(signal => new RegExp(`\\b${signal}\\b`, "i").test(lower));
  }

  function isLongSentence(sentence) {
    const words = sentence.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || [];
    return words.length >= 25 || (words.length >= 18 && sentenceSignals(sentence).length >= 2);
  }

  function syntaxChunks(sentence) {
    const signals = Object.keys(syntaxSignals).join("|");
    const parts = sentence.split(new RegExp(`(\\b(?:${signals})\\b|[,;:])`, "gi"));
    return parts.map(part => {
      const key = part.toLowerCase();
      return syntaxSignals[key] ? `<em>${escapeHtml(part)}</em>` : escapeHtml(part);
    }).join(" <span aria-hidden=\"true\">｜</span> ");
  }

  function paragraphUsageItems(paragraph) {
    const source = String(paragraph.en || "").toLowerCase().replace(/[’]/g, "'");
    const items = [];
    const add = (english, chinese, score = 0) => {
      if (!english || !chinese) return;
      const normalized = english.toLowerCase().trim();
      if (!source.includes(normalized)) return;
      items.push({english: normalized, chinese: conciseMeaning(chinese), score});
    };
    Object.values(commonUsage).flat().forEach(item => {
      const separator = item.indexOf("：");
      if (separator > 0 && !item.slice(0, separator).includes("/")) add(item.slice(0, separator), item.slice(separator + 1), 100);
    });
    [...(paragraph.phrases || []), ...examPhrases.filter(phrase => source.includes(phrase))].forEach(phrase => {
      const entry = getOfflineEntry(phrase);
      const chinese = entryChinese(entry) || translateCollocation(phrase, {key:"", meaning:""});
      if (chinese) add(phrase, chinese, 90 + (entry?.rank || 0));
    });
    const tokens = (source.match(/[a-z]+(?:['-][a-z]+)*/g) || []).map(normalizeWord);
    for (let size = 4; size >= 2; size -= 1) {
      for (let index = 0; index + size <= tokens.length; index += 1) {
        const phrase = tokens.slice(index, index + size).join(" ");
        const entry = getOfflineEntry(phrase);
        if (entry?.phrase && entry.senses?.length) add(phrase, entryChinese(entry), 50 + size * 3 + (entry.rank || 0));
      }
    }
    if (items.length < 4) {
      for (let index = 0; index + 1 < tokens.length; index += 1) {
        const first = getOfflineEntry(tokens[index]);
        const second = getOfflineEntry(tokens[index + 1]);
        const pattern = (first?.part?.includes("形容词") && second?.part?.includes("名词")) ||
          (first?.part?.includes("副词") && second?.part?.includes("形容词")) ||
          ((first?.part?.includes("动词") || first?.part?.includes("及物动词")) && second?.part?.includes("名词"));
        if (!pattern) continue;
        const phrase = `${tokens[index]} ${tokens[index + 1]}`;
        const chinese = translateCollocation(phrase, {key:"", meaning:""});
        if (chinese) add(phrase, chinese, 20);
      }
    }
    const unique = [];
    const seen = new Set();
    items.sort((a, b) => b.score - a.score || b.english.split(" ").length - a.english.split(" ").length).forEach(item => {
      if (seen.has(item.english) || unique.some(existing => existing.english.includes(item.english) && existing.english !== item.english)) return;
      seen.add(item.english);
      unique.push(item);
    });
    return unique.slice(0, 6);
  }

  function renderParagraphUsage(paragraph) {
    const items = paragraphUsageItems(paragraph);
    if (!items.length) return "";
    const openClass = paragraphUsageVisibleAll ? " open" : "";
    const expanded = String(paragraphUsageVisibleAll);
    const label = paragraphUsageVisibleAll ? "收起本段固定搭配与词汇用法" : "显示本段固定搭配与词汇用法";
    const indicator = paragraphUsageVisibleAll ? "▴" : "▾";
    return `<div class="paragraph-usage-tools${openClass}"><button class="paragraph-usage-toggle" aria-expanded="${expanded}"><span class="usage-toggle-label">${label}</span><span class="usage-indicator" aria-hidden="true">${indicator}</span></button><div class="paragraph-usage-panel"><div class="paragraph-usage"><h4>本段固定搭配与词汇用法</h4>${items.map(item => `<p>• <b>${escapeHtml(item.english)}</b>：${escapeHtml(item.chinese)}</p>`).join("")}</div></div></div>`;
  }

  function setParagraphUsageOpen(tools, open) {
    if (!tools) return;
    tools.classList.toggle("open", open);
    const button = $(".paragraph-usage-toggle", tools);
    if (!button) return;
    button.setAttribute("aria-expanded", String(open));
    $(".usage-toggle-label", button).textContent = open ? "收起本段固定搭配与词汇用法" : "显示本段固定搭配与词汇用法";
    $(".usage-indicator", button).textContent = open ? "▴" : "▾";
  }

  function syncParagraphUsageMaster() {
    const master = $("#toggleParagraphUsage");
    const tools = $$(".paragraph-usage-tools", paper);
    master.disabled = !tools.length;
    if (!tools.length) {
      $("span", master).textContent = "无";
      paragraphUsageVisibleAll = false;
      return;
    }
    const openCount = tools.filter(item => item.classList.contains("open")).length;
    paragraphUsageVisibleAll = openCount === tools.length;
    $("span", master).textContent = paragraphUsageVisibleAll ? "开" : openCount ? "部分" : "关";
  }

  function renderSyntaxTools(paragraph) {
    const longSentences = splitSentences(paragraph.en).filter(isLongSentence);
    if (!longSentences.length) return "";
    const items = longSentences.map(sentence => {
      const signals = sentenceSignals(sentence);
      const signalText = signals.length ? signals.map(signal => `${signal}：${syntaxSignals[signal]}`).join("；") : "以标点和谓语动词划分层次";
      const readingOrder = signals.length
        ? `先读第一个从句标记前的主干，再依次处理 ${signals.join(" → ")} 引出的附加信息，最后把修饰成分放回被修饰对象。`
        : "先找主句的主语和谓语，再处理逗号后的补充、并列或修饰成分。";
      return `<div class="syntax-item"><p class="syntax-sentence">${escapeHtml(sentence)}</p><div class="syntax-grid"><b>结构切分</b><span class="syntax-chunks">${syntaxChunks(sentence)}</span><b>连接信号</b><span>${escapeHtml(signalText)}</span><b>理解顺序</b><span>${escapeHtml(readingOrder)}</span>${paragraph.zh ? `<b>参考理解</b><span>${escapeHtml(paragraph.zh)}</span>` : ""}</div></div>`;
    }).join("");
    return `<div class="sentence-tools"><button class="syntax-toggle" aria-expanded="false">长难句解析 · ${longSentences.length} 句 ▾</button><div class="syntax-panel">${items}</div></div>`;
  }

  function renderQuestion(question, sectionTitle) {
    const options = question.options.map(([letter, en, zh]) => `
      <div class="option ${question.answer && letter === question.answer ? "correct" : ""}">
        <div class="option-en"><strong>[${letter}]</strong> ${renderWords(en, {}, sectionTitle, en, zh || "")}</div>
        ${zh ? `<div class="option-cn">${escapeHtml(zh)}</div>` : ""}
      </div>`).join("");
    return `<article class="question-card">
      <div class="question-stem">${question.n}. ${renderWords(question.stem, {}, sectionTitle, question.stem, question.zh || "")}${question.zh ? `<span class="stem-translation">${escapeHtml(question.zh)}</span>` : ""}</div>
      <div class="options">${options}</div>
      ${question.answer ? `<button class="answer-toggle">查看答案与定位</button><div class="analysis-box"><strong>答案 ${question.answer}</strong>　${escapeHtml(question.explanation || "")}</div>` : ""}
    </article>`;
  }

  function renderPageGallery(pages = [], label = "查看解析原页") {
    if (!pages.length) return "";
    return `<section class="supplement-block">
      <button class="supplement-toggle" aria-expanded="false">${escapeHtml(label)} <span>▾</span></button>
      <div class="supplement-panel analysis-gallery">${pages.map((page, i) => `<img src="${escapeHtml(page)}" alt="${escapeHtml(label)}第 ${i + 1} 页" loading="lazy">`).join("")}</div>
    </section>`;
  }

  function renderAnswerKey(answers = []) {
    if (!answers.length) return "";
    return `<section class="supplement-block answer-key-block">
      <button class="supplement-toggle" aria-expanded="false">查看完形答案 <span>▾</span></button>
      <div class="supplement-panel"><div class="answer-key-grid">${answers.map((answer, i) => `<span><b>${i + 1}</b>${escapeHtml(answer)}</span>`).join("")}</div></div>
    </section>`;
  }

  function stripEmbeddedClozeOptions(text = "") {
    return String(text).replace(/\s+1\s*[.．、]\s*\[\s*A\s*\][\s\S]*$/i, "").trim();
  }

  function renderCloze(section, cloze) {
    let html = "";
    if (cloze.sourcePages?.length) {
      html += `<p class="scan-notice">本年份完形采用真题原页，选项顺序与 PDF 完全一致。</p><div class="scan-stack">${cloze.sourcePages.map((page, i) => `<img class="scan-page" src="${escapeHtml(page)}" alt="${currentYear} 年完形填空第 ${i + 1} 页" loading="lazy">`).join("")}</div>`;
    } else {
      const paragraphs = (section.paragraphs || []).map(paragraph => ({
        ...paragraph,
        en: stripEmbeddedClozeOptions(paragraph.en),
        zh: stripEmbeddedClozeOptions(paragraph.zh)
      })).filter(paragraph => paragraph.en);
      const optionGlossary = (window.CLOZE_TRANSLATIONS || {})[currentYear] || {};
      const passage = cloze.passage || paragraphs.map(item => item.en).join(" ");
      if (paragraphs.length) {
        html += `<div class="cloze-passage passage">${paragraphs.map((paragraph, i) => {
          const enriched = {...paragraph, gloss: {...optionGlossary, ...(paragraph.gloss || {})}};
          return `<article class="para-block"><div class="english-line">${renderWords(paragraph.en, enriched, `${currentYear} · 完形填空`)}</div>${paragraph.zh ? `<p class="translation"><strong>第${i + 1}段译文：</strong>${escapeHtml(paragraph.zh)}</p>` : ""}${renderParagraphUsage(enriched)}${renderSyntaxTools(paragraph)}</article>`;
        }).join("")}</div>`;
      } else if (passage) {
        const passageParagraphs = String(passage).split(/\n\s*\n/).map(en => en.trim()).filter(Boolean);
        html += `<div class="cloze-passage passage">${passageParagraphs.map(en => {
          const paragraph = {en, gloss: optionGlossary};
          return `<article class="para-block"><div class="english-line">${renderWords(en, paragraph, `${currentYear} · 完形填空`)}</div>${renderParagraphUsage(paragraph)}${renderSyntaxTools(paragraph)}</article>`;
        }).join("")}</div>`;
      }
      if (cloze.options?.length) {
        const clozeSentenceRecords = paragraphs.flatMap(paragraph => {
          const english = splitSentences(paragraph.en);
          const chinese = splitChineseSentences(paragraph.zh || "");
          return english.map((sentence, index) => ({sentence, translation: chinese[index] || ""}));
        });
        html += `<div class="cloze-toolbar"><button class="cloze-translation-toggle">${optionTranslationVisible ? "隐藏全部选项中文" : "一键显示全部选项中文"}</button><span>每个选项仍可单独点击查看完整词典卡</span></div><div class="cloze-options" aria-label="完形填空选项">${cloze.options.map(row => `<div class="cloze-row"><b class="cloze-number">${row.n}.</b>${["A", "B", "C", "D"].map(letter => {
          const choice = row.choices[letter] || "";
          const translated = optionGlossary[choice.toLowerCase()] || clozeFallbackTranslations[choice.toLowerCase()] || lookup(choice);
          const answerLetter = cloze.answers?.[row.n - 1];
          const correctChoice = row.choices[answerLetter] || "";
          const escapedCorrect = correctChoice.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
          const sourceRecord = clozeSentenceRecords.find(item => correctChoice && new RegExp(`\\b${escapedCorrect}\\b`, "i").test(item.sentence));
          const sourceSentence = sourceRecord?.sentence || "";
          const optionExample = sourceSentence ? sourceSentence.replace(new RegExp(`\\b${escapedCorrect}\\b`, "i"), choice) : choice;
          return `<div class="cloze-choice"><div><strong>[${letter}]</strong> ${renderWords(choice, {gloss: {...clozeFallbackTranslations, ...optionGlossary}}, `${currentYear} · 完形第 ${row.n} 题`, optionExample, sourceRecord?.translation || "")}${translated ? `<span class="cloze-choice-zh">${escapeHtml(translated)}</span>` : ""}</div></div>`;
        }).join("")}</div>`).join("")}</div>`;
      }
    }
    html += renderAnswerKey(cloze.answers || []);
    html += renderPageGallery(cloze.analysisPages || [], "查看完形答案与解析原页");
    return html;
  }

  function renderTranslationSupplement(supplement) {
    let html = "";
    if (supplement.translationAnswers?.length) {
      html += `<section class="supplement-block"><button class="supplement-toggle" aria-expanded="false">查看翻译参考答案 <span>▾</span></button><div class="supplement-panel model-answer"><ol>${supplement.translationAnswers.map(answer => `<li>${escapeHtml(answer)}</li>`).join("")}</ol></div></section>`;
    }
    html += renderPageGallery(supplement.translationPages || [], "查看翻译答案与解析原页");
    return html;
  }

  function renderWritingSupplement(supplement) {
    let html = "";
    const answers = supplement.writingAnswers;
    if (answers?.partA || answers?.partB) {
      html += `<section class="supplement-block"><button class="supplement-toggle" aria-expanded="false">查看写作参考范文 <span>▾</span></button><div class="supplement-panel model-answer">${answers.partA ? `<h3>Part A</h3><div class="answer-prose">${escapeHtml(answers.partA)}</div>` : ""}${answers.partB ? `<h3>Part B</h3><div class="answer-prose">${escapeHtml(answers.partB)}</div>` : ""}</div></section>`;
    }
    html += renderPageGallery(supplement.writingPages || [], "查看写作答案与解析原页");
    return html;
  }

  function renderWholePaperSupplements(supplement) {
    if (!supplement || (!supplement.cloze?.analysisPages?.length && !supplement.translationPages?.length && !supplement.writingPages?.length)) return "";
    return `<div class="whole-paper-supplements"><h3>对应题型答案与解析</h3>${renderPageGallery(supplement.cloze?.analysisPages || [], "完形填空答案与解析")}${renderPageGallery(supplement.translationPages || [], "翻译答案与解析")}${renderPageGallery(supplement.writingPages || [], "写作答案与范文")}</div>`;
  }

  function renderSection(index, shouldScroll = true) {
    sectionIndex = index;
    const section = currentExam.sections[index];
    location.hash = `${currentYear}-section-${index}`;
    $("#sectionEyebrow").textContent = section.eyebrow;
    $("#sectionTitle").textContent = section.title;
    $("#sectionIntro").textContent = section.intro;
    stopPassageReading();

    const paperHeading = section.kind === "scan" ? section.title : `英语一 ${currentYear} 年 ${section.title}`;
    const paperSubtitle = section.kind === "scan" ? "高清原卷 · 原页浏览" : "逐词精读 · 点击任意单词朗读 · 长难句按需展开";
    let html = `<h2 class="paper-title">${escapeHtml(paperHeading)}</h2><p class="paper-subtitle">${paperSubtitle}</p>`;
    const supplement = supplements[currentYear] || {};
    const isCloze = section.title === "Use of English";
    const isTranslation = /Translation/i.test(section.title);
    const isWriting = section.title === "Writing";
    if (isCloze && supplement.cloze && (supplement.cloze.options?.length || supplement.cloze.sourcePages?.length)) {
      html += renderCloze(section, supplement.cloze);
    } else if (section.kind === "scan") {
      const scanNotice = currentYear === "2023" ? "这份解析版采用双栏英汉对照排版。为避免 PDF 文字层错序，按题型保留高清原页。" : "这份原卷为纯扫描 PDF。为避免 OCR 错字，页面按原貌高清呈现；其余文字版年份可逐词点击与展开长难句。";
      html += `<p class="scan-notice">${scanNotice}</p><div class="scan-stack">${section.pages.map((page, i) => `<img class="scan-page" src="${escapeHtml(page)}" alt="${currentYear} 年真题第 ${i + 1} 页" loading="lazy">`).join("")}</div>`;
    } else {
      html += `<div class="passage">`;
      (section.paragraphs || []).forEach((paragraph, i) => {
        html += `<article class="para-block"><div class="english-line">${renderWords(paragraph.en, paragraph, `${currentYear} · ${section.title}`)}</div>${paragraph.zh ? `<p class="translation"><strong>第${i + 1}段译文：</strong>${escapeHtml(paragraph.zh)}</p>` : ""}${renderParagraphUsage(paragraph)}${renderSyntaxTools(paragraph)}</article>`;
      });
      html += `</div>`;
    }
    if (isTranslation) html += renderTranslationSupplement(supplement);
    if (isWriting) html += renderWritingSupplement(supplement);
    if (section.kind === "scan" && currentExam.sections.length === 1) html += renderWholePaperSupplements(supplement);
    if (section.note && !(isCloze && supplement.cloze?.answers?.length)) html += `<p class="translation"><strong>答案 / 提示：</strong>${escapeHtml(section.note)}</p>`;
    if (section.questions) html += section.questions.map(q => renderQuestion(q, section.title)).join("");
    paper.innerHTML = html;
    renderReadBar(section);
    paper.classList.toggle("hide-gloss", !glossVisible);
    paper.classList.toggle("hide-translation", !translationVisible);
    paper.classList.toggle("show-option-translation", optionTranslationVisible);
    syncParagraphUsageMaster();
    $$(".nav-item").forEach((item, i) => item.classList.toggle("active", i === index));
    $("#prevButton").disabled = index === 0;
    $("#nextButton").disabled = index === currentExam.sections.length - 1;
    $("#progressValue").textContent = "0%";
    closePopover();
    if (shouldScroll) window.scrollTo({top: 0, behavior: "smooth"});
  }

  function buildNav() {
    nav.innerHTML = "";
    let currentGroup = "";
    currentExam.sections.forEach((section, index) => {
      if (section.group !== currentGroup) {
        const label = document.createElement("div");
        label.className = "nav-group";
        label.textContent = section.group;
        nav.appendChild(label);
        currentGroup = section.group;
      }
      const button = document.createElement("button");
      button.className = "nav-item";
      button.innerHTML = `${escapeHtml(section.nav)} <span>${String(index + 1).padStart(2, "0")}</span>`;
      button.addEventListener("click", () => {
        renderSection(index);
        closeCompactPanels();
      });
      nav.appendChild(button);
    });
  }

  function buildYearPicker() {
    const select = $("#yearSelect");
    select.innerHTML = Object.keys(exams).sort((a, b) => Number(b) - Number(a)).map(year => `<option value="${year}" ${year === currentYear ? "selected" : ""}>${year}</option>`).join("");
    $("#yearValue").textContent = currentYear;
  }

  function switchYear(year) {
    if (!exams[year]) return;
    currentYear = year;
    currentExam = exams[year];
    sectionIndex = 0;
    $("#yearValue").textContent = year;
    buildNav();
    renderSection(0);
  }

  function speak(word, onEnd) {
    if (!("speechSynthesis" in window)) {
      showToast("当前浏览器不支持语音朗读");
      return;
    }
    // 单词语音与整篇朗读共用同一个语音引擎，点词前先让整篇朗读体面退出
    if (readActive) stopPassageReading();
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "en-US";
    utterance.rate = readRateValues[readRateIndex];
    utterance.pitch = 1;
    const voices = speechSynthesis.getVoices();
    utterance.voice = voices.find(v => /^en-(GB|US)/.test(v.lang)) || voices.find(v => v.lang.startsWith("en")) || null;
    if (onEnd) {
      utterance.onend = onEnd;
      utterance.onerror = onEnd;
    }
    speechSynthesis.speak(utterance);
    return utterance;
  }

  function offlineDetailsFor(key, word) {
    const exactEntry = getOfflineEntry(word) || getOfflineEntry(key);
    const entry = exactEntry || offlineEntryWithLemma(word) || offlineEntryWithLemma(key);
    if (!entry && !localDefinitions[key]?.length && !localPhonetics[key]) return null;
    const definitions = entry?.definitions?.length ? entry.definitions : [...(localDefinitions[key] || [])];
    return {
      phonetic: localPhonetics[key] || (exactEntry?.phonetic ? `/${exactEntry.phonetic.replace(/^\/+|\/+$/g, "")}/` : compoundPhonetic(word || key)),
      part: entry?.part || "",
      senses: entry?.senses || [],
      definitions,
      examples: [],
      synonyms: []
    };
  }

  function detailsPart(details = {}) {
    return details.part || [...new Set((details.senses || []).map(item => item.pos).filter(Boolean))].join(" / ") || [...new Set((details.definitions || []).map(item => item.part).filter(part => part && part !== "word"))].join(" / ");
  }

  function renderCommonMeanings(details, fallback = "") {
    const senses = details?.senses?.length ? details.senses : (fallback ? [{pos: detailsPart(details) || "常用义", meaning: fallback}] : []);
    return senses.slice(0, 6).map(item => `<div class="meaning-row"><b>${escapeHtml(item.pos || "常用义")}</b><span>${escapeHtml(item.meaning)}</span></div>`).join("");
  }

  function renderPopoverDetails(wordInfo, details) {
    const part = detailsPart(details);
    $("#popoverPartOfSpeech").textContent = part;
    $("#popoverPhonetic").textContent = details.phonetic || "";
    $("#popoverCommonMeanings").innerHTML = renderCommonMeanings(details, wordInfo.meaning);
    const definitions = details.definitions || [];
    $("#popoverDefinitionSection").hidden = !definitions.length;
    $("#popoverDefinitions").innerHTML = definitions.map(item => `<div class="definition-card"><b>${escapeHtml(String(item.part || "word").toUpperCase())}</b><p>${escapeHtml(item.text)}</p></div>`).join("");
    const usage = renderUsageDetails(wordInfo, details);
    $("#popoverUsageSection").hidden = !usage.length;
    $("#popoverUsage").innerHTML = usage.map(item => `<p>• ${escapeHtml(item)}</p>`).join("");
    return {part, usage};
  }

  function openPopover(target) {
    const rect = target.getBoundingClientRect();
    const cached = dictionaryCache[target.dataset.key] || {};
    selectedWord = {
      word: target.dataset.word,
      key: target.dataset.key,
      meaning: target.dataset.meaning || entryChinese(getOfflineEntry(target.dataset.word)) || cached.chinese || "释义加载中…",
      context: target.dataset.context || currentExam.sections[sectionIndex].title,
      example: target.dataset.example || "",
      exampleTranslation: target.dataset.exampleTranslation || ""
    };
    const immediateDetails = offlineDetailsFor(selectedWord.key, selectedWord.word) || {phonetic: usablePhonetic(phoneticCache[selectedWord.key]) ? phoneticCache[selectedWord.key] : "", senses: [], definitions: []};
    $("#popoverWord").textContent = selectedWord.word;
    $("#popoverMeaning").textContent = selectedWord.meaning;
    renderPopoverDetails(selectedWord, immediateDetails);
    const hasExample = Boolean(selectedWord.example && selectedWord.example.toLowerCase() !== selectedWord.word.toLowerCase());
    $("#popoverExamContextSection").hidden = !hasExample;
    $("#popoverExample").textContent = hasExample ? selectedWord.example : "";
    $("#popoverExampleTranslation").textContent = hasExample ? selectedWord.exampleTranslation : "";
    $("#popoverStar").classList.toggle("saved", Boolean(savedWords[selectedWord.key]));
    $("#popoverStar").textContent = savedWords[selectedWord.key] ? "★" : "☆";
    popover.classList.add("open");
    popover.setAttribute("aria-hidden", "false");
    const width = Math.min(430, window.innerWidth - 24);
    const left = Math.min(window.innerWidth - width - 12, Math.max(12, rect.left + rect.width / 2 - width / 2));
    const top = Math.max(78, Math.min(rect.bottom + 10, window.innerHeight - Math.min(640, window.innerHeight - 90)));
    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
    popover.style.maxHeight = `${Math.max(240, window.innerHeight - top - 12)}px`;
    speak(selectedWord.word);
    loadRichWordDetails({...selectedWord});
  }

  async function fetchDictionaryDetails(key, word) {
    const offline = offlineDetailsFor(key, word);
    if (usablePhonetic(offline?.phonetic) && (offline?.definitions?.length || offline?.senses?.length)) return offline;
    if (usablePhonetic(dictionaryCache[key]?.phonetic) && dictionaryCache[key]?.definitions?.length) return dictionaryCache[key];
    if (dictionaryRequests.has(key)) return dictionaryRequests.get(key);
    const request = (async () => {
      const details = {
        phonetic: offline?.phonetic || localPhonetics[key] || "",
        part: offline?.part || "",
        senses: [...(offline?.senses || [])],
        definitions: [...(offline?.definitions || [])],
        examples: [],
        synonyms: []
      };
      try {
        const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
        if (!response.ok) throw new Error("dictionary unavailable");
        const entries = await response.json();
        details.phonetic = entries?.[0]?.phonetic || entries?.[0]?.phonetics?.find(item => item.text)?.text || details.phonetic;
        for (const entry of entries.slice(0, 2)) {
          for (const meaning of (entry.meanings || [])) {
            for (const definition of (meaning.definitions || []).slice(0, 2)) {
              if (details.definitions.length < 6 && !details.definitions.some(item => item.text === definition.definition)) details.definitions.push({part: meaning.partOfSpeech || "word", text: definition.definition});
              if (definition.example && details.examples.length < 4) details.examples.push(definition.example);
              details.synonyms.push(...(definition.synonyms || []).slice(0, 3));
            }
          }
        }
        details.part ||= [...new Set(details.definitions.map(item => item.part).filter(part => part !== "word"))].join(" / ");
      } catch { /* offline fields remain available */ }
      details.synonyms = [...new Set(details.synonyms)].slice(0, 8);
      dictionaryCache[key] = details;
      localStorage.setItem(dictionaryStorageKey, JSON.stringify(dictionaryCache));
      dictionaryRequests.delete(key);
      return details;
    })();
    dictionaryRequests.set(key, request);
    return request;
  }

  async function ensureChineseMeaning(key, word, meaning) {
    if (meaning && meaning !== "释义加载中…") return meaning;
    const offline = entryChinese(getOfflineEntry(word) || getOfflineEntry(key));
    if (offline) return offline;
    if (dictionaryCache[key]?.chinese) return dictionaryCache[key].chinese;
    try {
      const response = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=en|zh-CN`);
      if (!response.ok) throw new Error("translation unavailable");
      const result = await response.json();
      const translated = result?.responseData?.translatedText?.trim();
      if (translated && translated.toLowerCase() !== word.toLowerCase()) {
        dictionaryCache[key] = {...(dictionaryCache[key] || {}), chinese: translated};
        localStorage.setItem(dictionaryStorageKey, JSON.stringify(dictionaryCache));
        return translated;
      }
    } catch { /* no speculative fallback */ }
    return "";
  }

  async function ensureExampleTranslation(existing, example) {
    if (existing || !example) return existing || "";
    if (sentenceTranslationCache[example]) return sentenceTranslationCache[example];
    try {
      const response = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(example)}&langpair=en|zh-CN`);
      if (!response.ok) return "";
      const result = await response.json();
      const translated = result?.responseData?.translatedText?.trim() || "";
      if (translated && translated.toLowerCase() !== example.toLowerCase()) {
        sentenceTranslationCache[example] = translated;
        localStorage.setItem(sentenceTranslationStorageKey, JSON.stringify(sentenceTranslationCache));
        return translated;
      }
    } catch { /* keep the field empty rather than inventing */ }
    return "";
  }

  function conciseMeaning(value = "") {
    return String(value).split(/[；;]/)[0].replace(/（.*?）|\(.*?\)/g, "").trim();
  }

  function translateCollocation(phrase, wordInfo) {
    const functionWords = {a:"", an:"", the:"", of:"的", to:"向", for:"用于", with:"与", from:"从", by:"被", in:"在", on:"关于", have:"已经", has:"已经", had:"已经"};
    let known = 0;
    const translated = phrase.split(/\s+/).map(token => {
      const key = normalizeWord(token);
      if (Object.prototype.hasOwnProperty.call(functionWords, key)) return functionWords[key];
      const meaning = key === wordInfo.key ? wordInfo.meaning : lookup(key);
      const short = conciseMeaning(meaning);
      if (short) known += 1;
      return short;
    }).filter(Boolean);
    const contentCount = phrase.split(/\s+/).filter(token => !Object.prototype.hasOwnProperty.call(functionWords, normalizeWord(token))).length;
    return known >= Math.max(1, Math.ceil(contentCount * .6)) ? translated.join("") : "";
  }

  function renderUsageDetails(wordInfo, details) {
    const curated = commonUsage[wordInfo.key] || [];
    if (curated.length) return curated.slice(0, 8);
    return [...new Set((offlinePhraseIndex[wordInfo.key] || []).sort((a, b) => (getOfflineEntry(b)?.rank || 0) - (getOfflineEntry(a)?.rank || 0)).map(phrase => {
      const entry = getOfflineEntry(phrase);
      const chinese = conciseMeaning(entryChinese(entry));
      return chinese ? `${phrase}：${chinese}` : "";
    }).filter(Boolean))].slice(0, 8);
  }

  async function loadRichWordDetails(wordInfo) {
    const [details, meaning, exampleTranslation] = await Promise.all([
      fetchDictionaryDetails(wordInfo.key, wordInfo.word),
      ensureChineseMeaning(wordInfo.key, wordInfo.word, wordInfo.meaning),
      ensureExampleTranslation(wordInfo.exampleTranslation, wordInfo.example)
    ]);
    if (selectedWord?.key !== wordInfo.key) return;
    selectedWord.meaning = meaning;
    selectedWord.phonetic = details.phonetic;
    selectedWord.part = detailsPart(details);
    selectedWord.senses = details.senses || [];
    selectedWord.definitions = details.definitions;
    selectedWord.usage = renderUsageDetails(wordInfo, details);
    selectedWord.exampleTranslation = exampleTranslation;
    $("#popoverMeaning").textContent = meaning;
    renderPopoverDetails(wordInfo, details);
    $("#popoverExampleTranslation").textContent = exampleTranslation;
    phoneticCache[wordInfo.key] = details.phonetic;
    localStorage.setItem(phoneticStorageKey, JSON.stringify(phoneticCache));
    if (savedWords[wordInfo.key]) {
      savedWords[wordInfo.key] = {...savedWords[wordInfo.key], meaning, phonetic: details.phonetic, part: selectedWord.part, senses: selectedWord.senses, definitions: details.definitions, usage: selectedWord.usage, exampleTranslation};
      localStorage.setItem(storageKey, JSON.stringify(savedWords));
      renderVocabulary();
    }
  }

  async function ensurePhonetic(key, word) {
    if (usablePhonetic(phoneticCache[key])) return phoneticCache[key];
    if (localPhonetics[key]) {
      phoneticCache[key] = localPhonetics[key];
      localStorage.setItem(phoneticStorageKey, JSON.stringify(phoneticCache));
      return localPhonetics[key];
    }
    const details = await fetchDictionaryDetails(key, word);
    phoneticCache[key] = details.phonetic;
    localStorage.setItem(phoneticStorageKey, JSON.stringify(phoneticCache));
    return details.phonetic;
  }

  function closePopover() {
    popover.classList.remove("open");
    popover.setAttribute("aria-hidden", "true");
  }

  function loadWords() {
    try { return JSON.parse(localStorage.getItem(storageKey)) || {}; }
    catch { return {}; }
  }

  function saveWords() {
    localStorage.setItem(storageKey, JSON.stringify(savedWords));
    renderVocabulary();
    $$(".word-wrap[data-key]").forEach(el => el.classList.toggle("saved", Boolean(savedWords[el.dataset.key])));
  }

  function toggleSelectedWord() {
    if (!selectedWord) return;
    if (savedWords[selectedWord.key]) {
      delete savedWords[selectedWord.key];
      showToast(`已移除 ${selectedWord.word}`);
    } else {
      savedWords[selectedWord.key] = {...selectedWord, phonetic: phoneticCache[selectedWord.key] || "", selected: true, studyStage: 0, nextReview: Date.now(), addedAt: Date.now()};
      showToast(`已收藏 ${selectedWord.word}`);
    }
    saveWords();
    $("#popoverStar").classList.toggle("saved", Boolean(savedWords[selectedWord.key]));
    $("#popoverStar").textContent = savedWords[selectedWord.key] ? "★" : "☆";
  }

  function renderVocabulary() {
    const list = Object.values(savedWords).sort((a, b) => b.addedAt - a.addedAt);
    $("#wordCount").textContent = list.length;
    $("#emptyHint").style.display = list.length ? "none" : "block";
    $("#clearWords").style.display = list.length ? "block" : "none";
    $("#vocabList").innerHTML = list.map(item => {
      const details = offlineDetailsFor(item.key, item.word) || {};
      const phonetic = usablePhonetic(item.phonetic) ? item.phonetic : (details.phonetic || localPhonetics[item.key] || "");
      const part = item.part || detailsPart(details);
      const commonMeaning = (item.senses?.length ? item.senses : details.senses || []).map(sense => sense.meaning).filter(Boolean).join("；") || item.meaning || "";
      return `<div class="vocab-item"><label class="vocab-select"><input type="checkbox" data-select-word="${escapeHtml(item.key)}" ${item.selected !== false ? "checked" : ""}><span></span></label><div class="vocab-copy"><strong>${escapeHtml(item.word)}</strong>${phonetic || part ? `<em>${escapeHtml([phonetic, part].filter(Boolean).join(" · "))}</em>` : ""}<span>${escapeHtml(commonMeaning)}</span></div><button data-remove="${escapeHtml(item.key)}" title="移除">×</button></div>`;
    }).join("");
    const selectedCount = list.filter(item => item.selected !== false).length;
    $("#selectionHint").textContent = list.length ? `已选 ${selectedCount} / ${list.length} 个，可用于导出和背诵。` : "";
  }

  function buildPrintSheet(list, direction, includeAnswers) {
    if (!list.length) {
      showToast("请至少选择一个要导出的生词");
      return false;
    }
    const date = new Intl.DateTimeFormat("zh-CN", {year:"numeric", month:"long", day:"numeric"}).format(new Date());
    const dictation = list.map((item, i) => `<div class="dictation-item"><span class="dictation-index">${i + 1}</span><span class="dictation-word ${direction === "zh-en" ? "dictation-chinese" : ""}">${escapeHtml(direction === "zh-en" ? item.meaning : item.word)}</span><span class="dictation-blank"></span></div>`).join("");
    const answers = list.map((item, i) => `<div class="answer-row"><span>${i + 1}. ${escapeHtml(item.word)}</span><strong>${escapeHtml(item.meaning)}</strong></div>`).join("");
    $("#printSheet").innerHTML = `<h1 class="print-title">2010-2025 考研英语一 · 生词默写</h1><div class="print-meta">姓名：__________　日期：${date}　共 ${list.length} 词　${direction === "zh-en" ? "中文 → 英文" : "英文 → 中文"}</div>${dictation}${includeAnswers ? `<section class="answer-page"><h2>中英参考释义</h2><div class="answer-grid">${answers}</div></section>` : ""}`;
    return true;
  }

  function sortedWords() {
    return Object.values(savedWords).sort((a, b) => a.word.localeCompare(b.word, "en"));
  }

  function renderWordSelector(container, selectedKeys) {
    const list = sortedWords();
    container.innerHTML = list.map(item => `<label class="word-select-row"><input type="checkbox" value="${escapeHtml(item.key)}" ${selectedKeys.has(item.key) ? "checked" : ""}><span><strong>${escapeHtml(item.word)}</strong><small>${escapeHtml(item.meaning)}</small></span></label>`).join("");
  }

  function selectedKeysFrom(container) {
    return new Set($$("input[type=checkbox]:checked", container).map(input => input.value));
  }

  function openModal(id) {
    const modal = $(`#${id}`);
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeModal(id) {
    if (id === "readAloudDialog") stopSequentialReading();
    const modal = $(`#${id}`);
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  }

  function openExportDialog() {
    const list = sortedWords();
    if (!list.length) { showToast("生词本还是空的，先收藏几个单词吧"); return; }
    const selected = new Set(list.filter(item => item.selected !== false).map(item => item.key));
    renderWordSelector($("#exportWordList"), selected);
    updateExportCount();
    openModal("exportDialog");
  }

  function updateExportCount() {
    const count = $$("input:checked", $("#exportWordList")).length;
    $("#exportSelectionCount").textContent = `已选 ${count} 个`;
  }

  function openStudyDialog() {
    const list = sortedWords();
    if (!list.length) { showToast("生词本还是空的，先收藏几个单词吧"); return; }
    $("#studySetup").hidden = false;
    $("#studySession").hidden = true;
    renderWordSelector($("#studyWordList"), new Set(list.filter(item => item.selected !== false).map(item => item.key)));
    openModal("studyDialog");
  }

  function startStudySession() {
    const keys = selectedKeysFrom($("#studyWordList"));
    if (!keys.size) { showToast("请至少选择一个要背诵的生词"); return; }
    const now = Date.now();
    studyQueue = sortedWords().filter(item => keys.has(item.key)).sort((a, b) => {
      const aDue = (a.nextReview || 0) <= now ? 0 : 1;
      const bDue = (b.nextReview || 0) <= now ? 0 : 1;
      return aDue - bDue || (a.nextReview || 0) - (b.nextReview || 0);
    });
    studyPosition = 0;
    $("#studySetup").hidden = true;
    $("#studySession").hidden = false;
    renderStudyCard();
  }

  async function renderStudyCard() {
    if (studyPosition >= studyQueue.length) {
      showToast("本轮完成，复习时间已保存");
      closeModal("studyDialog");
      return;
    }
    const item = studyQueue[studyPosition];
    const details = await fetchDictionaryDetails(item.key, item.word);
    if (studyQueue[studyPosition]?.key !== item.key) return;
    const phonetic = details.phonetic || item.phonetic || phoneticCache[item.key] || "";
    const part = detailsPart(details);
    const hasExample = Boolean(item.example && item.example.toLowerCase() !== item.word.toLowerCase());
    const exampleTranslation = hasExample ? await ensureExampleTranslation(item.exampleTranslation, item.example) : "";
    $("#studyWord").textContent = item.word;
    $("#studyPhonetic").textContent = phonetic;
    $("#studyWordMeta").textContent = part;
    $("#studyExample").hidden = !hasExample;
    $("#studyExample").textContent = hasExample ? item.example : "";
    $("#studyExampleTranslation").hidden = !exampleTranslation;
    $("#studyExampleTranslation").textContent = exampleTranslation;
    $("#studyMeanings").innerHTML = `${renderCommonMeanings(details, item.meaning)}${item.meaning ? `<div class="meaning-row context-row"><b>语境义</b><span>${escapeHtml(item.meaning)}</span></div>` : ""}`;
    $("#studyAnswer").hidden = true;
    $("#studyRating").hidden = true;
    $("#revealStudyAnswer").hidden = false;
    $("#studyProgressText").textContent = `${studyPosition + 1} / ${studyQueue.length}`;
    $("#studyProgressBar").style.width = `${(studyPosition + 1) / studyQueue.length * 100}%`;
    speak(item.word);
    savedWords[item.key] = {...savedWords[item.key], phonetic, part, senses: details.senses || [], definitions: details.definitions || [], exampleTranslation};
    localStorage.setItem(storageKey, JSON.stringify(savedWords));
  }

  function rateStudy(rating) {
    const item = studyQueue[studyPosition];
    const saved = savedWords[item.key];
    if (!saved) return;
    if (rating === "again") saved.studyStage = 0;
    else saved.studyStage = Math.min((saved.studyStage || 0) + 1, studyIntervals.length - 1);
    saved.lastReviewed = Date.now();
    saved.nextReview = Date.now() + studyIntervals[rating === "again" ? 0 : saved.studyStage];
    localStorage.setItem(storageKey, JSON.stringify(savedWords));
    studyPosition += 1;
    renderStudyCard();
  }

  function defaultSelectedKeys() {
    return new Set(sortedWords().filter(item => item.selected !== false).map(item => item.key));
  }

  function openDictationDialog() {
    if (!sortedWords().length) { showToast("生词本还是空的，先收藏几个单词吧"); return; }
    $("#dictationSetup").hidden = false;
    $("#dictationSession").hidden = true;
    renderWordSelector($("#dictationWordList"), defaultSelectedKeys());
    updateDictationCount();
    openModal("dictationDialog");
  }

  function updateDictationCount() {
    const count = $$("input:checked", $("#dictationWordList")).length;
    $("#dictationSelectionCount").textContent = `已选 ${count} 个`;
  }

  function startDictationSession() {
    const keys = selectedKeysFrom($("#dictationWordList"));
    if (!keys.size) { showToast("请至少选择一个要默写的生词"); return; }
    dictationQueue = sortedWords().filter(item => keys.has(item.key));
    dictationPosition = 0;
    dictationMode = $("input[name=practiceMode]:checked").value;
    dictationDirection = $("input[name=practiceDirection]:checked").value;
    $("#dictationSetup").hidden = true;
    $("#dictationSession").hidden = false;
    renderDictationCard();
  }

  function renderDictationCard() {
    if (dictationPosition >= dictationQueue.length) {
      showToast("本轮默写完成");
      closeModal("dictationDialog");
      return;
    }
    const item = dictationQueue[dictationPosition];
    const englishPrompt = dictationDirection === "en-zh";
    $("#dictationPromptLabel").textContent = englishPrompt ? "请默写中文释义" : "请默写英文单词";
    $("#dictationPrompt").textContent = englishPrompt ? item.word : item.meaning;
    $("#dictationProgressText").textContent = `${dictationPosition + 1} / ${dictationQueue.length}`;
    $("#dictationProgressBar").style.width = `${(dictationPosition + 1) / dictationQueue.length * 100}%`;
    $("#keyboardPractice").hidden = dictationMode !== "keyboard";
    $("#handwritingPractice").hidden = dictationMode !== "handwriting";
    $("#dictationInput").value = "";
    $("#dictationReference").hidden = true;
    $("#dictationReference").textContent = "";
    $("#dictationRating").hidden = true;
    $("#checkDictation").hidden = false;
    if (dictationMode === "keyboard") {
      setTimeout(() => $("#dictationInput").focus(), 50);
    } else {
      setTimeout(prepareHandwritingCanvas, 50);
    }
  }

  function checkDictationAnswer() {
    const item = dictationQueue[dictationPosition];
    if (!item) return;
    const answer = dictationDirection === "zh-en" ? item.word : item.meaning;
    let feedback = `参考答案：${answer}`;
    if (dictationMode === "keyboard" && dictationDirection === "zh-en") {
      const typed = normalizeWord($("#dictationInput").value.trim());
      feedback = typed === normalizeWord(item.word) ? `✓ 拼写正确：${item.word}` : `参考答案：${item.word}`;
    } else if (dictationMode === "keyboard" && !$("#dictationInput").value.trim()) {
      feedback = `尚未输入。参考答案：${answer}`;
    }
    $("#dictationReference").textContent = feedback;
    $("#dictationReference").hidden = false;
    $("#dictationRating").hidden = false;
    $("#checkDictation").hidden = true;
  }

  function nextDictationCard() {
    dictationPosition += 1;
    renderDictationCard();
  }

  function prepareHandwritingCanvas() {
    const canvas = $("#handwritingCanvas");
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
    const context = canvas.getContext("2d");
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.lineWidth = 3;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#26343c";
  }

  function clearHandwritingCanvas() {
    const canvas = $("#handwritingCanvas");
    const context = canvas.getContext("2d");
    context.clearRect(0, 0, canvas.width, canvas.height);
    prepareHandwritingCanvas();
  }

  function openReadAloudDialog() {
    if (!sortedWords().length) { showToast("生词本还是空的，先收藏几个单词吧"); return; }
    stopSequentialReading();
    renderWordSelector($("#readAloudWordList"), defaultSelectedKeys());
    $("#readNow").hidden = true;
    openModal("readAloudDialog");
  }

  function startSequentialReading() {
    const keys = selectedKeysFrom($("#readAloudWordList"));
    if (!keys.size) { showToast("请至少选择一个需要朗读的生词"); return; }
    readingQueue = sortedWords().filter(item => keys.has(item.key));
    readingPosition = 0;
    readingActive = true;
    $("#readNow").hidden = false;
    readNextWord();
  }

  function readNextWord() {
    if (!readingActive) return;
    if (readingPosition >= readingQueue.length) {
      readingActive = false;
      $("#readProgress").textContent = "朗读完成";
      showToast("所选生词已按顺序朗读完毕");
      return;
    }
    const item = readingQueue[readingPosition];
    $("#readProgress").textContent = `${readingPosition + 1} / ${readingQueue.length}`;
    $("#readCurrentWord").textContent = item.word;
    $("#readCurrentPhonetic").textContent = item.phonetic || phoneticCache[item.key] || "";
    ensurePhonetic(item.key, item.word).then(phonetic => {
      if (readingActive && readingQueue[readingPosition]?.key === item.key) $("#readCurrentPhonetic").textContent = phonetic;
    });
    speak(item.word, () => {
      if (!readingActive) return;
      readingPosition += 1;
      setTimeout(readNextWord, 450);
    });
  }

  function stopSequentialReading() {
    readingActive = false;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    if ($("#readProgress")) $("#readProgress").textContent = readingQueue.length ? "已停止" : "";
  }

  // ── 整篇朗读：按栏目抽取正文、逐句排队朗读，支持语速调节与暂停 ──
  const readRateValues = [0.6, 0.75, 0.85, 1, 1.15, 1.3, 1.5, 1.75, 2];
  const readRateLabels = ["0.6×", "0.75×", "0.85×", "1.0×", "1.15×", "1.3×", "1.5×", "1.75×", "2.0×"];
  const readRateStorageKey = "yanci-read-rate";
  let readRateIndex = readRateValues.indexOf(Number(loadJson(readRateStorageKey).rate));
  if (readRateIndex < 0) readRateIndex = 3;
  let readQueue = [];
  let readCursor = 0;
  let readActive = false;
  let readPaused = false;
  let readPartIndex = 0;
  let readPartLabel = "";
  let readUtterance = null;
  let readFinished = false;
  let readWatchdog = null;
  let readSingleInfo = null;
  let readHasText = false;

  // 当前句高亮色：六档可选，记录在 localStorage，切换后立即重染正在读的那一句
  const readMarkValues = ["blue", "green", "red", "purple", "yellow", "orange"];
  const readMarkStorageKey = "yanci-read-mark";
  let readMark = String(loadJson(readMarkStorageKey).mark || "blue");
  if (!readMarkValues.includes(readMark)) readMark = "blue";

  function applyReadMark() {
    document.documentElement.setAttribute("data-mark", readMark);
    $$("#readColors .read-color").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.mark === readMark));
    });
  }

  function setReadMark(mark) {
    if (!readMarkValues.includes(mark)) return;
    readMark = mark;
    applyReadMark();
    try { localStorage.setItem(readMarkStorageKey, JSON.stringify({mark: readMark})); } catch {}
  }

  function saveReadRate() {    try { localStorage.setItem(readRateStorageKey, JSON.stringify({rate: readRateValues[readRateIndex]})); } catch {}
  }

  // 朗读前的正文清洗：去掉 OCR 噪声标记、Directions 行首、题号、下划线空格位、分值说明与排版断词
  function cleanSpeechText(value = "") {
    return String(value)
      .replace(/\[[^\]]{1,4}\]/g, " ")
      .replace(/\bAnswers?\s*Sheet\b/gi, " ")
      .replace(/\bDirections?\s*:/gi, " ")
      .replace(/\bPart\s*[AB]\b/gi, " ")
      .replace(/(^|[\n.!?])\s*\d{1,2}\s*[.)]\s+/g, "$1 ")
      .replace(/_+[\s|]*_*/g, " blank ")
      .replace(/\(\s*\d+\s*(?:points?|words?|minutes?)?\s*\)/gi, " ")
      .replace(/[\u2014\u2013]/g, ", ")
      .replace(/[\u3000]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  // 语义分块：按句切，长句在逗号/分号处再切，过短句并回上一句
  function speechChunks(value = "") {
    const cleaned = cleanSpeechText(value);
    if (!cleaned) return [];
    const pieces = [];
    splitSentences(cleaned).forEach(sentence => {
      const words = sentence.split(/\s+/).filter(Boolean);
      if (!words.length) return;
      if (words.length > 40) {
        sentence.split(/(?<=[,;:])\s+/).filter(Boolean).forEach(part => pieces.push(part.trim()));
      } else {
        pieces.push(sentence.trim());
      }
    });
    const merged = [];
    pieces.forEach(piece => {
      const count = piece.split(/\s+/).filter(Boolean).length;
      const previous = merged[merged.length - 1] || "";
      const previousCount = previous ? previous.split(/\s+/).length : 0;
      const continuation = /^\s*(?:and|but|or|so|because|which|that|who|whom|whose|as|than|if|when|while)\b/i.test(piece);
      if (merged.length && (count < 5 || continuation) && previousCount + count <= 36) {
        merged[merged.length - 1] = `${previous} ${piece}`;
      } else {
        merged.push(piece);
      }
    });
    return merged.filter(Boolean);
  }

  function chunkLanguage(text = "") {
    const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    return cjk && cjk >= text.length * 0.2 ? "zh-CN" : "en-US";
  }

  function voiceForLanguage(language) {
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;
    if (language.startsWith("zh")) {
      return voices.find(voice => /^zh[-_](CN|Hans)/i.test(voice.lang))
        || voices.find(voice => voice.lang.toLowerCase().startsWith("zh"))
        || null;
    }
    return voices.find(voice => /^en[-_]US/i.test(voice.lang))
      || voices.find(voice => /^en[-_]GB/i.test(voice.lang))
      || voices.find(voice => voice.lang.toLowerCase().startsWith("en"))
      || null;
  }

  // ── 句级跟随：从渲染结果里取词 span，按 DOM 顺序拼回句子；朗读队列与高亮共用同一批句子 ──
  function sentenceRanges(text) {
    const ranges = [];
    let start = 0;
    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      if (ch !== "." && ch !== "!" && ch !== "?") continue;
      let end = i + 1;
      while (end < text.length && /[”"’')\]]/.test(text[end])) end += 1;
      const rest = text.slice(end);
      if (rest.length && !/^\s/.test(rest)) continue;
      const next = rest.trim()[0] || "";
      if (next && !/[A-Z0-9"“'(]/.test(next)) continue;
      if (text.slice(start, end).trim()) ranges.push({start, end});
      start = end;
      i = end - 1;
    }
    if (text.slice(start).trim()) ranges.push({start, end: text.length});
    return ranges;
  }

  function domReadSentences() {
    const sentences = [];
    $$("#paper .para-block .english-line").forEach(line => {
      const parts = Array.from(line.children).filter(el => el.classList.contains("word-wrap") || el.classList.contains("punct"));
      if (!parts.length) return;
      let text = "";
      const entries = [];
      parts.forEach(el => {
        const isPunct = el.classList.contains("punct");
        const token = isPunct ? el.textContent : (el.querySelector(".word")?.textContent || el.textContent);
        if (!token) return;
        if (isPunct) {
          text += token;
        } else {
          if (text && !text.endsWith(" ")) text += " ";
          text += token;
        }
        entries.push({start: text.length - token.length, end: text.length, el});
      });
      sentenceRanges(text).forEach(range => {
        const words = text.slice(range.start, range.end).trim();
        if (!words || !/[A-Za-z]{2,}/.test(words)) return;
        const spans = entries.filter(entry => entry.start >= range.start && entry.start < range.end).map(entry => entry.el);
        if (!spans.length) return;
        sentences.push({text: words, spans, paraEl: line.closest(".para-block")});
      });
    });
    return sentences;
  }

  function plainSentences(text = "") {
    return speechChunks(text).map(chunk => ({text: chunk, spans: [], paraEl: null}));
  }

  // 每个栏目要朗读哪些段：写作分成 Part A / Part B（优先读范文），其余读页面上已渲染的正文
  function readPartsFor(section) {
    const supplement = supplements[currentYear] || {};
    const answers = supplement.writingAnswers || {};
    if (section.title === "Writing") {
      if (answers.partA || answers.partB) {
        return [
          {label: "Part A", note: answers.partA ? "范文" : "题目要求", sentences: plainSentences(answers.partA || "")},
          {label: "Part B", note: answers.partB ? "范文" : "题目要求", sentences: plainSentences(answers.partB || "")}
        ];
      }
      const sentences = domReadSentences();
      const firstPara = sentences[0]?.paraEl || null;
      return [
        {label: "Part A", note: "题目要求", sentences: sentences.filter(sentence => sentence.paraEl === firstPara)},
        {label: "Part B", note: "题目要求", sentences: sentences.filter(sentence => sentence.paraEl !== firstPara)}
      ];
    }
    let sentences = domReadSentences();
    if (!sentences.length) {
      const fallback = section.title === "Use of English"
        ? String(supplement.cloze?.passage || "")
        : (section.paragraphs || []).map(paragraph => paragraph.en || "").join("\n\n");
      sentences = plainSentences(fallback);
    }
    return [{label: "整篇", note: "", sentences}];
  }

  function renderReadBar(section) {
    const actions = $("#readBarActions");
    if (!actions) return;
    const parts = readPartsFor(section);
    actions.innerHTML = parts.map((part, index) => {
      const speechLength = part.sentences.length;
      const text = part.label === "整篇" ? "整篇朗读" : `朗读 ${part.label}`;
      const title = speechLength ? `朗读${part.label}${part.note ? `（${part.note}）` : ""} · ${speechLength} 句` : "这一栏暂无文字正文可朗读";
      return `<button type="button" class="read-start" data-read-target="${index}" title="${escapeHtml(title)}"${speechLength ? "" : " disabled"}>${escapeHtml(text)}</button>`;
    }).join("");
    readPartIndex = 0;
    readPartLabel = "";
    readHasText = parts.some(part => part.sentences && part.sentences.length > 0);
    syncReadControls();
  }

  function updateReadStatus() {
    const status = $("#readStatus");
    const progress = $("#readProgressBar");
    if (!status || !progress) return;
    const total = readQueue.length;
    if (!total) {
      status.textContent = "未开始";
      progress.style.width = "0%";
      return;
    }
    if (readSingleInfo) {
      const label = readFinished ? "单句已读完" : (readPaused ? "单句已暂停" : "单句朗读中");
      status.textContent = `${label} · 第 ${readSingleInfo.index} / ${readSingleInfo.total} 句`;
      progress.style.width = readFinished ? "100%" : (readPaused ? "0%" : "100%");
      return;
    }
    if (readFinished) {
      status.textContent = `已读完整篇 · 共 ${total} 句`;
      progress.style.width = "100%";
      return;
    }
    const current = Math.min(readCursor + 1, total);
    const prefix = readPaused ? "已暂停" : "朗读中";
    status.textContent = `${prefix} · ${readPartLabel} · 第 ${current} / ${total} 句`;
    progress.style.width = `${Math.round((readCursor / total) * 100)}%`;
  }

  function syncReadControls() {
    const pauseButton = $("#readPause");
    const stopButton = $("#readStop");
    if (!pauseButton || !stopButton) return;
    pauseButton.disabled = !readActive;
    stopButton.disabled = !readActive && !$$("#paper .read-current").length;
    pauseButton.textContent = readPaused ? "继续" : "暂停";
    pauseButton.classList.toggle("is-paused", readPaused);
    pauseButton.setAttribute("aria-pressed", String(readPaused));
    const bar = $("#readBar");
    if (bar) $$(".read-start", bar).forEach(button => button.classList.toggle("playing", readActive && Number(button.dataset.readTarget) === readPartIndex));
    syncQuickPause();
    updateReadStatus();
  }

  // 右下角那颗小的「开始 / 暂停 / 继续」悬浮按钮：只控制朗读，不显示句子正文
  function syncQuickPause() {
    const button = $("#quickPause");
    if (!button) return;
    button.hidden = !readHasText;
    if (!readHasText) return;
    const running = readActive && !readPaused;
    const paused = readActive && readPaused;
    const state = running ? "reading" : (paused ? "paused" : (readFinished ? "done" : "idle"));
    button.dataset.state = state;
    button.textContent = running ? "暂停" : (paused ? "继续" : (readFinished ? "再读一遍" : "开始"));
    button.setAttribute("aria-label", running ? "暂停朗读" : (paused ? "继续朗读" : "开始朗读"));
  }

  function clearReadHighlight() {
    $$("#paper .read-current").forEach(el => el.classList.remove("read-current"));
    $$("#paper .read-current-para").forEach(el => el.classList.remove("read-current-para"));
  }

  function scrollToReadChunk(chunk) {
    const anchor = chunk.spans && chunk.spans[0];
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const topLimit = 132;
    const bottomLimit = window.innerHeight - 116;
    if (rect.top < topLimit || rect.bottom > bottomLimit) {
      window.scrollTo({top: window.scrollY + rect.top - topLimit - 18, behavior: "auto"});
    }
  }

  function focusReadChunk(chunk) {
    clearReadHighlight();
    if (chunk && chunk.spans && chunk.spans.length) {
      chunk.spans.forEach(el => el.classList.add("read-current"));
      if (chunk.paraEl) chunk.paraEl.classList.add("read-current-para");
      scrollToReadChunk(chunk);
    }
  }

  function syncReadDock() {
    /* 底部常驻条已下线，朗读进度只在页内朗读条实时显示 */
  }

  // 长按 3 秒只读这一句
  const holdState = {timer: null, raf: null, startX: 0, startY: 0, target: null, sentence: null, index: 0, total: 0};
  let suppressPointClickUntil = 0;

  function holdHint() {
    let hint = document.getElementById("holdHint");
    if (!hint) {
      hint = document.createElement("div");
      hint.id = "holdHint";
      hint.className = "hold-hint";
      hint.hidden = true;
      hint.innerHTML = '<span class="hold-hint-text"></span><span class="hold-hint-track"><span class="hold-hint-bar"></span></span>';
      document.body.appendChild(hint);
    }
    return hint;
  }

  function clearHoldMarks() {
    $$("#paper .read-hold").forEach(el => el.classList.remove("read-hold"));
    $$("#paper .read-hold-para").forEach(el => el.classList.remove("read-hold-para"));
  }

  function cancelHold() {
    clearTimeout(holdState.timer);
    cancelAnimationFrame(holdState.raf);
    holdState.timer = null;
    holdState.raf = null;
    holdState.target = null;
    holdState.sentence = null;
    clearHoldMarks();
    const hint = document.getElementById("holdHint");
    if (hint) {
      hint.hidden = true;
      hint.classList.remove("active");
    }
  }

  function sentenceAtUnit(unit) {
    const sentences = domReadSentences();
    let found = null;
    sentences.forEach((sentence, index) => {
      if (found) return;
      if (sentence.spans.some(span => span === unit || span.contains(unit) || unit.contains(span))) {
        found = {sentence, index};
      }
    });
    return {hit: found, total: sentences.length};
  }

  function beginHold(event) {
    if (event.button !== undefined && event.button !== 0) return;
    const unit = event.target.closest(".word-wrap, .punct");
    if (!unit || !unit.closest(".para-block .english-line")) return;
    const {hit, total} = sentenceAtUnit(unit);
    if (!hit) return;
    cancelHold();
    holdState.startX = event.clientX;
    holdState.startY = event.clientY;
    holdState.target = unit;
    holdState.sentence = hit.sentence;
    holdState.index = hit.index + 1;
    holdState.total = total;
    hit.sentence.spans.forEach(el => el.classList.add("read-hold"));
    if (hit.sentence.paraEl) hit.sentence.paraEl.classList.add("read-hold-para");
    const hint = holdHint();
    if (hint) {
      const text = hint.querySelector(".hold-hint-text");
      if (text) text.textContent = `按住 3 秒读这一句 · 第 ${holdState.index} / ${total} 句`;
      const rect = unit.getBoundingClientRect();
      const width = 240;
      const left = Math.max(12, Math.min(window.innerWidth - width - 12, rect.left - 40));
      const top = Math.max(12, rect.top - 46);
      hint.style.left = `${left}px`;
      hint.style.top = `${top}px`;
      hint.hidden = false;
      hint.classList.add("active");
      const bar = hint.querySelector(".hold-hint-bar");
      if (bar) {
        bar.style.transition = "none";
        bar.style.width = "0%";
        requestAnimationFrame(() => {
          if (!holdState.sentence) return;
          bar.style.transition = "width 3s linear";
          bar.style.width = "100%";
        });
      }
    }
    holdState.timer = setTimeout(() => {
      const sentence = holdState.sentence;
      const index = holdState.index;
      const totalCount = holdState.total;
      suppressPointClickUntil = performance.now() + 800;
      cancelHold();
      if (sentence) startSingleReading(sentence, index, totalCount);
    }, 3000);
  }

  function moveHold(event) {
    if (!holdState.sentence) return;
    const dx = Math.abs(event.clientX - holdState.startX);
    const dy = Math.abs(event.clientY - holdState.startY);
    if (dx > 10 || dy > 10) cancelHold();
  }

  function startSingleReading(sentence, index, total) {
    if (!("speechSynthesis" in window)) {
      showToast("当前浏览器不支持语音朗读，建议改用 Chrome / Edge");
      return;
    }
    if (!sentence || !sentence.text) return;
    stopSequentialReading();
    stopPassageReading();
    window.speechSynthesis.cancel();
    readQueue = [{text: cleanSpeechText(sentence.text) || sentence.text, display: sentence.text, spans: sentence.spans, paraEl: sentence.paraEl}];
    readCursor = 0;
    readActive = true;
    readPaused = false;
    readFinished = false;
    readSingleInfo = {index: index || 1, total: total || 1};
    readPartIndex = -1;
    readPartLabel = "单句";
    syncReadControls();
    speakReadChunk(0);
  }

  function speakReadChunk(position) {
    if (!readActive) return;
    if (position >= readQueue.length) {
      clearTimeout(readWatchdog);
      readActive = false;
      readPaused = false;
      readUtterance = null;
      readFinished = true;
      if (!readSingleInfo) clearReadHighlight();
      syncReadControls();
      return;
    }
    readCursor = position;
    const chunk = readQueue[position];
    focusReadChunk(chunk);
    const utterance = new SpeechSynthesisUtterance(chunk.text);
    const language = chunkLanguage(chunk.text);
    utterance.lang = language;
    utterance.rate = readRateValues[readRateIndex];
    utterance.pitch = 1;
    const voice = voiceForLanguage(language);
    if (voice) utterance.voice = voice;
    utterance.onend = () => {
      if (!readActive || readPaused) return;
      speakReadChunk(position + 1);
    };
    utterance.onerror = event => {
      if (!readActive) return;
      if (/interrupted|canceled|not-allowed/i.test(String(event.error || ""))) return;
      speakReadChunk(position + 1);
    };
    readUtterance = utterance;
    updateReadStatus();
    window.speechSynthesis.speak(utterance);
    clearTimeout(readWatchdog);
    readWatchdog = setTimeout(() => {
      if (!readActive || readPaused) return;
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) return;
      stopPassageReading();
      showToast("系统语音引擎没有出声：请检查系统语音包，或换用 Chrome / Edge 再试");
    }, 2500);
  }

  function startPassageReading(partIndex = 0) {
    if (!("speechSynthesis" in window)) {
      showToast("当前浏览器不支持语音朗读，建议改用 Chrome / Edge");
      return;
    }
    const section = currentExam.sections[sectionIndex];
    const parts = readPartsFor(section);
    const part = parts[partIndex];
    if (!part) return;
    const sentences = part.sentences;
    if (!sentences.length) {
      showToast("这一栏没有可朗读的文字正文");
      return;
    }
    stopSequentialReading();
    window.speechSynthesis.cancel();
    readQueue = sentences.map(sentence => ({text: cleanSpeechText(sentence.text) || sentence.text, display: sentence.text, spans: sentence.spans, paraEl: sentence.paraEl}));
    readCursor = 0;
    readActive = true;
    readPaused = false;
    readFinished = false;
    readSingleInfo = null;
    readPartIndex = partIndex;
    readPartLabel = part.note && part.label !== "整篇" ? `${part.label} ${part.note}` : part.label;
    syncReadControls();
    speakReadChunk(0);
  }

  function stopPassageReading() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    clearTimeout(readWatchdog);
    clearReadHighlight();
    readActive = false;
    readPaused = false;
    readFinished = false;
    readUtterance = null;
    readQueue = [];
    readCursor = 0;
    readSingleInfo = null;
    syncReadControls();
  }

  function togglePassagePause() {
    if (!readActive) return;
    if (readPaused) {
      window.speechSynthesis.resume();
      readPaused = false;
    } else {
      window.speechSynthesis.pause();
      readPaused = true;
    }
    syncReadControls();
  }

  function changeReadRate(delta) {
    readRateIndex = Math.max(0, Math.min(readRateValues.length - 1, readRateIndex + delta));
    saveReadRate();
    refreshReadRateControls();
    if (readActive && !readPaused) {
      window.speechSynthesis.cancel();
      speakReadChunk(readCursor);
    }
  }

  function refreshReadRateControls() {
    const value = $("#rateValue");
    const down = $("#rateDown");
    const up = $("#rateUp");
    if (!value || !down || !up) return;
    value.textContent = readRateLabels[readRateIndex];
    down.disabled = readRateIndex === 0;
    up.disabled = readRateIndex === readRateValues.length - 1;
  }

  let toastTimer;
  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  function updateProgress() {
    const rect = paper.getBoundingClientRect();
    const total = Math.max(1, rect.height - window.innerHeight * 0.45);
    const passed = Math.max(0, Math.min(total, -rect.top + 120));
    $("#progressValue").textContent = `${Math.round(passed / total * 100)}%`;
  }

  function syncCompactPanels() {
    const menuOpen = $("#sidebar").classList.contains("open");
    const toolsOpen = $("#topActions").classList.contains("open");
    const vocabOpen = $("#vocabPanel").classList.contains("open");
    $("#menuButton").setAttribute("aria-expanded", String(menuOpen));
    $("#toolsButton").setAttribute("aria-expanded", String(toolsOpen));
    $("#vocabButton").setAttribute("aria-expanded", String(vocabOpen));
    $("#drawerBackdrop").classList.toggle("open", menuOpen || toolsOpen || vocabOpen);
  }

  function closeCompactPanels(except = "") {
    if (except !== "menu") $("#sidebar").classList.remove("open");
    if (except !== "tools") $("#topActions").classList.remove("open");
    if (except !== "vocab") $("#vocabPanel").classList.remove("open");
    syncCompactPanels();
  }

  function toggleCompactPanel(name) {
    const selectors = {menu: "#sidebar", tools: "#topActions", vocab: "#vocabPanel"};
    const panel = $(selectors[name]);
    const shouldOpen = !panel.classList.contains("open");
    closeCompactPanels(name);
    panel.classList.toggle("open", shouldOpen);
    syncCompactPanels();
  }

  buildYearPicker();
  buildNav();
  refreshReadRateControls();
  renderVocabulary();
  renderSection(sectionIndex, false);
  applyReadMark();

  $("#readColors")?.addEventListener("click", event => {
    const dot = event.target.closest(".read-color");
    if (dot) setReadMark(dot.dataset.mark);
  });
  $("#readBar")?.addEventListener("click", event => {
    const start = event.target.closest(".read-start");
    if (start && !start.disabled) { startPassageReading(Number(start.dataset.readTarget) || 0); return; }
    if (event.target.closest("#readPause")) { togglePassagePause(); return; }
    if (event.target.closest("#readStop")) { stopPassageReading(); return; }
    if (event.target.closest("#rateDown")) { changeReadRate(-1); return; }
    if (event.target.closest("#rateUp")) { changeReadRate(1); }
  });

  $("#quickPause")?.addEventListener("click", () => {
    if (readActive) { togglePassagePause(); return; }
    if (readFinished && readQueue.length) { startPassageReading(readPartIndex); return; }
    const start = $("#readBarActions .read-start");
    startPassageReading(start ? Number(start.dataset.readTarget) || 0 : 0);
  });

  paper.addEventListener("click", event => {
    if (performance.now() < suppressPointClickUntil) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const word = event.target.closest(".word-wrap[data-word]");
    if (word) { openPopover(word); return; }
    const answer = event.target.closest(".answer-toggle");
    if (answer) {
      const card = answer.closest(".question-card");
      card.classList.toggle("show-answer");
      answer.textContent = card.classList.contains("show-answer") ? "收起答案" : "查看答案与定位";
      return;
    }
    const syntax = event.target.closest(".syntax-toggle");
    if (syntax) {
      const tools = syntax.closest(".sentence-tools");
      tools.classList.toggle("open");
      const open = tools.classList.contains("open");
      syntax.setAttribute("aria-expanded", String(open));
      syntax.textContent = syntax.textContent.replace(/[▾▴]/, open ? "▴" : "▾");
      return;
    }
    const usageToggle = event.target.closest(".paragraph-usage-toggle");
    if (usageToggle) {
      const tools = usageToggle.closest(".paragraph-usage-tools");
      setParagraphUsageOpen(tools, !tools.classList.contains("open"));
      syncParagraphUsageMaster();
      return;
    }
    const supplementToggle = event.target.closest(".supplement-toggle");
    if (supplementToggle) {
      const block = supplementToggle.closest(".supplement-block");
      block.classList.toggle("open");
      const open = block.classList.contains("open");
      supplementToggle.setAttribute("aria-expanded", String(open));
      const indicator = $("span", supplementToggle);
      if (indicator) indicator.textContent = open ? "▴" : "▾";
      return;
    }
    const clozeTranslationToggle = event.target.closest(".cloze-translation-toggle");
    if (clozeTranslationToggle) {
      optionTranslationVisible = !optionTranslationVisible;
      paper.classList.toggle("show-option-translation", optionTranslationVisible);
      clozeTranslationToggle.textContent = optionTranslationVisible ? "隐藏全部选项中文" : "一键显示全部选项中文";
      $("#toggleOptionTranslation span").textContent = optionTranslationVisible ? "开" : "关";
    }
  });
  paper.addEventListener("pointerdown", beginHold);
  paper.addEventListener("pointerup", cancelHold);
  paper.addEventListener("pointercancel", cancelHold);
  paper.addEventListener("pointerleave", cancelHold);
  paper.addEventListener("pointermove", moveHold);
  window.addEventListener("scroll", cancelHold, {passive: true});
  window.addEventListener("blur", cancelHold);

  paper.addEventListener("keydown", event => {    if ((event.key === "Enter" || event.key === " ") && event.target.matches(".word-wrap[data-word]")) openPopover(event.target);
  });
  document.addEventListener("click", event => {
    if (!event.target.closest("#wordPopover") && !event.target.closest(".word-wrap")) closePopover();
  });
  $("#popoverSpeak").addEventListener("click", () => selectedWord && speak(selectedWord.word));
  $("#popoverStar").addEventListener("click", toggleSelectedWord);
  $("#vocabList").addEventListener("click", event => {
    const key = event.target.dataset.remove;
    if (key) {
      delete savedWords[key];
      saveWords();
      return;
    }
    const selectedKey = event.target.dataset.selectWord;
    if (selectedKey && savedWords[selectedKey]) {
      savedWords[selectedKey].selected = event.target.checked;
      saveWords();
    }
  });
  $("#clearWords").addEventListener("click", () => {
    if (!confirm("确定清空全部生词吗？")) return;
    savedWords = {};
    saveWords();
    showToast("生词本已清空");
  });
  $("#toggleGloss").addEventListener("click", event => {
    glossVisible = !glossVisible;
    paper.classList.toggle("hide-gloss", !glossVisible);
    $("span", event.currentTarget).textContent = glossVisible ? "开" : "关";
  });
  $("#fontDecrease").addEventListener("click", () => {
    if (fontScaleIndex > 0) fontScaleIndex -= 1;
    applyReadingPreferences(true);
  });
  $("#fontIncrease").addEventListener("click", () => {
    if (fontScaleIndex < fontScaleSteps.length - 1) fontScaleIndex += 1;
    applyReadingPreferences(true);
  });
  $("#toggleTheme").addEventListener("click", () => {
    darkTheme = !darkTheme;
    applyReadingPreferences(true);
  });
  $("#toggleTranslation").addEventListener("click", event => {
    translationVisible = !translationVisible;
    paper.classList.toggle("hide-translation", !translationVisible);
    $("span", event.currentTarget).textContent = translationVisible ? "开" : "关";
  });
  $("#toggleParagraphUsage").addEventListener("click", () => {
    const tools = $$(".paragraph-usage-tools", paper);
    if (!tools.length) return;
    const shouldOpen = !tools.every(item => item.classList.contains("open"));
    tools.forEach(item => setParagraphUsageOpen(item, shouldOpen));
    paragraphUsageVisibleAll = shouldOpen;
    syncParagraphUsageMaster();
  });
  $("#toggleOptionTranslation").addEventListener("click", event => {
    optionTranslationVisible = !optionTranslationVisible;
    paper.classList.toggle("show-option-translation", optionTranslationVisible);
    $("span", event.currentTarget).textContent = optionTranslationVisible ? "开" : "关";
    const inlineToggle = $(".cloze-translation-toggle", paper);
    if (inlineToggle) inlineToggle.textContent = optionTranslationVisible ? "隐藏全部选项中文" : "一键显示全部选项中文";
  });
  $("#selectAllWords").addEventListener("click", () => {
    Object.values(savedWords).forEach(item => { item.selected = true; });
    saveWords();
  });
  $("#unselectAllWords").addEventListener("click", () => {
    Object.values(savedWords).forEach(item => { item.selected = false; });
    saveWords();
  });
  $("#exportButton").addEventListener("click", openExportDialog);
  $("#exportWordList").addEventListener("change", updateExportCount);
  $("#exportSelectAll").addEventListener("click", () => {
    $$("input[type=checkbox]", $("#exportWordList")).forEach(input => { input.checked = true; });
    updateExportCount();
  });
  $("#exportSelectNone").addEventListener("click", () => {
    $$("input[type=checkbox]", $("#exportWordList")).forEach(input => { input.checked = false; });
    updateExportCount();
  });
  $("#confirmExport").addEventListener("click", () => {
    const keys = selectedKeysFrom($("#exportWordList"));
    const list = sortedWords().filter(item => keys.has(item.key));
    const direction = $("input[name=dictationDirection]:checked").value;
    if (!buildPrintSheet(list, direction, $("#includeAnswerSheet").checked)) return;
    closeModal("exportDialog");
    showToast("打印窗口中选择“另存为 PDF”即可导出");
    setTimeout(() => window.print(), 250);
  });
  $("#studyButton").addEventListener("click", openStudyDialog);
  $("#studySelectAll").addEventListener("click", () => {
    $$("input[type=checkbox]", $("#studyWordList")).forEach(input => { input.checked = true; });
  });
  $("#studySelectDue").addEventListener("click", () => {
    const now = Date.now();
    $$("input[type=checkbox]", $("#studyWordList")).forEach(input => {
      input.checked = (savedWords[input.value]?.nextReview || 0) <= now;
    });
  });
  $("#startStudy").addEventListener("click", startStudySession);
  $("#studySpeak").addEventListener("click", () => studyQueue[studyPosition] && speak(studyQueue[studyPosition].word));
  $("#revealStudyAnswer").addEventListener("click", () => {
    $("#studyAnswer").hidden = false;
    $("#studyRating").hidden = false;
    $("#revealStudyAnswer").hidden = true;
  });
  $("#studyRating").addEventListener("click", event => {
    if (event.target.dataset.rating) rateStudy(event.target.dataset.rating);
  });
  $("#dictationButton").addEventListener("click", openDictationDialog);
  $("#dictationWordList").addEventListener("change", updateDictationCount);
  $("#dictationSelectAll").addEventListener("click", () => {
    $$("input[type=checkbox]", $("#dictationWordList")).forEach(input => { input.checked = true; });
    updateDictationCount();
  });
  $("#startDictation").addEventListener("click", startDictationSession);
  $("#dictationSpeak").addEventListener("click", () => dictationQueue[dictationPosition] && speak(dictationQueue[dictationPosition].word));
  $("#checkDictation").addEventListener("click", checkDictationAnswer);
  $("#dictationInput").addEventListener("keydown", event => {
    if (event.key === "Enter") checkDictationAnswer();
  });
  $("#dictationRating").addEventListener("click", event => {
    if (event.target.dataset.dictationRating) nextDictationCard();
  });
  $("#clearCanvas").addEventListener("click", clearHandwritingCanvas);
  const handwritingCanvas = $("#handwritingCanvas");
  const canvasPoint = event => {
    const rect = handwritingCanvas.getBoundingClientRect();
    return {x: event.clientX - rect.left, y: event.clientY - rect.top};
  };
  handwritingCanvas.addEventListener("pointerdown", event => {
    drawing = true;
    handwritingCanvas.setPointerCapture(event.pointerId);
    const point = canvasPoint(event);
    const context = handwritingCanvas.getContext("2d");
    context.beginPath();
    context.moveTo(point.x, point.y);
  });
  handwritingCanvas.addEventListener("pointermove", event => {
    if (!drawing) return;
    const point = canvasPoint(event);
    const context = handwritingCanvas.getContext("2d");
    context.lineTo(point.x, point.y);
    context.stroke();
  });
  const finishDrawing = () => { drawing = false; };
  handwritingCanvas.addEventListener("pointerup", finishDrawing);
  handwritingCanvas.addEventListener("pointercancel", finishDrawing);
  $("#readAloudButton").addEventListener("click", openReadAloudDialog);
  $("#readSelectAll").addEventListener("click", () => {
    $$("input[type=checkbox]", $("#readAloudWordList")).forEach(input => { input.checked = true; });
  });
  $("#startReading").addEventListener("click", startSequentialReading);
  $("#stopReading").addEventListener("click", stopSequentialReading);
  $$('[data-close-modal]').forEach(button => button.addEventListener("click", () => closeModal(button.dataset.closeModal)));
  $$(".modal").forEach(modal => modal.addEventListener("click", event => {
    if (event.target === modal) closeModal(modal.id);
  }));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      $$(".modal.open").forEach(modal => closeModal(modal.id));
      closeCompactPanels();
    }
  });
  $("#prevButton").addEventListener("click", () => sectionIndex > 0 && renderSection(sectionIndex - 1));
  $("#nextButton").addEventListener("click", () => sectionIndex < currentExam.sections.length - 1 && renderSection(sectionIndex + 1));
  $("#yearSelect").addEventListener("change", event => switchYear(event.target.value));
  $("#menuButton").setAttribute("aria-expanded", "false");
  $("#menuButton").addEventListener("click", () => toggleCompactPanel("menu"));
  $("#toolsButton").addEventListener("click", () => toggleCompactPanel("tools"));
  $("#vocabButton").addEventListener("click", () => toggleCompactPanel("vocab"));
  $("#drawerBackdrop").addEventListener("click", () => closeCompactPanels());
  $("#topActions").addEventListener("click", event => {
    if (event.target.closest("#studyButton, #exportButton")) closeCompactPanels();
  });
  $("#vocabPanel").addEventListener("click", event => {
    if (event.target.closest("#dictationButton, #readAloudButton")) closeCompactPanels();
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 1180) closeCompactPanels();
  });
  window.addEventListener("scroll", updateProgress, {passive:true});
  window.addEventListener("hashchange", () => {
    const match = location.hash.match(/#(20\d{2})-section-(\d+)/);
    if (!match || !exams[match[1]]) return;
    const [, year, indexText] = match;
    const index = Number(indexText);
    if (year !== currentYear) {
      currentYear = year;
      currentExam = exams[year];
      $("#yearSelect").value = year;
      $("#yearValue").textContent = year;
      buildNav();
    }
    if (Number.isInteger(index) && index >= 0 && index < currentExam.sections.length && index !== sectionIndex) renderSection(index, false);
  });
})();
