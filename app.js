const API_BASE = "https://api.alquran.cloud/v1";
const AUDIO_BASE = "https://cdn.islamic.network/quran/audio/128";
const fallbackSurahNames = [
  "الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس",
  "هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه",
  "الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم",
  "لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر",
  "فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق",
  "الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة",
  "الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج",
  "نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس",
  "التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد",
  "الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات",
  "القارعة","التكاثر","العصر","الهُمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر",
  "المسد","الإخلاص","الفلق","الناس"
];

const surahList = document.getElementById("surahList");
const surahSearch = document.getElementById("surahSearch");
const surahTitle = document.getElementById("surahTitle");
const surahMeta = document.getElementById("surahMeta");
const versesContainer = document.getElementById("verses");
const bismillah = document.getElementById("bismillah");
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("overlay");
const audio = document.getElementById("audio");
const audioPlayer = document.getElementById("audioPlayer");
const audioLabel = document.getElementById("audioLabel");
const audioTime = document.getElementById("audioTime");
const audioProgress = document.getElementById("audioProgress");
const playButton = document.getElementById("playButton");
const reciterSelect = document.getElementById("reciterSelect");
const savedToggle = document.getElementById("savedToggle");
const dataNotice = document.getElementById("dataNotice");

let surahs = [];
let activeSurah = null;
const allowedReciters = ["ar.alafasy", "ar.abdulbasitmurattal", "ar.minshawi"];
const storedReciter = localStorage.getItem("noor-reciter");
let activeReciter = allowedReciters.includes(storedReciter) ? storedReciter : "ar.alafasy";
let fontScale = Number(localStorage.getItem("noor-font-scale")) || 28;
let globalAyahs = [];
let loadRequestId = 0;
let showingBookmarks = false;

document.documentElement.style.setProperty("--verse-size", `${fontScale}px`);
reciterSelect.value = activeReciter;

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`خطا در دریافت اطلاعات (${response.status})`);
  const result = await response.json();
  if (Number(result.code) !== 200 || !result.data) throw new Error("پاسخ سرویس معتبر نیست.");
  return result;
}

async function loadSurahs() {
  try {
    const data = await fetchJson(`${API_BASE}/surah`);
    if (!Array.isArray(data.data) || data.data.length !== 114) {
      throw new Error("فهرست سوره‌ها کامل نیست.");
    }
    surahs = data.data;
    renderSurahList(surahs);

    const saved = Number(localStorage.getItem("noor-last-surah"));
    loadSurah(saved && saved >= 1 && saved <= 114 ? saved : 1);
  } catch {
    surahs = fallbackSurahNames.map((name, index) => ({
      number: index + 1,
      name,
      englishName: `Surah ${index + 1}`,
      englishNameTranslation: name,
      numberOfAyahs: 0,
      revelationType: ""
    }));
    const noticeText = document.createElement("span");
    noticeText.textContent = "فهرست محلی نمایش داده می‌شود؛ برای دریافت آیات به اینترنت نیاز دارید. ";
    const retryButton = document.createElement("button");
    retryButton.type = "button";
    retryButton.className = "retry-button";
    retryButton.textContent = "بارگذاری دوباره فهرست";
    retryButton.addEventListener("click", loadSurahs);
    dataNotice.replaceChildren(noticeText, retryButton);
    dataNotice.hidden = false;
    renderSurahList(surahs);
    loadSurah(1);
  }
}

function renderSurahList(items) {
  surahList.innerHTML = "";
  if (showingBookmarks) {
    renderBookmarks();
    return;
  }
  if (items.length === 0) {
    surahList.innerHTML = '<p class="empty-list">سوره‌ای با این نام پیدا نشد.</p>';
    return;
  }
  items.forEach((surah) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "surah-item";
    button.dataset.number = surah.number;
    const number = document.createElement("span");
    number.className = "surah-number";
    number.textContent = surah.number;
    const name = document.createElement("span");
    name.className = "surah-name";
    name.textContent = surah.name;
    const ayahs = document.createElement("span");
    ayahs.className = "surah-ayat";
    ayahs.textContent = `${surah.numberOfAyahs || "?"} آیه`;
    button.append(number, name, ayahs);
    button.addEventListener("click", () => {
      loadSurah(surah.number);
      closeMobileSidebar();
    });
    surahList.appendChild(button);
  });
}

