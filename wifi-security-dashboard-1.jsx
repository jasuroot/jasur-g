import { useState, useEffect, useCallback } from "react";

// ─── Simulated Python Backend Data ───────────────────────────────────────────
const simulatePythonBackend = {
  scanNetworks: () => [
    { id: 1, ssid: "CORP-MAIN-5G", bssid: "AA:BB:CC:DD:EE:01", signal: -42, security: "WPA3-SAE", band: "5GHz", channel: 36, clients: 48, status: "secure", encryption: "AES-256-GCM", pmf: true, owe: false },
    { id: 2, ssid: "CORP-GUEST", bssid: "AA:BB:CC:DD:EE:02", signal: -58, security: "WPA3-OWE", band: "2.4GHz", channel: 6, clients: 12, status: "secure", encryption: "AES-128", pmf: true, owe: true },
    { id: 3, ssid: "CORP-IOT", bssid: "AA:BB:CC:DD:EE:03", signal: -65, security: "WPA2-PSK", band: "2.4GHz", channel: 11, clients: 23, status: "warning", encryption: "AES-128", pmf: false, owe: false },
    { id: 4, ssid: "OLD-LEGACY-NET", bssid: "AA:BB:CC:DD:EE:04", signal: -71, security: "WPA-TKIP", band: "2.4GHz", channel: 1, clients: 3, status: "danger", encryption: "TKIP", pmf: false, owe: false },
    { id: 5, ssid: "CORP-SECURE-6G", bssid: "AA:BB:CC:DD:EE:05", signal: -38, security: "WPA3-SAE-H2E", band: "6GHz", channel: 37, clients: 31, status: "secure", encryption: "AES-256-GCM", pmf: true, owe: false },
    { id: 6, ssid: "ROGUE-NETWORK", bssid: "FF:EE:DD:CC:BB:AA", signal: -55, security: "WPA2-PSK", band: "5GHz", channel: 40, clients: 0, status: "threat", encryption: "AES-128", pmf: false, owe: false },
  ],
  getThreats: () => [
    { id: 1, type: "Deauth Attack", severity: "critical", source: "FF:EE:DD:CC:BB:11", target: "CORP-MAIN-5G", time: "09:42:17", blocked: true, description: "802.11 deauthentication flood detected — 1,200 frames/sec" },
    { id: 2, type: "Rogue AP", severity: "high", source: "FF:EE:DD:CC:BB:AA", target: "CORP-SECURE-6G", time: "09:38:55", blocked: true, description: "Evil twin access point with identical SSID detected" },
    { id: 3, type: "PMKID Attack", severity: "high", source: "CC:DD:EE:FF:AA:12", target: "CORP-IOT", time: "09:31:02", blocked: false, description: "WPA2 PMKID hash capture attempt on IoT segment" },
    { id: 4, type: "Weak Cipher", severity: "medium", source: "CORP-IOT", target: "CORP-IOT", time: "09:15:44", blocked: false, description: "TKIP cipher in use — vulnerable to brute force" },
    { id: 5, type: "Probe Storm", severity: "low", source: "Multiple", target: "All", time: "09:08:22", blocked: true, description: "Abnormal probe request flood from 34 unique MACs" },
  ],
  getMetrics: () => ({
    totalNetworks: 6,
    secureNetworks: 3,
    threatsBlocked: 247,
    activeClients: 117,
    dataEncrypted: "99.4%",
    uptime: "99.97%",
    wpa3Adoption: 78,
    signalHealth: 91,
  }),
  getWPA3Features: () => [
    { feature: "SAE Handshake", status: "active", description: "Simultaneous Authentication of Equals — protects against dictionary attacks", networks: 2 },
    { feature: "PMF (802.11w)", status: "active", description: "Protected Management Frames — prevents deauth/disassoc attacks", networks: 3 },
    { feature: "OWE Encryption", status: "active", description: "Opportunistic Wireless Encryption for open networks", networks: 1 },
    { feature: "192-bit Security", status: "active", description: "Enterprise-grade CNSA Suite cryptographic algorithms", networks: 2 },
    { feature: "Forward Secrecy", status: "active", description: "Per-session unique keys — past sessions stay protected", networks: 3 },
    { feature: "H2E (SAE-PT)", status: "active", description: "Hash to Element — timing side-channel resistant", networks: 1 },
  ],
};

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icon = ({ name, size = 16 }) => {
  const icons = {
    shield: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
    wifi: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>,
    alert: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
    lock: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>,
    users: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>,
    signal: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
    check: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>,
    x: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    zap: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
    eye: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
    key: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>,
    scan: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 7V5a2 2 0 012-2h2"/><path d="M17 3h2a2 2 0 012 2v2"/><path d="M21 17v2a2 2 0 01-2 2h-2"/><path d="M7 21H5a2 2 0 01-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/></svg>,
    globe: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg>,
  };
  return icons[name] || null;
};

