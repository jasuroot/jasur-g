"""
WPA3 Shield - Windows Backend Server
=====================================
Real Wi-Fi tarmoqlarini skanerlaydi va xavfsizlik tahlili qiladi.

O'rnatish:
    pip install flask flask-cors

Ishga tushirish (Administrator sifatida):
    python wpa3_backend.py

Android/brauzerdan ulanish:
    http://<Windows-IP>:5000
"""

import subprocess
import json
import re
import socket
import time
import threading
from datetime import datetime
from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # Android va brauzerdan ulanishga ruxsat

# ─── Tahdid bazasi ─────────────────────────────────────────────────────────────
threat_log = []
scan_cache = {"networks": [], "last_scan": None}

# ─── Windows: netsh orqali Wi-Fi skanerlash ────────────────────────────────────
def scan_windows_wifi():
    """
    Windows 'netsh wlan show networks mode=bssid' buyrug'i orqali
    barcha atrofdagi Wi-Fi tarmoqlarini oladi.
    """
    try:
        result = subprocess.run(
            ["netsh", "wlan", "show", "networks", "mode=bssid"],
            capture_output=True, text=True, encoding="utf-8", errors="ignore",
            timeout=15
        )
        output = result.stdout
        networks = parse_netsh_output(output)
        return networks
    except subprocess.TimeoutExpired:
        return []
    except Exception as e:
        return [{"error": str(e)}]


def parse_netsh_output(output):
    """netsh chiqishini tahlil qilib tarmoqlar ro'yxatini qaytaradi."""
    networks = []
    blocks = re.split(r'\nSSID \d+', output)

    for i, block in enumerate(blocks[1:], 1):
        net = {}
        lines = block.strip().split('\n')

        # SSID nomi
        ssid_match = re.search(r':\s*(.+)', lines[0]) if lines else None
        net["ssid"] = ssid_match.group(1).strip() if ssid_match else f"Tarmoq-{i}"

        for line in lines:
            line = line.strip()

            # Tarmoq turi
            if "Network type" in line or "Tur" in line:
                net["type"] = line.split(":")[-1].strip()

            # Autentifikatsiya
            elif "Authentication" in line or "Autentifikatsiya" in line:
                auth = line.split(":")[-1].strip()
                net["authentication"] = auth

            # Shifrlash
            elif "Encryption" in line or "Shifrlanish" in line:
                enc = line.split(":")[-1].strip()
                net["encryption"] = enc

            # BSSID
            elif "BSSID" in line and ":" in line:
                parts = line.split(":", 1)
                if len(parts) > 1:
                    net["bssid"] = parts[1].strip()

            # Signal kuchi
            elif "Signal" in line and "%" in line:
                sig_match = re.search(r'(\d+)%', line)
                if sig_match:
                    percent = int(sig_match.group(1))
                    # Foizni dBm ga o'tkazish
                    net["signal_percent"] = percent
                    net["signal_dbm"] = int((percent / 2) - 100)

            # Radio turi (band)
            elif "Radio type" in line or "Radio" in line:
                radio = line.split(":")[-1].strip()
                net["band"] = detect_band(radio)

            # Kanal
            elif "Channel" in line or "Kanal" in line:
                ch_match = re.search(r'(\d+)', line.split(":")[-1])
                if ch_match:
                    net["channel"] = int(ch_match.group(1))

        # Xavfsizlik darajasini aniqlash
        net["security_level"] = analyze_security(net)
        net["status"] = get_status(net)
        net["id"] = i

        # Standart qiymatlar
        net.setdefault("band", "2.4GHz")
        net.setdefault("channel", 1)
        net.setdefault("signal_percent", 50)
        net.setdefault("signal_dbm", -70)
        net.setdefault("bssid", "XX:XX:XX:XX:XX:XX")

        networks.append(net)

    return networks


def detect_band(radio_type):
    """Radio turidan chastota diapazonini aniqlaydi."""
    radio_type = radio_type.lower()
    if "802.11ax" in radio_type or "802.11ac" in radio_type or "5" in radio_type:
        return "5GHz"
    elif "802.11ax" in radio_type and "6" in radio_type:
        return "6GHz"
    return "2.4GHz"


