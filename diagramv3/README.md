# Zovex POS — UML Diyagramları v3

Tek yerden yönetilen, kod ile senkron, yazıları net okunan UML diyagramları.
Tüm diyagramlar **PlantUML** (`.puml`) kaynak dosyaları + render edilmiş `.png` çıktıları olarak hazırlanmıştır.

## 📁 Klasör Yapısı

```
diagramv3/
├── plantuml.jar          ← Render aracı (jar dosyası)
├── render.sh             ← Tüm .puml dosyalarını PNG'ye çevirir
├── HW1/                  ← Proje Plan + Use Case + Class (basit)
│   ├── HW1_Project_Plan.xlsx    (Üyeler, Roller, Timeline, Bütçe)
│   ├── usecase_diagram.puml/png
│   ├── class_diagram.puml/png
│   └── build_excel.py           (Excel'i yeniden üretmek için)
├── HW2/                  ← Class (detaylı) + Sequence
│   ├── class_diagram.puml/png
│   └── sequence_diagram.puml/png
├── HW3/                  ← Component + Communication + Object
│   ├── component_diagram.puml/png
│   ├── communication_diagram.puml/png
│   └── object_diagram.puml/png
├── HW5/                  ← State Machine + Activity
│   ├── state_machine.puml/png
│   └── activity_diagram.puml/png
└── HW6/                  ← Kaynak kod teslim talimatları
    └── README.md
```

## 🛠️ Render Etmek

### Bağımlılıklar
- **Java** (JDK 11+) — `java -version`
- **Graphviz** — `brew install graphviz` (sadece class/component/object/communication için)

### Tek komutla render
```bash
cd diagramv3
./render.sh
```

### Tek dosya render
```bash
java -jar plantuml.jar -tpng -charset UTF-8 HW2/class_diagram.puml
```

### VS Code Alternative
"PlantUML" extension yükle → `.puml` dosyasını aç → `Ctrl+Shift+P` → "PlantUML: Preview"

### Online Alternative
Hiçbir kurulum istemiyorsan: https://www.plantuml.com/plantuml — `.puml` içeriğini yapıştır.

## 📋 Ödev Eşleştirmesi

| Ödev | İçerik | Dosyalar |
|------|--------|----------|
| **HW1** | Proje Planı + Use Case + Class Diagram | `HW1/HW1_Project_Plan.xlsx`, `HW1/usecase_diagram.png`, `HW1/class_diagram.png` |
| **HW2** | Class Diagram (detaylı) + Sequence Diagram | `HW2/class_diagram.png`, `HW2/sequence_diagram.png` |
| **HW3** | Component + Communication + Object Diagram | `HW3/component_diagram.png`, `HW3/communication_diagram.png`, `HW3/object_diagram.png` |
| **HW5** | State Machine + Activity Diagram | `HW5/state_machine.png`, `HW5/activity_diagram.png` |
| **HW6** | Kaynak Kod (Git repo) | `HW6/README.md` + `backend/`, `frontend/` |

## 🎨 Yazı Netliği

Her `.puml` dosyasının başında standart skinparam tanımları var:
- `dpi 150` — yüksek çözünürlük
- `defaultFontSize 14-18` — okunaklı font boyutu
- `defaultFontName "Helvetica"` — net sistem fontu
- `BackgroundColor white` — beyaz arka plan
- `shadowing false` — gölge yok (temiz)

PNG'ler ortalama 200-500KB, yazılar 100% zoom'da kolayca okunabilir.

## 🔗 Kod ile Senkronizasyon

Bu diyagramlar gerçek koddan üretilmiştir:
- **HW2 Class** → `backend/controllers/*.js`
- **HW2 Sequence** → `frontend/app/{waiter,kitchen}/page.js` + Socket.io eventleri
- **HW3 Component** → `backend/server.js` + Next.js sayfa yapısı
- **HW3 Object** → Gerçek veritabanı satırları (Masa 3, Masa 5)
- **HW5 State** → `orderController.js` içindeki `status` alanı geçişleri
- **HW5 Activity** → Garson + Mutfak + Müşteri end-to-end akışı
