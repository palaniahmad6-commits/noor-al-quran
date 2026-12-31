
'use strict';

const API = 'https://quran-json.risanb.com';
const TRANSLATION = 'fa-ih';
const TOTAL_AYAHS = 6236;
const $ = id => document.getElementById(id);

const SURAHS = [
['الفاتحة','Al-Fatihah',7],['البقرة','Al-Baqarah',286],['آل عمران','Ali Imran',200],['النساء','An-Nisa',176],['المائدة','Al-Maidah',120],['الأنعام','Al-Anam',165],['الأعراف','Al-Araf',206],['الأنفال','Al-Anfal',75],['التوبة','At-Tawbah',129],['يونس','Yunus',109],['هود','Hud',123],['يوسف','Yusuf',111],['الرعد','Ar-Rad',43],['إبراهيم','Ibrahim',52],['الحجر','Al-Hijr',99],['النحل','An-Nahl',128],['الإسراء','Al-Isra',111],['الكهف','Al-Kahf',110],['مريم','Maryam',98],['طه','Ta-Ha',135],['الأنبياء','Al-Anbiya',112],['الحج','Al-Hajj',78],['المؤمنون','Al-Muminun',118],['النور','An-Nur',64],['الفرقان','Al-Furqan',77],['الشعراء','Ash-Shuara',227],['النمل','An-Naml',93],['القصص','Al-Qasas',88],['العنكبوت','Al-Ankabut',69],['الروم','Ar-Rum',60],['لقمان','Luqman',34],['السجدة','As-Sajdah',30],['الأحزاب','Al-Ahzab',73],['سبأ','Saba',54],['فاطر','Fatir',45],['يس','Ya-Sin',83],['الصافات','As-Saffat',182],['ص','Sad',88],['الزمر','Az-Zumar',75],['غافر','Ghafir',85],['فصلت','Fussilat',54],['الشورى','Ash-Shura',53],['الزخرف','Az-Zukhruf',89],['الدخان','Ad-Dukhan',59],['الجاثية','Al-Jathiyah',37],['الأحقاف','Al-Ahqaf',35],['محمد','Muhammad',38],['الفتح','Al-Fath',29],['الحجرات','Al-Hujurat',18],['ق','Qaf',45],['الذاريات','Adh-Dhariyat',60],['الطور','At-Tur',49],['النجم','An-Najm',62],['القمر','Al-Qamar',55],['الرحمن','Ar-Rahman',78],['الواقعة','Al-Waqiah',96],['الحديد','Al-Hadid',29],['المجادلة','Al-Mujadilah',22],['الحشر','Al-Hashr',24],['الممتحنة','Al-Mumtahanah',13],['الصف','As-Saff',14],['الجمعة','Al-Jumuah',11],['المنافقون','Al-Munafiqun',11],['التغابن','At-Taghabun',18],['الطلاق','At-Talaq',12],['التحريم','At-Tahrim',12],['الملك','Al-Mulk',30],['القلم','Al-Qalam',52],['الحاقة','Al-Haqqah',52],['المعارج','Al-Maarij',44],['نوح','Nuh',28],['الجن','Al-Jinn',28],['المزمل','Al-Muzzammil',20],['المدثر','Al-Muddaththir',56],['القيامة','Al-Qiyamah',40],['الإنسان','Al-Insan',31],['المرسلات','Al-Mursalat',50],['النبأ','An-Naba',40],['النازعات','An-Naziat',46],['عبس','Abasa',42],['التكوير','At-Takwir',29],['الإنفطار','Al-Infitar',19],['المطففين','Al-Mutaffifin',36],['الإنشقاق','Al-Inshiqaq',25],['البروج','Al-Buruj',22],['الطارق','At-Tariq',17],['الأعلى','Al-Ala',19],['الغاشية','Al-Ghashiyah',26],['الفجر','Al-Fajr',30],['البلد','Al-Balad',20],['الشمس','Ash-Shams',15],['الليل','Al-Layl',21],['الضحى','Ad-Duha',11],['الشرح','Ash-Sharh',8],['التين','At-Tin',8],['العلق','Al-Alaq',19],['القدر','Al-Qadr',5],['البينة','Al-Bayyinah',8],['الزلزلة','Az-Zalzalah',8],['العاديات','Al-Adiyat',11],['القارعة','Al-Qariah',11],['التكاثر','At-Takathur',8],['العصر','Al-Asr',3],['الهمزة','Al-Humazah',9],['الفيل','Al-Fil',5],['قريش','Quraysh',4],['الماعون','Al-Maun',7],['الكوثر','Al-Kawthar',3],['الكافرون','Al-Kafirun',6],['النصر','An-Nasr',3],['المسد','Al-Masad',5],['الإخلاص','Al-Ikhlas',4],['الفلق','Al-Falaq',5],['الناس','An-Nas',6]
];