def analyze_security(net):
    """Tarmoqning xavfsizlik darajasini tahlil qiladi."""
    auth = net.get("authentication", "").upper()
    enc  = net.get("encryption", "").upper()

    score = 100
    issues = []
    recommendations = []

    # WPA3 tekshirish
    if "WPA3" in auth or "SAE" in auth:
        protocol = "WPA3-SAE"
        score = 100
    elif "WPA2" in auth:
        protocol = "WPA2-Personal"
        score = 70
        issues.append("WPA2 ishlatilmoqda — WPA3 ga yangilash tavsiya etiladi")
        recommendations.append("WPA3-SAE ga o'ting")
    elif "WPA" in auth and "WPA2" not in auth:
        protocol = "WPA"
        score = 40
        issues.append("Eski WPA protokoli — zaif xavfsizlik")
        recommendations.append("Darhol WPA3 ga yangilang")
    elif "OPEN" in auth or auth == "":
        protocol = "OPEN"
        score = 0
        issues.append("OCHIQ TARMOQ — shifrlash yo'q!")
        recommendations.append("Kamida WPA2 yoqing yoki WPA3-OWE ishlating")
    else:
        protocol = auth
        score = 50

    # Shifrlash tekshirish
    if "TKIP" in enc:
        score -= 20
        issues.append("TKIP shifrlash zaif — AES ishlatilmagan")
        recommendations.append("AES-CCMP shifrlashga o'ting")
    elif "AES" in enc or "CCMP" in enc:
        pass  # Yaxshi
    elif "WEP" in enc:
        score -= 40
        issues.append("WEP shifrlash juda zaif — hujumga ochiq!")
        recommendations.append("WEP ni darhol o'chiring va WPA3 yoqing")

    return {
        "protocol": protocol,
        "score": max(0, score),
        "issues": issues,
        "recommendations": recommendations,
        "pmf_likely": "WPA3" in auth or "SAE" in auth,
        "forward_secrecy": "WPA3" in auth or "SAE" in auth
    }


def get_status(net):
    """Tarmoq holatini belgilaydi."""
    score = net.get("security_level", {}).get("score", 50)
    auth  = net.get("authentication", "").upper()

    if score >= 90:
        return "secure"
    elif score >= 60:
        return "warning"
    elif score >= 30:
        return "danger"
    elif "OPEN" in auth or score == 0:
        return "threat"
    return "danger"


# ─── Joriy ulangan tarmoq ma'lumoti ────────────────────────────────────────────
def get_connected_network():
    """Hozir ulangan Wi-Fi tarmoqi haqida ma'lumot oladi."""
    try:
        result = subprocess.run(
            ["netsh", "wlan", "show", "interfaces"],
            capture_output=True, text=True, encoding="utf-8", errors="ignore"
        )
        output = result.stdout
        info = {}

        for line in output.split('\n'):
            line = line.strip()
            if "SSID" in line and "BSSID" not in line:
                info["ssid"] = line.split(":")[-1].strip()
            elif "BSSID" in line:
                info["bssid"] = line.split(":", 1)[-1].strip()
            elif "Signal" in line:
                sig_match = re.search(r'(\d+)%', line)
                if sig_match:
                    info["signal"] = int(sig_match.group(1))
            elif "Authentication" in line:
                info["authentication"] = line.split(":")[-1].strip()
            elif "Cipher" in line:
                info["encryption"] = line.split(":")[-1].strip()
            elif "Channel" in line:
                info["channel"] = line.split(":")[-1].strip()

        info["security_level"] = analyze_security(info)
        return info
    except Exception as e:
        return {"error": str(e)}


# ─── Tahdid aniqlovchi ─────────────────────────────────────────────────────────
def detect_threats(networks):
    """Atrofdagi tarmoqlarda tahdidlarni aniqlaydi."""
    threats = []
    ssid_count = {}

    # Bir xil SSID ni sanash (Evil Twin aniqlash)
    for net in networks:
        ssid = net.get("ssid", "")
        if ssid:
            ssid_count[ssid] = ssid_count.get(ssid, 0) + 1

    for net in networks:
        ssid  = net.get("ssid", "")
        auth  = net.get("authentication", "").upper()
        enc   = net.get("encryption", "").upper()
        score = net.get("security_level", {}).get("score", 50)

        # Evil Twin (soxta kirish nuqtasi)
        if ssid_count.get(ssid, 0) > 1:
            threats.append({
                "type": "Evil Twin / Rogue AP",
                "severity": "critical",
                "target": ssid,
                "source": net.get("bssid", "Noma'lum"),
                "description": f"'{ssid}' SSID bilan bir nechta kirish nuqtasi aniqlandi — soxta AP bo'lishi mumkin",
                "time": datetime.now().strftime("%H:%M:%S"),
                "blocked": False
            })

        # Ochiq tarmoq
        if "OPEN" in auth or score == 0:
            threats.append({
                "type": "Ochiq Tarmoq",
                "severity": "high",
                "target": ssid,
                "source": net.get("bssid", "Noma'lum"),
                "description": f"'{ssid}' shifrsiz ochiq tarmoq — barcha trafik ochiq uzatilmoqda",
                "time": datetime.now().strftime("%H:%M:%S"),
                "blocked": False
            })

        # TKIP zaif shifrlash
        if "TKIP" in enc:
            threats.append({
                "type": "Zaif Shifrlash (TKIP)",
                "severity": "medium",
                "target": ssid,
                "source": net.get("bssid", "Noma'lum"),
                "description": f"'{ssid}' TKIP ishlatmoqda — brute-force hujumiga zaif",
                "time": datetime.now().strftime("%H:%M:%S"),
                "blocked": False
            })

        # WPA (eski protokol)
        if "WPA" in auth and "WPA2" not in auth and "WPA3" not in auth:
            threats.append({
                "type": "Eski WPA Protokoli",
                "severity": "high",
                "target": ssid,
                "source": net.get("bssid", "Noma'lum"),
                "description": f"'{ssid}' 2003 yilgi WPA protokolini ishlatmoqda",
                "time": datetime.now().strftime("%H:%M:%S"),
                "blocked": False
            })

    return threats


