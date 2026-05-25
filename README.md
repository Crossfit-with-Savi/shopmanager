# 🛒 Shop Manager — Sistemi i Menaxhimit të Dyqanit

Sistem i plotë i menaxhimit të inventarit dhe porosive për dyqan eCommerce, ndërtuar me **React + Vite**, **NestJS**, dhe **SQL Server**.

---

## 🏗️ Arkitektura

```
shop-system/
├── backend/                  # NestJS REST API
│   ├── src/
│   │   ├── auth/             # JWT Authentication, Guards, Strategies
│   │   ├── users/            # Menaxhimi i përdoruesve
│   │   ├── categories/       # Kategorit e produkteve
│   │   ├── suppliers/        # Furnitorët
│   │   ├── products/         # Produktet me nënprodukte
│   │   ├── customers/        # Klientët
│   │   ├── orders/           # Porositë + OrderItems
│   │   ├── reports/          # Raporte + API e kursit të këmbimit
│   │   ├── tasks/            # Background tasks (Cron jobs)
│   │   ├── mail/             # Shërbimi i emailit (Nodemailer)
│   │   └── database/
│   │       └── init.sql      # Skripti i bazës së të dhënave (3NF)
│   └── Dockerfile
│
├── frontend/                 # React + Vite SPA
│   ├── src/
│   │   ├── pages/            # Dashboard, Products, Categories, Suppliers,
│   │   │                     # Customers, Orders, Reports, Users, Auth
│   │   ├── components/       # Layout (Sidebar + Topbar)
│   │   ├── services/api.ts   # Axios API layer
│   │   └── context/          # AuthContext (JWT)
│   └── Dockerfile
│
└── docker-compose.yml        # Deploy i plotë (SQL Server + Backend + Frontend)
```

---

## 🚀 Fillimi i Shpejtë (Lokale pa Docker)

### Kërkesat
- Node.js >= 18
- SQL Server 2019+ (ose Docker)
- npm ose yarn

### 1. Konfiguro Bazën e të Dhënave

```bash
# Hap SQL Server Management Studio (SSMS) ose sqlcmd dhe ekzekuto:
sqlcmd -S localhost -U sa -P "YourPassword" -i backend/src/database/init.sql
```

### 2. Konfiguro Backend

```bash
cd backend
cp .env.example .env
# Edito .env me kredencialet e tua:
# DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE
# JWT_SECRET, MAIL_*, EXCHANGE_API_KEY
npm install
npm run start:dev
```

API do të jetë e disponueshme në: `http://localhost:3000`  
Swagger Docs: `http://localhost:3000/api/docs`

### 3. Konfiguro Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

---

## 🐳 Deploy me Docker Compose (Rekomandohet)

```bash
# Klono projektin
cd shop-system

# Nis të gjithë shërbimet
docker-compose up -d

# Inicializo bazën e të dhënave (herën e parë)
docker exec -it shop-sqlserver /opt/mssql-tools/bin/sqlcmd \
  -S localhost -U sa -P "YourStrong!Passw0rd" \
  -i /dev/stdin < backend/src/database/init.sql

# Shiko logjet
docker-compose logs -f backend
```

- Frontend: http://localhost:5173
- API: http://localhost:3000/api
- Swagger: http://localhost:3000/api/docs

---

## 🔐 Autentikimi

| Roli  | Email              | Fjalëkalim  | Aksesi                          |
|-------|--------------------|-------------|----------------------------------|
| Admin | admin@shop.com     | Admin@123   | Të gjitha modulet + Përdoruesit |
| Staf  | staff@shop.com     | Admin@123   | Produkte, Klientë, Porosi       |

JWT token ruhet në `localStorage` dhe dërgohet automatikisht me çdo kërkesë.

---

## 📋 REST API Endpoints

```
POST   /api/auth/login              Kyçja
GET    /api/auth/profile            Profili i përdoruesit

GET    /api/users                   Lista e përdoruesve (admin)
POST   /api/users                   Shto përdorues (admin)
PUT    /api/users/:id               Përditëso (admin)
DELETE /api/users/:id               Fshi (admin)

GET    /api/categories              Lista e kategorive
POST   /api/categories              Shto kategori
PUT    /api/categories/:id          Përditëso
DELETE /api/categories/:id          Fshi

GET    /api/suppliers               Lista e furnitorëve
POST   /api/suppliers               Shto furnitor
PUT    /api/suppliers/:id           Përditëso
DELETE /api/suppliers/:id           Fshi

GET    /api/products?search=&categoryId=&lowStock=   Filtrim produktesh
GET    /api/products/low-stock      Produkte me stok të ulët
GET    /api/products/stock-value    Vlera e stokut
POST   /api/products                Shto produkt
PUT    /api/products/:id            Përditëso
PUT    /api/products/:id/stock      Përditëso stokun
DELETE /api/products/:id            Fshi

GET    /api/customers               Lista (me kërkim)
GET    /api/customers/top           Top klientët
POST   /api/customers               Shto klient
PUT    /api/customers/:id           Përditëso
DELETE /api/customers/:id           Fshi

GET    /api/orders?status=&customerId=&search=   Filtrim porosish
GET    /api/orders/stats            Statistika
POST   /api/orders                  Krijo porosi (ul stokun auto)
PUT    /api/orders/:id/status       Ndrysho statusin
DELETE /api/orders/:id              Fshi (vetëm pending, restauron stokun)

GET    /api/reports/dashboard       Statistika kryesore
GET    /api/reports/orders-by-period?from=&to=
GET    /api/reports/orders-by-customer
GET    /api/reports/best-selling
GET    /api/reports/low-stock
GET    /api/reports/stock-value
GET    /api/reports/exchange-rates  API e kursit të këmbimit (EUR)
```

