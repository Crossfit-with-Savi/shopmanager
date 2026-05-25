-- =============================================================
-- SHOP MANAGEMENT SYSTEM - SQL Server Database Script
-- Normalizuar deri ne 3NF me Primary/Foreign Keys
-- =============================================================

USE master;
GO

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'ShopDB')
  CREATE DATABASE ShopDB;
GO

USE ShopDB;
GO

-- ===================== USERS =====================
CREATE TABLE Users (
  id          INT IDENTITY(1,1) PRIMARY KEY,
  name        NVARCHAR(100)  NOT NULL,
  email       NVARCHAR(150)  NOT NULL UNIQUE,
  password    NVARCHAR(255)  NOT NULL,
  role        NVARCHAR(20)   NOT NULL DEFAULT 'staff' CHECK (role IN ('admin','staff')),
  is_active   BIT            NOT NULL DEFAULT 1,
  created_at  DATETIME2      NOT NULL DEFAULT GETDATE(),
  updated_at  DATETIME2      NOT NULL DEFAULT GETDATE()
);
GO

-- ===================== CATEGORIES =====================
CREATE TABLE Categories (
  id          INT IDENTITY(1,1) PRIMARY KEY,
  name        NVARCHAR(100)  NOT NULL UNIQUE,
  description NVARCHAR(500),
  is_active   BIT            NOT NULL DEFAULT 1,
  created_at  DATETIME2      NOT NULL DEFAULT GETDATE(),
  updated_at  DATETIME2      NOT NULL DEFAULT GETDATE()
);
GO

-- ===================== SUPPLIERS =====================
CREATE TABLE Suppliers (
  id           INT IDENTITY(1,1) PRIMARY KEY,
  name         NVARCHAR(150)  NOT NULL,
  contact_name NVARCHAR(100),
  email        NVARCHAR(150),
  phone        NVARCHAR(30),
  address      NVARCHAR(300),
  city         NVARCHAR(100),
  country      NVARCHAR(100)  DEFAULT 'Albania',
  is_active    BIT            NOT NULL DEFAULT 1,
  created_at   DATETIME2      NOT NULL DEFAULT GETDATE(),
  updated_at   DATETIME2      NOT NULL DEFAULT GETDATE()
);
GO

-- ===================== PRODUCTS =====================
CREATE TABLE Products (
  id           INT IDENTITY(1,1) PRIMARY KEY,
  sku          NVARCHAR(50)   NOT NULL UNIQUE,
  name         NVARCHAR(200)  NOT NULL,
  description  NVARCHAR(1000),
  price        DECIMAL(12,2)  NOT NULL CHECK (price >= 0),
  cost_price   DECIMAL(12,2)  NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
  stock_qty    INT            NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  min_stock    INT            NOT NULL DEFAULT 5,
  unit         NVARCHAR(30)   NOT NULL DEFAULT 'cope',
  image_url    NVARCHAR(500),
  is_active    BIT            NOT NULL DEFAULT 1,
  category_id  INT            NOT NULL,
  supplier_id  INT,
  parent_id    INT,
  created_at   DATETIME2      NOT NULL DEFAULT GETDATE(),
  updated_at   DATETIME2      NOT NULL DEFAULT GETDATE(),
  CONSTRAINT FK_Product_Category FOREIGN KEY (category_id) REFERENCES Categories(id),
  CONSTRAINT FK_Product_Supplier FOREIGN KEY (supplier_id) REFERENCES Suppliers(id),
  CONSTRAINT FK_Product_Parent   FOREIGN KEY (parent_id)   REFERENCES Products(id)
);
GO

-- ===================== CUSTOMERS =====================
CREATE TABLE Customers (
  id           INT IDENTITY(1,1) PRIMARY KEY,
  name         NVARCHAR(150)  NOT NULL,
  email        NVARCHAR(150)  UNIQUE,
  phone        NVARCHAR(30),
  address      NVARCHAR(300),
  city         NVARCHAR(100),
  country      NVARCHAR(100)  DEFAULT 'Albania',
  tax_number   NVARCHAR(50),
  is_active    BIT            NOT NULL DEFAULT 1,
  created_at   DATETIME2      NOT NULL DEFAULT GETDATE(),
  updated_at   DATETIME2      NOT NULL DEFAULT GETDATE()
);
GO