// آغاز هر جزء: شماره سوره و آیه
const JUZ_STARTS = [
[1,1],[2,142],[2,253],[3,93],[4,24],[4,148],[5,82],[6,111],[7,88],[8,41],
[9,93],[11,6],[12,53],[15,1],[17,1],[18,75],[21,1],[23,1],[25,21],[27,56],
[29,46],[33,31],[36,28],[39,32],[41,47],[46,1],[51,31],[58,1],[67,1],[78,1]
];

let db = null;
let currentSurah = 1;
let currentVerses = [];
let translationVisible = true;
let allArabic = [];
let allArabicReady = false;
let currentAudioIndex = 0;
let playingSurah = false;
let toastTimer = null;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[ch]));
}

function faNum(value) {
  return Number(value).toLocaleString('fa-IR');
}

function showToast(message) {
  const node = $('toast');
  if (!node) return;
  node.textContent = message;
  node.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.add('hidden'), 2600);
}

function safeJSON(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch (_) {
    return fallback;
  }
}

// ذخیره‌سازی آفلاین
function openDb() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      return reject(new Error('ذخیره‌سازی در دسترس نیست.'));
    }

    const request = indexedDB.open('NoorAlQuranDB', 1);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains('cache')) {
        database.createObjectStore('cache', {keyPath:'key'});
      }
    };

    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onerror = () => reject(request.error);
  });
}

