<<<<<<< HEAD
# Kullanıcı Yönetim Sistemi (Node.js + MySQL)

Bu proje, kullanıcıların kayıt olması, giriş yapması, bilgilerini güncellemesi, şifre değiştirmesi ve admin tarafından diğer kullanıcıların yönetilmesini sağlayan basit bir RESTful API sistemidir.

---

## ✅ Kullanılan Teknolojiler
=======
# Library App

Basit bir kitap yönetim sistemi (CRUD) API uygulaması. Node.js, Express.js, MySQL ve Zod kullanılarak geliştirilmiştir.

---

## 🛠 Kurulum

1. Projeyi klonlayın veya indirin:

```bash
git clone <repo-linki>
cd library-app
```

2. Bağımlılıkları yükleyin:

```bash
npm install
```

3. `.env` dosyasını oluşturun ve aşağıdaki bilgileri ekleyin:

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=myve8765.
DB_NAME=library
PORT=3000
```

4. MySQL veritabanınızı oluşturun ve `books` tablosunu ekleyin:

```sql
CREATE DATABASE library;
USE library;

CREATE TABLE books (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  author VARCHAR(255) NOT NULL,
  published_year INT NOT NULL
);
```

5. Uygulamayı geliştirme modunda başlatın:

```bash
npm run dev
```

---

## 🚀 API Endpoints

| Method | Endpoint       | Açıklama          |
|--------|----------------|-----------------|
| POST   | `/api/books`   | Yeni kitap ekler |
| GET    | `/api/books`   | Tüm kitapları listeler |
| PUT    | `/api/books/:id` | Mevcut kitabı günceller |
| DELETE | `/api/books/:id` | Kitabı siler |

---

## 📦 Örnek Kullanım

### POST `/api/books`

Body:

```json
{
  "title": "Sefiller",
  "author": "Victor Hugo",
  "published_year": 1862
}
```

Response:

```json
{
  "message": "Book created",
  "id": 1
}
```

---

### GET `/api/books`

Response:

```json
[
  {
    "id": 1,
    "title": "Sefiller",
    "author": "Victor Hugo",
    "published_year": 1862
  },
  {
    "id": 2,
    "title": "Suç ve Ceza",
    "author": "Fyodor Dostoyevski",
    "published_year": 1866
  }
]
```

---

### PUT `/api/books/1`

Body:

```json
{
  "title": "Sefiller (Güncel)"
}
```

Response:

```json
{
  "message": "Book updated"
}
```

---

### DELETE `/api/books/1`

Response:

```json
{
  "message": "Book deleted"
}
```

---

## 🧩 Kullanılan Teknolojiler
>>>>>>> 5b3c6ad (ilk commit - Library App)

- Node.js
- Express.js
- MySQL
<<<<<<< HEAD
- bcrypt (şifreleme için)
- JSON Web Token (JWT - kimlik doğrulama)

---

## ⚡ Kurulum

1. Proje dosyalarını bir klasöre yerleştirin.

2. Terminal veya komut satırında proje dizinine gidin:

   ```bash
   cd proje-klasörü
=======
- Zod (request doğrulama)
- Nodemon (geliştirme sırasında otomatik yeniden başlatma)

---

## 📚 Notlar

- `express.json()` middleware, gelen JSON body'leri parse etmek için kullanılır.  
- Zod ile request body doğrulaması yapılır; eksik veya hatalı veri gönderildiğinde kullanıcıya anlamlı bir hata mesajı döner.  
- Veritabanı bağlantısı `.env` dosyasındaki bilgilerle sağlanır.  

---

## ✨ Geliştirme

Projeyi geliştirmek veya yeni özellikler eklemek için:

1. Yeni route ve controller ekleyebilirsiniz.
2. Model metodlarıyla veritabanı işlemlerini yönetin.
3. Ekstra validation veya middleware ekleyebilirsiniz.
>>>>>>> 5b3c6ad (ilk commit - Library App)
