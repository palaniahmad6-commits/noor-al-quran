const API_BASE = "https://api.alquran.cloud/v1";
const AUDIO_BASE = "https://cdn.islamic.network/quran/audio/128";
const RECITERS = Object.freeze(["ar.alafasy", "ar.abdulbasitmurattal", "ar.minshawi"]);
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
const downloadOfflineButton = document.getElementById("downloadOfflineButton");
const installButton = document.getElementById("installButton");
let deferredInstallPrompt = null;

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installButton.textContent = "نصب";
  installButton.title = "نصب برنامه روی این دستگاه";
});

installButton.addEventListener("click", async () => {
  if (deferredInstallPrompt) {
    try {
      await deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
    } catch (error) {
      console.error("نصب برنامه از این مرورگر انجام نشد:", error);
      installButton.title = "از منوی مرورگر گزینهٔ افزودن به صفحهٔ اصلی را انتخاب کن.";
    }
    return;
  }

  const isAppleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const instructions = isAppleMobile
    ? "در Safari دکمهٔ Share را بزن، سپس Add to Home Screen را انتخاب کن."
    : "در منوی مرورگر گزینهٔ Install app یا Add to Home screen را انتخاب کن.";
  window.alert(instructions);
});

window.addEventListener("appinstalled", () => {
  installButton.hidden = true;
  deferredInstallPrompt = null;
});

let surahs = [];
let activeSurah = null;
const savedReciter = localStorage.getItem("noor-reciter");
let activeReciter = RECITERS.includes(savedReciter) ? savedReciter : RECITERS[0];
let fontScale = Number(localStorage.getItem("noor-font-scale")) || 28;
let globalAyahs = [];
let loadRequestId = 0;

document.documentElement.style.setProperty("--verse-size", `${fontScale}px`);
reciterSelect.value = activeReciter;

async function fetchJson(url) {
  const response = await fetch(url, {
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer"
  });
  if (!response.ok) throw new Error(`خطا در دریافت اطلاعات (${response.status})`);
  const data = await response.json();
  if (!data || data.code !== 200 || !Array.isArray(data.data)) {
    throw new Error("پاسخ سرویس قرآن معتبر نیست");
  }
  return data;
}

async function loadSurahs() {
  try {
    const data = await fetchJson(`${API_BASE}/surah`);
    surahs = data.data;
    renderSurahList(surahs);

    const saved = Number(localStorage.getItem("noor-last-surah"));
    loadSurah(saved && saved >= 1 && saved <= 114 ? saved : 1);
  } catch (error) {
    surahs = fallbackSurahNames.map((name, index) => ({
      number: index + 1,
      name,
      englishName: `Surah ${index + 1}`,
      englishNameTranslation: name,
      numberOfAyahs: 0,
      revelationType: ""
    }));
    renderSurahList(surahs);
    loadSurah(1);
  }
}

async function waitForOfflineCache() {
  if (!("serviceWorker" in navigator)) {
    throw new Error("این مرورگر ذخیره‌سازی آفلاین را پشتیبانی نمی‌کند");
  }
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) {
    await new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
        reject(new Error("ذخیره‌سازی آفلاین هنوز آماده نشده؛ صفحه را دوباره باز کن"));
      }, 10000);
      const onControllerChange = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      navigator.serviceWorker.addEventListener("controllerchange", onControllerChange, { once: true });
      if (navigator.serviceWorker.controller) onControllerChange();
    });
  }
  if (!navigator.serviceWorker.controller) {
    throw new Error("ذخیره‌سازی آفلاین در دسترس نیست");
  }
}

downloadOfflineButton.addEventListener("click", async () => {
  downloadOfflineButton.disabled = true;
  downloadOfflineButton.textContent = "آماده‌سازی آفلاین...";
  downloadOfflineButton.title = "";
  const failedSurahs = [];
  let nextSurah = 1;
  let completed = 0;

  try {
    await waitForOfflineCache();
    if (navigator.storage?.persist) await navigator.storage.persist();
    await fetchJson(`${API_BASE}/surah`);
    downloadOfflineButton.textContent = "در حال ذخیره ۰/۱۱۴";

    const downloadWorker = async () => {
      while (nextSurah <= 114) {
        const number = nextSurah++;
        try {
          const result = await fetchJson(
            `${API_BASE}/surah/${number}/editions/quran-uthmani,fa.makarem`
          );
          if (result.data.length !== 2
              || !Array.isArray(result.data[0]?.ayahs)
              || !Array.isArray(result.data[1]?.ayahs)
              || result.data[0].ayahs.length !== result.data[1].ayahs.length) {
            throw new Error(`پاسخ سوره ${number} کامل نیست`);
          }
        } catch (error) {
          failedSurahs.push(number);
          console.error(`ذخیرهٔ سوره ${number} ناموفق بود:`, error);
        }
        completed += 1;
        downloadOfflineButton.textContent = `در حال ذخیره ${toArabicNumber(completed)}/۱۱۴`;
      }
    };

    await Promise.all([downloadWorker(), downloadWorker()]);
    if (failedSurahs.length) {
      downloadOfflineButton.textContent = `ناقص: ${toArabicNumber(failedSurahs.length)} سوره`;
      downloadOfflineButton.title = `اتصال را بررسی و دوباره تلاش کن. شماره سوره‌ها: ${failedSurahs.join(", ")}`;
    } else {
      downloadOfflineButton.textContent = "آیات برای آفلاین ذخیره شد ✓";
      downloadOfflineButton.title = "متن و ترجمه آیات ذخیره شد؛ پخش صوت همچنان به اینترنت نیاز دارد.";
    }
  } catch (error) {
    console.error("ذخیرهٔ آفلاین قرآن انجام نشد:", error);
    downloadOfflineButton.textContent = "ذخیره ناموفق بود";
    downloadOfflineButton.title = error instanceof Error ? error.message : "اتصال اینترنت را بررسی و دوباره تلاش کن.";
  } finally {
    downloadOfflineButton.disabled = false;
  }
});