function cacheGet(key) {
  return new Promise(resolve => {
    if (!db) return resolve(null);

    try {
      const request = db.transaction('cache','readonly')
        .objectStore('cache').get(key);

      request.onsuccess = () => {
        resolve(request.result ? request.result.value : null);
      };

      request.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

function cacheSet(key, value) {
  return new Promise(resolve => {
    if (!db) return resolve();

    try {
      const tx = db.transaction('cache','readwrite');
      tx.objectStore('cache').put({key,value});

      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch (_) {
      resolve();
    }
  });
}

async function getJson(path) {
  const key = API + path;
  const cached = await cacheGet(key);

  if (cached) return cached;

  const response = await fetch(key, {cache:'no-store'});

  if (!response.ok) {
    throw new Error('خطای دریافت اطلاعات (' + response.status + ')');
  }

  const data = await response.json();
  await cacheSet(key, data);

  return data;
}

function verseRows(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.verses)) return data.verses;
  if (data && Array.isArray(data.data)) return data.data;
  return [];
}

// بارگذاری متن عربی از فایل محلی
async function loadArabicFile() {
  if (allArabicReady) return allArabic;

  const response = await fetch('quran-simple.txt', {
    cache:'force-cache'
  });

  if (!response.ok) {
    throw new Error(
      'فایل quran-simple.txt پیدا نشد. آن را کنار index.html قرار بده.'
    );
  }

  const text = await response.text();
  const parsed = [];

  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;

    const parts = line.split('|');
    if (parts.length < 3) continue;

    const surah = Number(parts.shift());
    const ayah = Number(parts.shift());
    const arabic = parts.join('|').trim();

    if (surah >= 1 && surah <= 114 && ayah > 0 && arabic) {
      parsed.push({surah,ayah,arabic});
    }
  }

  if (parsed.length !== TOTAL_AYAHS) {
    throw new Error(
      'تعداد آیات فایل قرآن صحیح نیست: ' + parsed.length
    );
  }

  allArabic = parsed;
  allArabicReady = true;

  return allArabic;
}

function getLocalSurah(id) {
  return allArabic
    .filter(item => item.surah === id)
    .map(item => ({
      number:item.ayah,
      arabic:item.arabic,
      translation:''
    }));
}

// جابه‌جایی بین صفحات
function showView(view) {
  const views = [
    'homeView',
    'surahsView',
    'juzView',
    'globalSearchView',
    'readerView',
    'bookmarksView',
    'moreView'
  ];

  views.forEach(id => {
    if ($(id)) {
      $(id).classList.toggle('hidden', id !== view);
    }
  });

  document.querySelectorAll('.tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.view === view);
  });

  window.scrollTo({top:0,behavior:'smooth'});

  if (view === 'bookmarksView') renderBookmarks();
  if (view === 'moreView') renderNotes();
  if (view === 'juzView') renderJuz();
}

function makeSurahButton(id) {
  const surah = SURAHS[id-1];
  const button = document.createElement('button');

  button.className = 'surah-item';

  button.innerHTML = `
    <span class="surah-name">
      ${faNum(id)}. ${escapeHtml(surah[0])}
    </span>
    <span class="surah-meta">
      ${escapeHtml(surah[1])} · ${faNum(surah[2])} آیه
    </span>
  `;

  button.addEventListener('click', () => loadSurah(id));

  return button;
}

function renderSurahs(filter='') {
  const box = $('surahList');
  if (!box) return;

  box.innerHTML = '';

  const query = filter.trim().toLocaleLowerCase();

  SURAHS.forEach((surah,index) => {
    const id = index+1;

    if (
      query &&
      !surah[0].toLocaleLowerCase().includes(query) &&
      !surah[1].toLowerCase().includes(query) &&
      String(id) !== query
    ) return;

    box.appendChild(makeSurahButton(id));
  });

  if (!box.children.length) {
    box.innerHTML = '<div class="notice">سوره‌ای پیدا نشد.</div>';
  }
}

function renderFeatured() {
  const box = $('featured');
  if (!box) return;

  box.innerHTML = '';

  [1,2,18,36,55,67,112].forEach(id => {
    box.appendChild(makeSurahButton(id));
  });
}

function renderJuz() {
  const box = $('juzList');
  if (!box || box.dataset.ready === '1') return;

  box.innerHTML = '';

  JUZ_STARTS.forEach(([surah,ayah],index) => {
    const button = document.createElement('button');
    button.className = 'surah-item';

    button.innerHTML = `
      <span class="surah-name">جزء ${faNum(index+1)}</span>
      <span class="surah-meta">
        ${escapeHtml(SURAHS[surah-1][0])} · آیهٔ ${faNum(ayah)}
      </span>
    `;

    button.addEventListener('click', () => loadSurah(surah,ayah));
    box.appendChild(button);
  });

  box.dataset.ready = '1';
}

// نشانک‌ها؛ ساختار قبلی بدون تغییر حفظ شده است.
function bookmarks() {
  return safeJSON('noor-bookmarks', []);
}

function toggleBookmark(key) {
  let saved = bookmarks();

  if (saved.includes(key)) {
    saved = saved.filter(item => item !== key);
  } else {
    saved.unshift(key);
  }

  localStorage.setItem('noor-bookmarks', JSON.stringify(saved));

  renderVerses($('ayahSearch')?.value || '');

  showToast(
    saved.includes(key)
      ? 'آیه به نشانک‌ها افزوده شد.'
      : 'نشانک حذف شد.'
  );
}

function renderBookmarks() {
  const box = $('bookmarkList');
  if (!box) return;

  box.innerHTML = '';

  const saved = bookmarks();

  if (!saved.length) {
    box.innerHTML = '<div class="notice">هنوز آیه‌ای نشانک نشده است.</div>';
    return;
  }

  saved.forEach(key => {
    const [surah,ayah] = key.split(':').map(Number);

    if (!SURAHS[surah-1] || !ayah) return;

    const button = document.createElement('button');
    button.className = 'surah-item';

    button.innerHTML = `
      <span class="surah-name">
        ★ ${escapeHtml(SURAHS[surah-1][0])} · آیهٔ ${faNum(ayah)}
      </span>
      <span class="surah-meta">باز کردن آیه</span>
    `;

    button.addEventListener('click', () => loadSurah(surah,ayah));

    box.appendChild(button);
  });
}

// بارگذاری سوره و ترجمه
async function loadSurah(id, scrollAyah=1) {
  if (!SURAHS[id-1]) return;

  currentSurah = id;
  showView('readerView');

  $('readerHeader').innerHTML = `
    <h2>${escapeHtml(SURAHS[id-1][0])}</h2>
    <p>در حال آماده‌سازی متن و ترجمه…</p>
  `;

  $('verses').innerHTML = '';
  $('readerStatus').classList.remove('hidden');
  $('readerStatus').textContent = 'در حال بارگذاری متن عربی…';
  $('ayahSearch').value = '';

  stopAudio();

  try {
    await loadArabicFile();

    const arabic = getLocalSurah(id);
    let translationRows = [];

    try {
      const result = await getJson(
        `/translations/${TRANSLATION}/chapters/${id}.json`
      );

      translationRows = verseRows(result);
    } catch (_) {
      // در صورت نبود اینترنت، متن عربی همچنان قابل مطالعه است.
    }

    currentVerses = arabic.map((verse,index) => ({
      number:verse.number,
      arabic:verse.arabic,
      translation:String(
        (translationRows[index] &&
        (translationRows[index].translation || translationRows[index].text)) || ''
      )
    }));

    $('readerHeader').innerHTML = `
      <h2>${escapeHtml(SURAHS[id-1][0])}</h2>
      <p>سورهٔ ${faNum(id)} · ${faNum(SURAHS[id-1][2])} آیه</p>
    `;

    $('readerStatus').classList.add('hidden');

    renderVerses();

    localStorage.setItem(
      'noor-last',
      JSON.stringify({surah:id,ayah:scrollAyah || 1})
    );

    updateLastRead();

    if (!translationRows.length) {
      $('readerStatus').classList.remove('hidden');
      $('readerStatus').textContent =
        'متن عربی نمایش داده شد؛ ترجمه دریافت نشد. اتصال اینترنت را بررسی کن.';
    }

    setTimeout(() => {
      document.getElementById('ayah-'+scrollAyah)
        ?.scrollIntoView({behavior:'smooth',block:'start'});
    },120);

  } catch (error) {
    $('readerStatus').classList.remove('hidden');
    $('readerStatus').textContent =
      error.message || 'بارگذاری ناموفق بود.';
  }
}

// نمایش آیات
function renderVerses(filter='') {
  const box = $('verses');
  if (!box) return;

  box.innerHTML = '';

  const query = filter.trim().toLowerCase();
  const saved = bookmarks();
  const completed = safeJSON('noor-completed', []);

  currentVerses.forEach(verse => {
    if (
      query &&
      !verse.arabic.includes(query) &&
      !verse.translation.toLowerCase().includes(query) &&
      !String(verse.number).includes(query)
    ) return;

    const key = currentSurah + ':' + verse.number;

    const article = document.createElement('article');
    article.className = 'verse';
    article.id = 'ayah-' + verse.number;

    article.innerHTML = `
      <div class="verse-top">
        <span>${faNum(currentSurah)} : ${faNum(verse.number)}</span>
        <span>${completed.includes(key) ? 'خوانده‌شده ✓' : ''}</span>
      </div>

      <div class="verse-arabic" dir="rtl">
        ${escapeHtml(verse.arabic)} ۞ ${faNum(verse.number)}
      </div>

      ${
        translationVisible
        ? `<div class="verse-translation">
            ${verse.translation
              ? escapeHtml(verse.translation)
              : 'ترجمهٔ این آیه هنوز دریافت نشده است.'}
          </div>`
        : ''
      }

      <div class="verse-buttons">
        <button class="bookmark ${saved.includes(key) ? 'saved' : ''}">
          ${saved.includes(key) ? '★ نشانک' : '☆ نشانک'}
        </button>
        <button class="mark-read">
          ${completed.includes(key) ? 'لغو ثبت مطالعه' : 'ثبت مطالعه'}
        </button>
        <button class="note-verse">یادداشت</button>
        <button class="play-verse">▶ پخش آیه</button>
      </div>
    `;

    article.querySelector('.bookmark')
      .addEventListener('click', () => toggleBookmark(key));

    article.querySelector('.mark-read')
      .addEventListener('click', () => toggleCompleted(key));

    article.querySelector('.note-verse')
      .addEventListener('click', () => editNote(key));

    article.querySelector('.play-verse')
      .addEventListener('click', () => playVerse(verse.number));

    box.appendChild(article);
  });

  if (!box.children.length) {
    box.innerHTML = '<div class="notice">آیه‌ای با این عبارت پیدا نشد.</div>';
  }
}

// ثبت آیات مطالعه‌شده
function toggleCompleted(key) {
  let list = safeJSON('noor-completed', []);

  list = list.includes(key)
    ? list.filter(item => item !== key)
    : [...list,key];

  localStorage.setItem('noor-completed', JSON.stringify(list));

  renderVerses($('ayahSearch').value);
  updateKhatm();
}

function updateKhatm() {
  const count = safeJSON('noor-completed', []).length;
  const percent = Math.min(100, count / TOTAL_AYAHS * 100);

  if ($('khatmBar')) {
    $('khatmBar').style.width = percent + '%';
  }

  if ($('khatmText')) {
    $('khatmText').textContent =
      `${faNum(count)} از ${faNum(TOTAL_AYAHS)} آیه ثبت شده است.`;
  }

  if ($('readPercent')) {
    $('readPercent').textContent =
      faNum(Math.floor(percent)) + '٪';
  }
}

function updateLastRead() {
  const last = safeJSON('noor-last', null);

  if ($('lastReadText')) {
    $('lastReadText').textContent =
      last && SURAHS[last.surah-1]
        ? `${SURAHS[last.surah-1][0]} · آیهٔ ${faNum(last.ayah || 1)}`
        : 'هنوز مطالعه‌ای ثبت نشده است';
  }

  const cached = SURAHS.filter((_,index) =>
    localStorage.getItem('noor-cache-flag-'+(index+1)) === '1'
  ).length;

  if ($('cachedCount')) {
    $('cachedCount').textContent = faNum(cached);
  }

  updateKhatm();
}

// دریافت ترجمهٔ همهٔ سوره‌ها
async function downloadAll() {
  const button = $('downloadAll');

  button.disabled = true;
  $('downloadStatus').classList.remove('hidden');
  $('downloadProgress').classList.remove('hidden');
  $('downloadBar').style.width = '0%';
  button.textContent = 'در حال دریافت…';

  try {
    await loadArabicFile();
  } catch (error) {
    showToast(error.message);
    button.disabled = false;
    button.textContent = 'دریافت ترجمهٔ کامل برای آفلاین';
    return;
  }

  let done = 0;
  const failed = [];

  for (let id=1; id<=114; id++) {
    try {
      await getJson(`/translations/${TRANSLATION}/chapters/${id}.json`);
      localStorage.setItem('noor-cache-flag-'+id,'1');
    } catch (_) {
      failed.push(id);
    }

    done++;

    $('downloadBar').style.width = (done/114*100) + '%';

    $('downloadStatus').textContent =
      `دریافت ترجمهٔ ${faNum(done)} از ۱۱۴ سوره…`;
  }

  button.disabled = false;
  button.textContent = 'تلاش دوباره برای دریافت ترجمه';

  $('downloadStatus').textContent = failed.length
    ? `دریافت کامل نشد؛ ${faNum(failed.length)} سوره ناموفق بود.`
    : 'ترجمهٔ همهٔ سوره‌ها ذخیره شد.';

  updateLastRead();

  showToast(
    failed.length
      ? 'برخی ترجمه‌ها دریافت نشدند.'
      : 'دریافت ترجمه‌ها پایان یافت.'
  );
}

// جست‌وجوی کل قرآن
function normalizeSearch(text) {
  return String(text)
    .normalize('NFC')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g,'')
    .replace(/[أإآٱ]/g,'ا')
    .replace(/ى/g,'ي')
    .trim()
    .toLowerCase();
}

