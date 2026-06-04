#!/usr/bin/env bash
# Zovex POS — Tüm PlantUML diyagramlarını PNG'ye render eder.

set -e
cd "$(dirname "$0")"

if ! command -v java &> /dev/null; then
  echo "❌ Java bulunamadı. Lütfen JDK 11+ kur: brew install temurin"
  exit 1
fi

if ! command -v dot &> /dev/null; then
  echo "⚠️  Graphviz bulunamadı (dot). Class/Component diyagramları render olmayabilir."
  echo "   Kurmak için: brew install graphviz"
fi

# Eski PNG'leri sil
find HW1 HW2 HW3 HW5 -name "*.png" -delete 2>/dev/null || true

# Hepsini render et
for hw in HW1 HW2 HW3 HW5; do
  echo "=== $hw ==="
  java -jar plantuml.jar -tpng -charset UTF-8 "$hw"/*.puml
done

# Adlandırma sadeleştir (uzun başlık → kısa ad)
# PlantUML başlığı dosya adına çeviriyor, biz kısa isim istiyoruz
rename() {
  local src="$1" dst="$2"
  [[ -f "$src" ]] && mv "$src" "$dst"
}

rename "HW1/Zovex POS - Use Case Diagram.png"                          "HW1/usecase_diagram.png"
rename "HW1/Zovex POS - Class Diagram (HW1).png"                       "HW1/class_diagram.png"
rename "HW2/Zovex POS - Detailed Class Diagram (HW2).png"              "HW2/class_diagram.png"
rename "HW2/Zovex POS - Sequence Diagram (Order → Kitchen → Payment).png" "HW2/sequence_diagram.png"
rename "HW3/Zovex POS - Component Diagram.png"                         "HW3/component_diagram.png"
rename "HW3/Zovex POS - Communication Diagram.png"                     "HW3/communication_diagram.png"
rename "HW3/Zovex POS - Object Diagram.png"                            "HW3/object_diagram.png"
rename "HW5/Zovex POS - Order State Machine.png"                       "HW5/state_machine.png"
rename "HW5/Zovex POS - Activity Diagram (End-to-End Flow).png"        "HW5/activity_diagram.png"

echo ""
echo "✅ Render tamamlandı:"
find HW1 HW2 HW3 HW5 -name "*.png" -exec ls -lh {} \; | awk '{print " ", $5, $NF}'
