import { loadStageAndRender, loadProvincesAndRender, connectToStageUpdates } from './load-render.js';
import {createDownloadJson} from "./helper.js";

const state = {
  provinces: [],
  towns: [],
  currentProvince: null,
  currentTown: null,
  currentSchedule: null,
};

function getHtmlElements() {
    return {
        stage: document.getElementById('stageValue'),
        provinces: document.getElementById('provincesList'),
        towns: document.getElementById('townsList'),
        schedule: document.getElementById('scheduleList'),
        selectedProvince: document.getElementById('townsTitle'),
        scheduleTitle: document.getElementById('scheduleTitle'),
        lastUpdated: document.getElementById('lastUpdatedLabel'),
        refreshBtn: document.getElementById('refreshButton'),
        exportBtn: document.getElementById('exportScheduleButton'),
        provincesSection: document.getElementById('provincesSection'),
        townsSection: document.getElementById('townsSection'),
        scheduleSection: document.getElementById('scheduleSection'),
        homeBtn: document.getElementById('navHomeButton'),
        townsBackBtn: document.getElementById('townsBackButton'),
        scheduleBackBtn: document.getElementById('scheduleBackButton'),
    };
}

// Handles button click events that affect UI

function clickUIHandler(html, state) {

    html.homeBtn.addEventListener("click", () => {
        window.location.reload();
    });

    html.refreshBtn.addEventListener('click', async () => {
        await Promise.all([
            loadProvincesAndRender(html, state, true),
            loadStageAndRender(html)
        ]);
    });

    html.exportBtn.addEventListener('click', () => {
        if (!state.currentSchedule) return;
        createDownloadJson(state.currentSchedule, `${state.currentProvince || 'province'}-${state.currentTown || 'town'}-schedule.json`);
    });

    html.townsBackBtn.onclick = () => {
        html.townsSection.classList.add('isHidden');
        html.provincesSection.classList.remove('isHidden');
    };

    html.scheduleBackBtn.onclick = () => {
        html.scheduleSection.classList.add('isHidden');
        html.townsSection.classList.remove('isHidden');
    };
}

// It all starts here

document.addEventListener("DOMContentLoaded", () => {
    const html = getHtmlElements();
    clickUIHandler(html, state);
    loadStageAndRender(html)
        .then(() => loadProvincesAndRender(html, state)
            .then(() => connectToStageUpdates(html)) );
});