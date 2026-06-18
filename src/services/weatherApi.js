// Module-level cache for IP-based geolocation fallback
let cachedIpLoc = null;

/**
 * Map Open-Meteo WMO weather code to standard main, description, type, and emoji
 */
export function getWeatherInfo(wmoCode) {
    if (wmoCode === 0) return { main: 'Clear', description: 'clear sky', type: 'clear', emoji: '☀️' };
    if (wmoCode === 1) return { main: 'Clouds', description: 'mainly clear', type: 'clear', emoji: '🌤️' };
    if (wmoCode === 2) return { main: 'Clouds', description: 'partly cloudy', type: 'clouds', emoji: '⛅' };
    if (wmoCode === 3) return { main: 'Clouds', description: 'overcast', type: 'clouds', emoji: '☁️' };
    if (wmoCode === 45 || wmoCode === 48) return { main: 'Fog', description: 'foggy conditions', type: 'fog', emoji: '🌫️' };
    if (wmoCode >= 51 && wmoCode <= 55) return { main: 'Drizzle', description: 'drizzle rain', type: 'drizzle', emoji: '🌦️' };
    if (wmoCode >= 56 && wmoCode <= 57) return { main: 'Snow', description: 'freezing drizzle', type: 'snow', emoji: '🌨️' };
    if (wmoCode >= 61 && wmoCode <= 65) return { main: 'Rain', description: 'rainy weather', type: 'rain', emoji: '🌧️' };
    if (wmoCode >= 66 && wmoCode <= 67) return { main: 'Snow', description: 'freezing rain', type: 'snow', emoji: '🌨️' };
    if (wmoCode >= 71 && wmoCode <= 75) return { main: 'Snow', description: 'snowfall', type: 'snow', emoji: '❄️' };
    if (wmoCode === 77) return { main: 'Snow', description: 'snow grains', type: 'snow', emoji: '❄️' };
    if (wmoCode >= 80 && wmoCode <= 82) return { main: 'Rain', description: 'rain showers', type: 'rain', emoji: '🌧️' };
    if (wmoCode >= 85 && wmoCode <= 86) return { main: 'Snow', description: 'snow showers', type: 'snow', emoji: '❄️' };
    if (wmoCode === 95) return { main: 'Thunderstorm', description: 'thunderstorm', type: 'thunderstorm', emoji: '⛈️' };
    if (wmoCode >= 96 && wmoCode <= 99) return { main: 'Thunderstorm', description: 'thunderstorm with hail', type: 'thunderstorm', emoji: '⛈️' };
    return { main: 'Clear', description: 'clear sky', type: 'clear', emoji: '☀️' };
}

/**
 * Get weather type string for animations
 */
export function getWeatherType(wmoCode) {
    const info = getWeatherInfo(wmoCode);
    return info.type;
}

/**
 * Autocomplete search for cities using Open-Meteo Geocoding API
 */
export async function searchCities(query) {
    if (!query || query.trim().length < 2) return [];
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=5&language=en&format=json`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return data.results || [];
}

/**
 * Fetch coordinates and info for a city by name
 */
export async function fetchWeatherByCity(city) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city.trim())}&count=1&language=en&format=json`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Geocoding search failed');
    const data = await res.json();
    if (!data.results || data.results.length === 0) {
        throw new Error(`City "${city}" not found`);
    }
    const cityInfo = data.results[0];
    return fetchWeatherByCoords(cityInfo.latitude, cityInfo.longitude, cityInfo.name, cityInfo.country);
}

/**
 * Fetch Open-Meteo forecast and normalize to standard schema
 */
