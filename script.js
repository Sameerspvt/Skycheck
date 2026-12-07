// =====================================================
// SKY CHECK : script.js  (used on every page)
// 1. Theme switch (light <-> red/black/gray theme)
// 2. Menu button for small screens
// 3. "Are you ready to go?" checklist on the Home page
// 4. Contact form (demo confirmation)
// 5. Sample data + clock: greeting, date, hourly cards, charts, AQI, sun times, city hit list
// 6. Small accessibility touches
// =====================================================

// ---------- 1. THEME SWITCH ----------
const themeButton = document.getElementById("theme-toggle");
const root = document.documentElement;

function updateThemeButton() {
  if (!themeButton) return;
  const isDark = root.getAttribute("data-theme") === "dark";
  themeButton.textContent = isDark ? "☀ Light" : "◐ Dark";
}

if (themeButton) {
  themeButton.addEventListener("click", function () {
    const isDark = root.getAttribute("data-theme") === "dark";
    if (isDark) {
      root.removeAttribute("data-theme");
    } else {
      root.setAttribute("data-theme", "dark");
    }
    try {
      localStorage.setItem("theme", isDark ? "light" : "dark");
    } catch (error) {
      // saving is optional, the switch still works
    }
    updateThemeButton();
  });
  updateThemeButton();
}

// ---------- 2. MENU BUTTON (phones and tablets) ----------
const menuButton = document.getElementById("menu-toggle");
const navbar = document.getElementById("navbar");

if (menuButton && navbar) {
  menuButton.addEventListener("click", function () {
    const isOpen = navbar.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
  });
}

// ---------- 3. CHECKLIST (Home page only) ----------
const readyForm = document.getElementById("ready-form");
const readyButton = document.getElementById("ready-btn");
const resetButton = document.getElementById("reset-btn");
const readyMessage = document.getElementById("ready-message");

if (readyForm && readyButton && readyMessage) {
  readyButton.addEventListener("click", function () {
    const boxes = readyForm.querySelectorAll('input[type="checkbox"]');
    const allTicked = Array.from(boxes).every(function (box) {
      return box.checked;
    });

    readyMessage.textContent = allTicked
      ? "You're all set! Have a wonderful day."
      : "Almost there! Tick every item on the list before you leave.";
    readyMessage.hidden = false;
  });

  if (resetButton) {
    resetButton.addEventListener("click", function () {
      readyMessage.hidden = true;
    });
  }
}

// ---------- 4. CONTACT FORM (Contact page only, demo) ----------
const messageForm = document.getElementById("message-form");
const formMessage = document.getElementById("form-message");

if (messageForm && formMessage) {
  messageForm.addEventListener("submit", function (event) {
    event.preventDefault(); // the browser has already checked the required fields
    const nameField = document.getElementById("name");
    const who = nameField && nameField.value.trim() ? ", " + nameField.value.trim() : "";
    formMessage.textContent = "Thank you" + who + "! Your message was received. (Demo only: nothing was actually sent.)";
    formMessage.hidden = false;
    messageForm.reset();
  });
}

// ---------- 5. SAMPLE DATA + CLOCK ----------
// Pages mark text that should be filled in with  data-tpl="Feels like {delhi.feels}°C"
// and text that changes between day and night with  data-day="..." data-night="..."
// The text already written in the HTML is the fallback if this script cannot run.

const TIME_ZONE = "Asia/Kolkata"; // the sample city, New Delhi

function getClock() {
  const now = new Date();
  const hour = parseInt(
    new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "numeric", hourCycle: "h23" }).format(now), 10);
  const minute = parseInt(
    new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, minute: "numeric" }).format(now), 10);
  return {
    hour: hour,
    minute: minute,
    dateShort: new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, weekday: "long", month: "long", day: "numeric" })
      .format(now).toUpperCase(),
    dateFull: new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, day: "2-digit", month: "long", year: "numeric" })
      .format(now)
  };
}

function hourLabel(h) {
  const x = h % 24;
  return (x % 12 || 12) + " " + (x < 12 ? "AM" : "PM");
}

function isDaytime(h) {
  return h >= 7 && h < 18; // sunrise about 7:00, sunset about 5:25 PM in early December
}

