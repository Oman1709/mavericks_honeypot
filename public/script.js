// ============================================
// MAVERICK HONEYPOT - DASHBOARD SCRIPT (UPDATED)
// ============================================

const REFRESH_INTERVAL = 5000;

document.addEventListener('DOMContentLoaded', () => {
    refreshData();
    setInterval(refreshData, REFRESH_INTERVAL);
});

// FETCH DATA
async function refreshData() {
    try {
        const response = await fetch('/api/stats');
        const stats = await response.json();

        updateStats(stats);
        updateLogsTable(stats.recentLogs);
        updateRiskDistribution(stats.riskLevels);
        updateLatestAnalysis(stats.recentLogs[0]);

    } catch (error) {
        console.error('Error fetching data:', error);
    }
}

// ============================================
// STATS
// ============================================
function updateStats(stats) {
    document.getElementById('stat-total').textContent = stats.totalAttempts;
    document.getElementById('stat-hackers').textContent = stats.hackerAttempts;
    document.getElementById('stat-safe').textContent = stats.safeAttempts;

    const critical = (stats.riskLevels.Critical || 0) + (stats.riskLevels.High || 0);
    document.getElementById('stat-critical').textContent = critical;
}

// ============================================
// LOG TABLE (UPDATED WITH PERSONA + RESPONSE)
// ============================================
function updateLogsTable(logs) {
    const tbody = document.getElementById('logs-body');

    if (!logs || logs.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="no-data">
                    <div class="no-data-icon">📭</div>
                    <p>No attacks detected yet. Try the honeypot login!</p>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = logs.map(log => `
        <tr>
            <td>${log.time}</td>

            <td style="font-family: monospace;">
                ${escapeHtml(truncate(log.username, 20))}
            </td>

            <td>
                <span style="background:#1f2937;padding:4px 8px;border-radius:6px;">
                    ${log.persona || "Unknown"}
                </span>
            </td>

            <td>${log.attackType}</td>

            <td>
                <span class="badge badge-${log.riskLevel.toLowerCase()}">
                    ${log.riskLevel}
                </span>
            </td>

            <td style="color:#9ca3af;">
                ${log.responseMessage || "—"}
            </td>
        </tr>
    `).join('');
}

// ============================================
// RISK BARS
// ============================================
function updateRiskDistribution(levels) {
    const total = Object.values(levels).reduce((a, b) => a + b, 0) || 1;

    ['safe', 'low', 'medium', 'high', 'critical'].forEach(level => {
        const count = levels[capitalize(level)] || 0;
        const percentage = (count / total) * 100;

        document.getElementById(`bar-${level}`).style.width = `${percentage}%`;
        document.getElementById(`count-${level}`).textContent = count;
    });
}

// ============================================
// AI PANEL (UPDATED)
// ============================================
function updateLatestAnalysis(log) {
    const container = document.getElementById('latest-analysis');

    if (!log) {
        container.innerHTML = `
            <div class="no-data">
                <p>Waiting for data...</p>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div style="margin-bottom: 10px;">
            <strong>${log.attackType}</strong>
            <span style="float:right;color:#9ca3af;">${log.time}</span>
        </div>

        <div style="margin-bottom:10px;">
            <span class="badge badge-${log.riskLevel.toLowerCase()}">
                ${log.riskLevel}
            </span>
        </div>

        <div style="background:#020617;padding:10px;border-radius:6px;">
            ${log.aiAnalysis || log.responseMessage || "No analysis"}
        </div>

        <div style="margin-top:10px;font-size:12px;color:#6b7280;">
            Persona: ${log.persona}
        </div>
    `;
}

// ============================================
// CLEAR LOGS
// ============================================
async function clearLogs() {
    if (!confirm('Are you sure you want to clear all logs?')) return;

    try {
        await fetch('/api/clear', { method: 'POST' });
        refreshData();
    } catch (error) {
        console.error('Error clearing logs:', error);
    }
}

// ============================================
// UTILITIES
// ============================================
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function truncate(str, length) {
    if (!str) return "";
    if (str.length <= length) return str;
    return str.substring(0, length) + '...';
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}