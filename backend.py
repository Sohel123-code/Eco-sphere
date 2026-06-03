# backend.py

import os
import json
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from groq import Groq
import requests

app = FastAPI(title="EcoSphere AI Agentic Backend")

# -----------------------
# CORS MIDDLEWARE
# -----------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------------
# ENV LOADER (No python-dotenv dependency fallback)
# -----------------------
def load_env():
    if os.path.exists(".env"):
        with open(".env", "r") as f:
            for line in f:
                cleaned = line.strip()
                if cleaned and "=" in cleaned and not cleaned.startswith("#"):
                    key, val = cleaned.split("=", 1)
                    os.environ[key.strip()] = val.strip()

load_env()

GROQ_KEYS = [
    os.getenv("KEY_1", ""),
    os.getenv("KEY_2", ""),
    os.getenv("KEY_3", ""),
    os.getenv("KEY_4", "")
]

# Filter out empty keys
GROQ_KEYS = [k for k in GROQ_KEYS if k]

current_key = 0


def ask_groq(prompt):
    global current_key
    if not GROQ_KEYS:
        return "Error: No GROQ API keys loaded from env. Please configure KEY_1 to KEY_4 in backend/.env"

    for _ in range(len(GROQ_KEYS)):
        try:
            client = Groq(
                api_key=GROQ_KEYS[current_key]
            )
            response = client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=[
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                temperature=0.3,
                max_tokens=500
            )
            return response.choices[0].message.content
        except Exception as e:
            # Cycle to the next key on failure
            current_key = (current_key + 1) % len(GROQ_KEYS)
            print(f"Failed ask_groq attempt, trying next key. Error: {e}")

    return "No AI response available"


# -----------------------
# WEATHER FETCHING
# -----------------------
def get_weather(lat, lon):
    url = (
        f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
        f"&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code,cloud_cover,visibility"
        f"&hourly=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,precipitation,precipitation_probability,uv_index"
        f"&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum,precipitation_probability_max,uv_index_max"
        f"&wind_speed_unit=kmh"
        f"&timezone=auto"
    )
    
    response = requests.get(url)
    response.raise_for_status()
    return response.json()


def extract_current_weather(weather_raw):
    current = weather_raw.get("current", {})
    daily = weather_raw.get("daily", {})
    uv_index = daily.get("uv_index_max", [0.0])[0] if "uv_index_max" in daily else 0.0
    
    return {
        "temperature": current.get("temperature_2m"),
        "feels_like": current.get("apparent_temperature"),
        "humidity": current.get("relative_humidity_2m"),
        "precipitation": current.get("precipitation"),
        "pressure": current.get("pressure_msl"),
        "wind_speed": current.get("wind_speed_10m"),
        "wind_gusts": current.get("wind_gusts_10m"),
        "wind_direction": current.get("wind_direction_10m"),
        "visibility": current.get("visibility"),
        "weather_code": current.get("weather_code"),
        "uv_index": uv_index
    }


# -----------------------
# CLIMATE ANALYSIS AGENT
# -----------------------
def climate_analysis_agent(city, weather):
    prompt = f"""
You are an expert Climate Scientist and Environmental Analyst.
Analyze the current weather telemetry for the city of {city}.

Weather Telemetry Data:
{weather}

Provide a structured climate analysis as a numbered list with exactly 4 points:
1. **Regional Climate Condition**: Assess the thermal comfort, humidity, and atmospheric state.
2. **Environmental Concerns**: Identify any specific risks or indicators of concern (e.g., extreme heat index, dry wind risk, high humidity saturation).
3. **Observations**: Detail scientific observations regarding local environmental dynamics (e.g., topography, coastal humidity effects, or wind direction patterns).
4. **Safety Precautions**: Provide highly practical, immediate safety precautions (e.g., drinking plenty of water, staying hydrated, avoiding peak sun exposure, wearing sunscreen, or checking wind/rain gear) customized specifically to these weather conditions.

Keep the analysis professional, detailed, and under 220 words. Format as a clean markdown numbered list.
"""
    return ask_groq(prompt)