// India's CPCB air-quality bands (0-500)
const AQI_BANDS = [
  { max: 50, label: "Good",
    short: "Air is clean. Enjoy the outdoors.",
    advice: "Air quality is good and poses little risk to anyone." },
  { max: 100, label: "Satisfactory",
    short: "Fine for most people; very sensitive people may notice mild discomfort.",
    advice: "Air quality is acceptable. Very sensitive people may notice minor breathing discomfort." },
  { max: 200, label: "Moderate",
    short: "Sensitive groups should limit long outdoor activity.",
    advice: "People with asthma or heart conditions, children and older adults may feel discomfort on long outdoor exposure." },
  { max: 300, label: "Poor",
    short: "Limit long outdoor activity, especially if you are sensitive.",
    advice: "Most people may feel breathing discomfort with prolonged exposure. Consider a mask outdoors." },
  { max: 400, label: "Very Poor",
    short: "Avoid long outdoor activity and wear a mask outside.",
    advice: "Prolonged exposure can cause respiratory illness. Keep outdoor time short and wear a good-quality mask." },
  { max: Infinity, label: "Severe",
    short: "Stay indoors where you can.",
    advice: "Healthy people can be affected, and people with existing conditions are at serious risk. Stay indoors where possible." }
];

function aqiBand(value) {
  return AQI_BANDS.find(function (band) { return value <= band.max; });
}

