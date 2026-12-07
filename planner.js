// =====================================================
// SKY CHECK : planner.js
// Reads the Trip Planner form, asks Wikipedia about the
// place, and builds a simple day-by-day plan.
// Needs an internet connection (it calls the Wikipedia API).
// Your "dream trip" notes are scanned for themes (history, cafes, quiet...).
// =====================================================

const form = document.getElementById("planner-form");
const results = document.getElementById("planner-results");
const planBtn = document.getElementById("plan-btn");

// Cities that have their own page on this website
const cityPages = {
  delhi: "delhi.html",
  mumbai: "mumbai.html",
  hyderabad: "hyderabad.html",
  lucknow: "lucknow.html",
  ahmedabad: "ahmedabad.html",
  bengaluru: "bengaluru.html",
  kolkata: "kolkata.html",
  indore: "indore.html",
  chandigarh: "chandigarh.html",
  chennai: "chennai.html",
  pune: "pune.html",
  jaipur: "jaipur.html"
};

// Short advice for each choice in the form
const styleTips = {
  relaxed: "Keep your afternoons free to rest and wander without a plan.",
  adventure: "Start early so you have time for outdoor activities.",
  cultural: "Look for museums, heritage sites and local events.",
  food: "Plan at least one meal at a well-reviewed local place or street-food area.",
  nature: "Spend time in parks, gardens, lakes or viewpoints.",
  family: "Keep a flexible pace with regular breaks for children."
};

const budgetTips = {
  budget: "Use public transport, eat where locals eat and book stays early for better prices.",
  mid: "Mix a few paid experiences with free sights, and book popular tickets in advance.",
  luxury: "Consider a guided tour or private driver and a well-reviewed premium stay."
};

const companyTips = {
  solo: "Share your plan with someone you trust and keep copies of your documents.",
  couple: "Leave one evening free for a special dinner or a sunset spot.",
  family: "Choose a stay close to the main sights to save travel time.",
  friends: "Agree on one must-do per person so everyone enjoys the trip."
};

// Themes picked out of the "dream trip" notes
const noteTopics = [
  { words: ["fort", "palace", "history", "heritage", "temple", "museum", "monument", "ruin", "old city"],
    tip: "You like history: put forts, palaces and museums first, and arrive when they open." },
  { words: ["cafe", "coffee", "bakery"],
    tip: "You like cafes: leave a slow mid-morning or late afternoon slot for a good local cafe." },
  { words: ["sunset", "sunrise", "golden hour", "viewpoint"],
    tip: "You like sunsets: check the sunset time and be at your viewpoint 30 minutes early." },
  { words: ["crowd", "quiet", "peaceful", "offbeat", "calm", "silence"],
    tip: "You prefer quiet: visit popular places right at opening time or on weekdays, and keep one slow day free." },
  { words: ["beach", "sea", "coast", "island"],
    tip: "You like the sea: plan beach time for early morning or late afternoon, away from the harsh midday sun." },
  { words: ["mountain", "trek", "trekking", "hike", "hiking", "hill", "snow"],
    tip: "You like the outdoors: check trail and road conditions locally, and carry water and a warm layer." },
  { words: ["food", "street food", "biryani", "restaurant", "eat", "eating"],
    tip: "You love food: ask locals where they eat and try one famous local dish each day." },
  { words: ["shop", "shopping", "market", "bazaar", "souvenir", "handicraft"],
    tip: "You like markets: go in the evening when they are liveliest, and bargain politely where it is the custom." },
  { words: ["photo", "photography", "camera"],
    tip: "You like photography: the hour after sunrise and the hour before sunset give the softest light." },
  { words: ["kid", "child", "children", "baby", "toddler"],
    tip: "You are travelling with little ones: pick shorter days, shaded stops and places with easy food nearby." }
];

function matchNotes(notes) {
  // lower-case and remove accents so "café" matches "cafe"
  const text = notes.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return noteTopics
    .filter(topic => topic.words.some(word => new RegExp("\\b" + word + "(s|es)?\\b").test(text)))
    .map(topic => topic.tip);
}

const labels = {
  style: { relaxed: "Relaxed", adventure: "Adventure", cultural: "Culture and history", food: "Food lover", nature: "Nature", family: "Family fun" },
  budget: { budget: "Budget friendly", mid: "Mid-range", luxury: "Luxury" },
  company: { solo: "Just me", couple: "Couple", family: "Family", friends: "Friends" }
};