# -----------------------
# RISK AGENT
# -----------------------
def risk_agent(city, weather):
    prompt = f"""
You are a Senior Climate Risk Assessment Specialist.
Assess the climate risks for the city of {city} based on the telemetry:

Weather Telemetry Data:
{weather}

Evaluate the threat severity level (Low, Moderate, High, or Extreme) and reason for each category, formatted as a numbered list with exactly 4 points:
1. **Heatwave & Thermal Stress Risk**: Severity level and data-backed reasoning.
2. **Flood & Drainage Inundation Risk**: Severity level and drainage threat reasoning.
3. **Water Scarcity & Drought Risk**: Severity level and groundwater threat reasoning.
4. **Air Quality & Safety Precautions**: Air quality threat level and practical safety precautions (e.g., drink water, wear masks, or carry protective gear).

Keep it under 220 words. Format as a clean markdown numbered list.
"""
    return ask_groq(prompt)


# -----------------------
# RECOMMENDATION AGENT
# -----------------------
def recommendation_agent(city, weather):
    prompt = f"""
You are a Principal Environmental Advisor and Sustainability Officer.
Formulate safety and resilience recommendations for the city of {city} based on the weather telemetry:

Weather Telemetry Data:
{weather}

Provide highly actionable, specific numbered points with exactly 4 items:
1. **Citizens & Households**: Health and safety guidelines.
2. **Farmers & Agriculture**: Irrigation management and crop protection.
3. **Water Conservation & Municipal Steps**: Practical harvesting, conservation, and drainage preparedness tips.
4. **Immediate Safety Actions**: Critical daily safety precautions (e.g., drinking at least 3-4 liters of water, wearing sun protection, checking weather alerts before traveling).

Keep recommendations practical, clear, and direct. Format with clean markdown and keep it under 220 words.
"""
    return ask_groq(prompt)


# -----------------------
# AWARENESS AGENT
# -----------------------
def awareness_agent(city, weather):
    prompt = f"""
You are a Climate Science Educator. Explain the weather conditions in {city} in an educational, simple, and engaging way for the general public.

Weather Telemetry Data:
{weather}

Provide an educational summary structured as a numbered list with exactly 4 points:
1. **Environmental Context**: Explain these patterns (humidity, wind, temperature) simply.
2. **Climate Connection**: Detail how local conditions connect to broader regional climate trends.
3. **Sustainability Lesson**: Share a key sustainability lesson or warning.
4. **Daily Safety Practice**: Suggest a daily habits action (e.g., staying hydrated by drinking water, planting trees, managing household energy).

Keep your response simple, public-friendly, professional, and under 220 words. Format as a clean markdown numbered list.
"""
    return ask_groq(prompt)


