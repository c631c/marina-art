const tabs = [...document.querySelectorAll('.thumbnail')];
const tabList = document.querySelector('.thumbnails');
const panel = document.querySelector('#gallery-panel');
const galleryAvif = document.querySelector('#gallery-avif');
const galleryImage = document.querySelector('#gallery-image');
const galleryChapter = document.querySelector('#gallery-chapter');
const galleryTitle = document.querySelector('#gallery-title');
const galleryDescription = document.querySelector('#gallery-description');
const galleryCount = document.querySelector('#gallery-count');
const galleryStatus = document.querySelector('#gallery-status');
const viewer = document.querySelector('#viewer');
const viewerAvif = document.querySelector('#viewer-avif');
const viewerImage = document.querySelector('#viewer-image');
const viewerChapter = document.querySelector('#viewer-chapter');
const viewerTitle = document.querySelector('#viewer-title');
const viewerDetails = document.querySelector('#viewer-details');
const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
const imageAnimations = new Map();
let current = 0;

function showImage(avifSource, image, base, alt, direction) {
  avifSource.srcset = `${base}-480.avif 480w, ${base}.avif 768w`;
  image.srcset = `${base}-480.webp 480w, ${base}.webp 768w`;
  image.src = `${base}.webp`;
  image.alt = alt;
  imageAnimations.get(image)?.cancel();
  if (direction && motion.matches) {
    imageAnimations.set(image, image.animate(
      [{ opacity: .3, transform: 'translateX(' + (direction * 12) + 'px)' }, { opacity: 1, transform: 'translateX(0)' }],
      { duration: 380, easing: 'cubic-bezier(.22, 1, .36, 1)' }
    ));
  }
}

function selectArtwork(index, direction) {
  current = (index + tabs.length) % tabs.length;
  const selected = tabs[current];
  const sourceImg = selected.querySelector('img');
  const base = selected.dataset.base;
  const chapter = selected.dataset.chapter;
  const title = selected.dataset.title;
  const description = selected.dataset.description;

  for (const tab of tabs) {
    tab.setAttribute('aria-selected', String(tab === selected));
    tab.tabIndex = tab === selected ? 0 : -1;
  }
  panel.setAttribute('aria-labelledby', selected.id);
  showImage(galleryAvif, galleryImage, base, sourceImg.alt, viewer.open ? 0 : direction);
  galleryChapter.textContent = chapter;
  galleryTitle.textContent = title;
  galleryDescription.textContent = description;
  galleryCount.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(tabs.length).padStart(2, '0');
  galleryStatus.textContent = (current + 1) + ' из ' + tabs.length + '. ' + title;

  showImage(viewerAvif, viewerImage, base, sourceImg.alt, viewer.open ? direction : 0);
  viewerChapter.textContent = chapter + ' · ' + String(current + 1).padStart(2, '0') + ' / ' + String(tabs.length).padStart(2, '0');
  viewerTitle.textContent = title;
  viewerDetails.textContent = description;

  const bounds = tabList.getBoundingClientRect();
  const selectedBounds = selected.getBoundingClientRect();
  if (selectedBounds.left < bounds.left || selectedBounds.right > bounds.right) {
    tabList.scrollTo({
      left: selected.offsetLeft - 5,
      behavior: motion.matches && !viewer.open ? 'smooth' : 'instant'
    });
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

function openDialog(dialog, trigger) {
  trigger.focus({ preventScroll: true });
  dialog.showModal();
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

if (motion.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (motion.matches) {
        entry.target.animate(
          [{ opacity: .4, transform: 'translateY(24px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 740, easing: 'cubic-bezier(.22, 1, .36, 1)' }
        );
      }
    }
  }, { threshold: .15 });
  document.querySelectorAll('.collection-heading, .gallery, .author-copy, .author-portrait, .footer-header, .contact-grid').forEach(element => observer.observe(element));
}