// ─── Severity Badge ───────────────────────────────────────────────────────────
const SeverityBadge = ({ severity }) => {
  const styles = {
    critical: { bg: "#FF1744", text: "#fff" },
    high:     { bg: "#FF6D00", text: "#fff" },
    medium:   { bg: "#FFD600", text: "#000" },
    low:      { bg: "#00E676", text: "#000" },
  };
  const s = styles[severity] || styles.low;
  return (
    <span style={{
      background: s.bg, color: s.text,
      padding: "2px 8px", borderRadius: "4px",
      fontSize: "11px", fontWeight: 700, letterSpacing: "0.08em",
      textTransform: "uppercase",
    }}>
      {severity}
    </span>
  );
};

// ─── Signal Bar ───────────────────────────────────────────────────────────────
const SignalBar = ({ signal }) => {
  const percent = Math.min(100, Math.max(0, ((signal + 90) / 60) * 100));
  const color = percent > 66 ? "#00E676" : percent > 33 ? "#FFD600" : "#FF5252";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <div style={{ width: 60, height: 6, background: "#1a2035", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ width: `${percent}%`, height: "100%", background: color, borderRadius: 3, transition: "width 1s ease" }} />
      </div>
      <span style={{ fontSize: 11, color: "#8896b3", fontFamily: "monospace" }}>{signal}dBm</span>
    </div>
  );
};