function renderBookmarks() {
  const bookmarks = getBookmarks();
  const entries = Object.keys(bookmarks).flatMap((key) => {
    const surahMatch = key.match(/^surah-(\d+)$/);
    const verseMatch = key.match(/^verse-(\d+)-(\d+)$/);
    const match = surahMatch || verseMatch;
    if (!match) return [];
    const surahNumber = Number(match[1]);
    const verseNumber = verseMatch ? Number(verseMatch[2]) : null;
    const surah = surahs.find((item) => item.number === surahNumber);
    if (!surah || (verseNumber !== null && (!Number.isInteger(verseNumber) || verseNumber < 1))) return [];
    return [{ surah, verseNumber }];
  }).sort((a, b) => a.surah.number - b.surah.number || (a.verseNumber || 0) - (b.verseNumber || 0));

  if (entries.length === 0) {
    surahList.innerHTML = '<p class="empty-list">هنوز سوره یا آیه‌ای نشان‌گذاری نکرده‌اید.</p>';
    return;
  }
  entries.forEach(({ key, surah, verseNumber }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "bookmark-item";
    button.textContent = verseNumber
      ? `${surah.number}. ${surah.name} · آیه ${toArabicNumber(verseNumber)}`
      : `${surah.number}. ${surah.name} · سوره`;
    button.addEventListener("click", async () => {
      showingBookmarks = false;
      savedToggle.setAttribute("aria-pressed", "false");
      savedToggle.textContent = "☆ نشان‌های من";
      surahSearch.value = "";
      renderSurahList(surahs);
      closeMobileSidebar();
      const loaded = await loadSurah(surah.number);
      if (loaded && verseNumber) {
        document.getElementById(`verse-${surah.number}-${verseNumber}`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
    surahList.appendChild(button);
  });
}

async function loadSurah(number) {
  activeSurah = surahs.find((surah) => surah.number === number);
  if (!activeSurah) return false;
  const requestId = ++loadRequestId;

  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  audioPlayer.hidden = true;
  audioProgress.value = "0";
  audioTime.textContent = "0:00";
  playButton.textContent = "▶";

  document.querySelectorAll(".surah-item").forEach((item) => {
    item.classList.toggle("active", Number(item.dataset.number) === number);
  });

  surahTitle.textContent = activeSurah.name;
  surahMeta.textContent = activeSurah.numberOfAyahs
    ? `${activeSurah.revelationType === "Meccan" ? "مکی" : "مدنی"} · ${activeSurah.numberOfAyahs} آیه`
    : "قرآن کریم";
  versesContainer.innerHTML = '<div class="loading-card">در حال بارگذاری آیات...</div>';
  bismillah.hidden = number === 1 || number === 9;
  localStorage.setItem("noor-last-surah", String(number));
  updateBookmarkButton();

  try {
    const data = await fetchJson(`${API_BASE}/surah/${number}/editions/quran-uthmani,fa.hedayat`);
    if (requestId !== loadRequestId) return;
    if (!Array.isArray(data.data) || !Array.isArray(data.data[0]?.ayahs) ||
        !Array.isArray(data.data[1]?.ayahs)) {
      throw new Error("ساختار آیات دریافتی معتبر نیست.");
    }
    const arabicAyahs = data.data[0].ayahs;
    const translatedAyahs = data.data[1].ayahs;
    globalAyahs = arabicAyahs.map((ayah) => ayah.number);
    renderVerses(arabicAyahs, translatedAyahs);
    return true;
  } catch {
    if (requestId !== loadRequestId) return false;
    renderRetryMessage(versesContainer, "آیات بارگذاری نشدند. اتصال اینترنت را بررسی و دوباره تلاش کنید.", () => loadSurah(number));
    return false;
  }
}

function renderRetryMessage(container, message, retry) {
  const card = document.createElement("div");
  card.className = "loading-card";
  const text = document.createElement("p");
  text.textContent = message;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "retry-button";
  button.textContent = "تلاش دوباره";
  button.addEventListener("click", retry);
  card.append(text, button);
  container.replaceChildren(card);
}

function renderVerses(arabicAyahs, translatedAyahs) {
  versesContainer.innerHTML = "";
  arabicAyahs.forEach((ayah, index) => {
    const article = document.createElement("article");
    article.className = "verse";
    article.id = `verse-${activeSurah.number}-${ayah.numberInSurah}`;
    article.dataset.ayahNumber = ayah.numberInSurah;
    const translation = translatedAyahs[index]?.text || "";

    const arabic = document.createElement("div");
    arabic.className = "arabic";
    arabic.append(document.createTextNode(`${ayah.text} `));
    const mark = document.createElement("span");
    mark.className = "verse-mark";
    mark.textContent = toArabicNumber(ayah.numberInSurah);
    arabic.appendChild(mark);

    article.appendChild(arabic);
    if (translation) {
      const translationElement = document.createElement("p");
      translationElement.className = "translation";
      translationElement.textContent = translation;
      article.appendChild(translationElement);
    }

    const actions = document.createElement("div");
    actions.className = "verse-actions";
    const play = document.createElement("button");
    play.type = "button";
    play.dataset.action = "play";
    play.dataset.index = String(index);
    play.textContent = "▶ تلاوت آیه";
    const bookmark = document.createElement("button");
    bookmark.type = "button";
    bookmark.dataset.action = "bookmark";
    bookmark.dataset.index = String(index);
    bookmark.textContent = `${isVerseBookmarked(index + 1) ? "★" : "☆"} نشان‌گذاری آیه`;
    actions.append(play, bookmark);
    article.appendChild(actions);
    versesContainer.appendChild(article);
  });
}

function toArabicNumber(value) {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

function normalizeSearch(value) {
  return value.toLocaleLowerCase("fa")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[أإآ]/g, "ا")
    .replace(/[۰-۹٠-٩]/g, (digit) => {
      const codePoint = digit.charCodeAt(0);
      return String(codePoint >= 0x660 ? codePoint - 0x660 : codePoint - 0x6f0);
    })
    .trim();
}

function getBookmarks() {
  try {
    const stored = JSON.parse(localStorage.getItem("noor-bookmarks") || "{}");
    return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
  } catch {
    return {};
  }
}

function isSurahBookmarked() {
  return Boolean(activeSurah && getBookmarks()[`surah-${activeSurah.number}`]);
}

function isVerseBookmarked(numberInSurah) {
  return Boolean(activeSurah && getBookmarks()[`verse-${activeSurah.number}-${numberInSurah}`]);
}

function updateBookmarkButton() {
  const button = document.getElementById("bookmarkButton");
  button.textContent = isSurahBookmarked() ? "★ سوره نشان‌گذاری شده" : "☆ نشان‌گذاری سوره";
}

function toggleBookmark(key) {
  const bookmarks = getBookmarks();
  if (bookmarks[key]) {
    delete bookmarks[key];
  } else {
    bookmarks[key] = Date.now();
  }
  localStorage.setItem("noor-bookmarks", JSON.stringify(bookmarks));
  updateBookmarkButton();
  document.querySelectorAll('[data-action="bookmark"]').forEach((button) => {
    const number = Number(button.dataset.index) + 1;
    button.textContent = `${isVerseBookmarked(number) ? "★" : "☆"} نشان‌گذاری آیه`;
  });
  if (showingBookmarks) renderBookmarks();
}

function playAyah(index) {
  if (!globalAyahs[index]) return;
  audio.src = `${AUDIO_BASE}/${activeReciter}/${globalAyahs[index]}.mp3`;
  audioPlayer.hidden = false;
  audioLabel.textContent = `سوره ${activeSurah.name} · آیه ${toArabicNumber(index + 1)}`;
  audio.play().catch(() => {
    playButton.textContent = "▶";
    audioLabel.textContent = "پخش تلاوت ممکن نیست؛ دوباره تلاش کنید.";
  });
}

surahSearch.addEventListener("input", () => {
  showingBookmarks = false;
  savedToggle.setAttribute("aria-pressed", "false");
  savedToggle.textContent = "☆ نشان‌های من";
  const query = normalizeSearch(surahSearch.value);
  const filtered = surahs.filter((surah) =>
    normalizeSearch(surah.name).includes(query) ||
    normalizeSearch(surah.englishName || "").includes(query) ||
    normalizeSearch(surah.englishNameTranslation || "").includes(query) ||
    normalizeSearch(String(surah.number)).includes(query)
  );
  renderSurahList(filtered);
});

savedToggle.addEventListener("click", () => {
  showingBookmarks = !showingBookmarks;
  savedToggle.setAttribute("aria-pressed", String(showingBookmarks));
  savedToggle.textContent = showingBookmarks ? "← بازگشت به سوره‌ها" : "☆ نشان‌های من";
  if (showingBookmarks) surahSearch.value = "";
  renderSurahList(surahs);
});

versesContainer.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const index = Number(button.dataset.index);
  if (button.dataset.action === "play") playAyah(index);
  if (button.dataset.action === "bookmark" && activeSurah) {
    toggleBookmark(`verse-${activeSurah.number}-${index + 1}`);
  }
});

document.getElementById("bookmarkButton").addEventListener("click", () => {
  if (activeSurah) toggleBookmark(`surah-${activeSurah.number}`);
});

document.getElementById("themeButton").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("noor-theme", document.body.classList.contains("dark") ? "dark" : "light");
});