let searchTimer = null;

async function globalSearch() {
  const query = normalizeSearch($('globalSearchInput').value);
  const results = $('globalSearchResults');
  const status = $('globalSearchStatus');

  results.innerHTML = '';

  if (query.length < 2) {
    status.textContent = 'برای جست‌وجو حداقل دو حرف وارد کن.';
    return;
  }

  status.textContent = 'در حال جست‌وجو در متن قرآن…';

  try {
    const data = await loadArabicFile();

    const found = data
      .filter(item => normalizeSearch(item.arabic).includes(query))
      .slice(0,100);

    status.textContent = found.length
      ? `${faNum(found.length)} نتیجه؛ حداکثر ۱۰۰ نتیجه نمایش داده می‌شود.`
      : 'نتیجه‌ای پیدا نشد.';

    found.forEach(item => {
      const button = document.createElement('button');
      button.className = 'surah-item';

      button.innerHTML = `
        <span class="surah-name">
          ${escapeHtml(SURAHS[item.surah-1][0])} · آیهٔ ${faNum(item.ayah)}
          <small style="display:block;line-height:2">
            ${escapeHtml(item.arabic)}
          </small>
        </span>
        <span class="surah-meta">باز کردن</span>
      `;

      button.addEventListener('click', () =>
        loadSurah(item.surah,item.ayah)
      );

      results.appendChild(button);
    });

  } catch (error) {
    status.textContent = error.message;
  }
}

