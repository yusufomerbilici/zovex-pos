#!/usr/bin/env python3
"""HW1 — Zovex POS Project Plan Excel."""
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

wb = Workbook()

# Stiller
HEADER_FILL = PatternFill("solid", fgColor="1F2937")
HEADER_FONT = Font(name="Helvetica", size=12, bold=True, color="FFFFFF")
CELL_FONT = Font(name="Helvetica", size=11)
BOLD_FONT = Font(name="Helvetica", size=11, bold=True)
TITLE_FONT = Font(name="Helvetica", size=16, bold=True, color="1F2937")
ZEBRA_FILL = PatternFill("solid", fgColor="F4F4F5")
THIN = Side(border_style="thin", color="D4D4D8")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
CENTER = Alignment(horizontal="center", vertical="center", wrap_text=True)
LEFT = Alignment(horizontal="left", vertical="center", wrap_text=True)


def style_header(ws, row, cols):
    for col in range(1, cols + 1):
        c = ws.cell(row=row, column=col)
        c.fill = HEADER_FILL
        c.font = HEADER_FONT
        c.alignment = CENTER
        c.border = BORDER


def zebra(ws, start, end, cols):
    for r in range(start, end + 1):
        for col in range(1, cols + 1):
            c = ws.cell(row=r, column=col)
            c.font = CELL_FONT
            c.border = BORDER
            c.alignment = LEFT
            if r % 2 == 0:
                c.fill = ZEBRA_FILL


# -----------------------------------------------------------
# Sheet 1: Project Overview
# -----------------------------------------------------------
ws = wb.active
ws.title = "Proje Özeti"
ws["A1"] = "ZOVEX POS — Restoran Yönetim Sistemi"
ws["A1"].font = TITLE_FONT
ws.merge_cells("A1:B1")
ws.row_dimensions[1].height = 30

rows = [
    ("Proje Adı", "Zovex POS"),
    ("Proje Türü", "Web Tabanlı Restoran Yönetim ve POS Sistemi"),
    ("Geliştirici", "Yusuf Bilici - İsmail Kerem Solak"),
    ("Süre", "6 Hafta (~120 saat)"),
    ("Teknolojiler", "Next.js 16, Node.js / Express, PostgreSQL, Socket.io, Tailwind CSS, JWT, bcrypt"),
    ("Hedef Kullanıcılar", "Restoran Müdürü (Admin), Garson, Mutfak Personeli, Müşteri"),
    ("Temel Özellikler",
     "• Rol bazlı 4 panel (Admin/Garson/Mutfak/Müşteri Menüsü)\n"
     "• Ürün ve personel yönetimi (CRUD)\n"
     "• Sipariş alma, kısmi/tam ödeme, masa kapama\n"
     "• Socket.io ile gerçek zamanlı sipariş bildirimleri (ses uyarısı)\n"
     "• QR kod ile dijital müşteri menüsü\n"
     "• Günlük ciro raporu ve geçmiş analizi\n"
     "• Fiş yazdırma\n"
     "• Çoklu şirket desteği (multi-tenant)"),
    ("Sunucu Mimarisi", "REST API + WebSocket (Socket.io)"),
    ("Veritabanı", "PostgreSQL — 5 tablo: companies, users, products, orders, order_items"),
    ("Güvenlik", "JWT token, bcrypt şifre hash, rol bazlı erişim kontrolü"),
    ("Versiyon Kontrolü", "Git (GitHub repository)"),
]
for i, (k, v) in enumerate(rows, start=3):
    ws.cell(row=i, column=1, value=k).font = BOLD_FONT
    ws.cell(row=i, column=1).fill = ZEBRA_FILL
    ws.cell(row=i, column=1).border = BORDER
    ws.cell(row=i, column=1).alignment = LEFT
    ws.cell(row=i, column=2, value=v).font = CELL_FONT
    ws.cell(row=i, column=2).border = BORDER
    ws.cell(row=i, column=2).alignment = LEFT

ws.column_dimensions["A"].width = 24
ws.column_dimensions["B"].width = 78
for i in range(3, 3 + len(rows)):
    ws.row_dimensions[i].height = 60 if i == 9 else 22

