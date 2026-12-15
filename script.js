const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('.site-nav');

menuToggle?.addEventListener('click', () => {
  const open = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(open));
  siteNav?.classList.toggle('is-open', open);
});

siteNav?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    siteNav.classList.remove('is-open');
    menuToggle?.setAttribute('aria-expanded', 'false');
  });
});

const flowCopy = {
  worker: {
    label: 'tab-worker',
    steps: [
      ['INPUT / 01', 'Share a profile', 'Skills, state, age, experience and expected wage.'],
      ['MATCH / 02', 'Explore up to 5 jobs', 'The system returns a ranked shortlist based on the worker’s profile.'],
      ['ACTION / 03', 'Apply with contact details', 'A worker can add their name and mobile number to apply.'],
    ],
  },
  employer: {
    label: 'tab-employer',
    steps: [
      ['INPUT / 01', 'Choose a job', 'The employer selects the role they want to fill.'],
      ['MATCH / 02', 'Review up to 10 workers', 'The system shows matching worker profiles, including name and mobile.'],
      ['ACTION / 03', 'Hire & track', 'The employer can hire a match; hired workers appear in Hired List.'],
    ],
  },
};

const flowTabs = [...document.querySelectorAll('.flow-tab')];
const flowPanel = document.querySelector('#flow-panel');
const flowSteps = document.querySelector('#flow-steps');
flowTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const flow = flowCopy[tab.dataset.flow];
    if (!flow || !flowSteps || !flowPanel) return;
    flowTabs.forEach((item) => {
      const selected = item === tab;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-selected', String(selected));
    });
    flowPanel.setAttribute('aria-labelledby', flow.label);
    flowSteps.innerHTML = flow.steps.map(([step, title, description], index) => `
      ${index ? '<span class="flow-arrow" aria-hidden="true">→</span>' : ''}
      <div class="flow-step ${index === 1 ? 'flow-step-accent' : ''}">
        <span class="step-index">${step}</span><strong>${title}</strong><p>${description}</p>
      </div>`).join('');
  });
});

const eventFilterButtons = [...document.querySelectorAll('.filter-button')];
const eventRows = [...document.querySelectorAll('.event-row')];
eventFilterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    eventFilterButtons.forEach((item) => {
      const selected = item === button;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    eventRows.forEach((event) => {
      event.hidden = filter !== 'all' && event.dataset.category !== filter;
    });
  });
});

const sectionLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];
const trackedSections = sectionLinks.map((link) => document.querySelector(link.getAttribute('href'))).filter(Boolean);
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      sectionLinks.forEach((link) => {
        link.classList.toggle('is-current', link.hash === `#${entry.target.id}`);
      });
    });
  }, { rootMargin: '-35% 0px -55% 0px' });
  trackedSections.forEach((section) => observer.observe(section));
}

// Certificate archive: static originals and display copies are indexed in a local JSON catalog.
const certificateGrid = document.querySelector('#certificate-grid');
const categoryBar = document.querySelector('#certificate-categories');
const certificateSearch = document.querySelector('#certificate-search');
const certificateCount = document.querySelector('#certificate-count');
const certificateEmpty = document.querySelector('#certificate-empty');
const certificateDialog = document.querySelector('#certificate-dialog');
const previewArea = document.querySelector('#certificate-preview-area');
const certificateDialogTitle = document.querySelector('#certificate-dialog-title');
const certificateDialogMeta = document.querySelector('#certificate-dialog-meta');
const certificateDialogType = document.querySelector('#certificate-dialog-type');
const certificateDownload = document.querySelector('#certificate-download');
const certificateOpenOriginal = document.querySelector('#certificate-open-original');
const certificateEnhancementLabel = document.querySelector('#certificate-enhancement-label');
let archiveRecords = [];
let localRecords = [];
let activeFileType = 'all';
let activeCategory = 'all';
let zoom = 1;
const objectUrls = new Map();

