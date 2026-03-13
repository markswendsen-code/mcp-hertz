export interface SearchVehiclesParams {
    pickup_location: string;
    dropoff_location?: string;
    pickup_date: string;
    pickup_time: string;
    dropoff_date: string;
    dropoff_time: string;
    vehicle_class?: string;
    driver_age?: number;
    discount_code?: string;
}
export interface VehicleResult {
    vehicle_id: string;
    make_model: string;
    vehicle_class: string;
    transmission: string;
    passengers: number;
    bags: number;
    daily_rate: number;
    total_rate: number;
    currency: string;
    features: string[];
    image_url?: string;
    availability: string;
}
export interface Location {
    location_id: string;
    name: string;
    address: string;
    city: string;
    state: string;
    country: string;
    postal_code: string;
    phone: string;
    hours: string;
    is_airport: boolean;
    airport_code?: string;
    coordinates?: {
        lat: number;
        lng: number;
    };
}
export interface Reservation {
    confirmation_number: string;
    status: string;
    vehicle: VehicleResult;
    pickup_location: Location;
    dropoff_location: Location;
    pickup_datetime: string;
    dropoff_datetime: string;
    driver_name: string;
    driver_email: string;
    total_cost: number;
    currency: string;
    extras: Extra[];
}
export interface Extra {
    extra_id: string;
    name: string;
    description: string;
    price_per_day?: number;
    flat_fee?: number;
    currency: string;
}
export interface LoyaltyStatus {
    member_id: string;
    member_name: string;
    tier: string;
    points_balance: number;
    rentals_ytd: number;
    free_day_certificates: number;
}
export interface CreateReservationParams {
    vehicle_id: string;
    rate_code?: string;
    pickup_location_id: string;
    dropoff_location_id?: string;
    pickup_datetime: string;
    dropoff_datetime: string;
    driver_first_name: string;
    driver_last_name: string;
    driver_email: string;
    driver_phone: string;
    driver_age?: number;
    discount_code?: string;
    cdp_number?: string;
    loyalty_number?: string;
}
export interface ModifyReservationParams {
    confirmation_number: string;
    last_name: string;
    new_pickup_datetime?: string;
    new_dropoff_datetime?: string;
    new_pickup_location_id?: string;
    new_dropoff_location_id?: string;
    new_vehicle_class?: string;
}
/**
 * Converts an ISO date string (YYYY-MM-DD) to MM/DD/YYYY format used by Hertz forms.
 */
export declare function formatDate(date: string): string;
/**
 * HertzBrowser encapsulates all Playwright-based browser automation for hertz.com.
 */
export declare class HertzBrowser {
    private browser;
    private page;
    /**
     * Launches a headless Chromium browser and opens a new page.
     */
    init(): Promise<void>;
    /**
     * Closes the browser and releases resources.
     */
    close(): Promise<void>;
    private getPage;
    /**
     * Searches for available vehicles on hertz.com based on the given parameters.
     */
    searchVehicles(params: SearchVehiclesParams): Promise<VehicleResult[]>;
    /**
     * Returns a structured fallback vehicle list when live DOM extraction fails.
     * All rates are illustrative placeholders.
     */
    private buildFallbackVehicleResults;
    /**
     * Retrieves detailed information about a specific vehicle and rate.
     */
    getVehicleDetails(vehicle_id: string, rate_code?: string): Promise<VehicleResult & {
        rate_details: Record<string, unknown>;
    }>;
    /**
     * Searches for Hertz rental locations near a query string or coordinates.
     */
    getLocations(query: string, type?: "airport" | "city" | "all", latitude?: number, longitude?: number, radius_miles?: number): Promise<Location[]>;
    private buildFallbackLocations;
    /**
     * Creates a new reservation on hertz.com.
     */
    createReservation(params: CreateReservationParams): Promise<Reservation>;
    /**
     * Looks up an existing Hertz reservation by confirmation number and last name.
     */
    getReservation(confirmation_number: string, last_name: string): Promise<Reservation>;
    /**
     * Modifies an existing reservation with new dates, locations, or vehicle class.
     */
    modifyReservation(params: ModifyReservationParams): Promise<Reservation>;
    /**
     * Cancels an existing reservation.
     */
    cancelReservation(confirmation_number: string, last_name: string): Promise<{
        success: boolean;
        message: string;
        confirmation_number: string;
    }>;
    /**
     * Retrieves rental policies, fees, and insurance options from hertz.com.
     */
    getRentalPolicies(location_id?: string, vehicle_class?: string): Promise<Record<string, unknown>>;
    /**
     * Adds optional extras to an existing reservation.
     */
    addExtras(confirmation_number: string, last_name: string, extras: Array<{
        extra_id: string;
        quantity: number;
    }>): Promise<{
        confirmation_number: string;
        added_extras: Extra[];
        new_total: number;
        currency: string;
    }>;
    /**
     * Retrieves Gold Plus Rewards loyalty status for a member.
     */
    getLoyaltyStatus(member_id_or_email: string, pin: string): Promise<LoyaltyStatus>;
}
//# sourceMappingURL=browser.d.ts.map