# -----------------------
# VISUALIZATION AGENT
# -----------------------
def visualization_agent(city, weather):
    prompt = f"""
You are a Climate Projection & Data Visualization Specialist.
Generate realistic climate projection data for the city of {city} from the year 2030 to 2080 (in 10-year intervals) under two scenarios: Low Emissions (SSP1-2.6) and High Emissions (SSP5-8.5).
Also estimate the seasonal climate threat level for each month of the year (1-12).

Weather telemetry context:
{weather}

Return ONLY a raw JSON object (no markdown, no backticks, no wrap text, just the raw JSON) matching this schema exactly:
{{
    "projections": [
        {{
            "year": 2030,
            "low_emissions_temp_increase": 0.2,
            "high_emissions_temp_increase": 0.4,
            "low_emissions_precip_change": -2.0,
            "high_emissions_precip_change": 5.0
        }}
        // ... (for 2040, 2050, 2060, 2070, 2080)
    ],
    "seasonal_threats": [
        {{"month": "Jan", "threat_level": 2}}
        // ... (for all 12 months, threat_level scale 1-10)
    ],
    "coastal_risk": {{
        "is_coastal": true,
        "sea_level_rise_cm_2080": 45.0
    }}
}}
"""
    response_text = ask_groq(prompt)
    cleaned = response_text.strip()
    
    if cleaned.startswith("```json"):
        cleaned = cleaned[7:]
    elif cleaned.startswith("```"):
        cleaned = cleaned[3:]
    if cleaned.endswith("```"):
        cleaned = cleaned[:-3]
    cleaned = cleaned.strip()

    try:
        return json.loads(cleaned)
    except Exception as e:
        print(f"Failed to parse LLM visualization JSON: {e}. Returning fallback data.")
        is_coastal_city = any(c in city.lower() for c in ["mumbai", "chennai", "visakhapatnam", "vizag", "kochi", "kolkata", "goa", "puducherry", "kerala", "andhra"])
        fallback = {
            "projections": [
                {"year": 2030, "low_emissions_temp_increase": 0.3, "high_emissions_temp_increase": 0.5, "low_emissions_precip_change": -1.0, "high_emissions_precip_change": 2.0},
                {"year": 2040, "low_emissions_temp_increase": 0.6, "high_emissions_temp_increase": 0.9, "low_emissions_precip_change": -2.0, "high_emissions_precip_change": 4.0},
                {"year": 2050, "low_emissions_temp_increase": 0.9, "high_emissions_temp_increase": 1.4, "low_emissions_precip_change": -3.0, "high_emissions_precip_change": 7.0},
                {"year": 2060, "low_emissions_temp_increase": 1.1, "high_emissions_temp_increase": 1.9, "low_emissions_precip_change": -4.0, "high_emissions_precip_change": 11.0},
                {"year": 2070, "low_emissions_temp_increase": 1.3, "high_emissions_temp_increase": 2.4, "low_emissions_precip_change": -5.0, "high_emissions_precip_change": 14.0},
                {"year": 2080, "low_emissions_temp_increase": 1.5, "high_emissions_temp_increase": 2.9, "low_emissions_precip_change": -5.0, "high_emissions_precip_change": 18.0}
            ],
            "seasonal_threats": [
                {"month": "Jan", "threat_level": 2}, {"month": "Feb", "threat_level": 3},
                {"month": "Mar", "threat_level": 4}, {"month": "Apr", "threat_level": 6},
                {"month": "May", "threat_level": 8}, {"month": "Jun", "threat_level": 7},
                {"month": "Jul", "threat_level": 6}, {"month": "Aug", "threat_level": 5},
                {"month": "Sep", "threat_level": 5}, {"month": "Oct", "threat_level": 6},
                {"month": "Nov", "threat_level": 4}, {"month": "Dec", "threat_level": 3}
            ],
            "coastal_risk": {
                "is_coastal": is_coastal_city,
                "sea_level_rise_cm_2080": 48.0 if is_coastal_city else 0.0
            }
        }
        return fallback


# -----------------------
# REPORT AGENT
# -----------------------
def report_agent(city, weather, analysis, risk, recommendations):
    prompt = f"""
You are the Lead Synthesizer Agent. Compile all the climate analysis pieces into a cohesive, professional, and printer-friendly Climate Risk & Environmental Assessment Report for the city of {city}.

Weather Telemetry:
{weather}

Climate Analysis:
{analysis}

Risk Assessment:
{risk}

Recommendations:
{recommendations}

Structure the report with markdown headings:
- # Climate Risk & Environmental Assessment Report (with City name and metadata)
- ## 1. Executive Summary
- ## 2. Meteorological Context & Telemetry
- ## 3. Projected Risk Assessment Profile
- ## 4. Targeted Action Recommendations

Ensure the tone is scientific, authoritative, and completely professional. Use bullet points and clean structure. Keep it under 350 words.
"""
    return ask_groq(prompt)


