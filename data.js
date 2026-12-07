// =====================================================
// SKY CHECK : data.js
// ONE place for every sample weather value on the site.
// Change a number here and every page that shows it updates.
// All values are illustrative, not live readings.
//
// For each city:
//   hourly      the temperature for each hour of the day (12 AM to 11 PM).
//               curve(low, high) draws a typical winter-day curve between
//               a morning low and an afternoon high.
//   feelsOffset how much warmer (+) or cooler (-) it feels than the air temperature
//   aqi         air quality on India's CPCB scale (0-500)
//   sunrise, sunset   today's sun times as 24-hour "HH:MM" (approximate)
// The current temperature, today's high/low, the chart and the written
// trend are all worked out from "hourly", so they always agree.
// =====================================================

// New Delhi's temperature for each hour; the other cities are scaled from this shape
const DELHI_HOURLY = [17, 16, 16, 15, 15, 14, 14, 14, 16, 19, 22, 24, 25, 26, 26, 25, 24, 22, 21, 20, 19, 18, 17, 17];

function curve(low, high) {
  return DELHI_HOURLY.map(function (t) { return Math.round(low + (high - low) * (t - 14) / 12); });
}

const SKY_DATA = {
  cities: {
    // New Delhi uses the base curve below, with a different sky for each hour.
    delhi: {
      name: "New Delhi", page: "delhi.html",
      sunrise: "07:01", sunset: "17:25",
      hourly: DELHI_HOURLY,
      conditions: ["Clear","Clear","Clear","Clear","Clear","Clear","Clear","Clear","Clear","Clear","Clear","Clear",
                   "Clear","Clear","Clear","Clear","Clear","Clear","Clear","Clear","Clear","Cloudy","Cloudy","Clear"],
      humidity: 58, wind: 12, visibility: 8, precip: 0,
      aqi: 168          // India CPCB scale (0-500)
    },
    mumbai: { name: "Mumbai", page: "mumbai.html", sunrise: "07:03", sunset: "18:06", hourly: curve(24, 32), feelsOffset: 2, humidity: 76, wind: 18, visibility: 6, precip: 0, aqi: 112 },
    hyderabad: { name: "Hyderabad", page: "hyderabad.html", sunrise: "06:28", sunset: "17:35", hourly: curve(19, 29), feelsOffset: 1, humidity: 52, wind: 10, visibility: 7, precip: 0, aqi: 92 },
    lucknow: { name: "Lucknow", page: "lucknow.html", sunrise: "06:46", sunset: "17:12", hourly: curve(13, 23), feelsOffset: -1, humidity: 62, wind: 8, visibility: 4, precip: 0, aqi: 185 },
    ahmedabad: { name: "Ahmedabad", page: "ahmedabad.html", sunrise: "07:07", sunset: "17:56", hourly: curve(18, 30), feelsOffset: 1, humidity: 38, wind: 11, visibility: 7, precip: 0, aqi: 124 },
    bengaluru: { name: "Bengaluru", page: "bengaluru.html", sunrise: "06:27", sunset: "17:50", hourly: curve(19, 27), feelsOffset: 1, humidity: 68, wind: 12, visibility: 6, precip: 0, aqi: 64 },
    kolkata: { name: "Kolkata", page: "kolkata.html", sunrise: "06:10", sunset: "16:47", hourly: curve(16, 27), feelsOffset: 1, humidity: 64, wind: 7, visibility: 4, precip: 0, aqi: 148 },
    indore: { name: "Indore", page: "indore.html", sunrise: "06:55", sunset: "17:44", hourly: curve(14, 28), feelsOffset: 0, humidity: 45, wind: 9, visibility: 8, precip: 0, aqi: 105 },
    chandigarh: { name: "Chandigarh", page: "chandigarh.html", sunrise: "07:12", sunset: "17:20", hourly: curve(9, 22), feelsOffset: -1, humidity: 60, wind: 7, visibility: 5, precip: 0, aqi: 132 },
    chennai: { name: "Chennai", page: "chennai.html", sunrise: "06:17", sunset: "17:43", hourly: curve(23, 29), feelsOffset: 3, humidity: 74, wind: 15, visibility: 6, precip: 2, aqi: 58 },
    pune: { name: "Pune", page: "pune.html", sunrise: "06:57", sunset: "18:01", hourly: curve(14, 29), feelsOffset: 0, humidity: 40, wind: 8, visibility: 8, precip: 0, aqi: 88 },
    jaipur: { name: "Jaipur", page: "jaipur.html", sunrise: "07:06", sunset: "17:32", hourly: curve(11, 26), feelsOffset: 0, humidity: 42, wind: 9, visibility: 6, precip: 0, aqi: 141 }
  }
};