export async function fetchWeatherByCoords(lat, lon, cityName = '', countryName = '') {
    let finalCityName = cityName;
    let finalCountryName = countryName;

    // If cityName is empty, check if we have a cached IP location that matches these coordinates
    if (!finalCityName && cachedIpLoc) {
        const latDiff = Math.abs(lat - cachedIpLoc.lat);
        const lonDiff = Math.abs(lon - cachedIpLoc.lon);
        if (latDiff < 0.1 && lonDiff < 0.1) {
            finalCityName = cachedIpLoc.city || '';
            finalCountryName = cachedIpLoc.country || '';
        }
    }

    // Perform reverse geocoding if cityName is still empty (e.g. GPS coordinates)
    if (!finalCityName) {
        try {
            const geoRes = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
            if (geoRes.ok) {
                const geoData = await geoRes.json();
                finalCityName = geoData.city || geoData.locality || geoData.principalSubdivision || '';
                finalCountryName = geoData.countryCode || geoData.countryName || '';
            } else {
                throw new Error(`BigDataCloud response not ok: ${geoRes.status}`);
            }
        } catch (e) {
            console.error('BigDataCloud reverse geocoding lookup failed, trying Nominatim fallback...', e);
            // Fallback: OpenStreetMap Nominatim reverse geocoding
            try {
                const nomRes = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10&addressdetails=1`);
                if (nomRes.ok) {
                    const nomData = await nomRes.json();
                    if (nomData && nomData.address) {
                        finalCityName = nomData.address.city || nomData.address.town || nomData.address.village || nomData.address.suburb || nomData.address.county || '';
                        finalCountryName = nomData.address.country_code?.toUpperCase() || nomData.address.country || '';
                    }
                }
            } catch (nomErr) {
                console.error('Nominatim reverse geocoding lookup failed', nomErr);
            }
        }
    }

    // Try fetching from the FastAPI agentic backend first with an AbortController timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
        console.warn('FastAPI backend request timed out. Aborting request...');
        controller.abort();
    }, 6000); // 6 seconds timeout

    try {
        const backendUrl = `http://127.0.0.1:8000/climate?lat=${lat}&lon=${lon}&city=${encodeURIComponent(finalCityName || 'Visakhapatnam')}`;
        const backendRes = await fetch(backendUrl, { signal: controller.signal });
        clearTimeout(timeoutId);
        
        if (backendRes.ok) {
            const data = await backendRes.json();
            const normalized = normalizeWeatherData(data.weather_raw, lat, lon, finalCityName, finalCountryName);
            return {
                ...normalized,
                agentic: {
                    analysis: data.analysis,
                    risk: data.risk,
                    recommendations: data.recommendations,
                    awareness: data.awareness,
                    visualizations: data.visualizations,
                    report: data.report
                }
            };
        } else {
            console.warn(`FastAPI backend responded with error status: ${backendRes.status}`);
        }
    } catch (err) {
        clearTimeout(timeoutId);
        if (err.name === 'AbortError') {
            console.warn('FastAPI backend connection timed out (6s), falling back to direct Open-Meteo telemetry');
        } else {
            console.warn('FastAPI backend connection failed, falling back to direct Open-Meteo telemetry', err);
        }
    }

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code,cloud_cover,visibility&hourly=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,precipitation,precipitation_probability,uv_index&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum,precipitation_probability_max,uv_index_max&wind_speed_unit=kmh&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) {
        throw new Error('Failed to retrieve forecast data from Open-Meteo');
    }
    const data = await res.json();
    return normalizeWeatherData(data, lat, lon, finalCityName, finalCountryName);
}

/**
 * Normalize Open-Meteo response into backwards-compatible layout
 */
function normalizeWeatherData(data, lat, lon, cityName, countryName) {
    const current = data.current;
    const daily = data.daily;
    const hourly = data.hourly;
    
    const curInfo = getWeatherInfo(current.weather_code);
    
    // Format daily forecast (7 days)
    const formattedDaily = daily.time.map((timeStr, i) => {
        const date = new Date(timeStr);
        const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
        const dayMonth = date.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
        const info = getWeatherInfo(daily.weather_code[i]);
        return {
            date: timeStr,
            temp_max: Math.round(daily.temperature_2m_max[i]),
            temp_min: Math.round(daily.temperature_2m_min[i]),
            weather_code: daily.weather_code[i],
            precipitation: daily.precipitation_sum[i],
            precipitation_probability: daily.precipitation_probability_max[i],
            uv_index: daily.uv_index_max[i],
            main: info.main,
            description: info.description,
            type: info.type,
            emoji: info.emoji,
            weekday,
            dayMonth
        };
    });

    // Format hourly intervals (simulate 3-hour chunks from 5 days)
    const list = [];
    const maxEntries = Math.min(hourly.time.length, 120); // 5 days is 120 hours
    for (let i = 0; i < maxEntries; i += 3) {
        const timeStr = hourly.time[i];
        const info = getWeatherInfo(hourly.weather_code[i]);
        list.push({
            dt_txt: timeStr.replace('T', ' '),
            main: {
                temp: hourly.temperature_2m[i],
                temp_min: hourly.temperature_2m[i],
                temp_max: hourly.temperature_2m[i],
                humidity: hourly.relative_humidity_2m[i],
                pressure: current.pressure_msl
            },
            wind: {
                speed: hourly.wind_speed_10m[i]
            },
            precipitation: hourly.precipitation[i],
            precipitation_probability: hourly.precipitation_probability[i],
            uv_index: hourly.uv_index[i],
            weather: [
                {
                    id: hourly.weather_code[i],
                    main: info.main,
                    description: info.description
                }
            ]
        });
    }

    return {
        name: cityName || `Lat: ${lat.toFixed(2)}, Lon: ${lon.toFixed(2)}`,
        sys: {
            country: countryName || 'IN'
        },
        coord: {
            lat,
            lon
        },
        main: {
            temp: current.temperature_2m,
            feels_like: current.apparent_temperature,
            humidity: current.relative_humidity_2m,
            pressure: current.pressure_msl,
            temp_min: daily.temperature_2m_min[0],
            temp_max: daily.temperature_2m_max[0]
        },
        wind: {
            speed: current.wind_speed_10m,
            gusts: current.wind_gusts_10m,
            deg: current.wind_direction_10m
        },
        weather: [
            {
                id: current.weather_code,
                main: curInfo.main,
                description: curInfo.description
            }
        ],
        cloudCover: current.cloud_cover,
        visibility: current.visibility,
        precipitation: current.precipitation,
        precipitationProbability: daily.precipitation_probability_max[0],
        uvIndex: daily.uv_index_max[0],
        daily: formattedDaily,
        list: list
    };
}

/**
 * Helper to fetch location by IP address as a fallback
 */
async function fetchIpLocation() {
    console.log('Attempting IP-based geolocation fallback...');
    
    // Try ipapi.co
    try {
        const res = await fetch('https://ipapi.co/json/');
        if (res.ok) {
            const data = await res.json();
            if (data && data.latitude && data.longitude) {
                console.log('IP Geolocation successful via ipapi.co:', data.city);
                return {
                    lat: parseFloat(data.latitude),
                    lon: parseFloat(data.longitude),
                    city: data.city || '',
                    country: data.country_name || data.country || ''
                };
            }
        }
    } catch (err) {
        console.warn('ipapi.co IP lookup failed, trying ipinfo.io:', err);
    }

    // Try ipinfo.io
    try {
        const res = await fetch('https://ipinfo.io/json');
        if (res.ok) {
            const data = await res.json();
            if (data && data.loc) {
                const parts = data.loc.split(',');
                if (parts.length === 2) {
                    const lat = parseFloat(parts[0]);
                    const lon = parseFloat(parts[1]);
                    console.log('IP Geolocation successful via ipinfo.io:', data.city);
                    return {
                        lat,
                        lon,
                        city: data.city || '',
                        country: data.country || ''
                    };
                }
            }
        }
    } catch (err) {
        console.warn('ipinfo.io IP lookup failed:', err);
    }

    throw new Error('All IP geolocation methods failed');
}

export function getUserLocation() {
    return new Promise((resolve, reject) => {
        const handleIpFallback = async (originalError) => {
            console.warn('HTML5 Geolocation failed or denied. Falling back to IP-based detection...', originalError);
            try {
                const ipData = await fetchIpLocation();
                // Cache it so reverse-geocoding doesn't need external requests
                cachedIpLoc = ipData;
                resolve({
                    lat: ipData.lat,
                    lon: ipData.lon
                });
            } catch (fallbackErr) {
                console.error('IP-based location detection fallback failed:', fallbackErr);
                reject(new Error('Location access denied. Please search for a city manually.'));
            }
        };

        if (!navigator.geolocation) {
            handleIpFallback(new Error('Geolocation is not supported by your browser'));
            return;
        }

        // Try standard GPS first, with a shorter timeout and high accuracy disabled for speed
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const coords = {
                    lat: position.coords.latitude,
                    lon: position.coords.longitude,
                };
                console.log('HTML5 Geolocation succeeded:', coords);
                resolve(coords);
            },
            (error) => {
                handleIpFallback(error);
            },
            { enableHighAccuracy: false, timeout: 5000 }
        );
    });
}