# ─── Server IP ni olish ────────────────────────────────────────────────────────
def get_local_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except:
        return "127.0.0.1"


# ─── API Endpoints ─────────────────────────────────────────────────────────────

@app.route('/')
def index():
    """Server ishlayotganini tekshirish."""
    return jsonify({
        "status": "running",
        "version": "2.0",
        "server_ip": get_local_ip(),
        "message": "WPA3 Shield Backend faol",
        "endpoints": ["/api/scan", "/api/connected", "/api/threats", "/api/status"]
    })


@app.route('/api/scan', methods=['GET'])
def api_scan():
    """Barcha atrofdagi Wi-Fi tarmoqlarini skanerlaydi."""
    force = request.args.get('force', 'false').lower() == 'true'
    now   = time.time()

    # Cache: 30 soniyada bir marta yangi skan
    if not force and scan_cache["last_scan"] and (now - scan_cache["last_scan"]) < 30:
        networks = scan_cache["networks"]
        cached   = True
    else:
        networks = scan_windows_wifi()
        scan_cache["networks"]   = networks
        scan_cache["last_scan"]  = now
        cached = False

    threats = detect_threats(networks)

    return jsonify({
        "success": True,
        "cached": cached,
        "scan_time": datetime.now().isoformat(),
        "total": len(networks),
        "networks": networks,
        "threat_count": len(threats),
        "summary": {
            "wpa3": sum(1 for n in networks if "WPA3" in n.get("authentication", "").upper()),
            "wpa2": sum(1 for n in networks if "WPA2" in n.get("authentication", "").upper()),
            "open": sum(1 for n in networks if "OPEN" in n.get("authentication", "").upper()),
            "secure": sum(1 for n in networks if n.get("status") == "secure"),
            "danger": sum(1 for n in networks if n.get("status") in ["danger", "threat"]),
        }
    })


@app.route('/api/connected', methods=['GET'])
def api_connected():
    """Hozir ulangan tarmoq ma'lumotini qaytaradi."""
    info = get_connected_network()
    return jsonify({
        "success": True,
        "connected_network": info,
        "server_ip": get_local_ip()
    })


@app.route('/api/threats', methods=['GET'])
def api_threats():
    """Aniqlangan tahdidlar ro'yxatini qaytaradi."""
    networks = scan_cache.get("networks", [])
    if not networks:
        networks = scan_windows_wifi()
        scan_cache["networks"] = networks

    threats = detect_threats(networks)
    return jsonify({
        "success": True,
        "threat_count": len(threats),
        "threats": threats,
        "critical": sum(1 for t in threats if t["severity"] == "critical"),
        "high":     sum(1 for t in threats if t["severity"] == "high"),
        "medium":   sum(1 for t in threats if t["severity"] == "medium"),
    })


@app.route('/api/status', methods=['GET'])
def api_status():
    """Tizim holati va statistika."""
    networks = scan_cache.get("networks", [])
    threats  = detect_threats(networks)
    scores   = [n.get("security_level", {}).get("score", 0) for n in networks]

    return jsonify({
        "success": True,
        "server_ip": get_local_ip(),
        "server_time": datetime.now().isoformat(),
        "total_networks": len(networks),
        "total_threats": len(threats),
        "avg_security_score": round(sum(scores) / len(scores), 1) if scores else 0,
        "wpa3_count": sum(1 for n in networks if "WPA3" in n.get("authentication", "").upper()),
        "last_scan": scan_cache.get("last_scan"),
    })


# ─── Ishga tushirish ───────────────────────────────────────────────────────────
if __name__ == '__main__':
    local_ip = get_local_ip()
    print("\n" + "="*55)
    print("  WPA3 SHIELD BACKEND — ishga tushmoqda...")
    print("="*55)
    print(f"  Windows URL : http://localhost:5000")
    print(f"  Android URL : http://{local_ip}:5000")
    print(f"  API Scan    : http://{local_ip}:5000/api/scan")
    print("="*55)
    print("  [!] Administrator huquqi kerak bo'lishi mumkin")
    print("  [Ctrl+C] — to'xtatish\n")

    app.run(
        host='0.0.0.0',   # Barcha qurilmalardan ulanish uchun
        port=5000,
        debug=False
    )
