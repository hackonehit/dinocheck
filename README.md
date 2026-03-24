# ARK Dino Price Checker Bot

Một Bot Discord dành cho server ARK: Survival Ascended để kiểm tra giá cả (Trade Price) của các loài khủng long dựa trên một mức giá gốc (Shop Index Price), đi kèm với tính năng nhận diện văn bản (OCR) từ ảnh chụp màn hình game ngay trên Discord.

---

## 🔧 Yêu Cầu Hệ Thống (Prerequisites)
- **Node.js** (Phiên bản v18.0.0 trở lên)
- **Python 3** (Chỉ cần thiết nếu bạn muốn chạy OCR qua Cloud `PaddleOCR`)
- **Tesseract.js** (Tự động tải về qua npm, dùng cho Local OCR siêu nhanh)

---

## ⚙️ 1. Cài đặt (Installation)
Chạy lệnh sau tại thư mục gốc của bot để cài đặt toàn bộ các thư viện cần thiết:

```bash
npm install
```

*(Tuỳ chọn) Nếu bạn dùng PaddleOCR API:*
```bash
pip3 install httpx python-dotenv
```

---

## 🔑 2. Môi trường & Token (.env)
Tạo một file có tên là `.env` tại thư mục chứa source code bot, sao chép mẫu dưới đây và điền thông tin Bot của bạn vào:

```env
DISCORD_TOKEN=YOUR_BOT_TOKEN_HERE
CLIENT_ID=YOUR_APPLICATION_CLIENT_ID_HERE

# [TUỲ CHỌN] Nếu dùng API từ Baidu AI Studio (PaddleOCR Cloud OCR)
PADDLEOCR_OCR_API_URL=https://YOUR_API_ENDPOINT
PADDLEOCR_ACCESS_TOKEN=YOUR_API_TOKEN
```

---

## 🛠 3. Bảng điều khiển Giá & Cấu Hình

### a. `data/settings.json` (Cấu Hình Toàn Cục)
File này dùng để định nghĩa các thuật toán mặc định cho hệ thống tính toán giá:
```json
{
    "baseMinLevel": 300,             // Level mặc định tối thiểu để đạt mốc giới hạn phần trăm
    "lowLevelDiscountPercent": 0.8,  // Discount tỉ lệ thuận (Nếu level khủng long < 300 thì dùng số này)
    "highLevelPercent": 1.0,         // (Không còn dùng trong logic >= 300)
    "absoluteMinPercent": 0.6,       // Khủng long từ level 300 trở lên sẽ luôn có giá = 60% giá Shop
    "useLocalOCR": true              // BẬT/TẮT Local OCR. True = Dùng offline (Tesseract), False = Dùng PaddleOCR (API)
}
```

### b. `data/dinos.json` (Tùy Chỉnh Giá Từng Khủng Long)
Bot lưu trữ danh sách khủng long và giá tại `data/dinos.json`. **Mỗi khủng long có thể có riêng một bộ luật tính toán giá (Level Rules).**
```json
{
    "name": "Managarmr",             // Tên khủng long (Có hỗ trợ Autocomplete khi gõ lệnh)
    "shopPrice": 3000,               // Giá gốc từ Shop
    "minLevel": 300,                 // Level yêu cầu tối thiểu (Bỏ trống = Lấy từ settings.json)
    "minLevelPercentage": 0.6,       // Mốc % giá áp dụng nếu Level > 300 (VD: 0.6 = 60% giá của 3000 = 1800 points)
    "levelRules": [                  // Luật tính giá cho cấp độ thấp (Low levels)
        { "max": 100, "percent": 0.1 },  // Từ Lv 0 -> 99: Giá = 10% ShopPrice
        { "max": 200, "percent": 0.3 },  // Từ Lv 100 -> 199: Giá = 30% ShopPrice
        { "max": 300, "percent": 0.5 }   // Từ Lv 200 -> 299: Giá = 50% ShopPrice
    ]
}
```
*Lưu ý: Bất kỳ chỉnh sửa nào vào file này đều **có hiệu lực ngay lập tức** đối với Bot mà không cần restart!*

---

## 🚀 4. Triển Khai và Chạy Bot

### Bước 1: Khởi tạo các Lệnh Slash (Chỉ làm 1 lần hoặc khi thay đổi lệnh)
Chạy script `deploy-commands.js` để đẩy các lệnh `/check` lên Discord Server của bạn. 
```bash
node scripts/deploy-commands.js
```

### Bước 2: Bật Bot
```bash
node src/index.js
```

---

## 💡 5. Cách Sử Dụng trong Discord
Khi bot đã online (hiển thị `Ready! Logged in as...`), vào Discord và gõ:

1. **Check thông qua nhập tay:**
   `/check ten-khung-long ten: Managarmr cap-do: 299`
   *Bot sẽ tự động gợi ý (Autocomplete) tên các loài chuẩn xác từ cơ sở dữ liệu `dinos.json` khi bạn đang gõ chữ.*

2. **Check thông qua ảnh (OCR):**
   `/check hinh-anh anh-chup: <Tải tệp hình ảnh của bạn lên>`
   *Lưu ý: Quét ảnh chụp toàn màn hình, bot sẽ tự loại trừ các thông số Cây Gia Phả (Ancestry/Parents) để tránh nhầm lẫn level của bố/mẹ khủng long.*
