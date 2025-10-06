const countryData = {
  "Италия":"Рим","Финляндия":"Хельсинки","Китай":"Пекин","Индия":"Нью-Дели",
  "Мексика":"Мехико","Швеция":"Стокгольм","Новая Зеландия":"Веллингтон",
  "Аргентина":"Буэнос-Айрес","Германия":"Берлин","Пакистан":"Исламабад",
  "Казахстан":"Нур-Султан","Бангладеш":"Дакка","Нигерия":"Абуджа",
  "Монголия":"Улан-Батор","Юж.Корея":"Сеул","Тайланд":"Бангкок",
  "Канада":"Оттава","Перу":"Лима","ЮАР":"Претория","США":"Вашингтон",
  "Ангола":"Луанда","Афганистан":"Кабул","Колумбия":"Богота","Эфиопия":"Аддис-Абеба",
  "ДР Конго":"Киншаса","Великобритания":"Лондон","Япония":"Токио",
  "Индонезия":"Джакарта","Норвегия":"Осло","Испания":"Мадрид",
  "Саудовская Аравия":"Эр-Рияд","Египет":"Каир","Филиппины":"Манила",
  "Турция":"Анкара","Чили":"Сантьяго","Франция":"Париж","Сомали":"Могадишо",
  "Алжир":"Алжир","Исландия":"Рейкьявик","Польша":"Варшава","Иран":"Тегеран",
  "Судан":"Хартум","Ливия":"Триполи","Чад":"Нджамена","Венесуэла":"Каракас",
  "Мадагаскар":"Антананариву","Белорусь":"Минск"
};

const nameMap = {
  "Италия":["Italy"],"Финляндия":["Finland"],"Китай":["China"],"Индия":["India"],
  "Мексика":["Mexico"],"Швеция":["Sweden"],"Новая Зеландия":["New Zealand"],
  "Аргентина":["Argentina"],"Германия":["Germany"],"Пакистан":["Pakistan"],
  "Казахстан":["Kazakhstan","Republic of Kazakhstan"],"Бангладеш":["Bangladesh"],
  "Нигерия":["Nigeria"],"Монголия":["Mongolia"],"Юж.Корея":["South Korea","Republic of Korea","Korea, Republic of"],
  "Тайланд":["Thailand"],"Канада":["Canada"],"Перу":["Peru"],"ЮАР":["South Africa","Republic of South Africa"],
  "США":["United States of America","United States","USA"],"Ангола":["Angola"],
  "Афганистан":["Afghanistan"],"Колумбия":["Colombia"],"Эфиопия":["Ethiopia"],
  "ДР Конго":["Democratic Republic of the Congo","Dem. Rep. Congo","Congo (Kinshasa)"],
  "Великобритания":["United Kingdom","United Kingdom of Great Britain and Northern Ireland"],
  "Япония":["Japan"],"Индонезия":["Indonesia"],"Норвегия":["Norway"],"Испания":["Spain"],
  "Саудовская Аравия":["Saudi Arabia"],"Египет":["Egypt"],"Филиппины":["Philippines"],
  "Турция":["Turkey"],"Чили":["Chile"],"Франция":["France"],"Сомали":["Somalia"],
  "Алжир":["Algeria"],"Исландия":["Iceland"],"Польша":["Poland"],"Иран":["Iran"],
  "Судан":["Sudan"],"Ливия":["Libya"],"Чад":["Chad"],"Венесуэла":["Venezuela"],
  "Мадагаскар":["Madagascar"],"Белорусь":["Belarus"]
};

const select = document.getElementById('countrySelect');
Object.keys(countryData).forEach(name=>{
  const opt = document.createElement('option'); opt.value = name; opt.textContent = name;
  select.appendChild(opt);
});

let countriesGeo = null;
async function loadGeoJSON(){
  const url = 'https://cdn.jsdelivr.net/gh/datasets/geo-countries@master/data/countries.geojson';
  const res = await fetch(url);
  if(!res.ok) throw new Error('Не удалось загрузить GeoJSON: ' + res.status);
  const geo = await res.json();
  countriesGeo = geo.features;
  drawBaseMap();
  console.log('Первые 12 feature из GeoJSON:', countriesGeo.slice(0,12));
}

function project([lon, lat]) {
  const scale = 1.2;
  const x = lon * scale;
  const y = -lat * scale;
  return [x, y];
}

