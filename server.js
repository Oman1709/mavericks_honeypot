// ============================================
// MAVERICK HONEYPOT - SERVER (FINAL)
// ============================================

const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static('public'));

// ============================================
// LOAD & SAVE LOGS (PERSISTENCE)
// ============================================
const LOG_FILE = path.join(__dirname, 'logs.json');

let logs = [];
try {
    if (fs.existsSync(LOG_FILE)) {
        const data = fs.readFileSync(LOG_FILE, 'utf8');
        logs = JSON.parse(data);
    }
} catch (e) {
    console.log("⚠️ Log load error, starting fresh");
    logs = [];
}

function saveLogs() {
    fs.writeFileSync(LOG_FILE, JSON.stringify(logs, null, 2));
}

// ============================================
// 🎭 CHAMELEON PERSONA ENGINE
// ============================================
function detectPersona(req, username) {
    const ua = req.headers['user-agent'] || "";

    if (ua.includes("sqlmap")) return "Database Server (SQL Target)";
    if (ua.includes("curl")) return "API Endpoint";
    if (ua.includes("nmap")) return "Network Scanner";
    if (username.toLowerCase().includes("admin")) return "Admin Panel";
    if (ua.includes("Mozilla")) return "Web Application";

    return "Unknown System";
}

// ============================================
// 🧠 AI THREAT DETECTION
// ============================================
function analyzeThreats(username, password) {
    let threats = [];
    let riskScore = 0;
    let attackType = "Normal Login";

    const input = (username + password).toLowerCase();

    // SQL Injection
    if (input.includes("'") || input.includes("or") || input.includes("select")) {
        threats.push("SQL Injection");
        riskScore += 40;
        attackType = "SQL Injection";
    }

    // XSS
    if (input.includes("<script") || input.includes("alert")) {
        threats.push("XSS Attack");
        riskScore += 35;
        attackType = "XSS";
    }

    // Command Injection
    if (input.includes("&&") || input.includes("|")) {
        threats.push("Command Injection");
        riskScore += 45;
        attackType = "Command Injection";
    }

    // Brute Force
    if (password.length < 4) {
        threats.push("Brute Force");
        riskScore += 20;
        if (attackType === "Normal Login") attackType = "Brute Force";
    }

    let isHacker = riskScore >= 25;

    let riskLevel =
        riskScore === 0 ? "Safe" :
        riskScore < 25 ? "Low" :
        riskScore < 50 ? "Medium" :
        riskScore < 75 ? "High" :
        "Critical";

    let aiAnalysis =
        riskLevel === "Safe" ? "Safe login attempt" :
        riskLevel === "Low" ? "Minor suspicious activity" :
        riskLevel === "Medium" ? "Possible automated scan" :
        riskLevel === "High" ? "Likely attacker behavior" :
        "Critical threat detected";

    return {
        threats,
        riskScore,
        attackType,
        isHacker,
        riskLevel,
        aiAnalysis
    };
}

// ============================================
// 🎭 ADAPTIVE RESPONSE ENGINE (CHAMELEON CORE)
// ============================================
function generateResponse(attackType) {

    if (attackType === "SQL Injection")
        return "SQL Error: Table 'users' doesn't exist";

    if (attackType === "XSS")
        return "<script>alert('Injected')</script>";

    if (attackType === "Command Injection")
        return "sh: access denied";

    if (attackType === "Brute Force")
        return "Too many login attempts";

    return "Authentication failed";
}

// ============================================
// 🪤 LOGIN ROUTE (MAIN HONEYPOT)
// ============================================
app.post('/login', (req, res) => {

    const { username = "", password = "" } = req.body;
    const ip = req.ip || req.connection.remoteAddress || "Unknown";

    const persona = detectPersona(req, username);
    const analysis = analyzeThreats(username, password);
    const responseMessage = generateResponse(analysis.attackType);

    const log = {
        id: Date.now(),
        username,
        password,
        ip,
        persona,
        attackType: analysis.attackType,
        threats: analysis.threats,
        riskScore: analysis.riskScore,
        riskLevel: analysis.riskLevel,
        isHacker: analysis.isHacker,
        aiAnalysis: analysis.aiAnalysis,
        responseMessage,
        timestamp: new Date().toISOString(),
        time: new Date().toLocaleTimeString(),
        date: new Date().toLocaleDateString()
    };

    logs.unshift(log);
    if (logs.length > 200) logs = logs.slice(0, 200);

    saveLogs();

    // 🚨 ALERT
    if (analysis.riskLevel === "High" || analysis.riskLevel === "Critical") {
        console.log("🚨 ALERT:", ip, analysis.attackType);
    }

    // 🎯 LOGIN FLOW
    if (username === "admin" && password === "1234") {
        return res.redirect('/dashboard.html');
    }

    if (analysis.isHacker) {
        return res.redirect('/admin.html'); // trap
    }

    res.redirect('/login.html?error=1');
});

// ============================================
// 📊 API ROUTES
// ============================================

// All logs
app.get('/api/logs', (req, res) => {
    res.json(logs);
});

// Single log (for replay)
app.get('/api/log/:id', (req, res) => {
    const log = logs.find(l => l.id == req.params.id);
    if (log) res.json(log);
    else res.status(404).json({ error: "Not found" });
});

// Stats
app.get('/api/stats', (req, res) => {

    const totalAttempts = logs.length;
    const hackerAttempts = logs.filter(l => l.isHacker).length;
    const safeAttempts = totalAttempts - hackerAttempts;

    const riskLevels = { Safe:0, Low:0, Medium:0, High:0, Critical:0 };

    logs.forEach(l => {
        riskLevels[l.riskLevel] = (riskLevels[l.riskLevel] || 0) + 1;
    });

    res.json({
        totalAttempts,
        hackerAttempts,
        safeAttempts,
        riskLevels,
        recentLogs: logs.slice(0, 10)
    });
});

// Clear logs
app.post('/api/clear', (req, res) => {
    logs = [];
    saveLogs();
    res.json({ success: true });
});

// ============================================
// ▶️ START SERVER
// ============================================
app.listen(PORT, () => {
    console.log("🛡️ Maverick Honeypot Running");
    console.log(`🌐 http://localhost:${PORT}/login.html`);
});