// یادداشت آیات
function editNote(key) {
  const notes = safeJSON('noor-notes', {});
  const current = notes[key] || '';

  const value = prompt('یادداشت این آیه را بنویس:', current);

  if (value === null) return;

  if (value.trim()) {
    notes[key] = value.trim();
  } else {
    delete notes[key];
  }

  localStorage.setItem('noor-notes', JSON.stringify(notes));

  renderNotes();
  showToast('یادداشت ذخیره شد.');
}

function renderNotes() {
  const box = $('notesList');
  if (!box) return;

  const notes = safeJSON('noor-notes', {});
  const keys = Object.keys(notes);

  box.innerHTML = keys.length
    ? ''
    : '<div class="muted">هنوز یادداشتی ثبت نشده است.</div>';

  keys.forEach(key => {
    const [surah,ayah] = key.split(':').map(Number);

    const row = document.createElement('div');
    row.className = 'note-item';

    row.innerHTML = `
      <strong>
        ${escapeHtml(SURAHS[surah-1]?.[0] || 'سوره')} · آیهٔ ${faNum(ayah)}
      </strong>
      <p>${escapeHtml(notes[key])}</p>
    `;

    const open = document.createElement('button');
    open.textContent = 'باز کردن آیه';
    open.addEventListener('click', () => loadSurah(surah,ayah));

    const edit = document.createElement('button');
    edit.textContent = 'ویرایش';
    edit.addEventListener('click', () => editNote(key));

    row.append(open,edit);
    box.appendChild(row);
  });
}

