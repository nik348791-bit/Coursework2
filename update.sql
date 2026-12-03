SET client_encoding = 'UTF8';
BEGIN;

ALTER TABLE Products ADD COLUMN IF NOT EXISTS specs JSON;

CREATE TABLE IF NOT EXISTS Reviews (
    id           SERIAL PRIMARY KEY,
    product_id   INTEGER    NOT NULL REFERENCES Products(id),
    customer_id  INTEGER    NOT NULL REFERENCES Customers(id),
    rating       INTEGER    NOT NULL,
    comment      TEXT       NOT NULL,
    created_at   TIMESTAMP  NOT NULL,
    UNIQUE (product_id, customer_id)
);

UPDATE Products SET specs = '{
  "Екран": "6,1″ OLED, 2556×1179",
  "Процесор": "Apple A16 Bionic",
  "Вбудована пам’ять": "128 ГБ",
  "Основна камера": "48 Мп + 12 Мп (ультраширока)",
  "Фронтальна камера": "12 Мп",
  "Роз’єм": "USB-C",
  "Захист": "IP68",
  "Вага": "171 г"
}' WHERE name = 'iPhone 15 128GB' AND specs IS NULL;

UPDATE Products SET specs = '{
  "Екран": "6,2″ AMOLED, 2340×1080, 120 Гц",
  "Процесор": "Exynos 2400",
  "Оперативна пам’ять": "8 ГБ",
  "Вбудована пам’ять": "256 ГБ",
  "Основна камера": "50 Мп + 10 Мп (телефото 3x) + 12 Мп (ультраширока)",
  "Фронтальна камера": "12 Мп",
  "Акумулятор": "4000 мА·год, 25 Вт",
  "Захист": "IP68",
  "Вага": "167 г"
}' WHERE name = 'Galaxy S24 256GB' AND specs IS NULL;

UPDATE Products SET specs = '{
  "Екран": "6,67″ AMOLED, 2400×1080, до 120 Гц",
  "Процесор": "Snapdragon 685",
  "Пам’ять": "6/128, 8/128 або 8/256 ГБ (залежно від версії)",
  "Основна камера": "108 Мп + 8 Мп + 2 Мп",
  "Фронтальна камера": "16 Мп",
  "Акумулятор": "5000 мА·год, 33 Вт",
  "Захист": "IP54",
  "Вага": "188,5 г"
}' WHERE name = 'Redmi Note 13' AND specs IS NULL;

UPDATE Products SET specs = '{
  "Екран": "13,6″ IPS, 2560×1664, 500 ніт",
  "Процесор": "Apple M2, 8 ядер",
  "Оперативна пам’ять": "8 ГБ",
  "Накопичувач": "SSD 256 ГБ",
  "Камера": "1080p",
  "Порти": "2 × Thunderbolt / USB 4, MagSafe 3, 3,5 мм",
  "Автономність": "До 18 годин відео",
  "Вага": "1,24 кг"
}' WHERE name = 'MacBook Air 13 M2' AND specs IS NULL;

UPDATE Products SET specs = '{
  "Екран": "15,6″ IPS, 1920×1080, антиблікове покриття",
  "Процесор": "Intel Core i3-1215U",
  "Оперативна пам’ять": "8 ГБ DDR4",
  "Накопичувач": "SSD 512 ГБ",
  "Відеокарта": "Intel UHD Graphics",
  "Порти": "USB-C, 2 × USB-A, HDMI, SD, 3,5 мм",
  "Вага": "Від 1,63 кг"
}' WHERE name = 'IdeaPad 3 15' AND specs IS NULL;

UPDATE Products SET specs = '{
  "Тип": "Повнорозмірні закриті",
  "Динаміки": "30 мм",
  "Шумопоглинання": "Активне",
  "Bluetooth": "5.2",
  "Кодеки": "SBC, AAC, LDAC",
  "Час роботи": "До 30 годин із шумопоглинанням, до 40 без нього",
  "Вага": "Близько 250 г"
}' WHERE name = 'WH-1000XM5' AND specs IS NULL;

UPDATE Products SET specs = '{
  "Тип": "Бездротові вкладиші",
  "Чип": "Apple H2",
  "Шумопоглинання": "Активне",
  "Bluetooth": "5.3",
  "Час роботи": "До 6 годин, до 30 годин із кейсом",
  "Заряджання кейса": "USB-C, бездротове",
  "Захист": "IP54",
  "Вага навушника": "5,3 г"
}' WHERE name = 'AirPods Pro 2' AND specs IS NULL;

UPDATE Products SET specs = '{
  "Покоління": "2-ге",
  "Корпус": "40 або 44 мм",
  "Екран": "Retina OLED, до 1000 ніт",
  "Процесор": "Apple S8",
  "Пам’ять": "32 ГБ",
  "Датчики": "Пульс, компас, висотомір, акселерометр, гіроскоп",
  "Водозахист": "До 50 метрів",
  "Час роботи": "До 18 годин"
}' WHERE name = 'Apple Watch SE' AND specs IS NULL;

UPDATE Products SET specs = '{
  "Екран": "1,62″ AMOLED, 490×192",
  "Яскравість": "До 600 ніт",
  "Акумулятор": "190 мА·год",
  "Час роботи": "16 днів і більше за типового використання",
  "Датчики": "Пульс, 6-осьовий датчик руху, освітленості",
  "Водозахист": "5 ATM",
  "Bluetooth": "5.1",
  "Вага": "27 г із ремінцем"
}' WHERE name = 'Smart Band 8' AND specs IS NULL;

COMMIT;