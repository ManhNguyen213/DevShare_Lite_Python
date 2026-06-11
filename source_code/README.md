# DevShare Lite — Hướng dẫn cài đặt & chạy dự án

> **Stack:** Next.js 14 (TypeScript) + Django REST Framework + PostgreSQL

---

## 1. Yêu cầu hệ thống

- Python 3.10+
- Node.js 18+ và npm
- PostgreSQL 14+

---

## 2. Thiết lập Backend (Django)

```powershell
# Di chuyển vào thư mục backend
cd source_code\backend

# Tạo và kích hoạt virtual environment
python -m venv venv
.\venv\Scripts\activate

# Cài đặt dependencies
pip install -r requirements.txt

# Cấu hình database trong .env
# Mở file .env và cập nhật DATABASE_URL với thông tin PostgreSQL của bạn:
#   DATABASE_URL=postgres://<user>:<password>@localhost:5432/devshare_lite

# Tạo database trong PostgreSQL
# psql -U postgres -c "CREATE DATABASE devshare_lite;"

# Tạo migrations và apply
python manage.py makemigrations users posts
python manage.py migrate

# Tạo superuser (để vào /admin)
python manage.py createsuperuser

# Khởi động server
python manage.py runserver
```

Backend chạy tại: **http://localhost:8000**

---

## 3. Thiết lập Frontend (Next.js)

```powershell
# Di chuyển vào thư mục frontend
cd source_code\frontend

# Cài đặt dependencies
npm install

# Kiểm tra file .env.local (đã có sẵn)
# NEXT_PUBLIC_API_URL=http://localhost:8000

# Khởi động dev server
npm run dev
```

Frontend chạy tại: **http://localhost:3000**

---

## 4. Cấu trúc dự án

```
source_code/
├── backend/                     # Django REST API
│   ├── devshare/
│   │   ├── apps/
│   │   │   ├── users/           # Auth, CustomUser, profiles
│   │   │   └── posts/           # Posts, Comments, Tags
│   │   ├── settings.py
│   │   └── urls.py
│   ├── manage.py
│   ├── requirements.txt
│   └── .env
│
└── frontend/                    # Next.js 14 App Router
    └── src/
        ├── app/
        │   ├── page.tsx          # Trang chủ (feed bài viết)
        │   ├── login/            # Đăng nhập
        │   ├── register/         # Đăng ký
        │   ├── posts/
        │   │   ├── [slug]/       # Chi tiết bài viết
        │   │   │   └── edit/     # Chỉnh sửa bài viết
        │   │   └── new/          # Viết bài mới
        │   ├── profile/[username]/ # Hồ sơ người dùng
        │   └── my-posts/         # Quản lý bài viết cá nhân
        ├── components/
        │   ├── layout/Navbar.tsx
        │   ├── posts/
        │   │   ├── PostCard.tsx
        │   │   ├── PostEditor.tsx
        │   │   └── MarkdownRenderer.tsx
        │   ├── comments/
        │   │   ├── CommentList.tsx
        │   │   └── CommentItem.tsx
        │   └── ui/Pagination.tsx
        ├── context/AuthContext.tsx
        ├── lib/
        │   ├── api.ts            # Axios client + typed API functions
        │   └── auth.ts           # JWT token storage
        └── types/index.ts        # TypeScript interfaces
```

---

## 5. API Endpoints

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/api/auth/register/` | Đăng ký tài khoản |
| POST | `/api/auth/login/` | Đăng nhập (trả JWT) |
| POST | `/api/auth/logout/` | Đăng xuất (blacklist token) |
| POST | `/api/auth/token/refresh/` | Làm mới access token |
| GET | `/api/posts/` | Danh sách bài viết (paginated) |
| POST | `/api/posts/` | Tạo bài viết mới |
| GET | `/api/posts/{slug}/` | Chi tiết bài viết |
| PATCH | `/api/posts/{slug}/` | Chỉnh sửa bài viết |
| DELETE | `/api/posts/{slug}/` | Xóa bài viết |
| GET | `/api/posts/{slug}/comments/` | Danh sách comment |
| POST | `/api/posts/{slug}/comments/` | Thêm comment |
| GET | `/api/tags/` | Danh sách tags |
| GET | `/api/users/{username}/` | Hồ sơ người dùng |
| GET | `/api/users/{username}/posts/` | Bài viết của user |
| GET/PATCH | `/api/users/me/` | Hồ sơ cá nhân |
