// =========================================================================
// ON WAY – Real Drink Photography Renderer (No Artificial Watermarks)
// =========================================================================
window.ONWAY_VISUALS = (function () {
  function renderDrinkVisual(item) {
    const src = item.image || `assets/drinks/drink_${item.id}.jpg`;
    if (src) {
      return `<img class="drink-real-photo" src="${src}" alt="${item.nameAr}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/logo-brown.png';this.style.objectFit='contain';this.style.padding='24px';">`;
    }
    return `<img class="drink-real-photo" src="assets/logo-brown.png" alt="${item.nameAr}" style="object-fit:contain;padding:24px;">`;
  }

  return { renderDrinkVisual };
})();
