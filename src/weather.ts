interface WeatherData {
  location: string;
  temperature: string;
  condition: string;
  high: string;
  low: string;
  humidity: string;
  wind: string;
}

export async function getWeather(location: string): Promise<string> {
  try {
    const encoded = encodeURIComponent(location);
    const res = await fetch(`https://wttr.in/${encoded}?format=j1`, {
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) return `Couldn't fetch weather for ${location}.`;

    const data = await res.json();
    const current = data.current_condition?.[0];
    const today = data.weather?.[0];

    if (!current) return `No weather data available for ${location}.`;

    const tempF = current.temp_F;
    const condition = current.weatherDesc?.[0]?.value ?? "Unknown";
    const highF = today?.maxtempF ?? "?";
    const lowF = today?.mintempF ?? "?";
    const humidity = current.humidity;

    const emoji = weatherEmoji(condition);

    return `${emoji} ${location}: ${condition}, ${tempF}°F (H: ${highF}° L: ${lowF}°) · ${humidity}% humidity`;
  } catch {
    return `Couldn't reach weather service right now.`;
  }
}

function weatherEmoji(condition: string): string {
  const c = condition.toLowerCase();
  if (c.includes("sun") || c.includes("clear")) return "☀️";
  if (c.includes("cloud") || c.includes("overcast")) return "☁️";
  if (c.includes("rain") || c.includes("drizzle")) return "🌧️";
  if (c.includes("snow")) return "❄️";
  if (c.includes("thunder") || c.includes("storm")) return "⛈️";
  if (c.includes("fog") || c.includes("mist")) return "🌫️";
  if (c.includes("wind")) return "💨";
  if (c.includes("partly")) return "⛅";
  return "🌤️";
}
