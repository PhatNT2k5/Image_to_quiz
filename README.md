# 🎯 Image to Quiz - AI-Powered Quiz Generator

<div align="center">

[![React](https://img.shields.io/badge/React-19.0-61DAFB?style=flat&logo=react)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?style=flat&logo=vite)](https://vitejs.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat&logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.1-06B6D4?style=flat&logo=tailwindcss)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat)](LICENSE)

**Transform images into professional quizzes using AI in seconds** ⚡

[English](#-english-version) • [Tiếng Việt](#-phiên-bản-tiếng-việt)

</div>

---

# 📌 English Version

## About

**Image to Quiz** is a modern web application that automatically converts images containing multiple-choice questions into editable, exportable quiz papers. Powered by AI (OpenRouter), it supports both single and multiple-choice answers.

### Key Features

| Feature | Description |
|---------|-------------|
| 🖼️ **Batch Image Upload** | Upload single images or entire folders at once |
| 🤖 **AI Vision Recognition** | Extract questions, options, and answers using cutting-edge AI |
| ✅ **Multi-Answer Support** | Handle questions with multiple correct answers |
| ✏️ **In-Editor Editing** | Modify text, options, and answers directly in the app |
| 📄 **PDF Export** | Generate professional PDF with questions + answer key |
| 🎨 **Modern UI** | Smooth animations, responsive design, dark-friendly |
| 🔄 **Smart Fallback** | If no answers found in image, AI predicts based on knowledge |
| ⚡ **Adaptive Processing** | Auto-handles rate limits with intelligent retry logic |

---

## 🛠️ Tech Stack

| Category | Technologies |
|----------|--------------|
| **Frontend Framework** | React 19 + TypeScript 5.8 |
| **Build Tool** | Vite 6.2 |
| **Styling** | Tailwind CSS 4.1 + motion |
| **Icons & UI** | lucide-react |
| **AI API** | OpenRouter (Free Models Router) |
| **PDF Generation** | html2pdf.js |
| **Type Safety** | TypeScript Strict Mode |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- npm or yarn
- OpenRouter API key (free: https://openrouter.ai/keys)

### Installation

```bash
# Clone repository
git clone https://github.com/<username>/<repo>.git
cd Image_to_quiz

# Install dependencies
npm install

# Create .env.local
cat > .env.local << EOF
OPENROUTER_API_KEY=your_api_key_here
OPENROUTER_MODEL=openrouter/auto
OPENROUTER_ALLOWED_MODELS=*/*:free
OPENROUTER_FREE_MODELS=nvidia/nemotron-nano-12b-v2-vl:free,mistralai/mistral-small-3.1-24b-instruct:free,google/gemma-3-12b-it:free
OPENROUTER_APP_NAME=Image_to_quiz
EOF

# Start dev server
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## 📖 Usage Flow

### Step 1: Upload Images
- Click upload area or drag-drop images
- Supports single files or entire folders
- Auto-filters non-image files

### Step 2: AI Processing
- App converts images to base64
- Sends to OpenRouter for analysis
- Extracts: question text, options, correct answers

### Step 3: Review & Edit
- Edit question text, option text
- Select/deselect correct answers (supports multiple)
- Reorder questions
- Fix any AI recognition errors

### Step 4: Export
- Generate PDF with exam questions
- Includes answer key page
- Print-ready or digital sharing

---

## 📁 Project Structure

```
src/
├── App.tsx              # Main component (multi-step flow)
├── types.ts             # TypeScript interfaces
├── main.tsx             # React entry point
├── index.css            # Global Tailwind styles
├── lib/
│   └── utils.ts         # Helper utilities (cn)
└── services/
    └── gemini.ts        # OpenRouter API integration

Root configs:
├── vite.config.ts       # Vite build config + env loader
├── tsconfig.json        # TypeScript config
├── package.json         # Dependencies + scripts
└── .env.local          # Environment variables (DO NOT COMMIT)
```

---

## 🔑 Advanced Features

### Multi-Select Answers
```typescript
// Questions can have multiple correct answers
correctAnswers: ["A", "C"]  // Renders as "A, C" in answer key
```

### Intelligent Retry Logic
- Adaptive batch processing (1-2 concurrent requests)
- Auto-retry on 429 (rate limit)
- Max 2 retries per image
- Displays progress & stats

### AI Prompt engineering
```typescript
// If answers not marked in image, AI uses:
// - Question understanding
// - Option content analysis
// - Domain knowledge reasoning
```

### Rate Limiting
- OpenRouter free models supported:
  - `nvidia/nemotron-nano-12b-v2-vl`
  - `mistralai/mistral-small-3.1-24b`
  - `google/gemma-3-12b-it`

---

## 🚢 Deployment

### Vercel (Recommended)

```bash
# Push to GitHub
git push origin main

# Deploy via Vercel Dashboard
# 1. Connect GitHub account
# 2. Import this repository
# 3. Build command: npm run build
# 4. Output dir: dist
# 5. Add environment variables (same as .env.local)
# 6. Deploy
```

### Netlify

```bash
# Similar to Vercel
# Build: npm run build
# Publish: dist
# Add same env vars
```

### Self-Hosted

```bash
npm run build
# Copy 'dist' folder to your server (Nginx/Apache)
```

---

## 🔒 Security Notes

⚠️ **IMPORTANT:**
- **Never** commit `.env.local` containing API keys
- `.gitignore` already excludes `*.local` files
- When deploying, add env vars via platform UI (not in code)
- Consider building a backend proxy for production

---

## 🧪 Scripts

```bash
npm run dev      # Start dev server (localhost:3000)
npm run build    # Build for production (dist/)
npm run preview  # Preview production build
npm run lint     # Type checking with TypeScript
npm run clean    # Remove dist folder
```

---

## 📚 Learning Resources

This project teaches:
- React hooks & state management
- TypeScript interfaces & generics
- Vite bundling & optimization
- API integration & error handling
- AI/ML prompting strategies
- Responsive UI with Tailwind CSS
- PDF generation client-side

---

## 🤝 Contributing

Contributions welcome!

```bash
# Create feature branch
git checkout -b feature/amazing-feature

# Commit changes
git commit -m "Add amazing feature"

# Push to branch
git push origin feature/amazing-feature

# Open Pull Request
```

---

## 📝 License

MIT License - see [LICENSE](LICENSE) file

---

## 📞 Support

- 🐛 Found a bug? Create a [GitHub Issue](../../issues)
- 💡 Feature request? Let's discuss in [Discussions](../../discussions)
- 📧 Direct contact? Check profile

---

# 🌏 Phiên Bản Tiếng Việt

## Giới Thiệu

**Image to Quiz** là ứng dụng web hiện đại giúp tự động chuyển đổi hình ảnh chứa câu hỏi trắc nghiệm thành đề thi có thể chỉnh sửa và xuất ra. Được hỗ trợ bởi AI (OpenRouter), ứng dụng hỗ trợ cả câu hỏi có 1 hoặc nhiều đáp án đúng.

### Các Tính Năng Chính

| Tính Năng | Mô Tả |
|-----------|--------|
| 🖼️ **Tải hàng loạt** | Upload từng ảnh hoặc cả thư mục trong lần |
| 🤖 **Nhận dạng AI** | Trích xuất câu hỏi, options, đáp án bằng AI tiên tiến |
| ✅ **Hỗ trợ đa đáp án** | Xử lý câu hỏi có nhiều đáp án đúng |
| ✏️ **Chỉnh sửa trực tiếp** | Sửa text, options, đáp án ngay trong ứng dụng |
| 📄 **Xuất PDF** | Tạo PDF chuyên nghiệp với đề thi + bảng đáp án |
| 🎨 **Giao diện hiện đại** | Animation mượt, responsive, dark mode |
| 🔄 **Tự động trả lời** | Nếu không tìm đáp án, AI tự đoán dựa trên kiến thức |
| ⚡ **Xử lý thông minh** | Tự động xử lý rate limit với retry logic |

---

## 🛠️ Công Nghệ Sử Dụng

| Loại | Công Nghệ |
|------|-----------|
| **Frontend** | React 19 + TypeScript 5.8 |
| **Build Tool** | Vite 6.2 |
| **Styling** | Tailwind CSS 4.1 + motion |
| **Icons & UI** | lucide-react |
| **AI API** | OpenRouter (Free Models) |
| **PDF** | html2pdf.js |
| **Type Safety** | TypeScript Strict Mode |

---

## 🚀 Hướng Dẫn Nhanh

### Yêu Cầu
- Node.js 16+
- npm hoặc yarn
- Khóa API OpenRouter (miễn phí: https://openrouter.ai/keys)

### Chuẩn Bị

```bash
# Clone repo
git clone https://github.com/<username>/<repo>.git
cd Image_to_quiz

# Cài dependencies
npm install

# Tạo .env.local
cat > .env.local << EOF
OPENROUTER_API_KEY=khoa_api_cua_ban
OPENROUTER_MODEL=openrouter/auto
OPENROUTER_ALLOWED_MODELS=*/*:free
OPENROUTER_FREE_MODELS=nvidia/nemotron-nano-12b-v2-vl:free,mistralai/mistral-small-3.1-24b-instruct:free,google/gemma-3-12b-it:free
OPENROUTER_APP_NAME=Image_to_quiz
EOF

# Chạy dev server
npm run dev
```

Mở `http://localhost:3000` trong trình duyệt.

---

## 📖 Quy Trình Sử Dụng

### Bước 1: Tải Ảnh
- Click vào khu vực upload hoặc kéo thả ảnh
- Hỗ trợ upload lẻ hoặc cả thư mục
- Tự động lọc các file không phải ảnh

### Bước 2: AI Phân Tích
- App chuyển ảnh thành base64
- Gửi tới OpenRouter để phân tích
- Trích xuất: câu hỏi, options, đáp án

### Bước 3: Kiểm Tra & Chỉnh Sửa
- Sửa text câu hỏi, text options
- Chọn/bỏ chọn đáp án đúng (hỗ trợ nhiều)
- Sắp xếp lại câu hỏi
- Sửa các lỗi nhận dạng

### Bước 4: Xuất PDF
- Tạo PDF chứa đề thi
- Bao gồm trang bảng đáp án
- Sẵn sàng in hoặc chia sẻ

---

## 📁 Cấu Trúc Project

```
src/
├── App.tsx              # Component chính (multi-step)
├── types.ts             # TypeScript interfaces
├── main.tsx             # React entry point
├── index.css            # Global styles
├── lib/
│   └── utils.ts         # Helper functions
└── services/
    └── gemini.ts        # API OpenRouter

Config files:
├── vite.config.ts       # Cấu hình Vite
├── tsconfig.json        # Cấu hình TypeScript
├── package.json         # Dependencies
└── .env.local          # Biến môi trường (KHÔNG COMMIT)
```

---

## 🔑 Tính Năng Nâng Cao

### Chọn Nhiều Đáp Án
```typescript
// Câu hỏi có thể có nhiều đáp án đúng
correctAnswers: ["A", "C"]  // Hiển thị "A, C" trong bảng đáp án
```

### Retry Logic Thông Minh
- Xử lý batch thích ứng (1-2 request cùng lúc)
- Tự động retry khi gặp 429
- Tối đa 2 lần retry per ảnh
- Hiển thị progress & số liệu

### AI Prompt Engineering
```typescript
// Nếu không tìm đáp án trong ảnh, AI sử dụng:
// - Hiểu nội dung câu hỏi
// - Phân tích nội dung options
// - Kiến thức miền
```

### Xử Lý Rate Limit
- Hỗ trợ các free models của OpenRouter:
  - `nvidia/nemotron-nano-12b-v2-vl`
  - `mistralai/mistral-small-3.1-24b`
  - `google/gemma-3-12b-it`

---

## 🚢 Deploy

### Vercel (Khuyên Dùng)

```bash
# Push lên GitHub
git push origin main

# Deploy qua Vercel Dashboard
# 1. Kết nối tài khoản GitHub
# 2. Import repo này
# 3. Build command: npm run build
# 4. Output dir: dist
# 5. Thêm environment variables (như .env.local)
# 6. Deploy
```

### Netlify

```bash
# Tương tự Vercel
# Build: npm run build
# Publish: dist
# Thêm env vars
```

### Tự Host

```bash
npm run build
# Copy thư mục 'dist' lên server (Nginx/Apache)
```

---

## 🔒 Lưu Ý Bảo Mật

⚠️ **QUAN TRỌNG:**
- **KHÔNG** commit `.env.local` chứa API key
- `.gitignore` đã exclude `*.local`
- Khi deploy, thêm env vars qua ui của platform hosting
- Nên tạo backend proxy cho production

---

## 🧪 Các Lệnh Script

```bash
npm run dev      # Dev server (localhost:3000)
npm run build    # Build production (dist/)
npm run preview  # Xem preview
npm run lint     # Check type với TypeScript
npm run clean    # Xóa dist folder
```

---

## 📚 Tài Nguyên Học Tập

Project này dạy:
- React hooks & state management
- TypeScript interfaces & generics
- Vite bundling & optimization
- API integration & error handling
- AI/ML prompting strategies
- Responsive UI với Tailwind CSS
- PDF generation client-side

---

## 🤝 Đóng Góp

Tất cả đóng góp đều được hòa nghêm!

```bash
# Tạo feature branch
git checkout -b feature/tinh-nang-tuyệt-vời

# Commit changes
git commit -m "Thêm tính năng tuyệt vời"

# Push lên branch
git push origin feature/tinh-nang-tuyệt-vời

# Open Pull Request
```

---

## 📝 License

MIT License - xem file [LICENSE](LICENSE)

---

## 📞 Hỗ Trợ

- 🐛 Tìm bug? Tạo [GitHub Issue](../../issues)
- 💡 Ý tưởng? Thảo luận trong [Discussions](../../discussions)
- 📧 Liên hệ trực tiếp? Check profile

---

<div align="center">

**Made with ❤️ by Image to Quiz Community**

⭐ If you like this project, consider giving it a star!

</div>