---

## 🗄️ Modeli Relacional i Bazës së të Dhënave (3NF)

```
Users          (id, name, email, password, role, is_active)
Categories     (id, name, description, is_active)
Suppliers      (id, name, contact_name, email, phone, address, city, country)
Products       (id, sku, name, price, cost_price, stock_qty, min_stock, unit,
                category_id→Categories, supplier_id→Suppliers, parent_id→Products)
Customers      (id, name, email, phone, address, city, country, tax_number)
Orders         (id, order_number, customer_id→Customers, status, subtotal,
                discount, tax, total, currency, exchange_rate, created_by→Users)
OrderItems     (id, order_id→Orders, product_id→Products, qty, unit_price, discount, total)
ActivityLogs   (id, user_id→Users, action, entity, entity_id, description, ip_address)
```

**Relacionet:**
- 1 Kategori → Shumë Produkte
- 1 Furnitor → Shumë Produkte
- 1 Produkt → Shumë Nënprodukte (vetë-referencë)
- 1 Klient → Shumë Porosi
- 1 Porosi → Shumë OrderItems
- 1 Produkt → Shumë OrderItems

---

## ⚙️ Veçori Moderne të Arkitekturës

| Veçori               | Implementimi                                                      |
|---------------------|-------------------------------------------------------------------|
| Autentikimi JWT     | Passport.js + JWT Guards + Roles Decorator                        |
| Validimi            | class-validator DTOs me mesazhe gabimi                            |
| Async/Await         | Të gjitha operacionet DB dhe HTTP janë asinkrone                  |
| Background Tasks    | @nestjs/schedule — kontrollo stokun çdo ditë në 08:00             |
| Email Notifications | Nodemailer — konfirmim porosie + paralajmërim stoku të ulët       |
| Logging             | Winston — logs në skedar (error.log, combined.log) dhe konsolë    |
| Third-party API     | ExchangeRate-API.com — kursi i këmbimit EUR→ALL,USD,GBP,CHF       |
| ORM                 | TypeORM me SQL Server (mssql driver), QueryBuilder për raporte    |
| CORS                | Konfiguruar për frontend URL                                      |
| Swagger             | Dokumentacion automatik i API në /api/docs                       |
| Modularitet         | Çdo modul ka entity, service, controller, dto                     |

---

## 🌍 API e Palës së Tretë — Kursi i Këmbimit

Projekti integron **ExchangeRate-API** (https://exchangerate-api.com) për kursin e këmbimit valutor.

1. Regjistrohu falas në https://app.exchangerate-api.com/sign-up
2. Merr çelësin API falas
3. Shto në `.env`: `EXCHANGE_API_KEY=your_key_here`

Nëse çelësi mungon, sistemi kthen të dhëna mock automatikisht.

---

## 📊 Shembuj Querish SQL (nga reports.service.ts)

```sql
-- Produktet me stok të ulët
SELECT p.sku, p.name, p.stock_qty, p.min_stock, c.name as category
FROM Products p
LEFT JOIN Categories c ON p.category_id = c.id
WHERE p.stock_qty <= p.min_stock AND p.is_active = 1
ORDER BY p.stock_qty ASC;

-- Porositë sipas klientit me agregim
SELECT c.id, c.name, COUNT(o.id) as totalOrders,
       SUM(o.total) as totalSpent, AVG(o.total) as avgOrder
FROM Orders o
INNER JOIN Customers c ON o.customer_id = c.id
WHERE o.status != 'cancelled'
GROUP BY c.id, c.name
ORDER BY totalSpent DESC;

-- Produktet më të shitura (JOIN + agregim)
SELECT p.name, SUM(oi.qty) as totalSold, SUM(oi.total) as revenue
FROM OrderItems oi
INNER JOIN Products p ON oi.product_id = p.id
INNER JOIN Orders o   ON oi.order_id = o.id
WHERE o.status != 'cancelled'
GROUP BY p.id, p.name
ORDER BY totalSold DESC;
```

---

## 📝 Ndryshimet e Mëvonshme të Rekomanduara

- [ ] Paginim për tabelat me shumë të dhëna
- [ ] Ngarkimi i imazheve (Multer + cloud storage)
- [ ] Eksport PDF/Excel për raportet
- [ ] Autentifikim me 2FA
- [ ] WebSocket për njoftime në kohë reale
- [ ] Unit/Integration tests

---

*Ndërtuar me ❤️ duke përdorur NestJS, React, TypeORM, SQL Server*