// ---------- small helpers to build page elements safely ----------
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function wikiLink(title, text) {
  const a = el("a", "", text || title);
  a.href = "https://en.wikipedia.org/wiki/" + encodeURIComponent(title.replace(/ /g, "_"));
  a.target = "_blank";
  a.rel = "noopener";
  return a;
}

// ---------- Wikipedia calls ----------
// One helper: gives up after 10 seconds and treats a bad reply as an error.
async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error("Request failed: " + response.status);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function findPlace(query) {
  const url = "https://en.wikipedia.org/w/api.php?action=opensearch&limit=1&format=json&origin=*&search=" + encodeURIComponent(query);
  const data = await fetchJson(url);
  return data[1] && data[1][0] ? data[1][0] : null;
}

async function getSummary(title) {
  return fetchJson("https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(title.replace(/ /g, "_")));
}

// Wikipedia articles near a point include schools, roads and offices.
// We drop those by their short description, then put the most-read pages first,
// because popular pages are usually the sights people actually visit.
const skipDescription = /\b(school|college|university|institute|hospital|clinic|road|highway|expressway|railway|station|junction|airport|bank|company|corporation|embassy|police|court|constituency|census|village|suburb|apartment|campus)\b/i;
const skipTitle = /\b(school|college|university|hospital|station|airport|road|highway|institute)\b/i;

async function getNearby(lat, lon, ownTitle) {
  const url = "https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=geosearch" +
    "&ggsradius=10000&ggslimit=50&prop=description%7Cpageviews&pvipdays=30&ggscoord=" + lat + "%7C" + lon;
  const data = await fetchJson(url);
  const pages = Object.values((data.query && data.query.pages) || {});

  const places = pages.map(page => ({
    title: page.title,
    description: page.description || "",
    index: page.index || 0,
    views: Object.values(page.pageviews || {}).reduce((sum, n) => sum + (n || 0), 0)
  }));

  const good = places.filter(p => p.title !== ownTitle && !skipDescription.test(p.description) && !skipTitle.test(p.title));
  const pool = good.length > 0 ? good : places.filter(p => p.title !== ownTitle);
  pool.sort((a, b) => (b.views - a.views) || (a.index - b.index));
  return pool.slice(0, 20).map(p => p.title);
}

// ---------- building the answer ----------
function buildOverview(summary) {
  const card = el("article", "card place-card");

  if (summary.thumbnail && summary.thumbnail.source) {
    const img = el("img", "place-photo");
    img.src = summary.thumbnail.source;
    img.alt = summary.title;
    img.loading = "lazy";
    card.appendChild(img);
  }

  const body = el("div", "place-body");
  body.appendChild(el("p", "eyebrow", "ABOUT THE PLACE"));
  body.appendChild(el("h2", "", summary.title));
  if (summary.description) body.appendChild(el("p", "place-desc", summary.description));
  body.appendChild(el("p", "", summary.extract || "No description found."));

  const link = wikiLink(summary.title, "Read more on Wikipedia →");
  link.className = "link-more";
  body.appendChild(link);

  card.appendChild(body);
  return card;
}

function buildGlance(values) {
  const card = el("article", "card");
  card.appendChild(el("h3", "", "Your trip at a glance"));
  const list = el("ul", "glance-list");

  const rows = [
    ["Destination", values.place],
    ["Length", values.days + (values.days === 1 ? " day" : " days")],
    ["Month", values.month || "Not decided yet"],
    ["Travelling as", labels.company[values.company]],
    ["Budget", labels.budget[values.budget]],
    ["Style", labels.style[values.style]]
  ];
  rows.forEach(([name, value]) => {
    const li = el("li");
    li.appendChild(el("strong", "", name + ": "));
    li.appendChild(document.createTextNode(value));
    list.appendChild(li);
  });
  card.appendChild(list);

  if (values.notes) {
    card.appendChild(el("p", "note", "Your notes: " + values.notes));
  }
  return card;
}

function buildNotesCard(values) {
  if (!values.notes) return null;
  const tips = matchNotes(values.notes);
  if (tips.length === 0) return null;
  const card = el("article", "card");
  card.appendChild(el("h3", "", "Shaped by your notes"));
  const list = el("ul", "day-points");
  tips.forEach(tip => list.appendChild(el("li", "", tip)));
  card.appendChild(list);
  return card;
}

function buildItinerary(values, placeName, nearby) {
  const wrap = el("div", "itinerary");
  wrap.appendChild(el("p", "eyebrow", "YOUR PLAN"));
  wrap.appendChild(el("h2", "", "Day-by-day outline"));

  let next = 0;
  for (let day = 1; day <= values.days; day++) {
    const card = el("article", "card day-card");
    card.appendChild(el("h4", "", "Day " + day));
    const list = el("ul", "day-points");

    if (day === 1) {
      list.appendChild(el("li", "", "Arrive in " + placeName + ", settle into your stay and take a slow first walk around."));
    }

    // two nearby places per day
    const todays = nearby.slice(next, next + 2);
    next += 2;
    if (todays.length > 0) {
      const li = el("li", "", "Explore: ");
      todays.forEach((title, index) => {
        if (index > 0) li.appendChild(document.createTextNode(" and "));
        li.appendChild(wikiLink(title));
      });
      list.appendChild(li);
    } else if (day > 1 && day < values.days) {
      list.appendChild(el("li", "", "Free day: follow your interests, or ask locals for their favourite spots."));
    }

    list.appendChild(el("li", "", styleTips[values.style]));

    if (day === values.days && values.days > 1) {
      list.appendChild(el("li", "", "Pick up souvenirs, have a last meal you will remember, and head home."));
    }

    card.appendChild(list);
    wrap.appendChild(card);
  }
  return wrap;
}

function buildTips(values, placeName) {
  const wrap = el("div", "tips");
  wrap.appendChild(el("p", "eyebrow", "BEFORE YOU GO"));
  wrap.appendChild(el("h2", "", "Tips for your trip"));

  const row = el("div", "card-row");
  const tips = [
    ["💰", "Budget", budgetTips[values.budget]],
    ["🧳", "Your group", companyTips[values.company]],
    ["🌦️", "Weather", values.month
      ? "You are going in " + values.month + ". Check the forecast a few days before you leave and pack for rain or heat."
      : "Pick your travel month, then check the forecast a few days before you leave."]
  ];
  tips.forEach(([icon, title, text]) => {
    const card = el("article", "card");
    card.appendChild(el("span", "card-icon", icon));
    card.appendChild(el("h4", "", title));
    card.appendChild(el("p", "", text));
    row.appendChild(card);
  });
  wrap.appendChild(row);

  // Link to our own city page if we have one
  const key = placeName.toLowerCase();
  const match = Object.keys(cityPages).find(city => key.includes(city));
  const links = el("div", "back-row");
  if (match) {
    const a = el("a", "link-more", "See today's weather in " + match.charAt(0).toUpperCase() + match.slice(1) + " →");
    a.href = cityPages[match];
    links.appendChild(a);
  }
  const forecast = el("a", "link-more", "Open the forecast page →");
  forecast.href = "forecast.html";
  links.appendChild(forecast);
  wrap.appendChild(links);

  wrap.appendChild(el("p", "note", "Place details come from Wikipedia and the plan is based on your answers. Check opening hours, prices and travel advisories before booking."));
  return wrap;
}

function showMessage(text) {
  results.replaceChildren(el("p", "planner-message", text));
  results.hidden = false;
}

// ---------- when the form is submitted ----------
form.addEventListener("submit", async function (event) {
  event.preventDefault();

  const f = form.elements; // look fields up by name
  const values = {
    place: f["place"].value.trim(),
    days: Math.min(10, Math.max(1, parseInt(f["days"].value, 10) || 1)),
    month: f["month"].value,
    company: f["company"].value,
    budget: f["budget"].value,
    style: f["style"].value,
    notes: f["notes"].value.trim()
  };
  if (!values.place) return;

  planBtn.disabled = true;
  showMessage("Looking up " + values.place + "...");

  try {
    const title = await findPlace(values.place);
    if (!title) {
      showMessage("Sorry, we could not find \"" + values.place + "\". Try a city or a well-known place name.");
      return;
    }

    const summary = await getSummary(title);

    if (summary.type === "disambiguation") {
      showMessage("\"" + values.place + "\" could mean several places. Try adding the state or country, for example \"" + values.place + ", India\".");
      return;
    }

    let nearby = [];
    if (summary.coordinates) {
      try {
        nearby = await getNearby(summary.coordinates.lat, summary.coordinates.lon, summary.title);
      } catch (error) {
        nearby = []; // the plan still works without nearby places
      }
    }

    values.place = summary.title; // show the proper name, e.g. "Jaipur"

    const sections = [buildOverview(summary), buildGlance(values)];
    const notesCard = buildNotesCard(values);
    if (notesCard) sections.push(notesCard);
    sections.push(buildItinerary(values, summary.title, nearby), buildTips(values, summary.title));
    results.replaceChildren(...sections);
    results.hidden = false;
    results.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    showMessage("Something went wrong while contacting Wikipedia. Please check your internet connection and try again.");
  } finally {
    planBtn.disabled = false;
  }
});
