CREATE TABLE Customers (
    id          SERIAL PRIMARY KEY,
    first_name  VARCHAR(50)  NOT NULL,
    last_name   VARCHAR(50)  NOT NULL,
    email       VARCHAR(100) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    phone       VARCHAR(20)
);

CREATE TABLE Categories (
    id    SERIAL PRIMARY KEY,
    name  VARCHAR(100) NOT NULL
);

CREATE TABLE Products (
    id              SERIAL PRIMARY KEY,
    category_id     INTEGER        NOT NULL REFERENCES Categories(id),
    name            VARCHAR(150)   NOT NULL,
    brand           VARCHAR(100)   NOT NULL,
    description     TEXT,
    price           NUMERIC(10,2)  NOT NULL,
    stock_quantity  INTEGER        NOT NULL
);

CREATE TABLE Orders (
    id                SERIAL PRIMARY KEY,
    customer_id       INTEGER       NOT NULL REFERENCES Customers(id),
    status            VARCHAR(20)   NOT NULL,
    delivery_address  VARCHAR(255)  NOT NULL,
    created_at        TIMESTAMP     NOT NULL
);

CREATE TABLE OrderItems (
    order_id    INTEGER        NOT NULL REFERENCES Orders(id),
    product_id  INTEGER        NOT NULL REFERENCES Products(id),
    quantity    INTEGER        NOT NULL,
    unit_price  NUMERIC(10,2)  NOT NULL,
    PRIMARY KEY (order_id, product_id)
);
INSERT INTO Categories (name) VALUES
    ('Смартфони'),
    ('Ноутбуки'),
    ('Навушники'),
    ('Смарт-годинники');

INSERT INTO Products (category_id, name, brand, description, price, stock_quantity) VALUES
    (1, 'iPhone 15 128GB', 'Apple', 'Смартфон з OLED-екраном та двома камерами', 35999.00, 15),
    (1, 'Galaxy S24 256GB', 'Samsung', 'Флагманський смартфон з AMOLED-екраном', 32999.00, 10),
    (1, 'Redmi Note 13', 'Xiaomi', 'Недорогий смартфон з великим екраном', 8999.00, 30),
    (2, 'MacBook Air 13 M2', 'Apple', 'Легкий ноутбук для роботи та навчання', 42999.00, 7),
    (2, 'IdeaPad 3 15', 'Lenovo', 'Ноутбук для повсякденних завдань', 21999.00, 12),
    (3, 'WH-1000XM5', 'Sony', 'Бездротові навушники з шумопоглинанням', 12999.00, 9),
    (3, 'AirPods Pro 2', 'Apple', 'Бездротові вкладиші з шумопоглинанням', 10999.00, 20),
    (4, 'Apple Watch SE', 'Apple', 'Смарт-годинник з відстеженням активності', 12999.00, 8),
    (4, 'Smart Band 8', 'Xiaomi', 'Фітнес-браслет з яскравим екраном', 1599.00, 40);