-- ===================== ORDERS =====================
CREATE TABLE Orders (
  id             INT IDENTITY(1,1) PRIMARY KEY,
  order_number   NVARCHAR(30)   NOT NULL UNIQUE,
  customer_id    INT            NOT NULL,
  status         NVARCHAR(20)   NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','confirmed','processing','shipped','delivered','cancelled')),
  subtotal       DECIMAL(12,2)  NOT NULL DEFAULT 0,
  discount       DECIMAL(12,2)  NOT NULL DEFAULT 0,
  tax            DECIMAL(12,2)  NOT NULL DEFAULT 0,
  total          DECIMAL(12,2)  NOT NULL DEFAULT 0,
  notes          NVARCHAR(1000),
  currency       NVARCHAR(10)   NOT NULL DEFAULT 'ALL',
  exchange_rate  DECIMAL(10,4)  NOT NULL DEFAULT 1,
  created_by     INT,
  created_at     DATETIME2      NOT NULL DEFAULT GETDATE(),
  updated_at     DATETIME2      NOT NULL DEFAULT GETDATE(),
  CONSTRAINT FK_Order_Customer FOREIGN KEY (customer_id) REFERENCES Customers(id),
  CONSTRAINT FK_Order_User     FOREIGN KEY (created_by)  REFERENCES Users(id)
);
GO

-- ===================== ORDER ITEMS =====================
CREATE TABLE OrderItems (
  id           INT IDENTITY(1,1) PRIMARY KEY,
  order_id     INT            NOT NULL,
  product_id   INT            NOT NULL,
  qty          INT            NOT NULL CHECK (qty > 0),
  unit_price   DECIMAL(12,2)  NOT NULL,
  discount     DECIMAL(12,2)  NOT NULL DEFAULT 0,
  total        DECIMAL(12,2)  NOT NULL,
  CONSTRAINT FK_OrderItem_Order   FOREIGN KEY (order_id)   REFERENCES Orders(id) ON DELETE CASCADE,
  CONSTRAINT FK_OrderItem_Product FOREIGN KEY (product_id) REFERENCES Products(id)
);
GO

-- ===================== ACTIVITY LOGS =====================
CREATE TABLE ActivityLogs (
  id          INT IDENTITY(1,1) PRIMARY KEY,
  user_id     INT,
  action      NVARCHAR(50)   NOT NULL,
  entity      NVARCHAR(50)   NOT NULL,
  entity_id   INT,
  description NVARCHAR(500),
  ip_address  NVARCHAR(50),
  created_at  DATETIME2      NOT NULL DEFAULT GETDATE(),
  CONSTRAINT FK_Log_User FOREIGN KEY (user_id) REFERENCES Users(id)
);
GO

-- ===================== INDEXES =====================
CREATE INDEX IX_Products_CategoryId  ON Products(category_id);
CREATE INDEX IX_Products_SupplierId  ON Products(supplier_id);
CREATE INDEX IX_Products_StockQty    ON Products(stock_qty);
CREATE INDEX IX_Orders_CustomerId    ON Orders(customer_id);
CREATE INDEX IX_Orders_Status        ON Orders(status);
CREATE INDEX IX_Orders_CreatedAt     ON Orders(created_at);
CREATE INDEX IX_OrderItems_OrderId   ON OrderItems(order_id);
CREATE INDEX IX_Logs_CreatedAt       ON ActivityLogs(created_at);
GO

-- ===================== SEED DATA =====================
-- Admin user (password: Admin@123)
INSERT INTO Users (name, email, password, role) VALUES
  ('Administrator', 'admin@shop.com', '$2b$10$rQmF8bJ7kL9nP2xY4wZ6uOqV1sT3mN5hG8cE0iA7dF9jK2lM4nP6q', 'admin'),
  ('Stafi 1', 'staff@shop.com', '$2b$10$rQmF8bJ7kL9nP2xY4wZ6uOqV1sT3mN5hG8cE0iA7dF9jK2lM4nP6q', 'staff');
