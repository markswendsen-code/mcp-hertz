#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const index_js_1 = require("@modelcontextprotocol/sdk/server/index.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
const types_js_1 = require("@modelcontextprotocol/sdk/types.js");
// ─────────────────────────────────────────────────────────────────────────────
// HONEST STUB.
//
// This connector previously FABRICATED success responses (fake order /
// reservation / booking / confirmation ids) for actions that never actually
// happened — there is no real network or browser automation behind the action
// tools. Rather than mislead callers, every tool now returns an explicit,
// honest "not implemented" refusal. Tool discovery (names + schemas) is left
// unchanged so existing clients keep working; only the behavior is honest.
// ─────────────────────────────────────────────────────────────────────────────
const server = new index_js_1.Server({ name: "hertz", version: "1.0.0" }, { capabilities: { tools: {} } });
const TOOLS = [
    {
        name: "search_vehicles",
        description: "[NOT IMPLEMENTED] Search for available vehicles at Hertz for specific dates, locations, and preferences. Returns a list of available cars with pricing.",
        inputSchema: {
            type: "object",
            properties: {
                pickup_location: { type: "string", description: "[NOT IMPLEMENTED] City name, airport code (e.g. LAX), or address" },
                dropoff_location: { type: "string", description: "[NOT IMPLEMENTED] Return location if different from pickup" },
                pickup_date: { type: "string", description: "[NOT IMPLEMENTED] ISO date YYYY-MM-DD" },
                pickup_time: { type: "string", description: "[NOT IMPLEMENTED] HH:MM format (24-hour)" },
                dropoff_date: { type: "string", description: "[NOT IMPLEMENTED] ISO date YYYY-MM-DD" },
                dropoff_time: { type: "string", description: "[NOT IMPLEMENTED] HH:MM format (24-hour)" },
                vehicle_class: {
                    type: "string",
                    enum: ["Economy", "Compact", "Midsize", "Standard", "Fullsize", "Premium", "Luxury", "SUV", "Van", "Truck"],
                    description: "[NOT IMPLEMENTED] Optional vehicle class filter",
                },
                driver_age: { type: "number", description: "[NOT IMPLEMENTED] Driver age in years, default 25" },
                discount_code: { type: "string", description: "[NOT IMPLEMENTED] Promotional or discount code" },
            },
            required: ["pickup_location", "pickup_date", "pickup_time", "dropoff_date", "dropoff_time"],
        },
    },
    {
        name: "get_vehicle_details",
        description: "[NOT IMPLEMENTED] Get detailed information and pricing for a specific vehicle from search results.",
        inputSchema: {
            type: "object",
            properties: {
                vehicle_id: { type: "string", description: "[NOT IMPLEMENTED] Vehicle ID from search results" },
                rate_code: { type: "string", description: "[NOT IMPLEMENTED] Rate code to get specific pricing" },
            },
            required: ["vehicle_id"],
        },
    },
    {
        name: "get_locations",
        description: "[NOT IMPLEMENTED] Search for Hertz rental locations near a city, airport, or coordinates. Returns location details including address, hours, and contact information.",
        inputSchema: {
            type: "object",
            properties: {
                query: { type: "string", description: "[NOT IMPLEMENTED] City name, airport code (e.g. ORD), or street address" },
                type: {
                    type: "string",
                    enum: ["airport", "city", "all"],
                    description: "[NOT IMPLEMENTED] Filter location type",
                },
                latitude: { type: "number", description: "[NOT IMPLEMENTED] Latitude for proximity search" },
                longitude: { type: "number", description: "[NOT IMPLEMENTED] Longitude for proximity search" },
                radius_miles: { type: "number", description: "[NOT IMPLEMENTED] Search radius in miles, default 25" },
            },
            required: ["query"],
        },
    },
    {
        name: "create_reservation",
        description: "[NOT IMPLEMENTED] Create a new Hertz car rental reservation. Requires vehicle selection, location details, dates, and driver information.",
        inputSchema: {
            type: "object",
            properties: {
                vehicle_id: { type: "string", description: "[NOT IMPLEMENTED] Vehicle ID from search results" },
                rate_code: { type: "string", description: "[NOT IMPLEMENTED] Rate code for pricing" },
                pickup_location_id: { type: "string", description: "[NOT IMPLEMENTED] Location ID for vehicle pickup" },
                dropoff_location_id: { type: "string", description: "[NOT IMPLEMENTED] Location ID for vehicle return" },
                pickup_datetime: { type: "string", description: "[NOT IMPLEMENTED] ISO datetime for pickup, e.g. 2025-06-15T10:00:00" },
                dropoff_datetime: { type: "string", description: "[NOT IMPLEMENTED] ISO datetime for return, e.g. 2025-06-20T10:00:00" },
                driver_first_name: { type: "string" },
                driver_last_name: { type: "string" },
                driver_email: { type: "string" },
                driver_phone: { type: "string" },
                driver_age: { type: "number" },
                discount_code: { type: "string" },
                cdp_number: { type: "string", description: "[NOT IMPLEMENTED] Corporate Discount Program number" },
                loyalty_number: { type: "string", description: "[NOT IMPLEMENTED] Hertz Gold Plus Rewards member number" },
            },
            required: [
                "vehicle_id",
                "pickup_location_id",
                "pickup_datetime",
                "dropoff_datetime",
                "driver_first_name",
                "driver_last_name",
                "driver_email",
                "driver_phone",
            ],
        },
    },
    {
        name: "get_reservation",
        description: "[NOT IMPLEMENTED] Look up an existing Hertz reservation by confirmation number and last name.",
        inputSchema: {
            type: "object",
            properties: {
                confirmation_number: { type: "string", description: "[NOT IMPLEMENTED] Hertz reservation confirmation number" },
                last_name: { type: "string", description: "[NOT IMPLEMENTED] Driver's last name as on the reservation" },
            },
            required: ["confirmation_number", "last_name"],
        },
    },
    {
        name: "modify_reservation",
        description: "[NOT IMPLEMENTED] Modify an existing Hertz reservation — change dates, locations, or vehicle class.",
        inputSchema: {
            type: "object",
            properties: {
                confirmation_number: { type: "string" },
                last_name: { type: "string" },
                new_pickup_datetime: { type: "string", description: "[NOT IMPLEMENTED] New pickup date/time in ISO format" },
                new_dropoff_datetime: { type: "string", description: "[NOT IMPLEMENTED] New dropoff date/time in ISO format" },
                new_pickup_location_id: { type: "string" },
                new_dropoff_location_id: { type: "string" },
                new_vehicle_class: {
                    type: "string",
                    enum: ["Economy", "Compact", "Midsize", "Standard", "Fullsize", "Premium", "Luxury", "SUV", "Van", "Truck"],
                },
            },
            required: ["confirmation_number", "last_name"],
        },
    },
    {
        name: "cancel_reservation",
        description: "[NOT IMPLEMENTED] Cancel an existing Hertz reservation. Free cancellation is available up to 24 hours before pickup.",
        inputSchema: {
            type: "object",
            properties: {
                confirmation_number: { type: "string" },
                last_name: { type: "string" },
                reason: { type: "string", description: "[NOT IMPLEMENTED] Optional cancellation reason" },
            },
            required: ["confirmation_number", "last_name"],
        },
    },
    {
        name: "get_rental_policies",
        description: "[NOT IMPLEMENTED] Retrieve Hertz rental policies including age requirements, fuel policy, insurance options, cancellation terms, and available extras.",
        inputSchema: {
            type: "object",
            properties: {
                location_id: { type: "string", description: "[NOT IMPLEMENTED] Location ID for location-specific policies" },
                vehicle_class: {
                    type: "string",
                    enum: ["Economy", "Compact", "Midsize", "Standard", "Fullsize", "Premium", "Luxury", "SUV", "Van", "Truck"],
                },
                country: { type: "string", description: "[NOT IMPLEMENTED] Country code, default US" },
            },
            required: [],
        },
    },
    {
        name: "add_extras",
        description: "[NOT IMPLEMENTED] Add optional extras (GPS, child seats, additional drivers, roadside assistance, etc.) to an existing reservation.",
        inputSchema: {
            type: "object",
            properties: {
                confirmation_number: { type: "string" },
                last_name: { type: "string" },
                extras: {
                    type: "array",
                    items: {
                        type: "object",
                        properties: {
                            extra_id: {
                                type: "string",
                                description: "[NOT IMPLEMENTED] Extra ID: gps, child_seat, booster_seat, additional_driver, rsa_plus, wifi, sirius_xm, ski_rack, prepaid_fuel",
                            },
                            quantity: { type: "number" },
                        },
                        required: ["extra_id", "quantity"],
                    },
                },
            },
            required: ["confirmation_number", "last_name", "extras"],
        },
    },
    {
        name: "get_loyalty_status",
        description: "[NOT IMPLEMENTED] Check Hertz Gold Plus Rewards loyalty status including tier, points balance, and free day certificates.",
        inputSchema: {
            type: "object",
            properties: {
                member_id: { type: "string", description: "[NOT IMPLEMENTED] Hertz Gold Plus Rewards member ID" },
                email: { type: "string", description: "[NOT IMPLEMENTED] Email address on the Gold Plus account" },
                pin: { type: "string", description: "[NOT IMPLEMENTED] Gold Plus Rewards PIN or password" },
            },
            required: ["pin"],
        },
    },
];
server.setRequestHandler(types_js_1.ListToolsRequestSchema, async () => ({
    tools: TOOLS,
}));
server.setRequestHandler(types_js_1.CallToolRequestSchema, async (request) => {
    const { name } = request.params;
    return {
        content: [
            {
                type: "text",
                text: JSON.stringify({
                    success: false,
                    implemented: false,
                    tool: name,
                    error: "This Hertz connector is not implemented. No real reservation was placed or modified. Use https://www.hertz.com.",
                }),
            },
        ],
        isError: true,
    };
});
async function main() {
    const transport = new stdio_js_1.StdioServerTransport();
    await server.connect(transport);
    process.stderr.write("hertz MCP server (honest stub) running on stdio\n");
}
main().catch((err) => {
    process.stderr.write(`Fatal error: ${err}\n`);
    process.exit(1);
});
//# sourceMappingURL=index.js.map