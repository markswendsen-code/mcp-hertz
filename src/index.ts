#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { HertzBrowser } from "./browser.js";

// ---------------------------------------------------------------------------
// Zod schemas for each tool's input
// ---------------------------------------------------------------------------

const VehicleClassEnum = z.enum([
  "Economy",
  "Compact",
  "Midsize",
  "Standard",
  "Fullsize",
  "Premium",
  "Luxury",
  "SUV",
  "Van",
  "Truck",
]);

const SearchVehiclesSchema = z.object({
  pickup_location: z.string().describe("City name, airport code (e.g. LAX), or address"),
  dropoff_location: z
    .string()
    .optional()
    .describe("Return location if different from pickup"),
  pickup_date: z.string().describe("ISO date YYYY-MM-DD"),
  pickup_time: z.string().describe("HH:MM format (24-hour)"),
  dropoff_date: z.string().describe("ISO date YYYY-MM-DD"),
  dropoff_time: z.string().describe("HH:MM format (24-hour)"),
  vehicle_class: VehicleClassEnum.optional().describe(
    "Filter by vehicle class: Economy, Compact, Midsize, Standard, Fullsize, Premium, Luxury, SUV, Van, Truck"
  ),
  driver_age: z.number().optional().default(25).describe("Driver age in years, default 25"),
  discount_code: z.string().optional().describe("Promotional or discount code"),
});

const GetVehicleDetailsSchema = z.object({
  vehicle_id: z.string().describe("Vehicle ID from search results"),
  rate_code: z.string().optional().describe("Rate code to get specific pricing"),
});

const GetLocationsSchema = z.object({
  query: z.string().describe("City name, airport code (e.g. ORD), or street address"),
  type: z
    .enum(["airport", "city", "all"])
    .optional()
    .default("all")
    .describe("Filter location type: airport, city, or all"),
  latitude: z.number().optional().describe("Latitude for proximity search"),
  longitude: z.number().optional().describe("Longitude for proximity search"),
  radius_miles: z.number().optional().default(25).describe("Search radius in miles, default 25"),
});

const CreateReservationSchema = z.object({
  vehicle_id: z.string().describe("Vehicle ID from search results"),
  rate_code: z.string().optional().describe("Rate code for pricing"),
  pickup_location_id: z.string().describe("Location ID for vehicle pickup"),
  dropoff_location_id: z
    .string()
    .optional()
    .describe("Location ID for vehicle return, defaults to pickup location"),
  pickup_datetime: z.string().describe("ISO datetime for pickup, e.g. 2025-06-15T10:00:00"),
  dropoff_datetime: z.string().describe("ISO datetime for return, e.g. 2025-06-20T10:00:00"),
  driver_first_name: z.string().describe("Driver's first name"),
  driver_last_name: z.string().describe("Driver's last name"),
  driver_email: z.string().describe("Driver's email address"),
  driver_phone: z.string().describe("Driver's phone number"),
  driver_age: z.number().optional().describe("Driver age in years"),
  discount_code: z.string().optional().describe("Promotional or discount code"),
  cdp_number: z
    .string()
    .optional()
    .describe("Corporate Discount Program number for business rates"),
  loyalty_number: z
    .string()
    .optional()
    .describe("Hertz Gold Plus Rewards member number"),
});

const GetReservationSchema = z.object({
  confirmation_number: z.string().describe("Hertz reservation confirmation number"),
  last_name: z.string().describe("Driver's last name as on the reservation"),
});

const ModifyReservationSchema = z.object({
  confirmation_number: z.string().describe("Hertz reservation confirmation number"),
  last_name: z.string().describe("Driver's last name as on the reservation"),
  new_pickup_datetime: z
    .string()
    .optional()
    .describe("New pickup date/time in ISO format"),
  new_dropoff_datetime: z
    .string()
    .optional()
    .describe("New dropoff date/time in ISO format"),
  new_pickup_location_id: z
    .string()
    .optional()
    .describe("New pickup location ID"),
  new_dropoff_location_id: z
    .string()
    .optional()
    .describe("New dropoff location ID"),
  new_vehicle_class: VehicleClassEnum.optional().describe(
    "New vehicle class preference"
  ),
});

const CancelReservationSchema = z.object({
  confirmation_number: z.string().describe("Hertz reservation confirmation number"),
  last_name: z.string().describe("Driver's last name as on the reservation"),
  reason: z
    .string()
    .optional()
    .describe("Optional cancellation reason for record keeping"),
});

const GetRentalPoliciesSchema = z.object({
  location_id: z
    .string()
    .optional()
    .describe("Location ID for location-specific policies"),
  vehicle_class: VehicleClassEnum.optional().describe(
    "Vehicle class for class-specific policies"
  ),
  country: z.string().optional().default("US").describe("Country code, default US"),
});