// پخش صوت
const RECITERS = {
  '1':'Alafasy_128kbps',
  '2':'Abu_Bakr_Ash-Shaatree_128kbps',
  '3':'Nasser_Alqatami_128kbps',
  '4':'Yasser_Ad-Dussary_128kbps',
  '5':'Hani_Rifai_192kbps'
};

function audioUrl(surah,ayah) {
  const reciter =
    RECITERS[$('reciterSelect')?.value || '1'] || RECITERS['1'];

  return `https://everyayah.com/data/${reciter}/${String(surah).padStart(3,'0')}${String(ayah).padStart(3,'0')}.mp3`;
}

function playVerse(ayah) {
  const player = $('audioPlayer');
  if (!player) return;

  playingSurah = false;
  currentAudioIndex = ayah;

  player.src = audioUrl(currentSurah,ayah);
  player.playbackRate = Number($('audioSpeed')?.value || 1);

  $('audioStatus').textContent =
    `در حال پخش ${SURAHS[currentSurah-1][0]}، آیهٔ ${faNum(ayah)}`;

  player.play().catch(() => {
    $('audioStatus').textContent =
      'پخش صوت آغاز نشد؛ اتصال اینترنت یا دسترسی صوت را بررسی کن.';
  });
}

function playSurah() {
  if (!currentVerses.length) return;

  playingSurah = true;
  currentAudioIndex = 1;
  playCurrentAudio();
}