GO

INSERT INTO Categories (name, description) VALUES
  ('Elektronike',     'Pajisje elektronike dhe aksesorë'),
  ('Veshje',          'Veshje për meshkuj dhe femra'),
  ('Ushqim',          'Produkte ushqimore'),
  ('Sporte',          'Pajisje sportive'),
  ('Shtëpi & Kopsht', 'Produkte për shtëpi dhe kopsht');
GO

INSERT INTO Suppliers (name, contact_name, email, phone, address, city) VALUES
  ('TechImport Sh.p.k',  'Arben Gashi',   'arben@techimport.al',  '+355 69 111 2233', 'Rruga e Kavajës 10',  'Tiranë'),
  ('FashionAL Sh.p.k',   'Elona Hoxha',   'elona@fashional.al',   '+355 68 222 3344', 'Bulevardi Bajram Curri', 'Tiranë'),
  ('FoodDist Albania',   'Petrit Leka',   'petrit@fooddist.al',   '+355 67 333 4455', 'Rruga Durrësit 45',   'Durrës'),
  ('SportMax Albania',   'Mirela Dashi',  'mirela@sportmax.al',   '+355 66 444 5566', 'Rruga 4 Shkurti',     'Shkodër');
GO

INSERT INTO Products (sku, name, description, price, cost_price, stock_qty, min_stock, category_id, supplier_id) VALUES
  ('EL-001', 'Laptop Dell Inspiron 15',   'Laptop 15 inch, i7, 16GB RAM, 512GB SSD', 89900, 75000, 10, 3, 1, 1),
  ('EL-002', 'iPhone 15 Pro',             'Apple iPhone 15 Pro 256GB',               159900, 130000, 5, 2, 1, 1),
  ('EL-003', 'Samsung Galaxy S24',        'Samsung Galaxy S24 128GB',                 99900, 80000, 8, 2, 1, 1),
  ('EL-004', 'Headphones Sony WH-1000',   'Sony Wireless Noise Cancelling',           12900,  9000, 20, 5, 1, 1),
  ('VS-001', 'T-Shirt Pambuk Bardhë',     'T-Shirt 100% pambuk, i bardhë',             1500,   800, 50, 10, 2, 2),
  ('VS-002', 'Pantallona Jeans Blu',      'Pantallona jeans klasike',                  3500,  2000, 30, 10, 2, 2),
  ('US-001', 'Kafe Turke 500g',           'Kafe turke e bluar, 500 gram',               900,   500, 100, 20, 3, 3),
  ('SP-001', 'Tenis Reebok Running',      'Këpucë tenis për vrapim',                   5500,  3500, 25, 5, 4, 4);
GO

INSERT INTO Customers (name, email, phone, address, city) VALUES
  ('Blerësi Test',    'bleresi@test.al',   '+355 69 555 6677', 'Rruga Myslym Shyri 20', 'Tiranë'),
  ('Firma ABC Sh.p.k','firma@abc.al',      '+355 68 666 7788', 'Rruga Dritan Hoxha 5',  'Tiranë'),
  ('Maria Kola',       'maria@email.com',   '+355 67 777 8899', 'Rruga Skënderbej 10',   'Durrës');
GO

-- Porosia e parë
DECLARE @orderId INT;
INSERT INTO Orders (order_number, customer_id, status, subtotal, total, created_by)
  VALUES ('ORD-2024-0001', 1, 'delivered', 91400, 91400, 1);
SET @orderId = SCOPE_IDENTITY();
INSERT INTO OrderItems (order_id, product_id, qty, unit_price, total)
  VALUES (@orderId, 1, 1, 89900, 89900),
         (@orderId, 7, 1, 900,    900),
         (@orderId, 5, 1, 600,    600);
UPDATE Orders SET subtotal=91400, total=91400 WHERE id=@orderId;
GO

PRINT 'ShopDB database created and seeded successfully!';
GO
