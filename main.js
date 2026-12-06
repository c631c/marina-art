const tabs = [...document.querySelectorAll('.thumbnail')];
const tabList = document.querySelector('.thumbnails');
const panel = document.querySelector('#gallery-panel');
const galleryAvif = document.querySelector('#gallery-avif');
const galleryImage = document.querySelector('#gallery-image');
const galleryCopy = document.querySelector('.gallery-copy');
const galleryChapter = document.querySelector('#gallery-chapter');
const galleryTitle = document.querySelector('#gallery-title');
const galleryDescription = document.querySelector('#gallery-description');
const galleryCount = document.querySelector('#gallery-count');
const galleryStatus = document.querySelector('#gallery-status');
const viewer = document.querySelector('#viewer');
const viewerAvif = document.querySelector('#viewer-avif');
const viewerImage = document.querySelector('#viewer-image');
const viewerChapter = document.querySelector('#viewer-chapter');
const viewerCounter = document.querySelector('#viewer-counter');
const viewerTitle = document.querySelector('#viewer-title');
const viewerDetails = document.querySelector('#viewer-details');
const viewerBody = document.querySelector('.viewer-body');
const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
let current = 0;
let transitionToken = 0;

function setPictureSources(avifSource, image, base, alt) {
  avifSource.srcset = `${base}-480.avif 480w, ${base}.avif 768w`;
  image.srcset = `${base}-480.webp 480w, ${base}.webp 768w`;
  image.src = `${base}.webp`;
  image.alt = alt;
}

async function swapSmooth(avifSource, image, copyEl, base, alt, direction, applyText) {
  const token = ++transitionToken;
  const animate = Boolean(direction && motion.matches);

  if (!animate) {
    setPictureSources(avifSource, image, base, alt);
    applyText();
    return;
  }

  image.style.transform = `translateX(${direction * -8}px)`;
  image.classList.add('is-switching');
  if (copyEl) copyEl.classList.add('is-switching');

  await new Promise(resolve => setTimeout(resolve, 150));
  if (token !== transitionToken) return;

  setPictureSources(avifSource, image, base, alt);
  applyText();

  try {
    await image.decode();
  } catch {}
  if (token !== transitionToken) return;

  image.style.transition = 'none';
  image.style.transform = `translateX(${direction * 10}px)`;
  void image.offsetWidth;
  image.style.transition = '';
  image.style.transform = 'translateX(0)';
  image.classList.remove('is-switching');
  if (copyEl) copyEl.classList.remove('is-switching');
}

function selectArtwork(index, direction) {
  const next = (index + tabs.length) % tabs.length;
  const changed = next !== current;
  current = next;
  const selected = tabs[current];
  const sourceImg = selected.querySelector('img');
  const base = selected.dataset.base;
  const chapter = selected.dataset.chapter;
  const title = selected.dataset.title;
  const description = selected.dataset.description;
  const counterText = String(current + 1).padStart(2, '0') + ' / ' + String(tabs.length).padStart(2, '0');

  for (const tab of tabs) {
    tab.setAttribute('aria-selected', String(tab === selected));
    tab.tabIndex = tab === selected ? 0 : -1;
  }
  panel.setAttribute('aria-labelledby', selected.id);
  galleryCount.textContent = counterText;
  galleryStatus.textContent = (current + 1) + ' из ' + tabs.length + '. ' + title;

  const updateGalleryText = () => {
    galleryChapter.textContent = chapter;
    galleryTitle.textContent = title;
    galleryDescription.textContent = description;
  };
  const updateViewerText = () => {
    viewerChapter.textContent = chapter;
    viewerCounter.textContent = counterText;
    viewerTitle.textContent = title;
    viewerDetails.textContent = description;
    if (viewer.open && viewerBody) viewerBody.scrollTo({ top: 0, behavior: motion.matches ? 'smooth' : 'instant' });
  };

  if (viewer.open) {
    setPictureSources(galleryAvif, galleryImage, base, sourceImg.alt);
    updateGalleryText();
    swapSmooth(viewerAvif, viewerImage, viewerDetails, base, sourceImg.alt, changed ? direction : 0, updateViewerText);
  } else {
    setPictureSources(viewerAvif, viewerImage, base, sourceImg.alt);
    updateViewerText();
    swapSmooth(galleryAvif, galleryImage, galleryCopy, base, sourceImg.alt, changed ? direction : 0, updateGalleryText);
  }
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectArtwork(index, Math.sign(index - current)));
});

tabList.addEventListener('keydown', event => {
  const indexes = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: tabs.length - 1 };
  const index = indexes[event.key];
  if (index === undefined) return;
  event.preventDefault();
  selectArtwork(index, Math.sign(index - current));
  tabs[current].focus({ preventScroll: true });
});

for (const button of document.querySelectorAll('[data-step]')) {
  button.addEventListener('click', () => {
    const direction = Number(button.dataset.step);
    selectArtwork(current + direction, direction);
  });
}

function bindSwipe(element) {
  if (!element) return;
  let startX = 0;
  let startY = 0;
  element.addEventListener('touchstart', event => {
    if (event.touches.length !== 1) return;
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
  }, { passive: true });
  element.addEventListener('touchend', event => {
    if (!startX || event.changedTouches.length !== 1) return;
    const dx = event.changedTouches[0].clientX - startX;
    const dy = event.changedTouches[0].clientY - startY;
    startX = 0;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      const direction = dx < 0 ? 1 : -1;
      selectArtwork(current + direction, direction);
    }
  }, { passive: true });
}

bindSwipe(document.querySelector('.gallery-mat'));
bindSwipe(document.querySelector('.viewer-media'));

function openDialog(dialog, trigger) {
  trigger.focus({ preventScroll: true });
  dialog.showModal();
  if (viewerBody) viewerBody.scrollTop = 0;
}

for (const trigger of document.querySelectorAll('[data-open-hero]')) {
  trigger.addEventListener('click', event => {
    selectArtwork(0, 0);
    openDialog(viewer, event.currentTarget);
  });
}
for (const id of ['#open-viewer', '#open-viewer-image']) {
  const el = document.querySelector(id);
  if (el) {
    el.addEventListener('click', event => {
      selectArtwork(current, 0);
      openDialog(viewer, event.currentTarget);
    });
  }
}
viewer.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  const direction = event.key === 'ArrowRight' ? 1 : -1;
  selectArtwork(current + direction, direction);
});

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
      dialog.close();
    }
  });
}

// Smooth, zero-flash scroll reveal (elements start hidden BEFORE entering viewport)
if (motion.matches && 'IntersectionObserver' in window) {
  const revealTargets = [...document.querySelectorAll('[data-reveal]')];
  const observer = new IntersectionObserver((entries, obs) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      obs.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -5% 0px', threshold: 0.01 });

  for (const el of revealTargets) {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.95) {
      el.classList.add('is-visible');
    } else {
      observer.observe(el);
    }
  }
}

// Quietly warm browser cache for the other 3 paintings during idle time so switching never flashes
const scheduleWarm = window.requestIdleCallback || (cb => setTimeout(cb, 1400));
scheduleWarm(() => {
  const suffix = window.devicePixelRatio > 1.3 || window.innerWidth > 900 ? '.avif' : '-480.avif';
  tabs.slice(1).forEach(tab => {
    const pre = new Image();
    pre.decoding = 'async';
    pre.src = tab.dataset.base + suffix;
  });
});