function playCurrentAudio() {
  const player = $('audioPlayer');

  if (!player || !currentVerses[currentAudioIndex-1]) {
    playingSurah = false;
    return;
  }

  player.src = audioUrl(currentSurah,currentAudioIndex);
  player.playbackRate = Number($('audioSpeed')?.value || 1);

  $('audioStatus').textContent =
    `پخش سورهٔ ${SURAHS[currentSurah-1][0]} · آیهٔ ${faNum(currentAudioIndex)}`;

  player.play().catch(() => {
    playingSurah = false;
    $('audioStatus').textContent =
      'پخش صوت ممکن نشد؛ اتصال اینترنت یا نشانی فایل صوتی را بررسی کن.';
  });
}

function stopAudio() {
  const player = $('audioPlayer');

  if (player) {
    player.pause();
    player.removeAttribute('src');
    player.load();
  }

  playingSurah = false;

  if ($('audioStatus')) {
    $('audioStatus').textContent = 'پخش متوقف شد.';
  }
}

// آیه روز
function renderDaily() {
  if (!allArabicReady || !allArabic.length) return;

  const today = new Date();

  const dayIndex = Math.floor(
    (
      Date.UTC(today.getFullYear(),today.getMonth(),today.getDate()) -
      Date.UTC(today.getFullYear(),0,0)
    ) / 86400000
  );

  const item = allArabic[dayIndex % allArabic.length];

  $('dailyText').textContent = item.arabic;

  $('dailyRef').textContent =
    `${SURAHS[item.surah-1][0]} · آیهٔ ${faNum(item.ayah)}`;

  $('openDaily').onclick = () => loadSurah(item.surah,item.ayah);
}

// آزمون شناخت سوره
function newQuiz() {
  if (!allArabicReady) {
    $('quizAyah').textContent = 'متن قرآن هنوز بارگذاری نشده است.';
    return;
  }

  const item = allArabic[
    Math.floor(Math.random()*allArabic.length)
  ];

  $('quizAyah').textContent = item.arabic;
  $('quizFeedback').textContent = '';

  const ids = new Set([item.surah]);

  while (ids.size < 4) {
    ids.add(Math.floor(Math.random()*114)+1);
  }

  const options = [...ids].sort(() => Math.random()-.5);
  const box = $('quizOptions');

  box.innerHTML = '';

  options.forEach(id => {
    const button = document.createElement('button');
    button.textContent = SURAHS[id-1][0];

    button.addEventListener('click', () => {
      [...box.children].forEach(child => child.disabled = true);

      $('quizFeedback').textContent =
        id === item.surah
          ? 'آفرین! پاسخ درست است.'
          : `پاسخ درست: ${SURAHS[item.surah-1][0]}`;
    });

    box.appendChild(button);
  });
}

// پشتیبان‌گیری
function exportBackup() {
  const backup = {
    app:'NoorAlQuran',
    version:1,
    createdAt:new Date().toISOString(),
    bookmarks:localStorage.getItem('noor-bookmarks') || '[]',
    last:localStorage.getItem('noor-last') || 'null',
    dark:localStorage.getItem('noor-dark') || '0',
    completed:localStorage.getItem('noor-completed') || '[]',
    notes:localStorage.getItem('noor-notes') || '{}'
  };

  const blob = new Blob(
    [JSON.stringify(backup,null,2)],
    {type:'application/json'}
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = 'noor-al-quran-backup.json';
  link.click();

  setTimeout(() => URL.revokeObjectURL(url),1000);

  showToast('فایل پشتیبان ساخته شد.');
}

function importBackup(file) {
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);

      if (data.app !== 'NoorAlQuran') {
        throw new Error('این فایل پشتیبان نور القرآن نیست.');
      }

      ['bookmarks','last','dark','completed','notes'].forEach(key => {
        const storageKey = {
          bookmarks:'noor-bookmarks',
          last:'noor-last',
          dark:'noor-dark',
          completed:'noor-completed',
          notes:'noor-notes'
        }[key];

        if (typeof data[key] === 'string') {
          localStorage.setItem(storageKey,data[key]);
        }
      });

      document.body.classList.toggle(
        'dark',
        localStorage.getItem('noor-dark') === '1'
      );

      updateLastRead();
      renderBookmarks();
      renderNotes();

      showToast('پشتیبان با موفقیت بازیابی شد.');

    } catch (error) {
      showToast(error.message || 'فایل پشتیبان معتبر نیست.');
    }
  };

  reader.readAsText(file);
}