/**
 * Assess climate risk level based on weather parameters
 */
export function assessRiskLevel(data) {
    if (!data) return { level: 'Low', score: 0, color: '#10b981', risks: [] };

    const temp = data.main ? data.main.temp : data.temp;
    const humidity = data.main ? data.main.humidity : data.humidity;
    const wind = data.wind ? (typeof data.wind === 'object' ? data.wind.speed : data.wind) : 0;
    const wmoCode = data.weather ? (data.weather[0] ? data.weather[0].id : null) : null;
    const precipitation = data.precipitation !== undefined ? data.precipitation : 0;
    const uvIndex = data.uvIndex !== undefined ? data.uvIndex : (data.uv_index !== undefined ? data.uv_index : 0);

    let score = 0;
    let risks = [];

    // Temperature risks
    if (temp >= 45) { score += 4; risks.push('Extreme heat warning'); }
    else if (temp >= 40) { score += 3; risks.push('Severe heat alert'); }
    else if (temp >= 35) { score += 2; risks.push('High temperature'); }
    else if (temp <= 0) { score += 3; risks.push('Freezing conditions'); }
    else if (temp <= 5) { score += 2; risks.push('Cold weather alert'); }

    // Humidity risks
    if (humidity >= 90) { score += 2; risks.push('Very high humidity'); }
    else if (humidity >= 80) { score += 1; risks.push('High humidity'); }
    else if (humidity <= 20) { score += 2; risks.push('Extremely dry conditions'); }

    // Wind risks (calibrated for km/h)
    if (wind >= 45) { score += 3; risks.push('Strong wind warning'); }
    else if (wind >= 28) { score += 2; risks.push('High wind speeds'); }
    else if (wind >= 15) { score += 1; risks.push('Moderate winds'); }

    // Weather condition risks using WMO codes
    if (wmoCode === 95 || wmoCode >= 96) { score += 3; risks.push('Thunderstorm activity'); }
    else if (wmoCode >= 61 && wmoCode <= 65) { score += 1; risks.push('Heavy rainfall'); }
    else if (wmoCode >= 71 && wmoCode <= 77) { score += 2; risks.push('Snowfall detected'); }

    // Precipitation risks
    if (precipitation >= 10) { score += 3; risks.push('Torrential rainfall'); }
    else if (precipitation >= 2.5) { score += 2; risks.push('Heavy rain showers'); }

    // UV Index risks
    if (uvIndex >= 11) { score += 3; risks.push('Extreme UV radiation warning'); }
    else if (uvIndex >= 8) { score += 2; risks.push('Very high UV exposure'); }
    else if (uvIndex >= 6) { score += 1; risks.push('High UV index advisory'); }

    // Limit score to max of 10
    const finalScore = Math.min(score, 10);

    let level = 'Low';
    let color = '#10b981';
    if (finalScore >= 6) { level = 'High'; color = '#ef4444'; }
    else if (finalScore >= 3) { level = 'Moderate'; color = '#f59e0b'; }

    return { level, score: finalScore, color, risks };
}

