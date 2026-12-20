(function () {
  "use strict";
  const AIChat = {
    storageKey: "trip_planner_ask_ai_messages",
    maxMessages: 8,
    maxPromptMessageChars: 900,
    messages: [],
    isOpen: false,
    isSending: false,
    abortController: null,
    init() {
      if (document.getElementById("aiChatPanel")) return;
      this.load();
      this.inject();
      this.cache();
      this.bind();
      this.renderMessages();
    },
    inject() {
      const wrap = document.createElement("div");
      wrap.innerHTML = `\n                <div class="ai-chat-backdrop" data-ai-chat-close></div>\n                <aside class="ai-chat-panel" id="aiChatPanel" aria-hidden="true" aria-label="Ask AI travel chat">\n                    <header class="ai-chat-header">\n                        <div class="ai-chat-mark" aria-hidden="true">\n                            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">\n                                <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h7"/>\n                                <path d="M17 2v4"/>\n                                <path d="M19 4h-4"/>\n                                <path d="M20 8v3"/>\n                                <path d="M21.5 9.5h-3"/>\n                            </svg>\n                        </div>\n                        <div class="ai-chat-title">\n                            <h2>Ask AI</h2>\n                            <div class="ai-chat-status" id="aiChatStatus" aria-live="polite"></div>\n                        </div>\n                        <div class="ai-chat-actions">\n                            <button type="button" class="ai-chat-icon-btn ai-chat-stop" id="aiChatStop" title="Stop response" aria-label="Stop response">\n                                <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1"/></svg>\n                            </button>\n                            <button type="button" class="ai-chat-icon-btn" id="aiChatNew" title="New chat" aria-label="New chat">\n                                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg>\n                            </button>\n                            <button type="button" class="ai-chat-icon-btn" id="aiChatClear" title="Clear history" aria-label="Clear history">\n                                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>\n                            </button>\n                            <button type="button" class="ai-chat-icon-btn" data-ai-chat-close title="Close" aria-label="Close Ask AI">\n                                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>\n                            </button>\n                        </div>\n                    </header>\n\n                    <main class="ai-chat-messages" id="aiChatMessages" role="log" aria-live="polite" aria-relevant="additions text"></main>\n\n                    <div class="ai-chat-quick" aria-label="Quick prompts">\n                        <button type="button" class="ai-chat-chip" data-ai-prompt="Plan a 3-day Goa trip under a moderate INR budget.">3-day Goa plan</button>\n                        <button type="button" class="ai-chat-chip" data-ai-prompt="Make my current itinerary cheaper without making it boring.">Lower my budget</button>\n                        <button type="button" class="ai-chat-chip" data-ai-prompt="What should I pack for my trip based on the destination and weather?">Packing list</button>\n                        <button type="button" class="ai-chat-chip" data-ai-prompt="Suggest local food, cafes, and authentic experiences for my destination.">Food and local spots</button>\n                    </div>\n\n                    <form class="ai-chat-form" id="aiChatForm">\n                        <div class="ai-chat-input-wrap">\n                            <textarea class="ai-chat-input" id="aiChatInput" rows="1" placeholder="Ask about your trip..." autocomplete="off"></textarea>\n                            <button type="submit" class="ai-chat-send" id="aiChatSend" aria-label="Send message">\n                                <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">\n                                    <path d="m22 2-7 20-4-9-9-4Z"/>\n                                    <path d="M22 2 11 13"/>\n                                </svg>\n                            </button>\n                        </div>\n                    </form>\n                </aside>\n            `;
      document.body.appendChild(wrap);
    },
    cache() {
      this.panel = document.getElementById("aiChatPanel");
      this.backdrop = document.querySelector(".ai-chat-backdrop");
      this.messagesEl = document.getElementById("aiChatMessages");
      this.form = document.getElementById("aiChatForm");
      this.input = document.getElementById("aiChatInput");
      this.sendBtn = document.getElementById("aiChatSend");
      this.status = document.getElementById("aiChatStatus");
      this.stopBtn = document.getElementById("aiChatStop");
      this.newBtn = document.getElementById("aiChatNew");
      this.clearBtn = document.getElementById("aiChatClear");
    },
    bind() {
      document.addEventListener("click", (event) => {
        const opener = event.target.closest("[data-ai-chat-open]");
        if (opener) {
          event.preventDefault();
          this.open();
          return;
        }
        if (event.target.closest("[data-ai-chat-close]")) {
          event.preventDefault();
          this.close();
          return;
        }
        const planAction = event.target.closest("[data-ai-plan-destination]");
        if (planAction) {
          event.preventDefault();
          this.openPlanner(planAction.dataset);
          return;
        }
        const prompt = event.target.closest("[data-ai-prompt]");
        if (prompt) {
          event.preventDefault();
          this.sendPrompt(prompt.dataset.aiPrompt || prompt.textContent.trim());
        }
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && this.isOpen) this.close();
      });
      this.form.addEventListener("submit", (event) => {
        event.preventDefault();
        this.submit();
      });
      this.input.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          this.submit();
        }
      });
      this.input.addEventListener("input", () => this.resizeInput());
      this.stopBtn.addEventListener("click", () => this.stop());
      this.newBtn.addEventListener("click", () => this.resetChat());
      this.clearBtn.addEventListener("click", () => this.resetChat());
    },
    open() {
      this.isOpen = true;
      document.body.classList.add("ai-chat-open");
      this.panel.classList.add("open");
      this.backdrop.classList.add("open");
      this.panel.setAttribute("aria-hidden", "false");
      window.setTimeout(() => this.input.focus(), 120);
      this.notifyLayoutChange();
      this.scrollToBottom();
    },
    close() {
      this.isOpen = false;
      document.body.classList.remove("ai-chat-open");
      this.panel.classList.remove("open");
      this.backdrop.classList.remove("open");
      this.panel.setAttribute("aria-hidden", "true");
      this.notifyLayoutChange();
    },
    resetChat() {
      if (this.isSending) this.stop();
      this.messages = [];
      this.save();
      this.renderMessages();
      this.input.value = "";
      this.resizeInput();
      this.setStatus("Ready");
      this.input.focus();
    },
    sendPrompt(text) {
      if (!text) return;
      this.open();
      this.input.value = text;
      this.resizeInput();
      this.submit();
    },
    async submit() {
      const text = this.input.value.trim();
      if (!text || this.isSending) return;
      this.input.value = "";
      this.resizeInput();
      this.addMessage({ role: "user", content: text });
      this.renderMessages();
      const assistantMessage = { role: "assistant", content: "" };
      this.messages.push(assistantMessage);
      const contentEl = this.appendMessage(assistantMessage, true);
      this.scrollToBottom();
      this.setSending(true);
      try {
        const reply = await this.requestChat((chunk) => {
          assistantMessage.content += chunk;
          this.renderMessageContent(contentEl, assistantMessage.content);
          this.scrollToBottom();
        });
        assistantMessage.content = (
          reply ||
          assistantMessage.content ||
          ""
        ).trim();
        this.renderMessageContent(
          contentEl,
          assistantMessage.content ||
            "I could not generate a response. Please try again.",
        );
      } catch (error) {
        assistantMessage.content = this.friendlyError(error);
        this.renderMessageContent(contentEl, assistantMessage.content);
      } finally {
        contentEl.closest(".ai-chat-message")?.classList.remove("pending");
        this.trimMessages();
        this.save();
        this.setSending(false);
        this.scrollToBottom();
      }
    },
    async requestChat(onChunk) {
      this.abortController = new AbortController();
      const response = await fetch(CONFIG.GROQ_CHAT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: CONFIG.GROQ_CHAT_MODEL || "llama-3.1-8b-instant",
          messages: this.buildMessages(),
          temperature: 0.55,
          max_tokens: 650,
          stream: true,
        }),
        signal: this.abortController.signal,
      });
      if (!response.ok) {
        throw await this.apiError(response);
      }
      if (!response.body) {
        const data = await response.json();
        const text = data.choices?.[0]?.message?.content || "";
        if (text) onChunk(text);
        return text;
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";
      while (true) {
        const { value: value, done: done } = await reader.read();
        buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line || !line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (data === "[DONE]") return fullText;
          try {
            const parsed = JSON.parse(data);
            const token = parsed.choices?.[0]?.delta?.content || "";
            if (token) {
              fullText += token;
              onChunk(token);
            }
          } catch (err) {
            console.warn("Could not parse Groq stream chunk:", err);
          }
        }
        if (done) break;
      }
      return fullText;
    },
    buildMessages() {
      const history = this.messages
        .filter((message) => message.content && message.content.trim())
        .slice(-this.maxMessages)
        .map((message) => ({
          role: message.role,
          content: this.trimPromptText(
            message.content,
            this.maxPromptMessageChars,
          ),
        }));
      return [{ role: "system", content: this.systemPrompt() }, ...history];
    },
    systemPrompt() {
      return `You are Ask AI, the travel concierge inside the Trip Planner.\n\nPurpose:\n- Help users plan trips, refine itineraries, choose activities, understand budgets, prepare packing lists, and discover food/local experiences.\n- Use Indian Rupees (INR) by default unless the user asks for another currency.\n- Use the active website context when it is relevant.\n- Give practical, specific, travel-ready answers with clear next steps.\n- If facts may change, remind the user to verify live prices, opening hours, transport schedules, visa rules, and weather with official/current sources.\n- For emergencies, medical, legal, or safety-critical matters, advise the user to contact local authorities, official tourism support, or qualified professionals.\n- Do not pretend to book, pay, call, or access private accounts.\n- If the request is unclear, ask one short follow-up question.\n- Keep replies concise by default: 4-8 compact bullets or under 120 words unless the user asks for detail.\n\nCurrent website context:\n${this.collectContext()}`;
    },
    trimPromptText(text, maxChars) {
      const value = String(text || "").trim();
      if (value.length <= maxChars) return value;
      return `${value.slice(0, maxChars).trim()}...`;
    },
    collectContext() {
      const lines = [];
      lines.push(
        `Page: ${document.title || "Trip Planner"} (${window.location.pathname.split("/").pop() || "index.html"})`,
      );
      lines.push(
        `Local browser date: ${new Date().toLocaleDateString("en-IN")}`,
      );
      const params = new URLSearchParams(window.location.search);
      if ([...params.keys()].length) {
        lines.push(
          `URL params: ${[...params.entries()].map(([key, value]) => `${key}=${value}`).join(", ")}`,
        );
      }
      this.addInputContext(lines, "Home search", "homeSearchInput");
      this.addInputContext(lines, "Planner destination", "destinationInput");
      this.addInputContext(lines, "Travel days", "numDays");
      this.addInputContext(lines, "Travelers", "numTravelers");
      this.addInputContext(lines, "Start date", "startDate");
      this.addInputContext(lines, "Special requirements", "specialReqs");
      this.addInputContext(lines, "Weather search", "weatherSearchInput");
      this.addInputContext(lines, "Activity search", "actSearchInput");
      this.addTextContext(lines, "Activity location", "actLocText");
      this.addTextContext(lines, "Saved trips count", ".saved-count");
      const budget =
        document.getElementById("budgetSelected")?.textContent?.trim() ||
        document.getElementById("budgetLevel")?.value?.trim();
      if (budget) lines.push(`Budget: ${budget}`);
      const itinerary = this.currentItinerary();
      if (itinerary) {
        const dayCount = Array.isArray(itinerary.days)
          ? itinerary.days.length
          : 0;
        lines.push(
          `Active itinerary: ${itinerary.destination || "Unknown destination"}; ${dayCount} days; ${itinerary.summary || "No summary"}`,
        );
        if (itinerary.params) {
          lines.push(
            `Itinerary settings: travelers=${itinerary.params.travelers || "unknown"}, budget=${itinerary.params.budget || "unknown"}, startDate=${itinerary.params.startDate || "unknown"}`,
          );
        }
        if (Array.isArray(itinerary.days)) {
          itinerary.days.slice(0, 3).forEach((day) => {
            const activities = Array.isArray(day.activities)
              ? day.activities
                  .slice(0, 3)
                  .map((activity) => activity.name)
                  .filter(Boolean)
                  .join(", ")
              : "";
            lines.push(
              `Day ${day.dayNumber || ""}: ${day.theme || "Untitled"}${activities ? `; activities: ${activities}` : ""}`,
            );
          });
        }
        if (itinerary.weather?.summary)
          lines.push(`Weather context: ${itinerary.weather.summary}`);
      }
      return lines.join("\n").slice(0, 2500);
    },
    addInputContext(lines, label, id) {
      const element = document.getElementById(id);
      const value = element?.value?.trim();
      if (value) lines.push(`${label}: ${value}`);
    },
    addTextContext(lines, label, selector) {
      const element =
        selector.startsWith("#") || selector.startsWith(".")
          ? document.querySelector(selector)
          : document.getElementById(selector);
      const value = element?.textContent?.trim();
      if (value) lines.push(`${label}: ${value}`);
    },
    currentItinerary() {
      try {
        const raw = sessionStorage.getItem("currentItinerary");
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    },
    async apiError(response) {
      const fallback = new Error(`groq_http_${response.status}`);
      fallback.status = response.status;
      try {
        const data = await response.json();
        fallback.message = data.error?.message || fallback.message;
      } catch {
        try {
          fallback.message = await response.text();
        } catch {}
      }
      return fallback;
    },
    friendlyError(error) {
      if (error.name === "AbortError")
        return "Stopped. Send another message when you are ready.";
      if (error.message === "missing_groq_key")
        return "Groq API key is missing in js/config.js. Add GROQ_API_KEY to enable Ask AI.";
      if (
        error.status === 401 ||
        /invalid api key|unauthorized/i.test(error.message)
      )
        return "The Groq API key was rejected. Check GROQ_API_KEY in js/config.js.";
      if (error.status === 429 || /rate limit/i.test(error.message))
        return "We are experiencing a temporary issue. Please try again in a little while.";
      if (/failed to fetch|networkerror|cors/i.test(error.message))
        return "The browser could not reach Groq. This can happen from network issues or browser CORS blocking a direct API call.";
      return `Ask AI hit a problem: ${error.message || "Please try again."}`;
    },
    addMessage(message) {
      this.messages.push({
        role: message.role,
        content: message.content,
        createdAt: message.createdAt || new Date().toISOString(),
      });
      this.trimMessages();
      this.save();
    },
    trimMessages() {
      if (this.messages.length > this.maxMessages) {
        this.messages = this.messages.slice(-this.maxMessages);
      }
    },
    renderMessages() {
      this.messagesEl.innerHTML = "";
      if (!this.messages.length) {
        const empty = document.createElement("div");
        empty.className = "ai-chat-empty";
        empty.innerHTML =
          "<strong>Where should we go next?</strong><span>Ask for itinerary ideas, budget changes, packing help, local food, weather-aware plans, or help using this trip planner.</span>";
        this.messagesEl.appendChild(empty);
        return;
      }
      let previousUserMessage = null;
      this.messages.forEach((message) => {
        this.appendMessage(
          message,
          false,
          message.role === "assistant" ? previousUserMessage : null,
        );
        if (message.role === "user") previousUserMessage = message;
      });
      this.scrollToBottom();
    },
    appendMessage(message, pending, actionSourceMessage = null) {
      const item = document.createElement("article");
      item.className = `ai-chat-message ${message.role}${pending ? " pending" : ""}`;
      const bubble = document.createElement("div");
      bubble.className = "ai-chat-bubble";
      const label = document.createElement("div");
      label.className = "ai-chat-label";
      label.textContent = message.role === "user" ? "You" : "Ask AI";
      const content = document.createElement("div");
      content.className = "ai-chat-content";
      this.renderMessageContent(content, message.content || "");
      bubble.appendChild(label);
      bubble.appendChild(content);
      const plannerAction = this.getPlannerAction(message, actionSourceMessage);
      if (plannerAction) {
        bubble.appendChild(this.createPlannerAction(plannerAction));
      }
      item.appendChild(bubble);
      this.messagesEl.appendChild(item);
      return content;
    },
    getPlannerAction(message, actionSourceMessage) {
      if (message.role !== "assistant") return null;
      const source =
        actionSourceMessage || this.findPreviousUserMessage(message);
      return source ? this.extractPlannerDetails(source.content || "") : null;
    },
    findPreviousUserMessage(message) {
      const index = this.messages.indexOf(message);
      if (index <= 0) return null;
      for (let i = index - 1; i >= 0; i--) {
        if (this.messages[i]?.role === "user") return this.messages[i];
      }
      return null;
    },
    createPlannerAction(action) {
      const wrap = document.createElement("div");
      wrap.className = "ai-chat-plan-action";
      const hint = document.createElement("span");
      hint.className = "ai-chat-plan-hint";
      hint.textContent = `Want a full ${action.days ? `${action.days}-day ` : ""}plan for ${action.destination}?`;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ai-chat-plan-btn";
      button.dataset.aiPlanDestination = action.destination;
      if (action.days) button.dataset.aiPlanDays = String(action.days);
      if (action.travelers)
        button.dataset.aiPlanTravelers = String(action.travelers);
      if (action.budget) button.dataset.aiPlanBudget = action.budget;
      if (action.request) button.dataset.aiPlanRequest = action.request;
      button.setAttribute(
        "aria-label",
        `Generate a trip plan for ${action.destination}`,
      );
      const label = document.createElement("span");
      label.textContent = "Generate plan";
      const arrow = document.createElement("span");
      arrow.className = "ai-chat-plan-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "->";
      button.appendChild(label);
      button.appendChild(arrow);
      wrap.appendChild(hint);
      wrap.appendChild(button);
      return wrap;
    },
    openPlanner(dataset) {
      const destination = dataset.aiPlanDestination || "";
      if (!destination) return;
      const params = new URLSearchParams();
      params.set("dest", destination);
      params.set("source", "ask-ai");
      if (dataset.aiPlanDays) params.set("days", dataset.aiPlanDays);
      if (dataset.aiPlanTravelers)
        params.set("travelers", dataset.aiPlanTravelers);
      if (dataset.aiPlanBudget) params.set("budget", dataset.aiPlanBudget);
      if (dataset.aiPlanRequest) params.set("req", dataset.aiPlanRequest);
      window.location.href = `planner.html?${params.toString()}`;
    },
    extractPlannerDetails(text) {
      const compact = text.replace(/\s+/g, " ").trim();
      if (!compact || !this.hasPlannerIntent(compact)) return null;
      const destination = this.extractDestination(compact);
      if (!destination) return null;
      return {
        destination: destination,
        days: this.extractDays(compact),
        travelers: this.extractTravelers(compact),
        budget: this.extractBudget(compact),
        request: this.extractPlannerRequest(compact, destination),
      };
    },
    hasPlannerIntent(text) {
      if (
        /\b(plan|planning|itinerary|tour|holiday|vacation|travel|traveling|travelling|go|going|visit|visiting|explore|fly|flying)\b/i.test(
          text,
        )
      ) {
        return true;
      }
      if (
        /\b(pack|packing|weather|food|restaurant|cafe|cafes|suggest|what should|list|help)\b/i.test(
          text,
        )
      ) {
        return false;
      }
      return /^[a-z][a-z\s-]{1,50}\s+(?:trip|itinerary|tour|holiday|vacation|plan)\b/i.test(
        text,
      );
    },
    extractDestination(text) {
      const patterns = [
        /(?:plan|create|generate|make|build|prepare)\s+(?:me\s+)?(?:a\s+)?(?:\d+\s*-?\s*(?:day|days|week|weeks)\s+)?(?:trip|itinerary|plan|tour|holiday|vacation)\s+(?:to|for|in|around)\s+(.+?)(?=$|[?.!]|(?:\s+(?:under|within|with|for|from|on|by|starting|next|this|tomorrow|today|budget|days?|weeks?|people|persons|travellers|travelers)\b))/i,
        /(?:trip|itinerary|tour|holiday|vacation)\s+(?:to|for|in|around)\s+(.+?)(?=$|[?.!]|(?:\s+(?:under|within|with|for|from|on|by|starting|next|this|tomorrow|today|budget|days?|weeks?|people|persons|travellers|travelers)\b))/i,
        /(?:go(?:ing)?|travel(?:ing|ling)?|visit(?:ing)?|explore|fly(?:ing)?)\s+(?:(?:to|in|around)\s+)?(.+?)(?=$|[?.!]|(?:\s+(?:under|within|with|for|from|on|by|starting|next|this|tomorrow|today|budget|days?|weeks?|people|persons|travellers|travelers)\b))/i,
        /(?:in|for|around)\s+(.+?)\s+(?:trip|itinerary|tour|holiday|vacation|plan)\b/i,
        /(?:plan|create|generate|make|build|prepare)\s+(?:me\s+)?(?:a\s+)?(?:\d+\s*-?\s*(?:day|days|week|weeks)\s+)?(.+?)\s+(?:trip|itinerary|tour|holiday|vacation|plan)\b/i,
        /^(.+?)\s+(?:trip|itinerary|tour|holiday|vacation|plan)\b/i,
      ];
      for (const pattern of patterns) {
        const match = text.match(pattern);
        const destination = match ? this.cleanDestination(match[1]) : "";
        if (destination) return destination;
      }
      return "";
    },
    cleanDestination(value) {
      let destination = value
        .replace(/["'`]/g, "")
        .replace(/^\d+\s*-?\s*(?:day|days|week|weeks)\s+/i, "")
        .replace(/\b(?:trip|itinerary|plan|tour|holiday|vacation)\b.*$/i, "")
        .replace(
          /\s+(?:under|within|with|for|from|on|by|starting|next|this|tomorrow|today|budget|cost|cheap|cheapest|moderate|luxury|family|friends|couple|kids|children)\b.*$/i,
          "",
        )
        .replace(/^(?:to|in|for|around|a|an|the|my|our)\s+/i, "")
        .replace(/[,:;]+$/g, "")
        .trim();
      destination = destination
        .split(/\s+(?:and then|then|after that)\s+/i)[0]
        .trim();
      destination = destination.replace(/\s{2,}/g, " ");
      if (!destination || destination.length < 2 || destination.length > 60)
        return "";
      if (
        /^(me|my|mine|you|your|yours|our|ours|there|somewhere|anywhere|now|next|today|tomorrow|weekend|a place|places|destination|weather|trip|plan)$/i.test(
          destination,
        )
      )
        return "";
      if (
        /\b(destination|weather|based|pack|packing|list|help|suggest)\b/i.test(
          destination,
        )
      )
        return "";
      if (/^\d+$/.test(destination)) return "";
      if (destination.split(/\s+/).length > 6) return "";
      return this.titleCaseDestination(destination);
    },
    titleCaseDestination(destination) {
      if (/[A-Z]/.test(destination) && !/^[A-Z\s-]+$/.test(destination))
        return destination;
      return destination
        .toLowerCase()
        .replace(/\b[a-z]/g, (char) => char.toUpperCase())
        .replace(/\b(Usa|Uk|Uae|Eu)\b/g, (word) => word.toUpperCase());
    },
    extractDays(text) {
      const daysMatch = text.match(/\b(\d{1,2})\s*-?\s*(?:day|days)\b/i);
      if (daysMatch) return this.clampNumber(daysMatch[1], 1, 14);
      const weeksMatch = text.match(/\b(\d{1,2})\s*-?\s*(?:week|weeks)\b/i);
      if (weeksMatch) return this.clampNumber(Number(weeksMatch[1]) * 7, 1, 14);
      return "";
    },
    extractTravelers(text) {
      const match = text.match(
        /\b(\d{1,2})\s*(?:people|persons|travellers|travelers|adults|friends|guests)\b/i,
      );
      return match ? this.clampNumber(match[1], 1, 20) : "";
    },
    extractBudget(text) {
      if (/\b(luxury|premium|high end|expensive)\b/i.test(text))
        return "luxury";
      if (/\b(moderate|mid range|balanced)\b/i.test(text)) return "moderate";
      if (/\b(cheap|budget|low cost|affordable|save money)\b/i.test(text))
        return "budget";
      return "";
    },
    extractPlannerRequest(text, destination) {
      const simple = new RegExp(
        `^\\s*(?:plan|create|generate|make|build)?\\s*(?:a\\s+)?(?:\\d+\\s*(?:day|days)\\s+)?(?:trip|itinerary|plan)?\\s*(?:to|for|in|around)?\\s*${this.escapeRegExp(destination)}\\s*(?:trip|itinerary|plan)?\\s*$`,
        "i",
      );
      if (simple.test(text)) return "";
      return text.slice(0, 160);
    },
    clampNumber(value, min, max) {
      const number = parseInt(value, 10);
      if (!Number.isFinite(number)) return "";
      return Math.max(min, Math.min(max, number));
    },
    escapeRegExp(text) {
      return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    },
    renderMessageContent(element, text) {
      const value = text || "";
      element.innerHTML = value.trim() ? this.markdownToHtml(value) : "";
    },
    markdownToHtml(text) {
      const blocks = [];
      const lines = text.replace(/\r\n?/g, "\n").trim().split("\n");
      let paragraph = [];
      let list = null;
      let codeBlock = null;
      const flushParagraph = () => {
        if (!paragraph.length) return;
        blocks.push(`<p>${this.inlineMarkdown(paragraph.join(" "))}</p>`);
        paragraph = [];
      };
      const flushList = () => {
        if (!list) return;
        const items = list.items
          .map((item) => `<li>${this.inlineMarkdown(item)}</li>`)
          .join("");
        blocks.push(`<${list.type}>${items}</${list.type}>`);
        list = null;
      };
      const flushCodeBlock = () => {
        if (!codeBlock) return;
        blocks.push(
          `<pre><code>${this.escapeHtml(codeBlock.join("\n"))}</code></pre>`,
        );
        codeBlock = null;
      };
      lines.forEach((rawLine) => {
        const line = rawLine.trim();
        if (line.startsWith("```")) {
          if (codeBlock) {
            flushCodeBlock();
          } else {
            flushParagraph();
            flushList();
            codeBlock = [];
          }
          return;
        }
        if (codeBlock) {
          codeBlock.push(rawLine);
          return;
        }
        if (!line) {
          flushParagraph();
          flushList();
          return;
        }
        const heading = line.match(/^(#{1,3})\s+(.+)$/);
        if (heading) {
          flushParagraph();
          flushList();
          const level = Math.min(heading[1].length + 2, 4);
          blocks.push(
            `<h${level}>${this.inlineMarkdown(heading[2])}</h${level}>`,
          );
          return;
        }
        const unordered = line.match(/^[-*\u2022]\s+(.+)$/);
        const ordered = line.match(/^\d+[.)]\s+(.+)$/);
        if (unordered || ordered) {
          flushParagraph();
          const type = unordered ? "ul" : "ol";
          if (!list || list.type !== type) {
            flushList();
            list = { type: type, items: [] };
          }
          list.items.push(unordered ? unordered[1] : ordered[1]);
          return;
        }
        flushList();
        paragraph.push(line);
      });
      flushCodeBlock();
      flushParagraph();
      flushList();
      return blocks.join("");
    },
    inlineMarkdown(text) {
      return this.escapeHtml(text)
        .split(/(`[^`]*`)/g)
        .map((part) => {
          if (part.startsWith("`") && part.endsWith("`")) {
            return `<code>${part.slice(1, -1)}</code>`;
          }
          return part
            .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
            .replace(/__([^_]+)__/g, "<strong>$1</strong>")
            .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>")
            .replace(/(^|[^_])_([^_\n]+)_/g, "$1<em>$2</em>")
            .replace(
              /(https?:\/\/[^\s<]+)/g,
              '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>',
            );
        })
        .join("");
    },
    escapeHtml(text) {
      return String(text).replace(
        /[&<>"']/g,
        (char) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[char],
      );
    },
    setSending(isSending) {
      this.isSending = isSending;
      this.sendBtn.disabled = isSending;
      this.panel.classList.toggle("is-thinking", isSending);
      this.setStatus(isSending ? "Thinking" : "Ready");
      if (!isSending) this.abortController = null;
    },
    setStatus(text) {
      this.status.textContent = text;
    },
    stop() {
      if (this.abortController) this.abortController.abort();
    },
    resizeInput() {
      this.input.style.height = "auto";
      this.input.style.height = `${Math.min(this.input.scrollHeight, 132)}px`;
    },
    scrollToBottom() {
      window.requestAnimationFrame(() => {
        this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
      });
    },
    notifyLayoutChange() {
      window.setTimeout(() => {
        window.dispatchEvent(new Event("resize"));
      }, 260);
    },
    load() {
      try {
        const stored = localStorage.getItem(this.storageKey);
        const parsed = stored ? JSON.parse(stored) : [];
        this.messages = Array.isArray(parsed)
          ? parsed.filter(
              (message) =>
                ["user", "assistant"].includes(message.role) &&
                typeof message.content === "string",
            )
          : [];
        this.trimMessages();
      } catch {
        this.messages = [];
      }
    },
    save() {
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(this.messages));
      } catch (error) {
        console.warn("Could not save Ask AI history:", error);
      }
    },
  };
  window.AIChat = AIChat;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => AIChat.init());
  } else {
    AIChat.init();
  }
})();
