# Weatherly — Weather Dashboard

A clean, responsive weather dashboard built with **HTML5, CSS3 and vanilla JavaScript**.

## Features

- Search weather by city
- Current temperature and condition
- Feels-like temperature
- Humidity
- Wind speed
- Atmospheric pressure
- Visibility
- Sunrise and sunset
- 5-day forecast
- Celsius / Fahrenheit toggle
- Recent searches with localStorage
- Responsive layout
- Weather tips based on conditions
- No build tools or frameworks required

## Tech Stack

- HTML5
- CSS3
- JavaScript (ES2023)
- Open-Meteo Geocoding API
- Open-Meteo Forecast API
- Browser localStorage

## Run locally

No installation is required.

You can open `index.html` directly in a modern browser. For the most reliable local development experience, use VS Code with the Live Server extension.

## Project structure

```text
weather-dashboard/
├── css/
│   └── style.css
├── js/
│   └── app.js
├── index.html
├── README.md
└── .gitignore
```

## API

Weather data comes from [Open-Meteo](https://open-meteo.com/).

The project does not require an API key.

## GitHub

```bash
git init
git add .
git commit -m "feat: create weather dashboard"
git branch -M main
git remote add origin YOUR_REPOSITORY_URL
git push -u origin main
```

## License

MIT