function toggleTheme() {
  document.body.classList.toggle('dark');

  localStorage.setItem(
    'noor-dark',
    document.body.classList.contains('dark') ? '1' : '0'
  );
}

function initTheme() {
  document.body.classList.toggle(
    'dark',
    localStorage.getItem('noor-dark') === '1'
  );
}

// راه‌اندازی برنامه
function init() {
  initTheme();

  renderFeatured();
  renderSurahs();
  updateLastRead();

  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click',() => showView(tab.dataset.view));
  });

  $('themeQuick').addEventListener('click',toggleTheme);
  $('themeSettings').addEventListener('click',toggleTheme);

  $('openSurahs').addEventListener('click',() => showView('surahsView'));
  $('allSurahs1').addEventListener('click',() => showView('surahsView'));
  $('openJuz').addEventListener('click',() => showView('juzView'));
  $('openGlobalSearch').addEventListener('click',() => showView('globalSearchView'));
  $('openMore').addEventListener('click',() => showView('moreView'));

  $('surahSearch').addEventListener('input',event =>
    renderSurahs(event.target.value)
  );

  $('globalSearchInput').addEventListener('input',() => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(globalSearch,250);
  });

  $('ayahSearch').addEventListener('input',event =>
    renderVerses(event.target.value)
  );

  $('continueBtn').addEventListener('click',() => {
    const last = safeJSON('noor-last',null);
    loadSurah(last?.surah || 1,last?.ayah || 1);
  });

  $('downloadAll').addEventListener('click',downloadAll);

  $('backToSurahs').addEventListener('click',() =>
    showView('surahsView')
  );

  $('toggleTranslation').addEventListener('click',() => {
    translationVisible = !translationVisible;
    renderVerses($('ayahSearch').value);
  });

  $('prevSurah').addEventListener('click',() =>
    loadSurah(Math.max(1,currentSurah-1))
  );

  $('nextSurah').addEventListener('click',() =>
    loadSurah(Math.min(114,currentSurah+1))
  );

  $('playSurah').addEventListener('click',playSurah);
  $('stopAudio').addEventListener('click',stopAudio);

  $('audioPlayer').addEventListener('ended',() => {
    if (
      playingSurah &&
      currentAudioIndex < SURAHS[currentSurah-1][2]
    ) {
      currentAudioIndex++;
      playCurrentAudio();
    } else if (playingSurah) {
      playingSurah = false;
      $('audioStatus').textContent = 'پخش سوره پایان یافت.';
    }
  });

  $('fontSize').addEventListener('input',event => {
    document.documentElement.style.setProperty(
      '--arabic-size',
      event.target.value+'px'
    );
  });

  $('audioSpeed').addEventListener('change',event => {
    $('audioPlayer').playbackRate = Number(event.target.value);
  });

  $('newQuiz').addEventListener('click',newQuiz);

  $('exportBackup').addEventListener('click',exportBackup);

  $('importBackupBtn').addEventListener('click',() =>
    $('importBackupFile').click()
  );

  $('importBackupFile').addEventListener('change',event =>
    importBackup(event.target.files[0])
  );

  loadArabicFile()
    .then(renderDaily)
    .catch(error => {
      $('dailyText').textContent = 'فایل متن قرآن بارگذاری نشد.';
      $('dailyRef').textContent = error.message;
    });

  openDb().catch(() => {
    showToast('ذخیره‌سازی آفلاین در این مرورگر فعال نیست.');
  });
}

init();