# -----------------------
# CHAT AGENT
# -----------------------
def chat_agent(city, weather, question):
    prompt = f"""
You are EcoSphere AI, a friendly and highly knowledgeable climate scientist assistant.
You are helping a citizen understand the climate and environmental conditions in the city of {city}.

Weather Telemetry:
{weather}

User Question:
{question}

Answer the user's question accurately, professionally, and in a helpful, educational tone. Reference the telemetry parameters (temperature, wind, humidity, precipitation, UV index) if relevant to their question. Keep it concise.
"""
    return ask_groq(prompt)


# -----------------------
# MAIN API
# -----------------------
import time
from concurrent.futures import ThreadPoolExecutor

# In-memory cache for climate responses: {city_key: (timestamp, cached_dict)}
CLIMATE_CACHE = {}
CACHE_TTL_SECONDS = 600  # Cache duration: 10 minutes

@app.get("/climate")
def climate(lat: float = 17.6868, lon: float = 83.2185, city: str = "Visakhapatnam"):
    city_key = city.strip().lower()
    now = time.time()
    
    # 1. Check in-memory cache for climate intelligence
    if city_key in CLIMATE_CACHE:
        timestamp, cached_res = CLIMATE_CACHE[city_key]
        if now - timestamp < CACHE_TTL_SECONDS:
            print(f"Serving cached climate agent responses for: {city}")
            try:
                # Fetch fresh real-time weather telemetry to merge into the response
                weather_raw = get_weather(lat, lon)
                weather = extract_current_weather(weather_raw)
                
                # Create a fresh response merged with cached agent data
                response_data = cached_res.copy()
                response_data["coordinates"] = {"latitude": lat, "longitude": lon}
                response_data["weather_raw"] = weather_raw
                response_data["weather"] = weather
                return response_data
            except Exception as e:
                print(f"Failed to fetch fresh weather for cached city {city}, returning fully cached: {e}")
                return cached_res

    # 2. Fetch fresh weather data
    try:
        weather_raw = get_weather(lat, lon)
        weather = extract_current_weather(weather_raw)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve weather data: {str(e)}")

    # 3. Call 5 independent climate agents concurrently to prevent timeouts and optimize speed
    try:
        with ThreadPoolExecutor(max_workers=5) as executor:
            future_analysis = executor.submit(climate_analysis_agent, city, weather)
            future_risk = executor.submit(risk_agent, city, weather)
            future_recs = executor.submit(recommendation_agent, city, weather)
            future_aware = executor.submit(awareness_agent, city, weather)
            future_vis = executor.submit(visualization_agent, city, weather)
            
            # Gather results
            analysis = future_analysis.result()
            risk = future_risk.result()
            recommendations = future_recs.result()
            awareness = future_aware.result()
            visualizations = future_vis.result()
    except Exception as e:
        print(f"Concurrency error in agent threads: {e}. Falling back to sequential execution...")
        analysis = climate_analysis_agent(city, weather)
        risk = risk_agent(city, weather)
        recommendations = recommendation_agent(city, weather)
        awareness = awareness_agent(city, weather)
        visualizations = visualization_agent(city, weather)

    # 4. Generate the final cohesive report (depends on analysis, risk, recommendations)
    report = report_agent(city, weather, analysis, risk, recommendations)

    response_data = {
        "city": city,
        "coordinates": {"latitude": lat, "longitude": lon},
        "weather": weather,
        "weather_raw": weather_raw,
        "analysis": analysis,
        "risk": risk,
        "recommendations": recommendations,
        "awareness": awareness,
        "visualizations": visualizations,
        "report": report
    }

    # 5. Save output to cache
    CLIMATE_CACHE[city_key] = (now, response_data)

    return response_data


@app.post("/chat")
def chat(payload: dict):
    question = payload.get("question", "")
    city = payload.get("city", "Visakhapatnam")
    lat = payload.get("lat", 17.6868)
    lon = payload.get("lon", 83.2185)

    if not question:
        raise HTTPException(status_code=400, detail="Payload must include a 'question' string.")

    try:
        weather_raw = get_weather(lat, lon)
        weather = extract_current_weather(weather_raw)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve weather data: {str(e)}")

    response = chat_agent(city, weather, question)

    return {
        "response": response
    }