function renderSurahList(items) {
  surahList.innerHTML = "";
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
    ayahs.textContent = `${surah.numberOfAyahs || "?"} آیه · ترجمه مکارم شیرازی`;
    button.append(number, name, ayahs);
    button.addEventListener("click", () => {
      loadSurah(surah.number);
      closeMobileSidebar();
    });
    surahList.appendChild(button);
  });
}

async function loadSurah(number) {
  activeSurah = surahs.find((surah) => surah.number === number);
  if (!activeSurah) return;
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
    ? `${activeSurah.revelationType === "Meccan" ? "مکی" : "مدنی"} · ${activeSurah.numberOfAyahs} آیه · ترجمه مکارم شیرازی`
    : "قرآن کریم";
  versesContainer.innerHTML = '<div class="loading-card">در حال بارگذاری آیات...</div>';
  bismillah.hidden = number === 1 || number === 9;
  localStorage.setItem("noor-last-surah", String(number));
  updateBookmarkButton();

  try {
    const data = await fetchJson(`${API_BASE}/surah/${number}/editions/quran-uthmani,fa.makarem`);
    if (requestId !== loadRequestId) return;
    const arabicAyahs = data.data[0].ayahs;
    const translatedAyahs = data.data[1].ayahs;
    globalAyahs = arabicAyahs.map((ayah) => ayah.number);
    renderVerses(arabicAyahs, translatedAyahs);
  } catch (error) {
    if (requestId !== loadRequestId) return;
    versesContainer.innerHTML = '<div class="loading-card">آیات بارگذاری نشدند. لطفاً اتصال اینترنت را بررسی کنید.</div>';
  }
}

function renderVerses(arabicAyahs, translatedAyahs) {
  versesContainer.innerHTML = "";
  arabicAyahs.forEach((ayah, index) => {
    const article = document.createElement("article");
    article.className = "verse";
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
    const keyForVerse = `verse-${activeSurah.number}-${number}`;
    button.textContent = `${isVerseBookmarked(number) ? "★" : "☆"} نشان‌گذاری آیه`;
  });
}

function playAyah(index) {
  const ayahNumber = globalAyahs[index];
  if (!Number.isSafeInteger(ayahNumber) || ayahNumber < 1) return;
  audio.src = `${AUDIO_BASE}/${activeReciter}/${ayahNumber}.mp3`;
  audioPlayer.hidden = false;
  audioLabel.textContent = `سوره ${activeSurah.name} · آیه ${toArabicNumber(index + 1)}`;
  audio.play().catch(() => {
    playButton.textContent = "▶";
  });
}

surahSearch.addEventListener("input", () => {
  const query = surahSearch.value.trim();
  const normalizedQuery = query.toLowerCase();
  const filtered = surahs.filter((surah) =>
    surah.name.includes(query) ||
    (surah.englishName || "").toLowerCase().includes(normalizedQuery) ||
    (surah.englishNameTranslation || "").toLowerCase().includes(normalizedQuery) ||
    String(surah.number).includes(query)
  );
  renderSurahList(filtered);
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
  if (!RECITERS.includes(reciterSelect.value)) {
    reciterSelect.value = activeReciter;
    return;
  }
  activeReciter = reciterSelect.value;
  localStorage.setItem("noor-reciter", activeReciter);
});

playButton.addEventListener("click", () => {
  if (audio.paused) audio.play();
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

function closeMobileSidebar() {
  sidebar.classList.remove("open");
  overlay.classList.remove("open");
}

if (localStorage.getItem("noor-theme") === "dark") {
  document.body.classList.add("dark");
}

loadSurahs();
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js", { scope: "./" }).catch((error) => {
      console.error("ثبت نسخهٔ آفلاین انجام نشد:", error);
    });
  });
}
