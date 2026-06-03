# WPA3 Shield — O'rnatish va Ishlatish Qo'llanmasi

## Tizim tuzilishi

```
Windows Kompyuter          Android / Brauzer
┌─────────────────┐        ┌──────────────────┐
│  wpa3_backend.py│◄──────►│   wpa3_app.html  │
│  (Flask Server) │  WiFi  │  (Web Interface) │
│  Port: 5000     │  LAN   │                  │
└─────────────────┘        └──────────────────┘
```

---

## 1. Windows — Backend O'rnatish

### Talablar
- Python 3.8 yoki yuqori
- Windows 7 / 8 / 10 / 11
- Wi-Fi adapter

### Qadamlar

**1. Python o'rnatish** (agar yo'q bo'lsa):
```
https://python.org/downloads → "Add to PATH" ✓ belgilang
```

**2. CMD ni Administrator sifatida oching:**
```
Windows tugmasi → "cmd" → O'ng klik → "Administrator sifatida ishga tushirish"
```

**3. Kutubxonalarni o'rnatish:**
```bash
pip install flask flask-cors
```

**4. Faylni ishga tushirish:**
```bash
python wpa3_backend.py
```

**5. Konsolda ko'rsatilgan IP manzilni eslab qoling:**
```
  Android URL : http://192.168.1.X:5000   ← bu IP kerak
```

---

## 2. Brauzer / Android — Web App

### Variant A: Kompyuter brauzerida (Chrome, Firefox, Edge)
```
wpa3_app.html → o'ng klik → "Brauzerde ochish"
```

### Variant B: Androidda
1. `wpa3_app.html` faylini telefonga ko'chiring (USB, Telegram, Drive)
2. Telefonda fayl menejeri → faylni bosing → brauzerde ochiladi
3. **Server URL** maydoniga Windows IP ni kiriting:
   ```
   http://192.168.1.X:5000
   ```
4. "ULANISH" tugmasini bosing

### Muhim: Bir xil Wi-Fi tarmog'ida bo'ling!
Windows kompyuter va Android bir xil Wi-Fi ga ulangan bo'lishi shart.

---

## 3. Funksiyalar

| Funksiya | Tavsif |
|----------|--------|
| Wi-Fi Skan | Atrofdagi barcha tarmoqlarni aniqlaydi |
| Xavfsizlik Bahosi | Har tarmoqqa 0-100 ball beradi |
| WPA3 Aniqlash | WPA3/WPA2/WPA protokolini ko'rsatadi |
| Evil Twin | Soxta AP (ikki xil BSSID) aniqlaydi |
| Ochiq Tarmoq | Shifrsiz tarmoqlarni ogohlantiradi |
| TKIP Ogohlantirish | Zaif shifrlashni aniqlaydi |
| Ulangan Tarmoq | Joriy Wi-Fi xavfsizligini ko'rsatadi |
| Avtomatik Yangilash | Har 60 soniyada qayta skanerlaydi |

---

## 4. Xato va Yechimlar

### "Server topilmadi"
- Backend ishlaganini tekshiring: `http://localhost:5000`
- IP manzil to'g'riligini tekshiring
- Firewall portni bloklamaganini tekshiring:
  ```
  netsh advfirewall firewall add rule name="WPA3Shield" dir=in action=allow protocol=TCP localport=5000
  ```

### "Tarmoqlar ko'rinmaydi"
- CMD ni **Administrator** sifatida ishga tushiring
- Wi-Fi adapteri yoqilganini tekshiring

### Android ulanmaydi
- Windows va Android bir xil Wi-Fi da ekanini tekshiring
- IP manzil oldiga `http://` qo'shing

---

## 5. Xavfsizlik Ballari

| Ball | Daraja | Protokol |
|------|--------|----------|
| 90-100 | 🟢 Xavfsiz | WPA3-SAE |
| 70-89  | 🟡 Yaxshi  | WPA2-AES |
| 40-69  | 🟠 Zaif    | WPA2-TKIP |
| 0-39   | 🔴 Xavfli  | WPA / Ochiq |

---

*WPA3 Shield v2.0 — Korporativ Wi-Fi Xavfsizlik Tizimi*