/**
 * Generate safety recommendations based on weather parameters
 */
export function getRecommendations(data) {
    const temp = data.main.temp;
    const humidity = data.main.humidity;
    const weatherType = getWeatherType(data.weather[0].id);
    const precipitation = data.precipitation || 0;
    const uvIndex = data.uvIndex || 0;
    const recommendations = [];

    // Temperature-based
    if (temp >= 40) {
        recommendations.push({ title: 'Heat Protection', text: 'Avoid outdoor activities during peak hours (11 AM - 4 PM). Stay hydrated and wear light clothing.' });
        recommendations.push({ title: 'Water Intake', text: 'Drink at least 3-4 liters of water daily. Avoid caffeinated and sugary drinks.' });
    } else if (temp >= 35) {
        recommendations.push({ title: 'Heat Advisory', text: 'Limit sun exposure and take frequent breaks in shaded areas. Keep sunscreen handy.' });
    } else if (temp <= 5) {
        recommendations.push({ title: 'Cold Protection', text: 'Wear layered clothing and protect extremities. Keep warm beverages available.' });
    }

    // Humidity-based
    if (humidity >= 80) {
        recommendations.push({ title: 'Humidity Alert', text: 'High moisture levels can cause discomfort. Use dehumidifiers indoors and stay ventilated.' });
    } else if (humidity <= 25) {
        recommendations.push({ title: 'Dry Air Advisory', text: 'Use moisturizers and humidifiers. Keep hydrated to prevent skin and respiratory issues.' });
    }

    // UV-based
    if (uvIndex >= 8) {
        recommendations.push({ title: 'Extreme UV Protection', text: 'Apply high SPF sunscreen (30+), wear wide-brimmed hats and sunglasses. Seek shade.' });
    } else if (uvIndex >= 6) {
        recommendations.push({ title: 'UV Index Advisory', text: 'Apply sunscreen and wear protective clothing during peak solar hours.' });
    }

    // Precipitation-based
    if (precipitation >= 5) {
        recommendations.push({ title: 'Torrential Rain Advisory', text: 'Heavy rainfall active. Avoid waterlogged regions, reduce outdoor travel, and beware of flash floods.' });
    } else if (precipitation > 0) {
        recommendations.push({ title: 'Rain Protection', text: 'Carry umbrellas/raincoats. Drive carefully due to reduced visibility and slippery roads.' });
    }

    // Weather-based
    if (weatherType === 'thunderstorm') {
        recommendations.push({ title: 'Storm Safety', text: 'Stay indoors and away from windows. Unplug electronic devices and avoid open fields.' });
        recommendations.push({ title: 'Emergency Preparedness', text: 'Keep emergency kits ready. Avoid travel unless necessary.' });
    } else if (weatherType === 'rain' || weatherType === 'drizzle') {
        recommendations.push({ title: 'Rainfall Advisory', text: 'Carry waterproof gear when outdoors. Be cautious of slippery surfaces and waterlogged roads.' });
    } else if (weatherType === 'snow') {
        recommendations.push({ title: 'Snow Safety', text: 'Drive carefully on icy roads. Keep emergency supplies in your vehicle.' });
    } else if (weatherType === 'fog') {
        recommendations.push({ title: 'Visibility Warning', text: 'Reduce driving speed and use fog lights. Maintain safe following distances.' });
    } else if (weatherType === 'clear' && temp >= 30) {
        recommendations.push({ title: 'UV Protection', text: 'Apply SPF 30+ sunscreen and wear UV-protective sunglasses when outdoors.' });
    }

    // Water conservation (always relevant)
    recommendations.push({ title: 'Water Conservation', text: 'Practice rainwater harvesting and reduce water wastage. Fix leaking taps promptly.' });

    // General awareness
    if (recommendations.length < 4) {
        recommendations.push({ title: 'Environmental Awareness', text: 'Reduce carbon footprint by using public transport. Plant trees and support local green initiatives.' });
    }

    return recommendations.slice(0, 4);
}

