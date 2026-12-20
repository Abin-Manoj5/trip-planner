const AIEngine = {
  MODELS: ["gemini-2.5-flash", "gemini-2.0-flash"],
  async fetchWithRetry(url, options, maxRetries = 2, timeoutMs = 45e3) {
    let lastErr;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, { ...options, signal: controller.signal });
        clearTimeout(timeoutId);
        if (res.status === 429 && attempt >= 1) {
          return res;
        }
        if (res.status === 503 || res.status === 429) {
          const waitMs = Math.pow(2, attempt) * 1200;
          lastErr = new Error(`Server busy (${res.status}), retrying...`);
          if (attempt >= maxRetries - 1) return res;
          console.warn(
            `API ${res.status} on attempt ${attempt + 1}, retrying in ${waitMs / 1e3}s...`,
          );
          await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }
        return res;
      } catch (err) {
        clearTimeout(timeoutId);
        lastErr = err;
        if (attempt < maxRetries - 1) {
          await new Promise((r) => setTimeout(r, Math.pow(2, attempt) * 800));
        }
      }
    }
    throw lastErr;
  },
  async generateItinerary(params) {
    const {
      destination: destination,
      days: days,
      budget: budget,
      interests: interests,
      travelers: travelers,
      startDate: startDate,
      specialReqs: specialReqs,
    } = params;
    const budgetInfo = CONFIG.BUDGET[budget] || CONFIG.BUDGET.moderate;
    const interestLabels = (interests || [])
      .map((i) => {
        const found = CONFIG.INTERESTS.find((ci) => ci.id === i);
        return found ? found.label : i;
      })
      .join(", ");
    const dayCount = Math.max(
      CONFIG.MIN_DAYS || 1,
      Math.min(CONFIG.MAX_DAYS || 14, Number(days) || 3),
    );
    const maxOutputTokens = Math.min(
      18e3,
      Math.max(4200, dayCount * 1500 + 2600),
    );
    const prompt = `You are an expert travel planner. Create a practical ${dayCount}-day travel itinerary for ${destination}.\n\nREQUIREMENTS:\n- Budget Level: ${budgetInfo.label} (INR ${budgetInfo.min.toLocaleString("en-IN")}-${budgetInfo.max.toLocaleString("en-IN")} per person per day)\n- Number of Travelers: ${travelers}\n${interestLabels ? `- Interests: ${interestLabels}` : ""}\n${startDate ? `- Start Date: ${startDate}` : ""}\n${specialReqs ? `- Special Requirements: ${specialReqs}` : ""}\n- Keep the response compact: exactly 3 activities and 2 meal recommendations per day.\n- Use one clear sentence for each activity description.\n\nRESPOND WITH VALID JSON ONLY (no markdown, no code blocks). ALL MONETARY VALUES MUST BE IN INDIAN RUPEES (INR). Use this exact structure:\n{\n  "destination": "${destination}",\n  "summary": "1-2 sentence overview of the trip",\n  "totalEstimatedCost": <total trip cost in INR for all travelers>,\n  "currency": "INR",\n  "bestTimeToVisit": "brief note",\n  "languageTips": ["useful phrase 1", "useful phrase 2"],\n  "packingEssentials": ["item1", "item2", "item3"],\n  "emergencyNumbers": {"police": "100", "ambulance": "108", "tourist_helpline": "1800-111-363"},\n  "days": [\n    {\n      "dayNumber": 1,\n      "date": "YYYY-MM-DD",\n      "theme": "Day theme title",\n      "activities": [\n        {\n          "time": "09:00 AM",\n          "name": "Place or Activity Name",\n          "description": "1 concise sentence about this place/activity",\n          "category": "one of: sightseeing, food, adventure, culture, nature, shopping, nightlife, relaxation, transport",\n          "duration": "2 hours",\n          "estimatedCost": <cost in INR as a number>,\n          "address": "Full address if known",\n          "lat": <latitude as number>,\n          "lon": <longitude as number>,\n          "tips": "Useful tip for this activity",\n          "rating": <number 1-5>\n        }\n      ],\n      "meals": [\n        {\n          "type": "breakfast/lunch/dinner",\n          "restaurant": "Restaurant name",\n          "cuisine": "Cuisine type",\n          "estimatedCost": <cost in INR as a number>,\n          "address": "Address",\n          "lat": <latitude>,\n          "lon": <longitude>,\n          "recommendation": "What to try"\n        }\n      ],\n      "dailyCost": <total cost for this day in INR>,\n      "transportTip": "How to get around this day"\n    }\n  ],\n  "travelTips": ["tip1", "tip2", "tip3", "tip4"],\n  "safetyTips": ["safety tip 1", "safety tip 2", "safety tip 3"]\n}\n\nIMPORTANT:\n- Include real places, restaurants, and attractions with coordinates.\n- Ensure activities are logically ordered by time and proximity.\n- Include a mix of paid and free activities.\n- Make meal recommendations authentic to the local cuisine.\n- Provide latitude and longitude for every activity and meal.`;
    const requestBody = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.55,
        topP: 0.85,
        maxOutputTokens: maxOutputTokens,
        responseMimeType: "application/json",
      },
    });
    let data = null;
    let lastError = null;
    try {
      const res = await AIEngine.fetchWithRetry(CONFIG.GEMINI_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: requestBody,
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error?.message || `API error: ${res.status}`);
      }
      data = await res.json();
    } catch (err) {
      console.warn("Gemini generation failed:", err.message);
      lastError = err;
    }
    if (!data) {
      console.warn(
        "Gemini unavailable, using local fallback itinerary:",
        lastError?.message,
      );
      return AIEngine.generateFallbackItinerary(params, lastError);
    }
    try {
      let text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error("No response from AI");
      text = text
        .replace(/```json\s*/gi, "")
        .replace(/```\s*/gi, "")
        .trim();
      const jsonStart = text.indexOf("{");
      if (jsonStart !== -1) text = text.slice(jsonStart);
      let itinerary;
      try {
        itinerary = JSON.parse(text);
      } catch {
        itinerary = AIEngine.tryRepairJSON(text);
      }
      if (!itinerary || !itinerary.days)
        throw new Error("Invalid itinerary structure from AI");
      itinerary.generatedAt = new Date().toISOString();
      itinerary.params = params;
      itinerary.generatedBy = "gemini";
      return itinerary;
    } catch (err) {
      console.error("AI Engine error:", err);
      return AIEngine.generateFallbackItinerary(params, err);
    }
  },
  generateFallbackItinerary(params, sourceError = null) {
    const {
      destination: destination,
      days: days,
      budget: budget,
      interests: interests,
      travelers: travelers,
      startDate: startDate,
      specialReqs: specialReqs,
      lat: lat,
      lon: lon,
    } = params;
    const budgetInfo = CONFIG.BUDGET[budget] || CONFIG.BUDGET.moderate;
    const dayCount = Math.max(
      CONFIG.MIN_DAYS || 1,
      Math.min(CONFIG.MAX_DAYS || 14, Number(days) || 3),
    );
    const travelerCount = Math.max(1, Number(travelers) || 1);
    const selectedInterests =
      interests && interests.length ? interests : ["culture", "food", "nature"];
    const dailyBase = Math.round(
      ((budgetInfo.min + budgetInfo.max) / 2) * travelerCount,
    );
    const baseLat = Number(lat) || 0;
    const baseLon = Number(lon) || 0;
    const dayPlans = Array.from({ length: dayCount }, (_, index) => {
      const dayNumber = index + 1;
      const date = AIEngine.addDays(startDate, index);
      const theme = AIEngine.pickTheme(selectedInterests, index);
      const activities = AIEngine.buildFallbackActivities(
        destination,
        theme,
        dayNumber,
        baseLat,
        baseLon,
      );
      const meals = AIEngine.buildFallbackMeals(
        destination,
        dayNumber,
        baseLat,
        baseLon,
      );
      const dailyCost =
        activities.reduce((sum, item) => sum + item.estimatedCost, 0) +
        meals.reduce((sum, item) => sum + item.estimatedCost, 0);
      return {
        dayNumber: dayNumber,
        date: date,
        theme: theme,
        activities: activities,
        meals: meals,
        dailyCost: dailyCost,
        transportTip:
          "Start with walking for nearby stops, then use public transport or rideshare between distant places.",
      };
    });
    return {
      destination: destination,
      summary: `A beautifully paced ${dayCount}-day itinerary for ${destination}. Designed to balance exploring the top highlights with plenty of time to relax, enjoy local cuisine, and soak in the authentic atmosphere.`,
      totalEstimatedCost:
        dayPlans.reduce((sum, day) => sum + day.dailyCost, 0) ||
        dailyBase * dayCount,
      currency: "INR",
      bestTimeToVisit:
        "Plan outdoor sightseeing in the morning and keep afternoons flexible for weather, queues, or rest.",
      languageTips: [
        "Learn greetings, thank you, and basic direction phrases before arrival.",
        "Keep your hotel address saved offline and translated when travelling internationally.",
      ],
      packingEssentials: [
        "Comfortable walking shoes",
        "Reusable water bottle",
        "Power bank and charger",
        "Weather-appropriate outerwear",
        "Digital and printed copies of key bookings",
      ],
      emergencyNumbers: {
        police: "Check local emergency number",
        ambulance: "Check local emergency number",
        tourist_helpline: "Check official tourism support",
      },
      days: dayPlans,
      travelTips: [
        "Confirm opening hours and ticket requirements on the official website before visiting.",
        "Keep at least 45-60 minutes of buffer between major activities.",
        "Download offline maps for the destination area.",
        "Carry local cash for small vendors and transport.",
        specialReqs ||
          "Adjust the pace based on weather, traffic, and energy levels.",
      ],
      safetyTips: [
        "Use well-reviewed transport options at night.",
        "Keep valuables secure in crowded attractions and markets.",
        "Share your live location with someone trusted during long travel days.",
      ],
      generatedAt: new Date().toISOString(),
      generatedBy: "local-fallback",
      providerError: sourceError?.message || "Gemini unavailable",
      params: params,
    };
  },
  pickTheme(interests, index) {
    const themeMap = {
      adventure: "Adventure and Scenic Exploration",
      culture: "Culture and Local Life",
      food: "Food Trail and Neighborhood Wandering",
      nature: "Nature, Parks, and Fresh Air",
      shopping: "Markets, Boutiques, and Local Finds",
      nightlife: "Evening Views and Nightlife",
      relaxation: "Slow Travel and Wellness",
      history: "Historic Landmarks and Heritage",
      photography: "Photo Spots and Iconic Views",
      sports: "Active Experiences and Local Sports",
    };
    return (
      themeMap[interests[index % interests.length]] || "Smart City Highlights"
    );
  },
  buildFallbackActivities(destination, theme, dayNumber, lat, lon) {
    const offset = dayNumber * 0.006;
    const placePrefix = destination.split(",")[0].trim();
    return [
      {
        time: "09:00 AM",
        name: `${placePrefix} famous landmark`,
        description: `Begin with the main landmark area of ${destination}. It is a practical first stop for orientation, photos, nearby cafes, and understanding the local rhythm.`,
        category: theme.toLowerCase().includes("nature")
          ? "nature"
          : "sightseeing",
        duration: "2 hours",
        estimatedCost: 800,
        address: `Central ${destination}`,
        lat: lat + offset,
        lon: lon + offset,
        tips: "Arrive early for lighter crowds and better photos.",
        rating: 4.5,
      },
      {
        time: "12:00 PM",
        name: `${placePrefix} museum heritage district`,
        description: `Spend midday exploring a museum, heritage quarter, or cultural district in ${destination}. This adds context and gives the day a calmer indoor block.`,
        category: "culture",
        duration: "2 hours",
        estimatedCost: 1200,
        address: `Cultural district, ${destination}`,
        lat: lat + offset + 0.004,
        lon: lon - offset,
        tips: "Check ticket rules and closed days before leaving.",
        rating: 4.3,
      },
      {
        time: "04:00 PM",
        name: `${placePrefix} market sunset viewpoint`,
        description: `Close the sightseeing loop with a local market, waterfront, park, or viewpoint. This is good for casual shopping, snacks, and golden-hour photos.`,
        category: "shopping",
        duration: "2.5 hours",
        estimatedCost: 1500,
        address: `Popular market area, ${destination}`,
        lat: lat - offset,
        lon: lon + offset + 0.003,
        tips: "Keep small cash and confirm prices before purchasing.",
        rating: 4.4,
      },
    ];
  },
  buildFallbackMeals(destination, dayNumber, lat, lon) {
    const offset = dayNumber * 0.004;
    return [
      {
        type: "breakfast",
        restaurant: `Highly rated breakfast cafe in ${destination}`,
        cuisine: "Local and cafe-style",
        estimatedCost: 700,
        address: `Cafe area, ${destination}`,
        lat: lat + offset,
        lon: lon - offset,
        recommendation: "Try a local breakfast plate and coffee or tea.",
      },
      {
        type: "lunch",
        restaurant: `Popular local restaurant in ${destination}`,
        cuisine: "Regional cuisine",
        estimatedCost: 1200,
        address: `Restaurant district, ${destination}`,
        lat: lat - offset,
        lon: lon - offset,
        recommendation:
          "Choose the regional specialty or a vegetarian thali-style meal if available.",
      },
      {
        type: "dinner",
        restaurant: `Well-reviewed dinner spot in ${destination}`,
        cuisine: "Local favorites",
        estimatedCost: 1600,
        address: `Evening dining area, ${destination}`,
        lat: lat - offset,
        lon: lon + offset,
        recommendation: "Book ahead if travelling on a weekend.",
      },
    ];
  },
  addDays(startDate, offset) {
    const date = startDate ? new Date(startDate) : new Date();
    if (Number.isNaN(date.getTime())) return "";
    date.setDate(date.getDate() + offset);
    return date.toISOString().split("T")[0];
  },
  tryRepairJSON(text) {
    let repaired = text;
    repaired = repaired.replace(/,\s*[\w"]*\s*:?\s*["\[\{]?[^,\]\}]*$/, "");
    const stack = [];
    for (const ch of repaired) {
      if (ch === "{") stack.push("}");
      else if (ch === "[") stack.push("]");
      else if (ch === "}" || ch === "]") stack.pop();
    }
    repaired += stack.reverse().join("");
    try {
      return JSON.parse(repaired);
    } catch {
      console.warn("JSON repair failed, attempting partial extraction");
      const daysMatch = text.match(/"days"\s*:\s*(\[.*)/s);
      if (daysMatch) {
        const daysText = daysMatch[1];
        const daysStack = [];
        let daysRepaired = "";
        for (const ch of daysText) {
          daysRepaired += ch;
          if (ch === "[") daysStack.push("]");
          else if (ch === "{") daysStack.push("}");
          else if (ch === "]" || ch === "}") daysStack.pop();
          if (daysStack.length === 0) break;
        }
        daysRepaired += daysStack.reverse().join("");
        try {
          const days = JSON.parse(daysRepaired);
          const destMatch = text.match(/"destination"\s*:\s*"([^"]+)"/);
          const summMatch = text.match(/"summary"\s*:\s*"([^"]+)"/);
          return {
            destination: destMatch?.[1] || "",
            summary: summMatch?.[1] || "",
            days: days,
            totalEstimatedCost: 0,
          };
        } catch {
          throw new Error("Could not parse AI response");
        }
      }
      throw new Error("Could not parse AI response");
    }
  },
};
