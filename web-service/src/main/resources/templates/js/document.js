import { formatTimeStr, setLastUpdated, createDownloadJson } from './helper.js';
import { fetchProvinces, fetchTowns, fetchSchedule, fetchStage } from './api.js';

export function getHtmlElements() {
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
    };
}

export async function loadStageAndRender(htmlElement) {
    try {
        const data = await fetchStage();
        htmlElement.stage.textContent = `Stage ${data.stage ?? 0}`;
        setLastUpdated(htmlElement.lastUpdated);
    } catch (err) {
        console.error(err);
        htmlElement.stage.textContent = 'Error loading stage.';
    }
}

export function connectToStageUpdates(htmlElement) {
    const eventSource = new EventSource('/api/stage-updates');
    eventSource.addEventListener('stage-update', (event) => {
        const data = JSON.parse(event.data);
        htmlElement.stage.textContent = `Stage ${data.stage ?? 0}`;
        setLastUpdated(htmlElement.lastUpdated);
    });
    eventSource.onerror = (err) => console.error('SSE Error:', err);
}

export async function loadProvincesAndRender(htmlElement, state, force = false) {
    try {
        if (!Array.isArray(state.provinces)) state.provinces = [];
        if (state.provinces.length === 0 || force) {
            const list = await fetchProvinces();
            state.provinces.splice(0, state.provinces.length, ...list);
        }
        renderProvinces(htmlElement, state);
        setLastUpdated(htmlElement.lastUpdated);
    } catch (err) {
        console.error(err);
        htmlElement.provinces.innerHTML = '<div class="error">Error loading provinces.</div>';
    }
}

export function renderProvinces(htmlElement, state) {
    const list = state.provinces || [];

    htmlElement.provinces.innerHTML = '';
    if (list.length === 0) {
        htmlElement.provinces.innerHTML = '<div class="empty">No provinces found.</div>';
        return;
    }

    list.forEach(p => {
        const card = document.createElement('div');
        card.className = 'card clickable';
        card.textContent = p;
        card.onclick = () => loadTownsAndRender(htmlElement, state, p);
        htmlElement.provinces.appendChild(card);
    });
}

export async function loadTownsAndRender(htmlElement, state, province) {
    state.currentProvince = province;
    htmlElement.provincesSection.classList.add('isHidden');
    htmlElement.townsSection.classList.remove('isHidden');
    htmlElement.selectedProvince.textContent = `Towns in ${province}`;
    htmlElement.towns.innerHTML = '<div class="loading">Loading...</div>';

    try {
        const list = await fetchTowns(province);
        if (!Array.isArray(state.towns)) state.towns = [];
        state.towns.splice(0, state.towns.length, ...list);
        renderTowns(htmlElement, state);
        setLastUpdated(htmlElement.lastUpdated);
    } catch (err) {
        console.error(err);
        htmlElement.towns.innerHTML = '<div class="error">Error loading towns.</div>';
    }
}

export function renderTowns(htmlElement, state) {
    const list = state.towns || [];

    htmlElement.towns.innerHTML = '';
    if (list.length === 0) {
        htmlElement.towns.innerHTML = '<div class="empty">No towns found.</div>';
        return;
    }

    list.forEach(t => {
        const card = document.createElement('div');
        card.className = 'card clickable';
        card.textContent = t.name;
        card.onclick = () => loadScheduleAndRender(htmlElement, state, t.name, state.currentProvince);
        htmlElement.towns.appendChild(card);
    });
}

export async function loadScheduleAndRender(htmlElement, state, town, province) {
    state.currentTown = town;
    state.currentProvince = province || state.currentProvince;
    htmlElement.townsSection.classList.add('isHidden');
    htmlElement.scheduleSection.classList.remove('isHidden');
    htmlElement.scheduleTitle.textContent = `Schedule for ${town}`;
    htmlElement.schedule.innerHTML = '<div class="loading">Loading...</div>';

    try {
        const data = await fetchSchedule(state.currentProvince, town);
        state.currentSchedule = data;
        if (!data || !data.days || data.days.length === 0) {
            htmlElement.schedule.innerHTML = '<div class="empty">No schedule available.</div>';
            return;
        }

        htmlElement.schedule.innerHTML = '';
        let currentDate = data.startDate ? new Date(data.startDate) : new Date();

        data.days.forEach(day => {
            const dateStr = `${currentDate.getDate()}/${currentDate.getMonth()+1}/${currentDate.getFullYear()}`;
            const li = document.createElement('li');
            li.className = 'schedule-day';
            const slotsHtml = (day.slots && day.slots.length)
                ? `<ul class="slots">${day.slots.map(slot=>`<li>${formatTimeStr(slot.start)} - ${formatTimeStr(slot.end)}</li>`).join('')}</ul>`
                : '<div class="empty">No slots</div>';
            li.innerHTML = `<div class="day-header"><strong>${dateStr}</strong></div>${slotsHtml}`;
            htmlElement.schedule.appendChild(li);
            currentDate.setDate(currentDate.getDate() + 1);
        });
        setLastUpdated(htmlElement.lastUpdated);
    } catch (err) {
        console.error(err);
        htmlElement.schedule.innerHTML = '<div class="error">Error loading schedule.</div>';
    }
}

export function attachUIHandlers(htmlElement, state) {
    htmlElement.refreshBtn.addEventListener('click', async () => {
        await Promise.all([
            loadProvincesAndRender(htmlElement, state, true),
            loadStageAndRender(htmlElement)
        ]);
    });

    htmlElement.exportBtn.addEventListener('click', () => {
        if (!state.currentSchedule) return;
        createDownloadJson(state.currentSchedule, `${state.currentProvince || 'province'}-${state.currentTown || 'town'}-schedule.json`);
    });

    document.getElementById('townsBackButton').onclick = () => {
        htmlElement.townsSection.classList.add('isHidden');
        htmlElement.provincesSection.classList.remove('isHidden');
    };

    document.getElementById('scheduleBackButton').onclick = () => {
        htmlElement.scheduleSection.classList.add('isHidden');
        htmlElement.townsSection.classList.remove('isHidden');
    };
}