// ─── Radial Progress ─────────────────────────────────────────────────────────
const RadialProgress = ({ value, size = 80, color = "#00E5FF", label }) => {
  const r = (size - 12) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (value / 100) * circ;
  return (
    <div style={{ textAlign: "center" }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#1a2035" strokeWidth={6} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color}
          strokeWidth={6} strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round" style={{ transition: "stroke-dashoffset 1.5s ease" }} />
      </svg>
      <div style={{ marginTop: -size/2 - 8, paddingBottom: size/2 - 8 }}>
        <div style={{ fontSize: size === 80 ? 20 : 14, fontWeight: 700, color, fontFamily: "monospace" }}>{value}%</div>
        {label && <div style={{ fontSize: 10, color: "#8896b3", marginTop: 2 }}>{label}</div>}
      </div>
    </div>
  );
};

// ─── Animated Counter ─────────────────────────────────────────────────────────
const AnimCounter = ({ value, duration = 1500 }) => {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const end = typeof value === "number" ? value : parseInt(value) || 0;
    const tick = () => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      setDisplay(Math.floor(end * progress));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [value, duration]);
  return <>{display}</>;
};

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function WifiSecurityDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [networks, setNetworks] = useState([]);
  const [threats, setThreats] = useState([]);
  const [metrics, setMetrics] = useState({});
  const [wpa3Features, setWpa3Features] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [selectedNetwork, setSelectedNetwork] = useState(null);
  const [liveTime, setLiveTime] = useState(new Date());
  const [scanProgress, setScanProgress] = useState(0);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    setNetworks(simulatePythonBackend.scanNetworks());
    setThreats(simulatePythonBackend.getThreats());
    setMetrics(simulatePythonBackend.getMetrics());
    setWpa3Features(simulatePythonBackend.getWPA3Features());
  }, []);

  useEffect(() => {
    const t = setInterval(() => setLiveTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const handleScan = useCallback(() => {
    setScanning(true);
    setScanProgress(0);
    let p = 0;
    const interval = setInterval(() => {
      p += Math.random() * 15 + 5;
      if (p >= 100) {
        p = 100;
        clearInterval(interval);
        setTimeout(() => {
          setScanning(false);
          setScanProgress(0);
          setNetworks(simulatePythonBackend.scanNetworks());
          setNotification({ type: "success", msg: "Scan complete — 6 networks detected, 1 threat identified" });
          setTimeout(() => setNotification(null), 4000);
        }, 500);
      }
      setScanProgress(Math.min(p, 100));
    }, 200);
  }, []);

  const statusColor = { secure: "#00E676", warning: "#FFD600", danger: "#FF5252", threat: "#FF1744" };
  const statusLabel = { secure: "XAVFSIZ", warning: "OGOHLANTIRISH", danger: "XAVFLI", threat: "TAHDID" };

  const tabs = [
    { id: "overview", label: "Asosiy", icon: "globe" },
    { id: "networks", label: "Tarmoqlar", icon: "wifi" },
    { id: "threats", label: "Tahdidlar", icon: "alert" },
    { id: "wpa3", label: "WPA3", icon: "shield" },
  ];

  return (
    <div style={{
      minHeight: "100vh",
      background: "#060d1f",
      color: "#e0e8ff",
      fontFamily: "'IBM Plex Mono', 'Courier New', monospace",
      overflowX: "hidden",
    }}>
      {/* Google Font */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600;700&family=Exo+2:wght@300;400;700;900&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #0a1628; }
        ::-webkit-scrollbar-thumb { background: #1e3a5f; border-radius: 3px; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes slideDown { from{transform:translateY(-20px);opacity:0} to{transform:translateY(0);opacity:1} }
        @keyframes scanLine { 0%{transform:translateY(-100%)} 100%{transform:translateY(500%)} }
        @keyframes glow { 0%,100%{box-shadow:0 0 8px #00E5FF33} 50%{box-shadow:0 0 20px #00E5FF66} }
        @keyframes rotate { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        .tab-btn:hover { background: #1a2a4a !important; }
        .net-row:hover { background: #0e1e35 !important; cursor:pointer; }
        .feature-card:hover { border-color: #00E5FF44 !important; transform: translateY(-2px); }
        .feature-card { transition: all 0.2s ease; }
      `}</style>

      {/* ── Header ── */}
      <div style={{
        background: "linear-gradient(180deg, #0a1628 0%, #060d1f 100%)",
        borderBottom: "1px solid #1a2a4a",
        padding: "0 32px",
        position: "sticky", top: 0, zIndex: 100,
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 64 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{
              width: 40, height: 40, borderRadius: "10px",
              background: "linear-gradient(135deg, #00E5FF22, #00E5FF44)",
              border: "1px solid #00E5FF55",
              display: "flex", alignItems: "center", justifyContent: "center",
              animation: "glow 3s ease infinite",
            }}>
              <Icon name="shield" size={20} />
            </div>
            <div>
              <div style={{ fontFamily: "'Exo 2', sans-serif", fontWeight: 900, fontSize: 18, color: "#00E5FF", letterSpacing: "0.05em" }}>
                WPA3 SHIELD
              </div>
              <div style={{ fontSize: 10, color: "#4a6080", letterSpacing: "0.15em" }}>KORPORATIV WI-FI XAVFSIZLIK TIZIMI</div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 11, color: "#4a6080" }}>REAL VAQT</div>
              <div style={{ fontFamily: "monospace", fontSize: 14, color: "#00E5FF" }}>
                {liveTime.toLocaleTimeString("uz-UZ")}
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#00E676", animation: "pulse 2s infinite" }} />
              <span style={{ fontSize: 12, color: "#00E676" }}>FAOL MONITORING</span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 4, paddingBottom: 0 }}>
          {tabs.map(t => (
            <button key={t.id} className="tab-btn"
              onClick={() => setActiveTab(t.id)}
              style={{
                background: activeTab === t.id ? "#0a1e3a" : "transparent",
                border: "none", borderBottom: activeTab === t.id ? "2px solid #00E5FF" : "2px solid transparent",
                color: activeTab === t.id ? "#00E5FF" : "#8896b3",
                padding: "10px 20px", cursor: "pointer",
                fontFamily: "'IBM Plex Mono', monospace", fontSize: 12,
                fontWeight: activeTab === t.id ? 600 : 400,
                display: "flex", alignItems: "center", gap: 8,
                transition: "all 0.2s",
                letterSpacing: "0.05em",
              }}>
              <Icon name={t.icon} size={14} />
              {t.label.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* ── Notification ── */}
      {notification && (
        <div style={{
          position: "fixed", top: 80, right: 24, zIndex: 200,
          background: notification.type === "success" ? "#0a2e1a" : "#2e0a0a",
          border: `1px solid ${notification.type === "success" ? "#00E676" : "#FF5252"}`,
          borderRadius: 8, padding: "12px 20px",
          color: notification.type === "success" ? "#00E676" : "#FF5252",
          fontSize: 13, animation: "slideDown 0.3s ease",
          display: "flex", alignItems: "center", gap: 10,
        }}>
          <Icon name={notification.type === "success" ? "check" : "alert"} size={16} />
          {notification.msg}
        </div>
      )}

      {/* ── Content ── */}
      <div style={{ padding: "32px" }}>

        {/* ═══ OVERVIEW TAB ═══ */}
        {activeTab === "overview" && (
          <div>
            {/* Metric Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 20, marginBottom: 32 }}>
              {[
                { label: "Jami Tarmoqlar", value: metrics.totalNetworks || 0, icon: "wifi", color: "#00E5FF", sub: `${metrics.secureNetworks || 0} xavfsiz` },
                { label: "Bloklangan Tahdidlar", value: metrics.threatsBlocked || 0, icon: "shield", color: "#00E676", sub: "bugun" },
                { label: "Faol Qurilmalar", value: metrics.activeClients || 0, icon: "users", color: "#7B61FF", sub: "ulangan" },
                { label: "Shifrlangan Trafik", value: metrics.dataEncrypted || "0%", icon: "lock", color: "#FF9800", sub: "AES-256-GCM", raw: true },
              ].map((m, i) => (
                <div key={i} style={{
                  background: "linear-gradient(145deg, #0a1628, #0e1e35)",
                  border: `1px solid ${m.color}22`,
                  borderRadius: 12, padding: "20px 24px",
                  position: "relative", overflow: "hidden",
                }}>
                  <div style={{ position: "absolute", top: -20, right: -20, opacity: 0.05, transform: "scale(4)" }}>
                    <Icon name={m.icon} size={40} />
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                    <div style={{ color: m.color }}><Icon name={m.icon} size={16} /></div>
                    <span style={{ fontSize: 11, color: "#8896b3", letterSpacing: "0.1em" }}>{m.label.toUpperCase()}</span>
                  </div>
                  <div style={{ fontSize: 36, fontWeight: 700, color: m.color, fontFamily: "monospace", lineHeight: 1 }}>
                    {m.raw ? m.value : <AnimCounter value={m.value} />}
                  </div>
                  <div style={{ fontSize: 11, color: "#4a6080", marginTop: 6 }}>{m.sub}</div>
                </div>
              ))}
            </div>

            {/* Status Overview + Radial Charts */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 24, marginBottom: 32 }}>
              {/* Network Status List */}
              <div style={{ background: "#0a1628", border: "1px solid #1a2a4a", borderRadius: 12, padding: 24 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                  <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, letterSpacing: "0.1em", color: "#e0e8ff" }}>
                    TARMOQ HOLATI
                  </h3>
                  <button onClick={handleScan} disabled={scanning}
                    style={{
                      background: scanning ? "#0e2040" : "linear-gradient(135deg, #0a4080, #00E5FF22)",
                      border: "1px solid #00E5FF44", borderRadius: 6,
                      color: "#00E5FF", padding: "6px 16px", cursor: scanning ? "default" : "pointer",
                      fontSize: 11, fontFamily: "monospace", display: "flex", alignItems: "center", gap: 8,
                      transition: "all 0.2s",
                    }}>
                    <div style={{ animation: scanning ? "rotate 1s linear infinite" : "none", display: "flex" }}>
                      <Icon name="scan" size={12} />
                    </div>
                    {scanning ? `SKANLANMOQDA... ${Math.floor(scanProgress)}%` : "SKAN BOSHLASH"}
                  </button>
                </div>

                {scanning && (
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ height: 3, background: "#1a2a4a", borderRadius: 2, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${scanProgress}%`, background: "linear-gradient(90deg, #0a4080, #00E5FF)", transition: "width 0.2s ease", borderRadius: 2 }} />
                    </div>
                  </div>
                )}

                {networks.map(net => (
                  <div key={net.id} className="net-row"
                    onClick={() => setSelectedNetwork(selectedNetwork?.id === net.id ? null : net)}
                    style={{
                      padding: "14px 12px",
                      borderRadius: 8,
                      borderBottom: "1px solid #0e1e30",
                      transition: "background 0.15s",
                      background: selectedNetwork?.id === net.id ? "#0e1e35" : "transparent",
                    }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{
                          width: 10, height: 10, borderRadius: "50%",
                          background: statusColor[net.status] || "#8896b3",
                          boxShadow: `0 0 8px ${statusColor[net.status] || "#8896b3"}88`,
                          flexShrink: 0,
                        }} />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13, color: "#c8d8f0" }}>{net.ssid}</div>
                          <div style={{ fontSize: 10, color: "#4a6080", marginTop: 2 }}>
                            {net.bssid} · {net.band} · CH{net.channel}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                        <SignalBar signal={net.signal} />
                        <span style={{
                          fontSize: 10, padding: "3px 8px", borderRadius: 4, fontWeight: 700,
                          background: net.security.includes("WPA3") ? "#003020" : net.security.includes("WPA2") ? "#1a2000" : "#300a00",
                          color: net.security.includes("WPA3") ? "#00E676" : net.security.includes("WPA2") ? "#FFD600" : "#FF5252",
                          border: `1px solid ${net.security.includes("WPA3") ? "#00E67622" : net.security.includes("WPA2") ? "#FFD60022" : "#FF525222"}`,
                        }}>
                          {net.security}
                        </span>
                        <span style={{ fontSize: 11, color: "#8896b3", minWidth: 30, textAlign: "right" }}>
                          {net.clients} 👤
                        </span>
                      </div>
                    </div>

                    {/* Expanded Detail */}
                    {selectedNetwork?.id === net.id && (
                      <div style={{ marginTop: 14, padding: "12px 16px", background: "#060d1f", borderRadius: 8, border: "1px solid #1a2a4a" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                          {[
                            ["Shifrlash", net.encryption],
                            ["PMF Status", net.pmf ? "✓ Faol" : "✗ Nofaol"],
                            ["OWE", net.owe ? "✓ Faol" : "✗ Nofaol"],
                            ["Holat", statusLabel[net.status] || net.status],
                            ["Signal", `${net.signal} dBm`],
                            ["Chastota", net.band],
                          ].map(([k, v], i) => (
                            <div key={i}>
                              <div style={{ fontSize: 10, color: "#4a6080", marginBottom: 3 }}>{k}</div>
                              <div style={{ fontSize: 12, color: "#c8d8f0", fontWeight: 500 }}>{v}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Radial Charts */}
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div style={{ background: "#0a1628", border: "1px solid #1a2a4a", borderRadius: 12, padding: 24 }}>
                  <h3 style={{ margin: "0 0 20px 0", fontSize: 12, fontWeight: 600, letterSpacing: "0.1em", color: "#8896b3" }}>
                    XAVFSIZLIK KO'RSATKICHLARI
                  </h3>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    <RadialProgress value={metrics.wpa3Adoption || 78} color="#00E5FF" label="WPA3 Qamrov" />
                    <RadialProgress value={metrics.signalHealth || 91} color="#00E676" label="Signal Sog'ligi" />
                    <RadialProgress value={97} color="#7B61FF" label="PMF Faolligi" />
                    <RadialProgress value={83} color="#FF9800" label="Moslik" />
                  </div>
                </div>

                {/* Quick Threats */}
                <div style={{ background: "#0a1628", border: "1px solid #1a2a4a", borderRadius: 12, padding: 24, flex: 1 }}>
                  <h3 style={{ margin: "0 0 16px 0", fontSize: 12, fontWeight: 600, letterSpacing: "0.1em", color: "#8896b3" }}>
                    SO'NGGI TAHDIDLAR
                  </h3>
                  {threats.slice(0, 3).map(t => (
                    <div key={t.id} style={{ padding: "10px 0", borderBottom: "1px solid #0e1e30", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontSize: 12, color: "#c8d8f0", fontWeight: 500 }}>{t.type}</div>
                        <div style={{ fontSize: 10, color: "#4a6080", marginTop: 2 }}>{t.time}</div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <SeverityBadge severity={t.severity} />
                        {t.blocked && <div style={{ fontSize: 10, color: "#00E676" }}>✓ BLOKLANDI</div>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══ NETWORKS TAB ═══ */}
        {activeTab === "networks" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <h2 style={{ margin: 0, fontFamily: "'Exo 2', sans-serif", fontWeight: 700, fontSize: 20, color: "#e0e8ff" }}>
                Tarmoqlar Ro'yxati
              </h2>
              <div style={{ display: "flex", gap: 12 }}>
                {["Hammasi", "WPA3", "Xavfli"].map(f => (
                  <button key={f} style={{
                    background: "#0a1628", border: "1px solid #1a2a4a", borderRadius: 6,
                    color: "#8896b3", padding: "6px 16px", cursor: "pointer",
                    fontSize: 11, fontFamily: "monospace",
                  }}>
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 20 }}>
              {networks.map(net => (
                <div key={net.id} style={{
                  background: "linear-gradient(145deg, #0a1628, #0e1e35)",
                  border: `1px solid ${statusColor[net.status] || "#1a2a4a"}33`,
                  borderRadius: 12, padding: 24,
                  borderLeft: `3px solid ${statusColor[net.status] || "#1a2a4a"}`,
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 16, color: "#e0e8ff", marginBottom: 4 }}>{net.ssid}</div>
                      <div style={{ fontSize: 10, color: "#4a6080", fontFamily: "monospace" }}>{net.bssid}</div>
                    </div>
                    <div style={{
                      padding: "4px 12px", borderRadius: 20, fontSize: 10, fontWeight: 700,
                      background: `${statusColor[net.status]}22`,
                      color: statusColor[net.status],
                      border: `1px solid ${statusColor[net.status]}44`,
                    }}>
                      {statusLabel[net.status] || net.status}
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                    {[
                      ["Xavfsizlik", net.security],
                      ["Shifrlash", net.encryption],
                      ["Chastota", net.band],
                      ["Kanal", `#${net.channel}`],
                      ["Qurilmalar", `${net.clients} ta`],
                      ["PMF", net.pmf ? "✓ Faol" : "✗ Nofaol"],
                    ].map(([k, v], i) => (
                      <div key={i} style={{ background: "#060d1f", borderRadius: 6, padding: "8px 12px" }}>
                        <div style={{ fontSize: 9, color: "#4a6080", marginBottom: 3, letterSpacing: "0.1em" }}>{k.toUpperCase()}</div>
                        <div style={{ fontSize: 12, color: "#c8d8f0", fontWeight: 500 }}>{v}</div>
                      </div>
                    ))}
                  </div>

                  <SignalBar signal={net.signal} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═══ THREATS TAB ═══ */}
        {activeTab === "threats" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <h2 style={{ margin: 0, fontFamily: "'Exo 2', sans-serif", fontWeight: 700, fontSize: 20, color: "#e0e8ff" }}>
                Tahdidlar Markazi
              </h2>
              <div style={{ fontSize: 12, color: "#8896b3", background: "#0a1628", padding: "6px 16px", borderRadius: 6, border: "1px solid #1a2a4a" }}>
                <span style={{ color: "#00E676" }}>{threats.filter(t => t.blocked).length}</span> / {threats.length} bloklandi
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {threats.map(threat => (
                <div key={threat.id} style={{
                  background: "linear-gradient(145deg, #0a1628, #0e1e35)",
                  border: `1px solid ${threat.severity === "critical" ? "#FF174444" : threat.severity === "high" ? "#FF6D0044" : "#1a2a4a"}`,
                  borderRadius: 12, padding: 24,
                  borderLeft: `3px solid ${threat.severity === "critical" ? "#FF1744" : threat.severity === "high" ? "#FF6D00" : threat.severity === "medium" ? "#FFD600" : "#00E676"}`,
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ color: threat.severity === "critical" ? "#FF1744" : "#FF6D00" }}>
                        <Icon name="alert" size={20} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 15, color: "#e0e8ff" }}>{threat.type}</div>
                        <div style={{ fontSize: 10, color: "#4a6080", marginTop: 3 }}>
                          {threat.time} · Manba: {threat.source} → Nishon: {threat.target}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <SeverityBadge severity={threat.severity} />
                      <div style={{
                        padding: "4px 12px", borderRadius: 20, fontSize: 10, fontWeight: 600,
                        background: threat.blocked ? "#003020" : "#200a0a",
                        color: threat.blocked ? "#00E676" : "#FF5252",
                        border: `1px solid ${threat.blocked ? "#00E67644" : "#FF525244"}`,
                      }}>
                        {threat.blocked ? "✓ BLOKLANDI" : "⚠ FAOL"}
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: "#8896b3", padding: "10px 14px", background: "#060d1f", borderRadius: 8, fontStyle: "italic" }}>
                    {threat.description}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═══ WPA3 TAB ═══ */}
        {activeTab === "wpa3" && (
          <div>
            <div style={{ marginBottom: 32, padding: 28, background: "linear-gradient(135deg, #00E5FF08, #7B61FF08)", border: "1px solid #00E5FF22", borderRadius: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
                <div style={{ color: "#00E5FF", animation: "glow 3s infinite" }}><Icon name="shield" size={32} /></div>
                <div>
                  <h2 style={{ margin: 0, fontFamily: "'Exo 2', sans-serif", fontWeight: 900, fontSize: 22, color: "#00E5FF" }}>
                    WPA3 XAVFSIZLIK PROTOKOLI
                  </h2>
                  <p style={{ margin: "6px 0 0 0", fontSize: 12, color: "#8896b3", lineHeight: 1.6 }}>
                    Wi-Fi Protected Access 3 — IEEE 802.11i standartining eng zamonaviy versiyasi. SAE握手, PMF va 192-bitli korporativ xavfsizlik.
                  </p>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
                {[
                  { label: "SAE Protocol", desc: "Lug'at hujumlariga qarshi", color: "#00E5FF" },
                  { label: "PMF (802.11w)", desc: "Boshqaruv freymlarini himoya", color: "#00E676" },
                  { label: "192-bit Suite", desc: "Korporativ sinf kriptografiya", color: "#7B61FF" },
                  { label: "Forward Secrecy", desc: "Sessiya kalitlari mustaqilligi", color: "#FF9800" },
                ].map((item, i) => (
                  <div key={i} style={{ background: "#060d1f", borderRadius: 10, padding: "14px 16px", border: `1px solid ${item.color}22` }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: item.color, marginBottom: 6 }}>{item.label}</div>
                    <div style={{ fontSize: 11, color: "#4a6080" }}>{item.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 20 }}>
              {wpa3Features.map((feat, i) => (
                <div key={i} className="feature-card" style={{
                  background: "#0a1628", border: "1px solid #1a2a4a",
                  borderRadius: 12, padding: 24,
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: "#003020", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <div style={{ color: "#00E676" }}><Icon name="key" size={18} /></div>
                    </div>
                    <div style={{
                      fontSize: 10, padding: "3px 10px", borderRadius: 20, fontWeight: 700,
                      background: "#003020", color: "#00E676", border: "1px solid #00E67644",
                    }}>
                      FAOL
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: "#e0e8ff", marginBottom: 8 }}>{feat.feature}</div>
                  <div style={{ fontSize: 12, color: "#8896b3", lineHeight: 1.6, marginBottom: 16 }}>{feat.description}</div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 14, borderTop: "1px solid #1a2a4a" }}>
                    <span style={{ fontSize: 11, color: "#4a6080" }}>Qo'llanilgan tarmoqlar</span>
                    <span style={{ fontSize: 14, fontWeight: 700, color: "#00E5FF" }}>{feat.networks}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Comparison Table */}
            <div style={{ marginTop: 32, background: "#0a1628", border: "1px solid #1a2a4a", borderRadius: 12, overflow: "hidden" }}>
              <div style={{ padding: "20px 24px", borderBottom: "1px solid #1a2a4a" }}>
                <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, letterSpacing: "0.1em" }}>WPA VERSIYALARI TAQQOSLASH</h3>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#060d1f" }}>
                    {["Xususiyat", "WPA", "WPA2", "WPA3"].map(h => (
                      <th key={h} style={{ padding: "12px 20px", textAlign: "left", fontSize: 11, color: "#4a6080", letterSpacing: "0.1em", fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Shifrlash", "TKIP", "AES", "AES-256-GCM"],
                    ["Handshake", "4-way", "4-way", "SAE (Dragonfly)"],
                    ["Kalitlar uzunligi", "128-bit", "128-bit", "128/256-bit"],
                    ["PMF", "❌", "Ixtiyoriy", "✅ Majburiy"],
                    ["Lug'at hujumi", "❌ Zaif", "⚠️ Xavfli", "✅ Himoyalangan"],
                    ["Forward Secrecy", "❌", "❌", "✅"],
                    ["Ochiq tarmoq", "—", "—", "✅ OWE"],
                  ].map(([feat, wpa, wpa2, wpa3], i) => (
                    <tr key={i} style={{ borderBottom: "1px solid #0e1e30" }}>
                      <td style={{ padding: "12px 20px", fontSize: 12, color: "#8896b3" }}>{feat}</td>
                      <td style={{ padding: "12px 20px", fontSize: 12, color: "#FF5252" }}>{wpa}</td>
                      <td style={{ padding: "12px 20px", fontSize: 12, color: "#FFD600" }}>{wpa2}</td>
                      <td style={{ padding: "12px 20px", fontSize: 12, color: "#00E676", fontWeight: 600 }}>{wpa3}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{ borderTop: "1px solid #1a2a4a", padding: "16px 32px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontSize: 10, color: "#2a3a55" }}>WPA3 SHIELD v2.4.1 · PYTHON BACKEND · IEEE 802.11ax</div>
        <div style={{ display: "flex", gap: 16 }}>
          {[
            { label: "Tarmoqlar", val: metrics.totalNetworks, color: "#00E5FF" },
            { label: "Tahdidlar", val: metrics.threatsBlocked, color: "#00E676" },
            { label: "Ishlash vaqti", val: metrics.uptime, color: "#7B61FF", raw: true },
          ].map((s, i) => (
            <div key={i} style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: s.color }} />
              <span style={{ fontSize: 10, color: "#4a6080" }}>{s.label}:</span>
              <span style={{ fontSize: 10, color: s.color, fontWeight: 700 }}>
                {s.raw ? s.val : s.val}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
