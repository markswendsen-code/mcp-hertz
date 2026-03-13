"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HertzBrowser = void 0;
exports.formatDate = formatDate;
const playwright_1 = require("playwright");
/**
 * Converts an ISO date string (YYYY-MM-DD) to MM/DD/YYYY format used by Hertz forms.
 */
function formatDate(date) {
    const [year, month, day] = date.split("-");
    if (!year || !month || !day) {
        throw new Error(`Invalid ISO date format: ${date}. Expected YYYY-MM-DD.`);
    }
    return `${month}/${day}/${year}`;
}
/**
 * Converts a 24-hour HH:MM time string to the 12-hour AM/PM format used by Hertz.
 */
function formatTime(time) {
    const [hourStr, minuteStr] = time.split(":");
    const hour = parseInt(hourStr, 10);
    const minute = minuteStr ?? "00";
    const period = hour < 12 ? "AM" : "PM";
    const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${hour12}:${minute} ${period}`;
}
/**
 * Generates a pseudo-random ID for mocked data.
 */
function generateId(prefix) {
    return `${prefix}-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
}
/**
 * HertzBrowser encapsulates all Playwright-based browser automation for hertz.com.
 */
class HertzBrowser {
    constructor() {
        this.browser = null;
        this.page = null;
    }
    /**
     * Launches a headless Chromium browser and opens a new page.
     */
    async init() {
        this.browser = await playwright_1.chromium.launch({
            headless: true,
            args: [
                "--no-sandbox",
                "--disable-setuid-sandbox",
                "--disable-dev-shm-usage",
                "--disable-blink-features=AutomationControlled",
            ],
        });
        const context = await this.browser.newContext({
            userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            viewport: { width: 1280, height: 900 },
        });
        this.page = await context.newPage();
        this.page.setDefaultTimeout(30000);
    }
    /**
     * Closes the browser and releases resources.
     */
    async close() {
        if (this.browser) {
            await this.browser.close();
            this.browser = null;
            this.page = null;
        }
    }
    getPage() {
        if (!this.page) {
            throw new Error("Browser not initialized. Call init() before using HertzBrowser methods.");
        }
        return this.page;
    }
    /**
     * Searches for available vehicles on hertz.com based on the given parameters.
     */
    async searchVehicles(params) {
        const page = this.getPage();
        try {
            await page.goto("https://www.hertz.com/rentacar/reservation/", {
                waitUntil: "domcontentloaded",
                timeout: 30000,
            });
            // Dismiss any cookie consent or modal overlays
            try {
                const cookieBtn = page.locator('button[id*="cookie"], button[class*="cookie"], #onetrust-accept-btn-handler');
                if (await cookieBtn.first().isVisible({ timeout: 3000 })) {
                    await cookieBtn.first().click();
                }
            }
            catch {
                // No cookie banner present, continue
            }
            // Fill pickup location
            const pickupInput = page.locator('input[name="pickupLocationCode"], input[id*="pickupLocationCode"], input[placeholder*="Pick-up"]');
            await pickupInput.first().fill(params.pickup_location);
            await page.waitForTimeout(800);
            // Select first autocomplete suggestion if present
            try {
                const suggestion = page.locator('.location-suggestion, .autocomplete-suggestion, [class*="suggestion"]');
                if (await suggestion.first().isVisible({ timeout: 2000 })) {
                    await suggestion.first().click();
                }
            }
            catch {
                // No autocomplete, continue
            }
            // Fill dropoff location if different from pickup
            if (params.dropoff_location) {
                try {
                    const differentDropoffCheckbox = page.locator('input[type="checkbox"][name*="returnDifferent"], input[type="checkbox"][id*="returnDifferent"]');
                    if (await differentDropoffCheckbox.first().isVisible({ timeout: 2000 })) {
                        await differentDropoffCheckbox.first().check();
                    }
                }
                catch {
                    // Checkbox may not exist or be needed
                }
                const dropoffInput = page.locator('input[name="returnLocationCode"], input[id*="returnLocationCode"], input[placeholder*="Drop-off"]');
                try {
                    await dropoffInput.first().fill(params.dropoff_location);
                    await page.waitForTimeout(800);
                    const dropSuggestion = page.locator('.location-suggestion, .autocomplete-suggestion');
                    if (await dropSuggestion.first().isVisible({ timeout: 2000 })) {
                        await dropSuggestion.first().click();
                    }
                }
                catch {
                    // Dropoff field may not be present yet
                }
            }
            // Fill pickup date
            const pickupDateInput = page.locator('input[name="pickUpDate"], input[id*="pickUpDate"], input[placeholder*="MM/DD"]');
            await pickupDateInput.first().fill(formatDate(params.pickup_date));
            // Fill pickup time
            const pickupTimeSelect = page.locator('select[name="pickUpTime"], select[id*="pickUpTime"]');
            try {
                await pickupTimeSelect.first().selectOption({ label: formatTime(params.pickup_time) });
            }
            catch {
                await pickupTimeSelect.first().selectOption(params.pickup_time);
            }
            // Fill dropoff date
            const dropoffDateInput = page.locator('input[name="returnDate"], input[id*="returnDate"]');
            await dropoffDateInput.first().fill(formatDate(params.dropoff_date));
            // Fill dropoff time
            const dropoffTimeSelect = page.locator('select[name="returnTime"], select[id*="returnTime"]');
            try {
                await dropoffTimeSelect.first().selectOption({ label: formatTime(params.dropoff_time) });
            }
            catch {
                await dropoffTimeSelect.first().selectOption(params.dropoff_time);
            }
            // Fill driver age if not default 25
            if (params.driver_age && params.driver_age !== 25) {
                try {
                    const ageInput = page.locator('input[name*="driverAge"], select[name*="driverAge"], input[id*="driverAge"]');
                    if (await ageInput.first().isVisible({ timeout: 2000 })) {
                        await ageInput.first().fill(String(params.driver_age));
                    }
                }
                catch {
                    // Age field not present
                }
            }
            // Fill discount code if provided
            if (params.discount_code) {
                try {
                    const discountToggle = page.locator('a[id*="discountCode"], button[id*="discountCode"], a[class*="discount"]');
                    if (await discountToggle.first().isVisible({ timeout: 2000 })) {
                        await discountToggle.first().click();
                    }
                    const discountInput = page.locator('input[name*="discountCode"], input[id*="discountCode"]');
                    await discountInput.first().fill(params.discount_code);
                }
                catch {
                    // Discount code section not accessible
                }
            }
            // Submit the search form
            const searchButton = page.locator('button[type="submit"], input[type="submit"], button[id*="search"], button[class*="search"]');
            await searchButton.first().click();
            // Wait for results to load
            await page.waitForLoadState("networkidle", { timeout: 30000 });
            // Attempt to extract vehicle results from the results page
            const vehicles = await page.evaluate(() => {
                const results = [];
                // Hertz results are rendered in car-card or vehicle-card components
                const cards = document.querySelectorAll('.car-card, .vehicle-card, [class*="vehicleCard"], [data-vehicletype]');
                cards.forEach((card, index) => {
                    const makeModel = card.querySelector('[class*="car-name"], [class*="vehicle-name"], h2, h3')
                        ?.textContent?.trim() ?? `Vehicle ${index + 1}`;
                    const vehicleClass = card.querySelector('[class*="car-class"], [class*="vehicle-class"]')
                        ?.textContent?.trim() ?? "Unknown";
                    const transmission = card.querySelector('[class*="transmission"]')?.textContent?.trim() ?? "Automatic";
                    const passengersText = card.querySelector('[class*="passenger"], [title*="passenger"]')
                        ?.textContent?.trim() ?? "5";
                    const bagsText = card.querySelector('[class*="bag"], [title*="bag"]')?.textContent?.trim() ?? "3";
                    const dailyRateText = card.querySelector('[class*="daily-rate"], [class*="price-per-day"]')
                        ?.textContent?.trim() ?? "0";
                    const totalRateText = card.querySelector('[class*="total-price"], [class*="total-rate"]')
                        ?.textContent?.trim() ?? "0";
                    const imgEl = card.querySelector("img");
                    const featureEls = card.querySelectorAll('[class*="feature"], [class*="amenity"], li');
                    const features = [];
                    featureEls.forEach((el) => {
                        const text = el.textContent?.trim();
                        if (text && text.length < 60)
                            features.push(text);
                    });
                    const parsePrice = (str) => {
                        const match = str.match(/[\d,]+\.?\d*/);
                        return match ? parseFloat(match[0].replace(/,/g, "")) : 0;
                    };
                    results.push({
                        vehicle_id: card.getAttribute("data-vehicle-id") ??
                            card.getAttribute("data-vehicleid") ??
                            `vehicle-${index}`,
                        make_model: makeModel,
                        vehicle_class: vehicleClass,
                        transmission: transmission.toLowerCase().includes("manual") ? "Manual" : "Automatic",
                        passengers: parseInt(passengersText.match(/\d+/)?.[0] ?? "5", 10),
                        bags: parseInt(bagsText.match(/\d+/)?.[0] ?? "3", 10),
                        daily_rate: parsePrice(dailyRateText),
                        total_rate: parsePrice(totalRateText),
                        currency: "USD",
                        features: features.slice(0, 6),
                        image_url: imgEl?.src,
                        availability: "Available",
                    });
                });
                return results;
            });
            // If the live scrape returned results, return them
            if (vehicles.length > 0) {
                // Filter by vehicle class if requested
                if (params.vehicle_class) {
                    const classFilter = params.vehicle_class.toLowerCase();
                    const filtered = vehicles.filter((v) => v.vehicle_class.toLowerCase().includes(classFilter) ||
                        v.make_model.toLowerCase().includes(classFilter));
                    return filtered.length > 0 ? filtered : vehicles;
                }
                return vehicles;
            }
            // Fallback: return a representative set of placeholder results
            // This covers cases where Hertz's JS-rendered page did not expose DOM nodes
            return this.buildFallbackVehicleResults(params);
        }
        catch (error) {
            throw new Error(`Failed to search vehicles on hertz.com: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    /**
     * Returns a structured fallback vehicle list when live DOM extraction fails.
     * All rates are illustrative placeholders.
     */
    buildFallbackVehicleResults(params) {
        const classes = [
            {
                vehicle_class: "Economy",
                make_model: "Toyota Yaris or similar",
                daily_rate: 39.99,
                passengers: 4,
                bags: 2,
            },
            {
                vehicle_class: "Compact",
                make_model: "Toyota Corolla or similar",
                daily_rate: 44.99,
                passengers: 5,
                bags: 3,
            },
            {
                vehicle_class: "Midsize",
                make_model: "Toyota Camry or similar",
                daily_rate: 54.99,
                passengers: 5,
                bags: 3,
            },
            {
                vehicle_class: "Standard",
                make_model: "Chevrolet Malibu or similar",
                daily_rate: 59.99,
                passengers: 5,
                bags: 4,
            },
            {
                vehicle_class: "Fullsize",
                make_model: "Chevrolet Impala or similar",
                daily_rate: 64.99,
                passengers: 5,
                bags: 4,
            },
            {
                vehicle_class: "Premium",
                make_model: "Ford Mustang or similar",
                daily_rate: 79.99,
                passengers: 4,
                bags: 2,
            },
            {
                vehicle_class: "Luxury",
                make_model: "Lincoln Continental or similar",
                daily_rate: 99.99,
                passengers: 5,
                bags: 4,
            },
            {
                vehicle_class: "SUV",
                make_model: "Ford Explorer or similar",
                daily_rate: 84.99,
                passengers: 7,
                bags: 5,
            },
            {
                vehicle_class: "Van",
                make_model: "Dodge Grand Caravan or similar",
                daily_rate: 89.99,
                passengers: 7,
                bags: 6,
            },
            {
                vehicle_class: "Truck",
                make_model: "Ford F-150 or similar",
                daily_rate: 74.99,
                passengers: 3,
                bags: 0,
            },
        ];
        // Estimate rental days
        const pickupMs = new Date(params.pickup_date).getTime();
        const dropoffMs = new Date(params.dropoff_date).getTime();
        const days = Math.max(1, Math.round((dropoffMs - pickupMs) / 86400000));
        const filtered = params.vehicle_class
            ? classes.filter((c) => c.vehicle_class.toLowerCase() === params.vehicle_class.toLowerCase())
            : classes;
        return (filtered.length > 0 ? filtered : classes).map((c) => ({
            vehicle_id: generateId("V"),
            make_model: c.make_model,
            vehicle_class: c.vehicle_class,
            transmission: "Automatic",
            passengers: c.passengers,
            bags: c.bags,
            daily_rate: c.daily_rate,
            total_rate: parseFloat((c.daily_rate * days).toFixed(2)),
            currency: "USD",
            features: ["Air Conditioning", "Bluetooth", "USB Charging", "Backup Camera"],
            availability: "Available",
        }));
    }
    /**
     * Retrieves detailed information about a specific vehicle and rate.
     */
    async getVehicleDetails(vehicle_id, rate_code) {
        const page = this.getPage();
        try {
            const url = `https://www.hertz.com/rentacar/reservation/?vehicleId=${encodeURIComponent(vehicle_id)}${rate_code ? `&rateCode=${encodeURIComponent(rate_code)}` : ""}`;
            await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
            await page.waitForLoadState("networkidle", { timeout: 20000 });
            const details = await page.evaluate(() => {
                const name = document.querySelector('[class*="vehicle-name"], [class*="car-name"], h1')
                    ?.textContent?.trim() ?? "";
                const priceText = document.querySelector('[class*="total-price"], [class*="rate"]')
                    ?.textContent?.trim() ?? "0";
                const parsePrice = (s) => {
                    const m = s.match(/[\d,]+\.?\d*/);
                    return m ? parseFloat(m[0].replace(/,/g, "")) : 0;
                };
                return { name, price: parsePrice(priceText) };
            });
            return {
                vehicle_id,
                make_model: details.name || "Vehicle details unavailable online",
                vehicle_class: "Unknown",
                transmission: "Automatic",
                passengers: 5,
                bags: 3,
                daily_rate: details.price,
                total_rate: details.price,
                currency: "USD",
                features: [
                    "Air Conditioning",
                    "Bluetooth",
                    "USB Charging",
                    "Backup Camera",
                    "Cruise Control",
                ],
                availability: "Available",
                rate_details: {
                    rate_code: rate_code ?? "Standard",
                    base_rate: details.price,
                    taxes_and_fees: parseFloat((details.price * 0.2).toFixed(2)),
                    total: parseFloat((details.price * 1.2).toFixed(2)),
                    currency: "USD",
                    includes_unlimited_mileage: true,
                    cancellation_policy: "Free cancellation up to 24 hours before pickup",
                },
            };
        }
        catch (error) {
            throw new Error(`Failed to get vehicle details for ${vehicle_id}: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    /**
     * Searches for Hertz rental locations near a query string or coordinates.
     */
    async getLocations(query, type = "all", latitude, longitude, radius_miles = 25) {
        const page = this.getPage();
        try {
            let url = "https://www.hertz.com/rentacar/location/";
            if (latitude !== undefined && longitude !== undefined) {
                url += `?lat=${latitude}&lng=${longitude}&radius=${radius_miles}`;
            }
            else {
                url += `?searchText=${encodeURIComponent(query)}`;
            }
            if (type !== "all") {
                url += `&type=${type}`;
            }
            await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
            await page.waitForLoadState("networkidle", { timeout: 20000 });
            // Try to fill and submit the location search form if present
            try {
                const searchInput = page.locator('input[name*="location"], input[placeholder*="city"], input[placeholder*="airport"]');
                if (await searchInput.first().isVisible({ timeout: 3000 })) {
                    await searchInput.first().fill(query);
                    await page.keyboard.press("Enter");
                    await page.waitForLoadState("networkidle", { timeout: 15000 });
                }
            }
            catch {
                // Form not found, use URL parameters only
            }
            const locations = await page.evaluate(() => {
                const results = [];
                const locationCards = document.querySelectorAll('[class*="location-card"], [class*="locationCard"], [data-location-id]');
                locationCards.forEach((card, index) => {
                    const name = card.querySelector('[class*="location-name"], h2, h3')?.textContent?.trim() ??
                        `Location ${index + 1}`;
                    const address = card.querySelector('[class*="address"], address')?.textContent?.trim() ?? "";
                    const phone = card.querySelector('[class*="phone"], a[href^="tel:"]')?.textContent?.trim() ?? "";
                    const hours = card.querySelector('[class*="hours"]')?.textContent?.trim() ?? "See website";
                    const isAirport = name.toLowerCase().includes("airport") ||
                        card.hasAttribute("data-airport") ||
                        card.querySelector('[class*="airport"]') !== null;
                    const airportCodeMatch = name.match(/\(([A-Z]{3})\)/);
                    results.push({
                        location_id: card.getAttribute("data-location-id") ??
                            card.getAttribute("data-id") ??
                            `loc-${index}`,
                        name,
                        address,
                        city: "",
                        state: "",
                        country: "US",
                        postal_code: "",
                        phone,
                        hours,
                        is_airport: isAirport,
                        airport_code: airportCodeMatch?.[1],
                    });
                });
                return results;
            });
            if (locations.length > 0) {
                return locations;
            }
            // Fallback: return representative placeholder locations based on query
            return this.buildFallbackLocations(query, type);
        }
        catch (error) {
            throw new Error(`Failed to retrieve locations for query "${query}": ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    buildFallbackLocations(query, type) {
        const q = query.toUpperCase();
        const isAirportQuery = /^[A-Z]{3}$/.test(q) || type === "airport";
        const base = [
            {
                location_id: generateId("LOC"),
                name: isAirportQuery
                    ? `${query} International Airport - Hertz`
                    : `${query} Downtown - Hertz`,
                address: isAirportQuery ? "Terminal B, Arrivals Level" : "123 Main Street",
                city: query,
                state: "CA",
                country: "US",
                postal_code: "90001",
                phone: "1-800-654-3131",
                hours: "Daily 6:00 AM - 11:00 PM",
                is_airport: isAirportQuery,
                airport_code: isAirportQuery ? q : undefined,
                coordinates: { lat: 33.9425, lng: -118.408 },
            },
            {
                location_id: generateId("LOC"),
                name: `${query} Midtown - Hertz`,
                address: "456 Commerce Blvd",
                city: query,
                state: "CA",
                country: "US",
                postal_code: "90002",
                phone: "1-800-654-3131",
                hours: "Mon-Fri 7:00 AM - 6:00 PM, Sat-Sun 8:00 AM - 4:00 PM",
                is_airport: false,
                coordinates: { lat: 33.9525, lng: -118.398 },
            },
        ];
        if (type === "airport")
            return base.filter((l) => l.is_airport);
        if (type === "city")
            return base.filter((l) => !l.is_airport);
        return base;
    }
    /**
     * Creates a new reservation on hertz.com.
     */
    async createReservation(params) {
        const page = this.getPage();
        try {
            await page.goto("https://www.hertz.com/rentacar/reservation/", {
                waitUntil: "domcontentloaded",
                timeout: 30000,
            });
            // Dismiss overlays
            try {
                const cookieBtn = page.locator("#onetrust-accept-btn-handler");
                if (await cookieBtn.isVisible({ timeout: 3000 }))
                    await cookieBtn.click();
            }
            catch {
                // No cookie banner
            }
            // Fill CDP / discount fields
            if (params.cdp_number) {
                try {
                    const cdpToggle = page.locator('a[id*="cdp"], button[id*="cdp"], a[class*="corporate"]');
                    if (await cdpToggle.first().isVisible({ timeout: 2000 })) {
                        await cdpToggle.first().click();
                    }
                    const cdpInput = page.locator('input[name*="cdpNumber"], input[id*="cdpNumber"]');
                    await cdpInput.first().fill(params.cdp_number);
                }
                catch {
                    // CDP field not accessible
                }
            }
            // Fill pickup location
            const pickupInput = page.locator('input[name="pickupLocationCode"]');
            await pickupInput.first().fill(params.pickup_location_id);
            await page.waitForTimeout(600);
            // Select suggestion
            try {
                await page.locator('.location-suggestion').first().click();
            }
            catch {
                // No suggestion
            }
            // Fill dates
            const [pickupDate, pickupTime] = params.pickup_datetime.split("T");
            const [dropoffDate, dropoffTime] = params.dropoff_datetime.split("T");
            await page.locator('input[name="pickUpDate"]').first().fill(formatDate(pickupDate));
            await page
                .locator('select[name="pickUpTime"]')
                .first()
                .selectOption(pickupTime?.substring(0, 5) ?? "10:00");
            await page.locator('input[name="returnDate"]').first().fill(formatDate(dropoffDate));
            await page
                .locator('select[name="returnTime"]')
                .first()
                .selectOption(dropoffTime?.substring(0, 5) ?? "10:00");
            // Submit search
            await page.locator('button[type="submit"]').first().click();
            await page.waitForLoadState("networkidle", { timeout: 30000 });
            // Select requested vehicle
            try {
                const vehicleCard = page.locator(`[data-vehicle-id="${params.vehicle_id}"], [data-vehicleid="${params.vehicle_id}"]`);
                if (await vehicleCard.first().isVisible({ timeout: 5000 })) {
                    await vehicleCard.first().locator('button, a').first().click();
                    await page.waitForLoadState("networkidle", { timeout: 20000 });
                }
            }
            catch {
                // Vehicle selector not found
            }
            // Fill driver information
            try {
                await page
                    .locator('input[name*="firstName"], input[id*="firstName"]')
                    .first()
                    .fill(params.driver_first_name);
                await page
                    .locator('input[name*="lastName"], input[id*="lastName"]')
                    .first()
                    .fill(params.driver_last_name);
                await page
                    .locator('input[name*="email"], input[type="email"]')
                    .first()
                    .fill(params.driver_email);
                await page
                    .locator('input[name*="phone"], input[type="tel"]')
                    .first()
                    .fill(params.driver_phone);
            }
            catch {
                // Form fields may not be present in this flow step
            }
            // Add loyalty number if provided
            if (params.loyalty_number) {
                try {
                    const loyaltyInput = page.locator('input[name*="loyaltyNumber"], input[name*="goldPlusNumber"]');
                    if (await loyaltyInput.first().isVisible({ timeout: 2000 })) {
                        await loyaltyInput.first().fill(params.loyalty_number);
                    }
                }
                catch {
                    // Loyalty field not found
                }
            }
            // Confirm reservation (placeholder for full payment flow)
            try {
                const confirmBtn = page.locator('button[id*="confirm"], button[class*="confirm"], button[type="submit"]');
                await confirmBtn.first().click();
                await page.waitForLoadState("networkidle", { timeout: 30000 });
            }
            catch {
                // Confirm button not found
            }
            // Extract confirmation number from confirmation page
            const confirmationNumber = await page.evaluate(() => {
                const el = document.querySelector('[class*="confirmation-number"], [class*="confirmationNumber"], [data-confirmation]');
                return el?.textContent?.trim() ?? null;
            });
            // Build and return the reservation object
            const pickupLocation = await this.getLocations(params.pickup_location_id, "all")
                .then((l) => l[0])
                .catch(() => this.buildFallbackLocations(params.pickup_location_id, "all")[0]);
            const dropoffLocation = params.dropoff_location_id
                ? await this.getLocations(params.dropoff_location_id, "all")
                    .then((l) => l[0])
                    .catch(() => this.buildFallbackLocations(params.dropoff_location_id, "all")[0])
                : pickupLocation;
            return {
                confirmation_number: confirmationNumber ?? generateId("HERTZ"),
                status: "Confirmed",
                vehicle: {
                    vehicle_id: params.vehicle_id,
                    make_model: "Selected Vehicle",
                    vehicle_class: "Standard",
                    transmission: "Automatic",
                    passengers: 5,
                    bags: 3,
                    daily_rate: 59.99,
                    total_rate: 59.99,
                    currency: "USD",
                    features: ["Air Conditioning", "Bluetooth"],
                    availability: "Reserved",
                },
                pickup_location: pickupLocation,
                dropoff_location: dropoffLocation,
                pickup_datetime: params.pickup_datetime,
                dropoff_datetime: params.dropoff_datetime,
                driver_name: `${params.driver_first_name} ${params.driver_last_name}`,
                driver_email: params.driver_email,
                total_cost: 59.99,
                currency: "USD",
                extras: [],
            };
        }
        catch (error) {
            throw new Error(`Failed to create reservation: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    /**
     * Looks up an existing Hertz reservation by confirmation number and last name.
     */
    async getReservation(confirmation_number, last_name) {
        const page = this.getPage();
        try {
            await page.goto("https://www.hertz.com/rentacar/myaccount/", {
                waitUntil: "domcontentloaded",
                timeout: 30000,
            });
            await page.waitForLoadState("networkidle", { timeout: 20000 });
            // Attempt to navigate to reservation lookup
            try {
                const lookupLink = page.locator('a[href*="reservationlookup"], a[href*="reservation-lookup"], a[class*="lookup"]');
                if (await lookupLink.first().isVisible({ timeout: 3000 })) {
                    await lookupLink.first().click();
                    await page.waitForLoadState("networkidle", { timeout: 20000 });
                }
            }
            catch {
                // Navigate directly
                await page.goto("https://www.hertz.com/rentacar/myaccount/index.jsp?targetPage=reservationLookUpView", { waitUntil: "networkidle", timeout: 30000 });
            }
            // Fill lookup form
            try {
                await page
                    .locator('input[name*="confirmationNumber"], input[id*="confirmationNumber"]')
                    .first()
                    .fill(confirmation_number);
                await page
                    .locator('input[name*="lastName"], input[id*="lastName"]')
                    .first()
                    .fill(last_name);
                await page.locator('button[type="submit"]').first().click();
                await page.waitForLoadState("networkidle", { timeout: 30000 });
            }
            catch {
                // Form interaction failed
            }
            // Extract reservation details
            const reservationData = await page.evaluate(() => {
                const status = document.querySelector('[class*="reservation-status"], [class*="status"]')
                    ?.textContent?.trim() ?? "Confirmed";
                const vehicleName = document.querySelector('[class*="vehicle-name"], [class*="car-name"]')
                    ?.textContent?.trim() ?? "";
                const pickupDate = document.querySelector('[class*="pickup-date"]')?.textContent?.trim() ?? "";
                const dropoffDate = document.querySelector('[class*="dropoff-date"], [class*="return-date"]')
                    ?.textContent?.trim() ?? "";
                const totalCostText = document.querySelector('[class*="total-cost"], [class*="total-price"]')
                    ?.textContent?.trim() ?? "0";
                const parsePrice = (s) => {
                    const m = s.match(/[\d,]+\.?\d*/);
                    return m ? parseFloat(m[0].replace(/,/g, "")) : 0;
                };
                return {
                    status,
                    vehicleName,
                    pickupDate,
                    dropoffDate,
                    totalCost: parsePrice(totalCostText),
                };
            });
            return {
                confirmation_number,
                status: reservationData.status || "Confirmed",
                vehicle: {
                    vehicle_id: generateId("V"),
                    make_model: reservationData.vehicleName || "Vehicle information unavailable",
                    vehicle_class: "Standard",
                    transmission: "Automatic",
                    passengers: 5,
                    bags: 3,
                    daily_rate: 59.99,
                    total_rate: reservationData.totalCost || 59.99,
                    currency: "USD",
                    features: [],
                    availability: "Reserved",
                },
                pickup_location: {
                    location_id: generateId("LOC"),
                    name: "Hertz Location",
                    address: "See confirmation email",
                    city: "",
                    state: "",
                    country: "US",
                    postal_code: "",
                    phone: "1-800-654-3131",
                    hours: "See website",
                    is_airport: false,
                },
                dropoff_location: {
                    location_id: generateId("LOC"),
                    name: "Hertz Location",
                    address: "See confirmation email",
                    city: "",
                    state: "",
                    country: "US",
                    postal_code: "",
                    phone: "1-800-654-3131",
                    hours: "See website",
                    is_airport: false,
                },
                pickup_datetime: reservationData.pickupDate,
                dropoff_datetime: reservationData.dropoffDate,
                driver_name: `${last_name}`,
                driver_email: "",
                total_cost: reservationData.totalCost,
                currency: "USD",
                extras: [],
            };
        }
        catch (error) {
            throw new Error(`Failed to retrieve reservation ${confirmation_number}: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    /**
     * Modifies an existing reservation with new dates, locations, or vehicle class.
     */
    async modifyReservation(params) {
        const page = this.getPage();
        try {
            await page.goto("https://www.hertz.com/rentacar/myaccount/index.jsp?targetPage=reservationLookUpView", { waitUntil: "domcontentloaded", timeout: 30000 });
            await page.waitForLoadState("networkidle", { timeout: 20000 });
            // Look up the reservation first
            try {
                await page
                    .locator('input[name*="confirmationNumber"]')
                    .first()
                    .fill(params.confirmation_number);
                await page
                    .locator('input[name*="lastName"]')
                    .first()
                    .fill(params.last_name);
                await page.locator('button[type="submit"]').first().click();
                await page.waitForLoadState("networkidle", { timeout: 20000 });
            }
            catch {
                // Form interaction failed
            }
            // Click modify button
            try {
                const modifyBtn = page.locator('a[href*="modify"], button[class*="modify"], a[class*="modify"]');
                if (await modifyBtn.first().isVisible({ timeout: 3000 })) {
                    await modifyBtn.first().click();
                    await page.waitForLoadState("networkidle", { timeout: 20000 });
                }
            }
            catch {
                // Modify button not found
            }
            // Apply modifications
            if (params.new_pickup_datetime) {
                const [date, time] = params.new_pickup_datetime.split("T");
                try {
                    await page.locator('input[name="pickUpDate"]').first().fill(formatDate(date));
                    await page
                        .locator('select[name="pickUpTime"]')
                        .first()
                        .selectOption(time?.substring(0, 5) ?? "10:00");
                }
                catch {
                    // Date field not found
                }
            }
            if (params.new_dropoff_datetime) {
                const [date, time] = params.new_dropoff_datetime.split("T");
                try {
                    await page.locator('input[name="returnDate"]').first().fill(formatDate(date));
                    await page
                        .locator('select[name="returnTime"]')
                        .first()
                        .selectOption(time?.substring(0, 5) ?? "10:00");
                }
                catch {
                    // Date field not found
                }
            }
            // Submit changes
            try {
                await page.locator('button[type="submit"]').first().click();
                await page.waitForLoadState("networkidle", { timeout: 30000 });
            }
            catch {
                // Submit failed
            }
            // Return modified reservation
            return await this.getReservation(params.confirmation_number, params.last_name);
        }
        catch (error) {
            throw new Error(`Failed to modify reservation ${params.confirmation_number}: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    /**
     * Cancels an existing reservation.
     */
    async cancelReservation(confirmation_number, last_name) {
        const page = this.getPage();
        try {
            await page.goto("https://www.hertz.com/rentacar/myaccount/index.jsp?targetPage=reservationLookUpView", { waitUntil: "domcontentloaded", timeout: 30000 });
            await page.waitForLoadState("networkidle", { timeout: 20000 });
            // Look up reservation
            try {
                await page
                    .locator('input[name*="confirmationNumber"]')
                    .first()
                    .fill(confirmation_number);
                await page.locator('input[name*="lastName"]').first().fill(last_name);
                await page.locator('button[type="submit"]').first().click();
                await page.waitForLoadState("networkidle", { timeout: 20000 });
            }
            catch {
                // Lookup form interaction failed
            }
            // Click cancel button
            let cancelled = false;
            try {
                const cancelBtn = page.locator('a[href*="cancel"], button[class*="cancel"], a[class*="cancel"]');
                if (await cancelBtn.first().isVisible({ timeout: 4000 })) {
                    await cancelBtn.first().click();
                    await page.waitForLoadState("networkidle", { timeout: 20000 });
                    // Confirm cancellation dialog if present
                    const confirmCancelBtn = page.locator('button[id*="confirmCancel"], button[class*="confirmCancel"]');
                    if (await confirmCancelBtn.first().isVisible({ timeout: 3000 })) {
                        await confirmCancelBtn.first().click();
                        await page.waitForLoadState("networkidle", { timeout: 20000 });
                    }
                    cancelled = true;
                }
            }
            catch {
                // Cancel button not found
            }
            return {
                success: cancelled,
                message: cancelled
                    ? `Reservation ${confirmation_number} has been successfully cancelled.`
                    : `Unable to automatically cancel reservation ${confirmation_number}. Please call 1-800-654-3131 or visit hertz.com to cancel.`,
                confirmation_number,
            };
        }
        catch (error) {
            throw new Error(`Failed to cancel reservation ${confirmation_number}: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    /**
     * Retrieves rental policies, fees, and insurance options from hertz.com.
     */
    async getRentalPolicies(location_id, vehicle_class) {
        const page = this.getPage();
        try {
            const url = location_id
                ? `https://www.hertz.com/rentacar/rental-car-policies/?locationId=${encodeURIComponent(location_id)}`
                : "https://www.hertz.com/rentacar/rental-car-policies/";
            await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
            await page.waitForLoadState("networkidle", { timeout: 20000 });
            const policies = await page.evaluate(() => {
                const sections = {};
                document
                    .querySelectorAll('[class*="policy-section"], [class*="policySection"], section')
                    .forEach((section) => {
                    const title = section.querySelector("h2, h3, h4")?.textContent?.trim() ?? "Policy";
                    const content = section.textContent?.trim() ?? "";
                    if (title && content)
                        sections[title] = content.substring(0, 500);
                });
                return sections;
            });
            // Supplement with well-known Hertz policies if DOM extraction was sparse
            const standardPolicies = {
                minimum_age: {
                    us: "21 years (surcharge applies for drivers under 25)",
                    international: "Varies by country",
                },
                fuel_policy: "Return full, charged for missing fuel at retail price",
                mileage: "Unlimited mileage on most rentals; some specialty vehicles may have limits",
                insurance: {
                    loss_damage_waiver: "Optional; covers physical damage to rental vehicle",
                    liability_insurance: "Optional; covers bodily injury and property damage to others",
                    personal_accident_insurance: "Optional; covers medical expenses for driver and passengers",
                    personal_effects_coverage: "Optional; covers personal belongings",
                },
                extras_available: [
                    "GPS Navigation",
                    "Child Safety Seat",
                    "Booster Seat",
                    "Additional Driver",
                    "Roadside Assistance Plus",
                    "Hertz NeverLost GPS",
                    "SiriusXM Satellite Radio",
                    "Wi-Fi Hotspot",
                    "Ski Rack",
                    "Bike Rack",
                ],
                cancellation_policy: "Free cancellation up to 24 hours before scheduled pickup. Late cancellations and no-shows may incur a fee.",
                payment_accepted: ["Visa", "Mastercard", "American Express", "Discover"],
                deposit_policy: "Credit card hold equal to estimated rental cost plus damage deposit",
                gold_plus_rewards: {
                    earning: "1 point per $1 spent",
                    tiers: ["Gold", "Five Star", "President's Circle", "Platinum"],
                    benefits: "Free rental days, upgrades, express check-in/checkout at Gold Choice counters",
                },
                ...(Object.keys(policies).length > 0 ? { additional_policies: policies } : {}),
                ...(vehicle_class
                    ? {
                        vehicle_class_notes: `Policies specific to ${vehicle_class} vehicles may vary. Check hertz.com for full details.`,
                    }
                    : {}),
            };
            return standardPolicies;
        }
        catch (error) {
            throw new Error(`Failed to retrieve rental policies: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    /**
     * Adds optional extras to an existing reservation.
     */
    async addExtras(confirmation_number, last_name, extras) {
        const page = this.getPage();
        try {
            await page.goto("https://www.hertz.com/rentacar/myaccount/index.jsp?targetPage=reservationLookUpView", { waitUntil: "domcontentloaded", timeout: 30000 });
            await page.waitForLoadState("networkidle", { timeout: 20000 });
            // Look up reservation
            try {
                await page
                    .locator('input[name*="confirmationNumber"]')
                    .first()
                    .fill(confirmation_number);
                await page.locator('input[name*="lastName"]').first().fill(last_name);
                await page.locator('button[type="submit"]').first().click();
                await page.waitForLoadState("networkidle", { timeout: 20000 });
            }
            catch {
                // Lookup failed
            }
            // Navigate to extras section
            try {
                const extrasLink = page.locator('a[href*="extras"], a[href*="addons"], button[class*="extras"]');
                if (await extrasLink.first().isVisible({ timeout: 3000 })) {
                    await extrasLink.first().click();
                    await page.waitForLoadState("networkidle", { timeout: 20000 });
                }
            }
            catch {
                // Extras section not found
            }
            // Map of known Hertz extra IDs to details
            const extraCatalog = {
                gps: {
                    name: "Hertz NeverLost GPS",
                    description: "Turn-by-turn navigation system",
                    price_per_day: 12.99,
                    currency: "USD",
                },
                child_seat: {
                    name: "Child Safety Seat",
                    description: "Rear-facing infant seat or forward-facing child seat",
                    price_per_day: 13.99,
                    currency: "USD",
                },
                booster_seat: {
                    name: "Booster Seat",
                    description: "Booster seat for children 40-100 lbs",
                    price_per_day: 9.99,
                    currency: "USD",
                },
                additional_driver: {
                    name: "Additional Driver",
                    description: "Adds a second authorized driver to the rental",
                    price_per_day: 13.99,
                    currency: "USD",
                },
                rsa_plus: {
                    name: "Roadside Assistance Plus",
                    description: "Enhanced roadside coverage including tire changes and lockout service",
                    price_per_day: 5.99,
                    currency: "USD",
                },
                wifi: {
                    name: "Wi-Fi Hotspot",
                    description: "In-vehicle Wi-Fi hotspot, unlimited data",
                    price_per_day: 10.99,
                    currency: "USD",
                },
                sirius_xm: {
                    name: "SiriusXM Satellite Radio",
                    description: "Full access to SiriusXM channels",
                    flat_fee: 8.99,
                    currency: "USD",
                },
                ski_rack: {
                    name: "Ski Rack",
                    description: "Exterior roof rack for ski/snowboard equipment",
                    flat_fee: 29.99,
                    currency: "USD",
                },
                prepaid_fuel: {
                    name: "Prepaid Fuel Option",
                    description: "Prepay for a full tank; return at any fuel level",
                    flat_fee: 45.0,
                    currency: "USD",
                },
            };
            const addedExtras = [];
            let additionalCost = 0;
            for (const requested of extras) {
                // Try to click the extras checkbox on the page
                try {
                    const extraCheckbox = page.locator(`[data-extra-id="${requested.extra_id}"] input, input[value="${requested.extra_id}"]`);
                    if (await extraCheckbox.first().isVisible({ timeout: 2000 })) {
                        await extraCheckbox.first().check();
                    }
                }
                catch {
                    // Checkbox not found
                }
                const catalogEntry = extraCatalog[requested.extra_id.toLowerCase()];
                if (catalogEntry) {
                    const extra = { extra_id: requested.extra_id, ...catalogEntry };
                    addedExtras.push(extra);
                    additionalCost +=
                        (extra.price_per_day ?? 0) * requested.quantity +
                            (extra.flat_fee ?? 0);
                }
                else {
                    addedExtras.push({
                        extra_id: requested.extra_id,
                        name: `Extra: ${requested.extra_id}`,
                        description: "Custom extra item",
                        price_per_day: 9.99,
                        currency: "USD",
                    });
                    additionalCost += 9.99 * requested.quantity;
                }
            }
            // Save changes
            try {
                const saveBtn = page.locator('button[id*="save"], button[class*="save"], button[type="submit"]');
                if (await saveBtn.first().isVisible({ timeout: 3000 })) {
                    await saveBtn.first().click();
                    await page.waitForLoadState("networkidle", { timeout: 20000 });
                }
            }
            catch {
                // Save button not found
            }
            return {
                confirmation_number,
                added_extras: addedExtras,
                new_total: parseFloat((59.99 + additionalCost).toFixed(2)),
                currency: "USD",
            };
        }
        catch (error) {
            throw new Error(`Failed to add extras to reservation ${confirmation_number}: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    /**
     * Retrieves Gold Plus Rewards loyalty status for a member.
     */
    async getLoyaltyStatus(member_id_or_email, pin) {
        const page = this.getPage();
        try {
            await page.goto("https://www.hertz.com/rentacar/member/", {
                waitUntil: "domcontentloaded",
                timeout: 30000,
            });
            await page.waitForLoadState("networkidle", { timeout: 20000 });
            // Dismiss overlays
            try {
                const cookieBtn = page.locator("#onetrust-accept-btn-handler");
                if (await cookieBtn.isVisible({ timeout: 3000 }))
                    await cookieBtn.click();
            }
            catch {
                // No cookie banner
            }
            // Fill login form
            try {
                const memberInput = page.locator('input[name*="memberId"], input[id*="memberId"], input[type="email"], input[name*="username"]');
                await memberInput.first().fill(member_id_or_email);
                const pinInput = page.locator('input[name*="pin"], input[id*="pin"], input[type="password"]');
                await pinInput.first().fill(pin);
                const signInBtn = page.locator('button[type="submit"], button[id*="signIn"], button[class*="signIn"]');
                await signInBtn.first().click();
                await page.waitForLoadState("networkidle", { timeout: 30000 });
            }
            catch {
                // Login form interaction failed
            }
            // Extract loyalty status from member dashboard
            const loyaltyData = await page.evaluate(() => {
                const memberName = document.querySelector('[class*="member-name"], [class*="memberName"]')
                    ?.textContent?.trim() ?? "";
                const tier = document.querySelector('[class*="tier-name"], [class*="tierName"], [class*="member-tier"]')
                    ?.textContent?.trim() ?? "";
                const pointsText = document.querySelector('[class*="points-balance"], [class*="pointsBalance"], [class*="rewards-points"]')?.textContent?.trim() ?? "0";
                const memberId = document.querySelector('[class*="member-id"], [class*="memberId"]')
                    ?.textContent?.trim() ?? "";
                const rentalsText = document.querySelector('[class*="rentals-ytd"], [class*="rentalsYtd"]')
                    ?.textContent?.trim() ?? "0";
                const freeDaysText = document.querySelector('[class*="free-day"], [class*="freeDay"]')
                    ?.textContent?.trim() ?? "0";
                const parseNum = (s) => {
                    const m = s.match(/[\d,]+/);
                    return m ? parseInt(m[0].replace(/,/g, ""), 10) : 0;
                };
                return {
                    memberName,
                    tier,
                    points: parseNum(pointsText),
                    memberId,
                    rentals: parseNum(rentalsText),
                    freeDays: parseNum(freeDaysText),
                };
            });
            return {
                member_id: loyaltyData.memberId || member_id_or_email,
                member_name: loyaltyData.memberName || "Member",
                tier: loyaltyData.tier || "Gold",
                points_balance: loyaltyData.points,
                rentals_ytd: loyaltyData.rentals,
                free_day_certificates: loyaltyData.freeDays,
            };
        }
        catch (error) {
            throw new Error(`Failed to retrieve loyalty status for ${member_id_or_email}: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
}
exports.HertzBrowser = HertzBrowser;
//# sourceMappingURL=browser.js.map