# -----------------------------------------------------------
# Sheet 2: Üyeler ve Roller
# -----------------------------------------------------------
ws = wb.create_sheet("Üyeler ve Roller")
ws["A1"] = "Grup Üyeleri ve Sorumluluklar (Solo Proje)"
ws["A1"].font = TITLE_FONT
ws.merge_cells("A1:D1")
ws.row_dimensions[1].height = 28

headers = ["Üye", "Rol", "Sorumluluklar", "Çalışma Yüzdesi"]
for i, h in enumerate(headers, start=1):
    ws.cell(row=3, column=i, value=h)
style_header(ws, 3, len(headers))

data = [
    ("Yusuf Bilici", "Full-Stack Developer",
     "Sistem tasarımı, UML diyagramları, frontend (Next.js + Tailwind), backend (Express + Socket.io), veritabanı (PostgreSQL), test, deployment, sunum", "100%"),
]
for i, row in enumerate(data, start=4):
    for j, val in enumerate(row, start=1):
        ws.cell(row=i, column=j, value=val)
zebra(ws, 4, 3 + len(data), len(headers))

ws.column_dimensions["A"].width = 22
ws.column_dimensions["B"].width = 24
ws.column_dimensions["C"].width = 70
ws.column_dimensions["D"].width = 18
ws.row_dimensions[4].height = 60

# Alt notlar
ws.cell(row=6, column=1, value="Not:").font = BOLD_FONT
ws.cell(row=6, column=2,
        value="Bu proje tek kişilik (solo) bir geliştirme projesidir. "
              "Tüm aşamalar (analiz, tasarım, implementasyon, test, sunum) tek geliştirici tarafından yürütülür.").font = CELL_FONT
ws.merge_cells("B6:D6")
ws.row_dimensions[6].height = 40

# -----------------------------------------------------------
# Sheet 3: Timeline
# -----------------------------------------------------------
ws = wb.create_sheet("Timeline")
ws["A1"] = "6 Haftalık Geliştirme Planı"
ws["A1"].font = TITLE_FONT
ws.merge_cells("A1:D1")
ws.row_dimensions[1].height = 28

headers = ["Hafta", "Konu", "Yapılacaklar", "Çıktı / Teslim"]
for i, h in enumerate(headers, start=1):
    ws.cell(row=3, column=i, value=h)
style_header(ws, 3, len(headers))

weeks = [
    ("Hafta 1", "Planlama & UML",
     "Proje gereksinimleri, Use Case ve Class Diagram (HW1), Excel proje planı, GitHub repo açılışı",
     "HW1 teslimi"),
    ("Hafta 2", "DB & Authentication",
     "PostgreSQL şema (5 tablo), Express kurulumu, JWT token + bcrypt, register/login endpoint'leri",
     "Backend auth çalışır durumda"),
    ("Hafta 3", "Admin Paneli & Ürün CRUD",
     "Next.js kurulumu, login sayfası, admin paneli (ürün ekle/sil/güncelle), Tailwind temasının ilk hali",
     "Admin paneli demo"),
    ("Hafta 4", "Garson + Mutfak + Socket.io",
     "Sipariş alma sayfası, mutfak ekranı, Socket.io entegrasyonu (new_order, order_ready, partial_ready), HW2/HW3 diyagramları",
     "Sipariş akışı çalışır + HW2/HW3 teslim"),
    ("Hafta 5", "Ödeme, Rapor, Müşteri Menüsü",
     "Kısmi/tam ödeme, masa kapatma, dashboard istatistikleri, günlük rapor, QR ile müşteri menüsü, HW5 diyagramları",
     "Tam sistem + HW5 teslim"),
    ("Hafta 6", "Tema, Test, Sunum",
     "Beyaz/gri/siyah temaya geçiş, fiş yazdırma, ses bildirimi, masa haritası, son testler, sunum hazırlığı",
     "HW6 kaynak kod + sunum"),
]
for i, row in enumerate(weeks, start=4):
    for j, val in enumerate(row, start=1):
        ws.cell(row=i, column=j, value=val)
zebra(ws, 4, 3 + len(weeks), len(headers))

ws.column_dimensions["A"].width = 12
ws.column_dimensions["B"].width = 28
ws.column_dimensions["C"].width = 60
ws.column_dimensions["D"].width = 28
for i in range(4, 4 + len(weeks)):
    ws.row_dimensions[i].height = 60

