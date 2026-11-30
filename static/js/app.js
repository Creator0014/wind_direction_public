// app.js

const DIRECTION_MAP = {
    "北": 0,
    "北東": 45,
    "東": 90,
    "南東": 135,
    "南": 180,
    "南西": 225,
    "西": 270,
    "北西": 315,
    "風なし": null
};

async function loadData() {
    try {
        const response = await fetch('data.json');
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error('Error loading data.json:', error);
        return null;
    }
}

async function renderWindRoseChart() {
    const canvas = document.getElementById('windRoseChart');
    if (!canvas) return;

    const dataWrapper = await loadData();
    if (!dataWrapper || !dataWrapper.wind_stats) {
        console.error('Error: wind_stats not found in data.json');
        return;
    }

    const data = dataWrapper.wind_stats;

    // Filter for the chart (8 directions)
    const chartData = data.filter(item => item.direction !== '風なし');
    const labels = chartData.map(item => item.direction);
    const counts = chartData.map(item => item.count);
    const colors = [
        '#4338ca', '#4f46e5', '#6366f1', '#818cf8',
        '#a5b4fc', '#c7d2fe', '#e0e7ff', '#eef2ff'
    ];

    // Remove old label if exists
    const oldLabel = document.getElementById('wind-none-label');
    if (oldLabel) oldLabel.remove();

    new Chart(canvas, {
        type: 'polarArea',
        data: {
            labels: labels,
            datasets: [{
                data: counts,
                backgroundColor: colors
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });

    // Add "風なし" label
    const noneStat = data.find(item => item.direction === '風なし');
    const noneCount = noneStat ? noneStat.count : 0;

    const label = document.createElement('p');
    label.id = 'wind-none-label';
    label.textContent = `風なしの回数: ${noneCount} 回`;
    label.style.textAlign = 'center';
    label.style.marginTop = '10px';
    label.style.fontWeight = 'bold';
    label.style.color = '#64748b';
    canvas.parentNode.appendChild(label);
}

document.addEventListener('DOMContentLoaded', async () => {
    // --- 1. 地図の表示 (Leaflet - map.html 用) ---
    const mapElement = document.getElementById('map');
    let map = null;
    if (mapElement) {
        // 地図の初期化（デフォルトは愛知県刈谷市付近の座標）
        map = L.map('map').setView([35.02, 137.04], 14);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);

        const dataWrapper = await loadData();
        if (dataWrapper && dataWrapper.wind_records) {
            const data = dataWrapper.wind_records;
            data.forEach(record => {
                if (record.direction === '風なし') {
                    L.marker([record.latitude, record.longitude], {
                        icon: L.divIcon({
                            className: 'wind-none-icon',
                            iconSize: [32, 32],
                            iconAnchor: [16, 16],
                            html: `<div style="display: flex; align-items: center; justify-content: center; width: 32px; height: 32px;"><svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><line x1="6" y1="6" x2="26" y2="26" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/><line x1="26" y1="6" x2="6" y2="26" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/></svg></div>`
                        })
                    })
                    .addTo(map)
                    .bindPopup(`<b style="color: #1e293b;">風なし</b><br><span style="color: #64748b;">${new Date(record.measured_at).toLocaleString()}</span>`);
                } else {
                    L.marker([record.latitude, record.longitude])
                        .addTo(map)
                        .bindPopup(`<b style="color: #1e293b;">${record.direction}</b><br><span style="color: #64748b;">${new Date(record.measured_at).toLocaleString()}</span>`);
                }
            });
        }
    }

    // --- 2. 風向き統計チャートの表示 (Wind Rose Chart) ---
    renderWindRoseChart();

    // --- 3. 全画面表示 (Fullscreen) ---
    const fullscreenBtn = document.getElementById('fullscreen-btn');
    if (fullscreenBtn && mapElement) {
        const MAXIMIZE_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3H5a2 2 0 0 0-2 2v4M15 3h4a2 2 0 0 1 2 2v4M9 21H5a2 2 0 0 1-2-2v-4M15 21h4a2 2 0 0 0 2-2v-4"/></svg>';
        const MINIMIZE_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>';

        const updateIcon = () => {
            if (document.fullscreenElement) {
                fullscreenBtn.innerHTML = MINIMIZE_ICON;
                fullscreenBtn.title = "全画面解除";
            } else {
                fullscreenBtn.innerHTML = MAXIMIZE_ICON;
                fullscreenBtn.title = "全画面表示";
            }
        };

        fullscreenBtn.addEventListener('click', () => {
            if (!document.fullscreenElement) {
                mapElement.requestFullscreen().catch(err => {
                    console.error(`Error attempting to enable full-screen mode: ${err.message}`);
                });
            } else {
                document.exitFullscreen();
            }
        });

        document.addEventListener('fullscreenchange', () => {
            updateIcon();
            if (document.fullscreenElement && map) {
                setTimeout(() => {
                    map.invalidateSize();
                }, 100);
            }
        });

        updateIcon();
    }
});