function coordsToPath(coords) {
  if(!coords) return '';
  return coords.map(ring=>{
    return 'M' + ring.map(pt=> {
      const [x,y]=project(pt);
      return x.toFixed(3)+','+y.toFixed(3);
    }).join(' L ') + ' Z';
  }).join(' ');
}

function drawBaseMap() {
  const baseG = document.getElementById('worldBase');
  baseG.innerHTML = '';
  for(const f of countriesGeo){
    const geom = f.geometry;
    if(!geom) continue;
    let pathD = '';
    if(geom.type === 'Polygon') pathD = coordsToPath(geom.coordinates);
    else if(geom.type === 'MultiPolygon') pathD = geom.coordinates.map(poly=>coordsToPath(poly)).join(' ');
    if(!pathD) continue;
    const p = document.createElementNS('http://www.w3.org/2000/svg','path');
    p.setAttribute('d', pathD);
    p.setAttribute('class','base');
    baseG.appendChild(p);
  }
}

function getFeatureNameValues(f) {
  if(!f || !f.properties) return [];
  const p = f.properties;
  const keys = Object.keys(p);
  return keys.map(k => `${k}:${String(p[k])}`).slice(0,5);
}

function findFeatureByRusName(rusName) {
  if(!countriesGeo) return null;
  const candidates = (nameMap[rusName] || [rusName]).map(s=>s.toLowerCase());
  for(const f of countriesGeo){
    const props = f.properties || {};
    for(const key of Object.keys(props)){
      const val = String(props[key]).toLowerCase();
      for(const cand of candidates){
        if(val === cand) return f;
      }
    }
  }
  for(const f of countriesGeo){
    const props = f.properties || {};
    for(const key of Object.keys(props)){
      const val = String(props[key]).toLowerCase();
      for(const cand of candidates){
        if(val.includes(cand)) return f;
      }
    }
  }
  console.warn('Не найдено точного совпадения для', rusName, 'попытки:', candidates);
  console.log('Примеры имён из GeoJSON (первые 12):', countriesGeo.slice(0,12).map(f=>getFeatureNameValues(f)));
  return null;
}

function clearHighlight(){
  document.getElementById('highlight').innerHTML = '';
  document.getElementById('markers').innerHTML = '';
}

function showCountry(rusName) {
  clearHighlight();
  const infoName = document.getElementById('countryName');
  const capitalEl = document.getElementById('capital');
  infoName.textContent = rusName;
  capitalEl.textContent = 'Столица: ' + (countryData[rusName]||'—');

  const feat = findFeatureByRusName(rusName);
  if(!feat){
    alert('Контур страны не найден в GeoJSON для: ' + rusName + '. Откройте консоль (F12) для диагностики.');
    return;
  }
  const geom = feat.geometry;
  let pathD = '';
  if(geom.type === 'Polygon') pathD = coordsToPath(geom.coordinates);
  else if(geom.type === 'MultiPolygon') pathD = geom.coordinates.map(poly=>coordsToPath(poly)).join(' ');
  const g = document.getElementById('highlight');
  const p = document.createElementNS('http://www.w3.org/2000/svg','path');
  p.setAttribute('d', pathD);
  p.setAttribute('class','country');
  g.appendChild(p);

  let pts = [];
  if(geom.type === 'Polygon') pts = geom.coordinates[0];
  else if(geom.type === 'MultiPolygon') pts = geom.coordinates[0][0];
  if(pts && pts.length){
    const avg = pts.reduce((acc,p)=>{ acc[0]+=p[0]; acc[1]+=p[1]; return acc; }, [0,0]);
    avg[0] /= pts.length; avg[1] /= pts.length;
    const [mx,my] = project(avg);
    const markers = document.getElementById('markers');
    const c = document.createElementNS('http://www.w3.org/2000/svg','circle');
    c.setAttribute('cx', mx); c.setAttribute('cy', my); c.setAttribute('r', 1.8); c.setAttribute('class','marker');
    markers.appendChild(c);
  }
}

document.getElementById('showBtn').addEventListener('click', ()=>{
  const name = select.value;
  showCountry(name);
});

loadGeoJSON().catch(e=>{
  alert('Ошибка при загрузке GeoJSON: ' + e.message);
});