/**
 * Fetch live marine data from Open-Meteo Marine API
 * Returns current wave, SST, ocean current, and tide data.
 * Throws a descriptive error for inland locations.
 */
export async function fetchMarineData(lat, lon) {
    const vars = [
        'wave_height',
        'wave_direction',
        'wave_period',
        'wind_wave_height',
        'swell_wave_height',
        'ocean_current_velocity',
        'ocean_current_direction',
        'sea_surface_temperature',
        'sea_level_height_msl',
    ].join(',');

    const hourlyVars = 'wave_height,sea_surface_temperature';
    const url = `https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lon}&current=${vars}&hourly=${hourlyVars}&timezone=auto&forecast_days=1`;

    const res = await fetch(url);
    if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.reason || `Marine API returned status ${res.status}`);
    }

    const data = await res.json();
    if (data.error) throw new Error(data.reason || 'Marine data unavailable for this location');

    const c = data.current || {};
    const hourly = data.hourly || {};

    const waveTrend = (hourly.time || []).slice(0, 24).map((t, i) => ({
        time: t,
        wave_height: hourly.wave_height ? hourly.wave_height[i] : null,
        sst: hourly.sea_surface_temperature ? hourly.sea_surface_temperature[i] : null,
    }));

    return {
        waveHeight: c.wave_height ?? null,
        waveDirection: c.wave_direction ?? null,
        wavePeriod: c.wave_period ?? null,
        windWaveHeight: c.wind_wave_height ?? null,
        swellWaveHeight: c.swell_wave_height ?? null,
        currentVelocity: c.ocean_current_velocity ?? null,
        currentDirection: c.ocean_current_direction ?? null,
        seaSurfaceTemp: c.sea_surface_temperature ?? null,
        seaLevelHeight: c.sea_level_height_msl ?? null,
        waveTrend,
    };
}

/**
 * WMO Douglas sea scale: qualitative sea condition from wave height (metres)
 */
export function getSeaCondition(h) {
    if (h === null || h === undefined) return { label: 'Unknown',        color: '#64748b', icon: '❓' };
    if (h < 0.1)  return { label: 'Calm (Glassy)',  color: '#10b981', icon: '🌅' };
    if (h < 0.5)  return { label: 'Calm (Rippled)', color: '#34d399', icon: '🟢' };
    if (h < 1.25) return { label: 'Smooth',         color: '#6ee7b7', icon: '✅' };
    if (h < 2.5)  return { label: 'Slight',         color: '#fbbf24', icon: '🌊' };
    if (h < 4.0)  return { label: 'Moderate',       color: '#f97316', icon: '⚠️' };
    if (h < 6.0)  return { label: 'Rough',          color: '#ef4444', icon: '🌪️' };
    if (h < 9.0)  return { label: 'Very Rough',     color: '#dc2626', icon: '⛈️' };
    if (h < 14.0) return { label: 'High',           color: '#991b1b', icon: '🚨' };
    return               { label: 'Phenomenal',     color: '#7f1d1d', icon: '☠️' };
}
