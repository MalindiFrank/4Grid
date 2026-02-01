import { getHtmlElements, attachUIHandlers, loadStageAndRender, loadProvincesAndRender, connectToStageUpdates } from './document.js';

const state = {
  provinces: [],
  towns: [],
  currentProvince: null,
  currentTown: null,
  currentSchedule: null,
};

const el = getHtmlElements();
attachUIHandlers(el, state);

// Title click → reloads page
const homeBtn = document.getElementById('navHomeButton');
if (homeBtn) {
    homeBtn.addEventListener("click", () => {
        window.location.reload(true);
    });
}

// It all starts here
loadStageAndRender(el)
    .then(() => loadProvincesAndRender(el, state)
        .then(() => connectToStageUpdates(el)) );