# -----------------------------------------------------------
# Sheet 4: Bütçe Planı
# -----------------------------------------------------------
ws = wb.create_sheet("Bütçe")
ws["A1"] = "Bütçe ve Kaynak Planlaması"
ws["A1"].font = TITLE_FONT
ws.merge_cells("A1:D1")
ws.row_dimensions[1].height = 28

headers = ["Kategori", "Kalem", "Açıklama", "Maliyet (₺)"]
for i, h in enumerate(headers, start=1):
    ws.cell(row=3, column=i, value=h)
style_header(ws, 3, len(headers))

items = [
    ("Yazılım", "Node.js / npm", "Açık kaynak (MIT)", 0),
    ("Yazılım", "Next.js 16", "Açık kaynak (MIT)", 0),
    ("Yazılım", "PostgreSQL", "Açık kaynak (PostgreSQL License)", 0),
    ("Yazılım", "Tailwind CSS", "Açık kaynak (MIT)", 0),
    ("Yazılım", "Socket.io", "Açık kaynak (MIT)", 0),
    ("Donanım", "Geliştirme makinesi", "Mevcut MacBook Air (sıfır maliyet)", 0),
    ("Hosting", "Geliştirme ortamı", "localhost — yerel ağ", 0),
    ("İnsan Kaynağı", "Geliştirici", "Solo (1 kişi × 120 saat)", 0),
    ("Araçlar", "VS Code / Git / PlantUML", "Tümü ücretsiz", 0),
    ("Görsel", "Ürün fotoğrafları", "Pexels (ücretsiz lisans)", 0),
]
for i, row in enumerate(items, start=4):
    for j, val in enumerate(row, start=1):
        ws.cell(row=i, column=j, value=val)
zebra(ws, 4, 3 + len(items), len(headers))

# Toplam
total_row = 4 + len(items)
ws.cell(row=total_row, column=1, value="TOPLAM").font = BOLD_FONT
ws.cell(row=total_row, column=1).fill = PatternFill("solid", fgColor="E5E7EB")
ws.cell(row=total_row, column=4, value=0).font = BOLD_FONT
ws.cell(row=total_row, column=4).fill = PatternFill("solid", fgColor="E5E7EB")
ws.merge_cells(start_row=total_row, start_column=1, end_row=total_row, end_column=3)
ws.cell(row=total_row, column=1).alignment = Alignment(horizontal="right", vertical="center")

ws.column_dimensions["A"].width = 18
ws.column_dimensions["B"].width = 28
ws.column_dimensions["C"].width = 50
ws.column_dimensions["D"].width = 18

# Kaynak özeti
ws.cell(row=total_row + 2, column=1, value="📌 Kaynak Özeti").font = BOLD_FONT
ws.cell(row=total_row + 2, column=1).fill = PatternFill("solid", fgColor="F4F4F5")
ws.merge_cells(start_row=total_row + 2, start_column=1, end_row=total_row + 2, end_column=4)

summary = [
    ("Zaman", "~120 saat (6 hafta × ~20 saat)"),
    ("İnsan", "1 kişi (solo)"),
    ("Para", "0 ₺ (tüm araçlar açık kaynak / ücretsiz)"),
    ("Risk", "Düşük (lokal demo, hosting maliyeti yok)"),
]
for i, (k, v) in enumerate(summary, start=total_row + 3):
    ws.cell(row=i, column=1, value=k).font = BOLD_FONT
    ws.cell(row=i, column=2, value=v).font = CELL_FONT
    ws.merge_cells(start_row=i, start_column=2, end_row=i, end_column=4)
    for c in range(1, 5):
        ws.cell(row=i, column=c).border = BORDER
        if i % 2 == 0:
            ws.cell(row=i, column=c).fill = ZEBRA_FILL

# -----------------------------------------------------------
# Kaydet
# -----------------------------------------------------------
out = "/Users/yusufbilici/Desktop/zovex_gemini/diagramv3/HW1/HW1_Project_Plan.xlsx"
wb.save(out)
print(f"✅ Yazıldı: {out}")
print(f"Sheet'ler: {wb.sheetnames}")