document.getElementById("fontButton").addEventListener("click", () => {
  fontScale = fontScale >= 36 ? 22 : fontScale + 2;
  document.documentElement.style.setProperty("--verse-size", `${fontScale}px`);
  localStorage.setItem("noor-font-scale", String(fontScale));
});

reciterSelect.addEventListener("change", () => {
  activeReciter = reciterSelect.value;
  localStorage.setItem("noor-reciter", activeReciter);
});

playButton.addEventListener("click", () => {
  if (audio.paused) audio.play().catch(() => {
    audioLabel.textContent = "پخش تلاوت ممکن نیست؛ اتصال اینترنت را بررسی کنید.";
  });
  else audio.pause();
});

document.getElementById("stopButton").addEventListener("click", () => {
  audio.pause();
  audio.currentTime = 0;
  playButton.textContent = "▶";
});

audio.addEventListener("play", () => {
  playButton.textContent = "Ⅱ";
});

audio.addEventListener("pause", () => {
  playButton.textContent = "▶";
});

audio.addEventListener("error", () => {
  if (audioPlayer.hidden) return;
  audioLabel.textContent = "فایل تلاوت در دسترس نیست.";
  playButton.textContent = "▶";
});

audio.addEventListener("timeupdate", () => {
  if (!Number.isFinite(audio.duration)) return;
  audioProgress.value = String((audio.currentTime / audio.duration) * 100);
  const minutes = Math.floor(audio.currentTime / 60);
  const seconds = Math.floor(audio.currentTime % 60).toString().padStart(2, "0");
  audioTime.textContent = `${minutes}:${seconds}`;
});

audioProgress.addEventListener("input", () => {
  if (Number.isFinite(audio.duration)) {
    audio.currentTime = (Number(audioProgress.value) / 100) * audio.duration;
  }
});

document.getElementById("openSidebar").addEventListener("click", () => {
  sidebar.classList.add("open");
  overlay.classList.add("open");
});

document.getElementById("closeSidebar").addEventListener("click", closeMobileSidebar);
overlay.addEventListener("click", closeMobileSidebar);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMobileSidebar();
});

function closeMobileSidebar() {
  sidebar.classList.remove("open");
  overlay.classList.remove("open");
}

if (localStorage.getItem("noor-theme") === "dark") {
  document.body.classList.add("dark");
}

loadSurahs();