function makeEl(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function lookup(obj, path) {
  return path.split(".").reduce(function (o, key) { return o == null ? undefined : o[key]; }, obj);
}

function buildContext(clock) {
  const ctx = {
    date: { short: clock.dateShort, full: clock.dateFull },
    greeting: clock.hour < 12 ? "Good morning" : clock.hour < 17 ? "Good afternoon" : "Good evening"
  };
  if (typeof SKY_DATA === "undefined") return ctx;

  Object.keys(SKY_DATA.cities).forEach(function (key) {
    ctx[key] = Object.assign({}, SKY_DATA.cities[key]);
  });

  Object.keys(SKY_DATA.cities).forEach(function (key) {
    const c = ctx[key];
    if (c.hourly) {
      c.temp = c.hourly[clock.hour];
      c.high = Math.max.apply(null, c.hourly);
      c.low = Math.min.apply(null, c.hourly);
      const offset = typeof c.feelsOffset === "number" ? c.feelsOffset : (isDaytime(clock.hour) ? 1 : -1);
      c.feels = c.temp + offset;
      c.trendText = c.name + " starts the day near " + c.low + "° around " + hourLabel(c.hourly.indexOf(c.low)) +
        ", warms to a high of " + c.high + "° by " + hourLabel(c.hourly.indexOf(c.high)) +
        ", then eases back to " + c.hourly[21] + "° by 9 PM.";
    }
    if (typeof c.aqi === "number") {
      const band = aqiBand(c.aqi);
      c.aqiLabel = band.label;
      c.aqiShort = band.short;
      c.aqiAdvice = band.advice;
    }
  });
  return ctx;
}

function fillTemplates(ctx) {
  document.querySelectorAll("[data-tpl]").forEach(function (node) {
    let missing = false;
    const text = node.getAttribute("data-tpl").replace(/\{([\w.]+)\}/g, function (match, path) {
      const value = lookup(ctx, path);
      if (value === undefined) { missing = true; return match; }
      return value;
    });
    if (!missing) node.textContent = text;
  });
}

function applyDayNight(hour) {
  const day = isDaytime(hour);
  document.querySelectorAll("[data-day][data-night]").forEach(function (node) {
    node.textContent = day ? node.getAttribute("data-day") : node.getAttribute("data-night");
  });
}

function renderHourly(d, hour) {
  const row = document.getElementById("hourly-cards");
  if (!row || !d || !d.hourly) return;
  row.replaceChildren();
  for (let i = 0; i < 6; i++) {
    const h = (hour + i) % 24;
    const cond = d.conditions[h];
    const icon = cond === "Cloudy" ? "🌥️" : isDaytime(h) ? "☀️" : "🌙";
    const card = makeEl("article", "card hour");
    card.append(
      makeEl("p", "", i === 0 ? "Now" : hourLabel(h)),
      makeEl("span", "card-icon", icon),
      makeEl("h3", "", d.hourly[h] + "°"),
      makeEl("p", "", cond),
      makeEl("small", "", (cond === "Cloudy" ? 10 : 0) + "% precipitation")
    );
    row.appendChild(card);
  }
}

function renderChart(ctx) {
  const chart = document.getElementById("chart");
  const holder = document.getElementById("chart-bars");
  if (!chart || !holder) return;
  const d = ctx[chart.getAttribute("data-city") || "delhi"]; // city pages name their city
  if (!d || !d.hourly) return;
  holder.replaceChildren();
  const spoken = [];
  [6, 9, 12, 15, 18, 21].forEach(function (h) {
    const temp = d.hourly[h];
    const item = makeEl("div", "bar-item");
    const bar = makeEl("span", "bar");
    bar.style.height = (temp / 35 * 100) + "%"; // the axis runs from 0° to 35°
    item.append(bar, makeEl("small", "", temp + "°"), makeEl("small", "", hourLabel(h)));
    holder.appendChild(item);
    spoken.push(hourLabel(h) + " " + temp + " degrees");
  });
  chart.setAttribute("role", "img");
  chart.setAttribute("aria-label", "Temperature through the day: " + spoken.join(", "));
}

function placeAqiMarker(ctx) {
  const marker = document.querySelector("[data-aqi-marker]");
  if (!marker) return;
  const d = ctx[marker.getAttribute("data-aqi-marker") || "delhi"]; // city pages name their city
  if (!d || typeof d.aqi !== "number") return;
  marker.textContent = d.aqi;
  marker.style.left = Math.min(97, Math.max(3, d.aqi / 500 * 100)) + "%"; // scale is 0 to 500
}

// City pages: sunrise / sunset card with a sun that moves along its path
function toMinutes(time) {
  const parts = time.split(":");
  return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
}

function clockLabel(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return String(h % 12 || 12).padStart(2, "0") + ":" + String(m).padStart(2, "0") + " " + (h < 12 ? "AM" : "PM");
}

function durationLabel(totalMinutes) {
  return Math.floor(totalMinutes / 60) + " h " + String(totalMinutes % 60).padStart(2, "0") + " min";
}

function renderSun(ctx, clock) {
  const card = document.getElementById("sun-card");
  if (!card) return;
  const c = ctx[card.getAttribute("data-city") || "delhi"];
  if (!c || !c.sunrise || !c.sunset) return;

  const rise = toMinutes(c.sunrise);
  const set = toMinutes(c.sunset);
  const now = clock.hour * 60 + clock.minute;
  const sunIsUp = now >= rise && now <= set;
  const progress = sunIsUp ? (now - rise) / (set - rise) : 0;

  document.getElementById("sun-rise").textContent = clockLabel(rise);
  document.getElementById("sun-set").textContent = clockLabel(set);
  document.getElementById("sun-length").textContent = durationLabel(set - rise);

  // position on the arc (an ellipse centred at 200,140 with radii 170 and 110)
  const angle = Math.PI * (1 - progress);
  const marker = document.getElementById("sun-marker");
  const moon = document.getElementById("moon-marker");
  const done = document.getElementById("sun-arc-done");
  marker.setAttribute("transform", "translate(" + (200 + 170 * Math.cos(angle)).toFixed(1) + " " + (140 - 110 * Math.sin(angle)).toFixed(1) + ")");
  marker.style.display = sunIsUp ? "" : "none";
  moon.style.display = sunIsUp ? "none" : "";
  done.setAttribute("stroke-dasharray", (progress * 100).toFixed(1) + " 100");

  const status = document.getElementById("sun-status");
  if (sunIsUp) {
    status.textContent = "The sun is up. Sunset in " + durationLabel(set - now) + ".";
  } else {
    const untilRise = now < rise ? rise - now : 24 * 60 - now + rise;
    status.textContent = "The sun is down. Sunrise in " + durationLabel(untilRise) + ".";
  }
}

// Cities page: ranked list of every city, warmest first
function renderHitList(ctx) {
  const list = document.getElementById("hit-list-items");
  if (!list || typeof SKY_DATA === "undefined") return;
  const rows = Object.keys(SKY_DATA.cities)
    .map(function (key) { return ctx[key]; })
    .filter(function (c) { return c && c.name && typeof c.temp === "number"; })
    .sort(function (a, b) { return (b.temp - a.temp) || a.name.localeCompare(b.name); });
  list.replaceChildren();
  rows.forEach(function (c, i) {
    const link = makeEl("a");
    link.href = c.page;
    link.append(makeEl("span", "rank", String(i + 1)), makeEl("span", "name", c.name), makeEl("span", "deg", c.temp + "°C"));
    const item = makeEl("li");
    item.appendChild(link);
    list.appendChild(item);
  });
}

// 7-day list: "Today", then the real weekday names for the days after it
// (the names used to be typed by hand, so they were wrong on most days)
function renderWeek() {
  const rows = document.querySelectorAll(".day-list li");
  if (!rows.length) return;
  const now = Date.now();
  rows.forEach(function (row, i) {
    if (i === 0) return; // the first row stays "Today"
    const name = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, weekday: "long" })
      .format(new Date(now + i * 24 * 60 * 60 * 1000));
    const label = row.querySelector("strong");
    if (label) label.textContent = name;
  });
}

const clock = getClock();
const ctx = buildContext(clock);
fillTemplates(ctx);
applyDayNight(clock.hour);
renderHourly(ctx.delhi, clock.hour);
renderChart(ctx);
placeAqiMarker(ctx);
renderHitList(ctx);
renderSun(ctx, clock);
renderWeek();

// ---------- 6. ACCESSIBILITY TOUCHES ----------
// Emoji are decoration; the text beside them says the same thing.
document.querySelectorAll(".card-icon, .temp-box .icon").forEach(function (node) {
  node.setAttribute("aria-hidden", "true");
});
