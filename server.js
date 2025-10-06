// server.js
const express = require('express');
const path = require('path');
const fetch = require('node-fetch');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 6069;

// URL с TopoJSON (countries-50m)
const TOPO_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// В память загрузим TopoJSON при старте
let topoCache = null;
let topoLoadedAt = null;
const TOPO_TTL_MS = 1000 * 60 * 60 * 6; // 6 часов — при желании изменить

async function loadTopo() {
  try {
    const now = Date.now();
    if (topoCache && (now - topoLoadedAt) < TOPO_TTL_MS) return topoCache;
    console.log('Загружаю TopoJSON из:', TOPO_URL);
    const res = await fetch(TOPO_URL, { timeout: 15000 });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const topo = await res.json();
    topoCache = topo;
    topoLoadedAt = Date.now();
    console.log('TopoJSON загружен, объём объектов:', Object.keys(topo.objects || {}).length);
    return topoCache;
  } catch (err) {
    console.error('Ошибка загрузки TopoJSON:', err);
    throw err;
  }
}

// Маршрут отдаёт TopoJSON из памяти (загружает при необходимости)
app.get('/data/topojson', async (req, res) => {
  try {
    const topo = await loadTopo();
    res.json(topo);
  } catch (err) {
    res.status(502).json({ error: 'Не удалось загрузить TopoJSON из внешнего источника.' });
  }
});

// API: список стран (iso3, русское имя, столица)
app.get('/api/countries', (req, res) => {
  const countries = [
    {name: "Italy", ru: "Италия", iso3: "ITA", capital: "Рим"},
    {name: "Finland", ru: "Финляндия", iso3: "FIN", capital: "Хельсинки"},
    {name: "China", ru: "Китай", iso3: "CHN", capital: "Пекин"},
    {name: "India", ru: "Индия", iso3: "IND", capital: "Нью-Дели"},
    {name: "Mexico", ru: "Мексика", iso3: "MEX", capital: "Мехико"},
    {name: "Sweden", ru: "Швеция", iso3: "SWE", capital: "Стокгольм"},
    {name: "New Zealand", ru: "Новая Зеландия", iso3: "NZL", capital: "Уэллингтон"},
    {name: "Argentina", ru: "Аргентина", iso3: "ARG", capital: "Буэнос-Айрес"},
    {name: "Germany", ru: "Германия", iso3: "DEU", capital: "Берлин"},
    {name: "Pakistan", ru: "Пакистан", iso3: "PAK", capital: "Исламабад"},
    {name: "Kazakhstan", ru: "Казахстан", iso3: "KAZ", capital: "Нур‑Султан"},
    {name: "Bangladesh", ru: "Бангладеш", iso3: "BGD", capital: "Дакка"},
    {name: "Nigeria", ru: "Нигерия", iso3: "NGA", capital: "Абуджа"},
    {name: "Mongolia", ru: "Монголия", iso3: "MNG", capital: "Улан‑Батор"},
    {name: "South Korea", ru: "Южная Корея", iso3: "KOR", capital: "Сеул"},
    {name: "Thailand", ru: "Тайланд", iso3: "THA", capital: "Бангкок"},
    {name: "Canada", ru: "Канада", iso3: "CAN", capital: "Оттава"},
    {name: "Peru", ru: "Перу", iso3: "PER", capital: "Лима"},
    {name: "South Africa", ru: "ЮАР", iso3: "ZAF", capital: "Претория"},
    {name: "United States", ru: "США", iso3: "USA", capital: "Вашингтон"},
    {name: "Angola", ru: "Ангола", iso3: "AGO", capital: "Луанда"},
    {name: "Afghanistan", ru: "Афганистан", iso3: "AFG", capital: "Кабул"},
    {name: "Colombia", ru: "Колумбия", iso3: "COL", capital: "Богота"},
    {name: "Ethiopia", ru: "Эфиопия", iso3: "ETH", capital: "Аддис‑Абеба"},
    {name: "Democratic Republic of the Congo", ru: "ДР Конго", iso3: "COD", capital: "Киншаса"},
    {name: "United Kingdom", ru: "Великобритания", iso3: "GBR", capital: "Лондон"},
    {name: "Japan", ru: "Япония", iso3: "JPN", capital: "Токио"},
    {name: "Indonesia", ru: "Индонезия", iso3: "IDN", capital: "Джакарта"},
    {name: "Norway", ru: "Норвегия", iso3: "NOR", capital: "Осло"},
    {name: "Spain", ru: "Испания", iso3: "ESP", capital: "Мадрид"},
    {name: "Saudi Arabia", ru: "Саудовская Аравия", iso3: "SAU", capital: "Эр‑Рияд"},
    {name: "Egypt", ru: "Египет", iso3: "EGY", capital: "Каир"},
    {name: "Philippines", ru: "Филиппины", iso3: "PHL", capital: "Манила"},
    {name: "Turkey", ru: "Турция", iso3: "TUR", capital: "Анкара"},
    {name: "Chile", ru: "Чили", iso3: "CHL", capital: "Сантьяго"},
    {name: "France", ru: "Франция", iso3: "FRA", capital: "Париж"},
    {name: "Somalia", ru: "Сомали", iso3: "SOM", capital: "Могадишо"},
    {name: "Algeria", ru: "Алжир", iso3: "DZA", capital: "Алжир"},
    {name: "Iceland", ru: "Исландия", iso3: "ISL", capital: "Рейкьявик"},
    {name: "Poland", ru: "Польша", iso3: "POL", capital: "Варшава"},
    {name: "Iran", ru: "Иран", iso3: "IRN", capital: "Тегеран"},
    {name: "Sudan", ru: "Судан", iso3: "SDN", capital: "Хартум"},
    {name: "Libya", ru: "Ливия", iso3: "LBY", capital: "Триполи"},
    {name: "Chad", ru: "Чад", iso3: "TCD", capital: "Нджамена"},
    {name: "Venezuela", ru: "Венесуэла", iso3: "VEN", capital: "Каракас"},
    {name: "Madagascar", ru: "Мадагаскар", iso3: "MDG", capital: "Антананариву"},
    {name: "Belarus", ru: "Белорусь", iso3: "BLR", capital: "Минск"}
  ];
  res.json(countries);
});

// Простой health
app.get('/health', (req, res) => res.json({ok: true}));

// Роут для предзагрузки/обновления TopoJSON вручную
app.post('/admin/refresh-topo', async (req, res) => {
  try {
    await loadTopo();
    res.json({ok:true, loadedAt: topoLoadedAt});
  } catch (err) {
    res.status(500).json({ok:false, error: String(err)});
  }
});

// Запуск сервера
app.listen(PORT, () => {
  console.log(`Server started at http://localhost:${PORT}`);
});