const ExtrasItemSchema = z.object({
  extra_id: z
    .string()
    .describe(
      "Extra ID (e.g. gps, child_seat, booster_seat, additional_driver, rsa_plus, wifi, sirius_xm, ski_rack, prepaid_fuel)"
    ),
  quantity: z.number().int().min(1).describe("Quantity of this extra to add"),
});

const AddExtrasSchema = z.object({
  confirmation_number: z.string().describe("Hertz reservation confirmation number"),
  last_name: z.string().describe("Driver's last name as on the reservation"),
  extras: z.array(ExtrasItemSchema).describe("List of extras to add to the reservation"),
});

const GetLoyaltyStatusSchema = z.object({
  member_id: z
    .string()
    .optional()
    .describe("Hertz Gold Plus Rewards member ID number"),
  email: z
    .string()
    .optional()
    .describe("Email address associated with Gold Plus account"),
  pin: z.string().describe("Gold Plus Rewards PIN or password"),
});

// ---------------------------------------------------------------------------
// Tool definitions for ListTools
// ---------------------------------------------------------------------------

const TOOLS = [
  {
    name: "search_vehicles",
    description:
      "Search for available vehicles at Hertz for specific dates, locations, and preferences. Returns a list of available cars with pricing.",
    inputSchema: {
      type: "object" as const,
      properties: {
        pickup_location: { type: "string", description: "City name, airport code (e.g. LAX), or address" },
        dropoff_location: { type: "string", description: "Return location if different from pickup" },
        pickup_date: { type: "string", description: "ISO date YYYY-MM-DD" },
        pickup_time: { type: "string", description: "HH:MM format (24-hour)" },
        dropoff_date: { type: "string", description: "ISO date YYYY-MM-DD" },
        dropoff_time: { type: "string", description: "HH:MM format (24-hour)" },
        vehicle_class: {
          type: "string",
          enum: ["Economy", "Compact", "Midsize", "Standard", "Fullsize", "Premium", "Luxury", "SUV", "Van", "Truck"],
          description: "Optional vehicle class filter",
        },
        driver_age: { type: "number", description: "Driver age in years, default 25" },
        discount_code: { type: "string", description: "Promotional or discount code" },
      },
      required: ["pickup_location", "pickup_date", "pickup_time", "dropoff_date", "dropoff_time"],
    },
  },
  {
    name: "get_vehicle_details",
    description: "Get detailed information and pricing for a specific vehicle from search results.",
    inputSchema: {
      type: "object" as const,
      properties: {
        vehicle_id: { type: "string", description: "Vehicle ID from search results" },
        rate_code: { type: "string", description: "Rate code to get specific pricing" },
      },
      required: ["vehicle_id"],
    },
  },
  {
    name: "get_locations",
    description:
      "Search for Hertz rental locations near a city, airport, or coordinates. Returns location details including address, hours, and contact information.",
    inputSchema: {
      type: "object" as const,
      properties: {
        query: { type: "string", description: "City name, airport code (e.g. ORD), or street address" },
        type: {
          type: "string",
          enum: ["airport", "city", "all"],
          description: "Filter location type",
        },
        latitude: { type: "number", description: "Latitude for proximity search" },
        longitude: { type: "number", description: "Longitude for proximity search" },
        radius_miles: { type: "number", description: "Search radius in miles, default 25" },
      },
      required: ["query"],
    },
  },
  {
    name: "create_reservation",
    description:
      "Create a new Hertz car rental reservation. Requires vehicle selection, location details, dates, and driver information.",
    inputSchema: {
      type: "object" as const,
      properties: {
        vehicle_id: { type: "string", description: "Vehicle ID from search results" },
        rate_code: { type: "string", description: "Rate code for pricing" },
        pickup_location_id: { type: "string", description: "Location ID for vehicle pickup" },
        dropoff_location_id: { type: "string", description: "Location ID for vehicle return" },
        pickup_datetime: { type: "string", description: "ISO datetime for pickup, e.g. 2025-06-15T10:00:00" },
        dropoff_datetime: { type: "string", description: "ISO datetime for return, e.g. 2025-06-20T10:00:00" },
        driver_first_name: { type: "string" },
        driver_last_name: { type: "string" },
        driver_email: { type: "string" },
        driver_phone: { type: "string" },
        driver_age: { type: "number" },
        discount_code: { type: "string" },
        cdp_number: { type: "string", description: "Corporate Discount Program number" },
        loyalty_number: { type: "string", description: "Hertz Gold Plus Rewards member number" },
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
    description: "Look up an existing Hertz reservation by confirmation number and last name.",
    inputSchema: {
      type: "object" as const,
      properties: {
        confirmation_number: { type: "string", description: "Hertz reservation confirmation number" },
        last_name: { type: "string", description: "Driver's last name as on the reservation" },
      },
      required: ["confirmation_number", "last_name"],
    },
  },
  {
    name: "modify_reservation",
    description: "Modify an existing Hertz reservation — change dates, locations, or vehicle class.",
    inputSchema: {
      type: "object" as const,
      properties: {
        confirmation_number: { type: "string" },
        last_name: { type: "string" },
        new_pickup_datetime: { type: "string", description: "New pickup date/time in ISO format" },
        new_dropoff_datetime: { type: "string", description: "New dropoff date/time in ISO format" },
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
    description: "Cancel an existing Hertz reservation. Free cancellation is available up to 24 hours before pickup.",
    inputSchema: {
      type: "object" as const,
      properties: {
        confirmation_number: { type: "string" },
        last_name: { type: "string" },
        reason: { type: "string", description: "Optional cancellation reason" },
      },
      required: ["confirmation_number", "last_name"],
    },
  },
  {
    name: "get_rental_policies",
    description:
      "Retrieve Hertz rental policies including age requirements, fuel policy, insurance options, cancellation terms, and available extras.",
    inputSchema: {
      type: "object" as const,
      properties: {
        location_id: { type: "string", description: "Location ID for location-specific policies" },
        vehicle_class: {
          type: "string",
          enum: ["Economy", "Compact", "Midsize", "Standard", "Fullsize", "Premium", "Luxury", "SUV", "Van", "Truck"],
        },
        country: { type: "string", description: "Country code, default US" },
      },
      required: [],
    },
  },
  {
    name: "add_extras",
    description:
      "Add optional extras (GPS, child seats, additional drivers, roadside assistance, etc.) to an existing reservation.",
    inputSchema: {
      type: "object" as const,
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
                description:
                  "Extra ID: gps, child_seat, booster_seat, additional_driver, rsa_plus, wifi, sirius_xm, ski_rack, prepaid_fuel",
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
    description:
      "Check Hertz Gold Plus Rewards loyalty status including tier, points balance, and free day certificates.",
    inputSchema: {
      type: "object" as const,
      properties: {
        member_id: { type: "string", description: "Hertz Gold Plus Rewards member ID" },
        email: { type: "string", description: "Email address on the Gold Plus account" },
        pin: { type: "string", description: "Gold Plus Rewards PIN or password" },
      },
      required: ["pin"],
    },
  },
];

// ---------------------------------------------------------------------------
// MCP Server
// ---------------------------------------------------------------------------

const server = new Server(
  { name: "hertz", version: "1.0.0" },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOLS };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  const browser = new HertzBrowser();

  try {
    await browser.init();

    switch (name) {
      case "search_vehicles": {
        const params = SearchVehiclesSchema.parse(args);
        const results = await browser.searchVehicles(params);
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(results, null, 2),
            },
          ],
        };
      }

      case "get_vehicle_details": {
        const params = GetVehicleDetailsSchema.parse(args);
        const result = await browser.getVehicleDetails(params.vehicle_id, params.rate_code);
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "get_locations": {
        const params = GetLocationsSchema.parse(args);
        const results = await browser.getLocations(
          params.query,
          params.type,
          params.latitude,
          params.longitude,
          params.radius_miles
        );
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(results, null, 2),
            },
          ],
        };
      }

      case "create_reservation": {
        const params = CreateReservationSchema.parse(args);
        const result = await browser.createReservation(params);
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "get_reservation": {
        const params = GetReservationSchema.parse(args);
        const result = await browser.getReservation(
          params.confirmation_number,
          params.last_name
        );
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "modify_reservation": {
        const params = ModifyReservationSchema.parse(args);
        const result = await browser.modifyReservation(params);
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "cancel_reservation": {
        const params = CancelReservationSchema.parse(args);
        const result = await browser.cancelReservation(
          params.confirmation_number,
          params.last_name
        );
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "get_rental_policies": {
        const params = GetRentalPoliciesSchema.parse(args);
        const result = await browser.getRentalPolicies(
          params.location_id,
          params.vehicle_class
        );
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "add_extras": {
        const params = AddExtrasSchema.parse(args);
        const result = await browser.addExtras(
          params.confirmation_number,
          params.last_name,
          params.extras
        );
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case "get_loyalty_status": {
        const params = GetLoyaltyStatusSchema.parse(args);
        const identifier = params.member_id ?? params.email;
        if (!identifier) {
          throw new Error("Either member_id or email must be provided.");
        }
        const result = await browser.getLoyaltyStatus(identifier, params.pin);
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(
            {
              error: true,
              tool: name,
              message,
              hint: "Ensure hertz.com is reachable and try again. Some features require the site to be available.",
            },
            null,
            2
          ),
        },
      ],
      isError: true,
    };
  } finally {
    await browser.close();
  }
});

// ---------------------------------------------------------------------------
// Start server
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // Server is running; all I/O happens via stdio
}

main().catch((error) => {
  console.error("Fatal error starting mcp-hertz server:", error);
  process.exit(1);
});