function escapeHtml(value = '') {
  return String(value).replace(./[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function safeAsset(path) {
  if (typeof path !== 'string') return '';
  if (path.startsWith('./certificates/') || path.startsWith('./assets/')) return encodeURI(path);
  if (path.startsWith('blob:')) return path;
  return '';
}
function recordType(record) {
  const name = `${record.fileName || record.name || ''} ${record.path || record.file || ''}`.toLowerCase();
  return record.type === 'pdf' || name.endsWith('.pdf') ? 'pdf' : 'image';
}
function recordPath(record, useDisplay = false) {
  if (record.localBlob) {
    const displayBlob = useDisplay && record.localDisplayBlob;
    const blob = displayBlob || record.localBlob;
    const key = `${record.id}:${displayBlob ? 'display' : 'original'}`;
    if (!objectUrls.has(key)) objectUrls.set(key, URL.createObjectURL(blob));
    return objectUrls.get(key);
  }
  const candidate = useDisplay ? (record.display || record.preview || record.file) : (record.file || record.path);
  return safeAsset(candidate);
}
function displayName(record) {
  return record.title || record.name || record.fileName || 'Untitled certificate';
}
function certificateCard(record) {
  const type = recordType(record);
  const thumb = type === 'pdf' && !(record.preview || record.display) ? '' : recordPath(record, true);
  const issuer = record.issuer || 'Issuer not detected';
  const date = record.year || record.date || '';
  const category = record.category || 'Uncategorised';
  const thumbMarkup = type === 'image'
    ? `<img class="certificate-thumb" src="${escapeHtml(thumb)}" alt="Preview of ${escapeHtml(displayName(record))}" loading="lazy" data-open-certificate="${escapeHtml(record.id)}">`
    : thumb
      ? `<img class="certificate-thumb pdf-thumb" src="${escapeHtml(thumb)}" alt="First page preview of ${escapeHtml(displayName(record))}" loading="lazy" data-open-certificate="${escapeHtml(record.id)}">`
      : `<button class="certificate-thumb pdf-thumb certificate-pdf-placeholder" type="button" data-open-certificate="${escapeHtml(record.id)}" aria-label="Preview ${escapeHtml(displayName(record))}"><span>PDF</span><i>OPEN DOCUMENT ↗</i></button>`;
  return `<article class="certificate-card" data-archive-id="${escapeHtml(record.id)}">
    ${thumbMarkup}
    <div class="certificate-card-body"><div class="certificate-card-tags"><span class="certificate-card-tag">${escapeHtml(category)}</span><span class="certificate-file-type">${type.toUpperCase()}</span></div>
      <h4 title="${escapeHtml(displayName(record))}">${escapeHtml(displayName(record))}</h4><p>${escapeHtml(issuer)}</p>
      <div class="certificate-card-meta"><span>${escapeHtml(date || 'Date not detected')}</span><span>${record.localBlob ? 'LOCAL' : 'DRIVE'}</span></div></div>
    <div class="certificate-card-actions"><button class="certificate-preview-button" type="button" data-open-certificate="${escapeHtml(record.id)}">Preview + zoom ↗</button><a class="certificate-download-button" href="${escapeHtml(recordPath(record))}" download="${escapeHtml(record.fileName || record.name || 'certificate')}">Download ↓</a></div>
  </article>`;
}
function filterRecords() {
  const query = (certificateSearch?.value || '').trim().toLowerCase();
  const records = [...archiveRecords, ...localRecords].filter((record) => {
    const matchesType = activeFileType === 'all' || recordType(record) === activeFileType;
    const matchesCategory = activeCategory === 'all' || (record.category || 'Uncategorised') === activeCategory;
    const haystack = [record.title, record.issuer, record.year, record.date, record.name, record.fileName, record.category, record.description].join(' ').toLowerCase();
    return matchesType && matchesCategory && (!query || haystack.includes(query));
  });
  if (certificateGrid) certificateGrid.innerHTML = records.map(certificateCard).join('') || '';
  if (certificateEmpty) certificateEmpty.hidden = records.length > 0;
  if (certificateCount) certificateCount.textContent = String(archiveRecords.length + localRecords.length);
  return records;
}
function renderCategories() {
  if (!categoryBar) return;
  const categories = [...new Set([...archiveRecords, ...localRecords].map((record) => record.category || 'Uncategorised'))].sort((a, b) => a.localeCompare(b));
  categoryBar.innerHTML = `<button class="category-filter ${activeCategory === 'all' ? 'is-active' : ''}" type="button" data-certificate-category="all" aria-pressed="${activeCategory === 'all'}">All categories <span>${archiveRecords.length + localRecords.length}</span></button>` + categories.map((category) => {
    const count = [...archiveRecords, ...localRecords].filter((record) => (record.category || 'Uncategorised') === category).length;
    return `<button class="category-filter ${activeCategory === category ? 'is-active' : ''}" type="button" data-certificate-category="${escapeHtml(category)}" aria-pressed="${activeCategory === category}">${escapeHtml(category)} <span>${count}</span></button>`;
  }).join('');
}

async function openUploadDb() {
  if (!('indexedDB' in window)) return null;
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('abhay-certificate-gallery', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('uploads', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function idbAll() {
  const db = await openUploadDb();
  if (!db) return [];
  return new Promise((resolve, reject) => {
    const request = db.transaction('uploads', 'readonly').objectStore('uploads').getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}
async function idbPut(record) {
  const db = await openUploadDb();
  if (!db) throw new Error('Local browser storage is unavailable.');
  return new Promise((resolve, reject) => {
    const request = db.transaction('uploads', 'readwrite').objectStore('uploads').put(record);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
async function loadArchive() {
  if (!certificateGrid) return;
  try {
    const response = await fetch('./certificates/catalog.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`Archive catalog returned ${response.status}`);
    const catalog = await response.json();
    archiveRecords = Array.isArray(catalog.files) ? catalog.files : [];
    localRecords = await idbAll();
    renderCategories();
    filterRecords();
    const caption = document.querySelector('.certificate-gallery-head .section-kicker');
    if (caption) caption.innerHTML = `<span>DRIVE ARCHIVE</span> / ${archiveRecords.length} FILES`;
  } catch (error) {
    certificateGrid.innerHTML = '<div class="certificate-loading">The certificate index could not be loaded. Please refresh the page.</div>';
    console.error('Certificate archive could not load:', error);
  }
}

function openCertificate(record) {
  if (!certificateDialog || !previewArea) return;
  const type = recordType(record);
  const original = recordPath(record, false);
  const display = recordPath(record, true) || original;
  zoom = 1;
  certificateDialogTitle.textContent = displayName(record);
  certificateDialogMeta.textContent = [record.issuer, record.year || record.date, record.category, record.fileName || record.name].filter(Boolean).join(' · ');
  certificateDialogType.textContent = type === 'pdf' ? 'PDF · ORIGINAL' : ((record.display || record.localDisplayBlob) ? 'ADJUSTED DISPLAY COPY' : 'ORIGINAL PHOTO');
  certificateDownload.href = original;
  certificateDownload.download = record.fileName || record.name || 'certificate';
  certificateOpenOriginal.href = original;
  certificateEnhancementLabel.textContent = type === 'image' && (record.display || record.localDisplayBlob) ? 'Original preserved · adjusted copy for viewing' : 'Original preserved';
  previewArea.innerHTML = type === 'pdf'
    ? `<iframe title="PDF preview: ${escapeHtml(displayName(record))}" src="${escapeHtml(original)}#toolbar=1&navpanes=0&view=FitH"></iframe>`
    : `<img class="certificate-zoom-target" src="${escapeHtml(display)}" alt="${escapeHtml(displayName(record))}">`;
  certificateDialog.showModal();
}

certificateGrid?.addEventListener('click', (event) => {
  const button = event.target.closest('[data-open-certificate]');
  if (!button) return;
  const record = [...archiveRecords, ...localRecords].find((item) => item.id === button.dataset.openCertificate);
  if (record) openCertificate(record);
});
categoryBar?.addEventListener('click', (event) => {
  const button = event.target.closest('[data-certificate-category]');
  if (!button) return;
  activeCategory = button.dataset.certificateCategory;
  renderCategories();
  filterRecords();
});
document.querySelectorAll('.certificate-type').forEach((button) => {
  button.addEventListener('click', () => {
    activeFileType = button.dataset.fileType;
    document.querySelectorAll('.certificate-type').forEach((item) => {
      const selected = item === button;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    filterRecords();
  });
});
certificateSearch?.addEventListener('input', filterRecords);
document.addEventListener('keydown', (event) => {
  if (event.key === './' && !event.ctrlKey && !event.metaKey && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName) && certificateSearch) {
    event.preventDefault();
    certificateSearch.focus();
  }
});

document.querySelector('#certificate-dialog-close')?.addEventListener('click', () => certificateDialog?.close());
certificateDialog?.addEventListener('click', (event) => {
  if (event.target === certificateDialog) certificateDialog.close();
});
function changeZoom(delta) {
  zoom = Math.min(3, Math.max(.5, zoom + delta));
  const target = previewArea?.querySelector('.certificate-zoom-target, iframe');
  if (target) target.style.transform = `scale(${zoom})`;
}
document.querySelector('#certificate-zoom-in')?.addEventListener('click', () => changeZoom(.2));
document.querySelector('#certificate-zoom-out')?.addEventListener('click', () => changeZoom(-.2));
document.querySelector('#certificate-fullscreen')?.addEventListener('click', async () => {
  try {
    if (certificateDialog?.requestFullscreen) await certificateDialog.requestFullscreen();
  } catch (error) { console.warn('Full-screen preview is not available in this browser.', error); }
});

async function makeLocalDisplayCopy(file) {
  if (!file.type.startsWith('image/') || typeof createImageBitmap !== 'function') return null;
  let bitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { try { bitmap = await createImageBitmap(file); } catch { return null; } }
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) { bitmap.close?.(); return null; }
  context.filter = 'brightness(1.04) contrast(1.05)';
  context.drawImage(bitmap, 0, 0, width, height);
  context.filter = 'none';
  bitmap.close?.();

  let displayCanvas = canvas;
  try {
    const pixels = context.getImageData(0, 0, width, height).data;
    let left = width, top = height, right = -1, bottom = -1;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const offset = (y * width + x) * 4;
        const gray = (pixels[offset] + pixels[offset + 1] + pixels[offset + 2]) / 3;
        if (gray < 242) { left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y); }
      }
    }
    const padX = Math.max(20, Math.round(width * .045));
    const padY = Math.max(20, Math.round(height * .045));
    const crop = [Math.max(0, left - padX), Math.max(0, top - padY), Math.min(width, right + padX + 1), Math.min(height, bottom + padY + 1)];
    const cropArea = Math.max(0, crop[2] - crop[0]) * Math.max(0, crop[3] - crop[1]);
    if (right >= 0 && cropArea >= width * height * .55 && cropArea <= width * height * .985) {
      const cropped = document.createElement('canvas');
      cropped.width = crop[2] - crop[0];
      cropped.height = crop[3] - crop[1];
      cropped.getContext('2d').drawImage(canvas, crop[0], crop[1], cropped.width, cropped.height, 0, 0, cropped.width, cropped.height);
      displayCanvas = cropped;
    }
  } catch { /* Keep the complete image if safe border detection is unavailable. */ }

  try {
    const sharpenContext = displayCanvas.getContext('2d', { willReadFrequently: true });
    const frame = sharpenContext.getImageData(0, 0, displayCanvas.width, displayCanvas.height);
    const source = frame.data;
    const result = new Uint8ClampedArray(source);
    const row = displayCanvas.width * 4;
    for (let y = 1; y < displayCanvas.height - 1; y += 1) {
      for (let x = 1; x < displayCanvas.width - 1; x += 1) {
        const i = y * row + x * 4;
        for (let channel = 0; channel < 3; channel += 1) {
          const neighbors = (source[i - 4 + channel] + source[i + 4 + channel] + source[i - row + channel] + source[i + row + channel]) / 4;
          result[i + channel] = source[i + channel] + .14 * (source[i + channel] - neighbors);
        }
      }
    }
    frame.data.set(result);
    sharpenContext.putImageData(frame, 0, 0);
  } catch { /* Tone and orientation adjustments remain available without sharpening. */ }
  return new Promise((resolve) => displayCanvas.toBlob(resolve, 'image/jpeg', .92));
}

document.querySelector('#certificate-upload-input')?.addEventListener('change', async (event) => {
  const files = [...(event.target.files || [])];
  for (const file of files) {
    if (!(file.type === 'application/pdf' || file.type.startsWith('image/'))) continue;
    const record = {
      id: `local-${crypto.randomUUID()}`,
      name: file.name,
      fileName: file.name,
      title: file.name.replace(./\.[^.]+$/, '').replace(./[_-]+/g, ' '),
      issuer: '',
      year: '',
      category: 'New uploads',
      type: file.type === 'application/pdf' ? 'pdf' : 'image',
      localBlob: file,
      local: true,
    };
    try {
      if (record.type === 'image') {
        try { record.localDisplayBlob = await makeLocalDisplayCopy(file); } catch { record.localDisplayBlob = null; }
      }
      await idbPut(record);
      localRecords.push(record);
    } catch (error) {
      alert(`Could not save ${file.name} in this browser. ${error.message}`);
    }
  }
  event.target.value = '';
  renderCategories();
  filterRecords();
});

loadArchive();
