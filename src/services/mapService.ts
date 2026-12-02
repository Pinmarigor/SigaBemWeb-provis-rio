import { authHeaders, fastApiFetch } from "./authenticatedFetch";
import { API_URL } from "../constants/map";
import type { Stop, Pcd, DadosFiltro, Bus, CtmStop } from "../types/map";

const CTM_STOPS_URL = "/apictm/stop";

let cachedStops: Stop[] | null = null;
let inFlightStopsRequest: Promise<Stop[]> | null = null;

export function calculateDistanceInMeters(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
): number {
    const R = 6371000; // Raio médio da Terra em metros
    const toRad = (deg: number) => (deg * Math.PI) / 180;

    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
}

async function loadAllCtmStops(): Promise<Stop[]> {
    if (cachedStops) {
        return cachedStops;
    }

    if (inFlightStopsRequest) {
        return inFlightStopsRequest;
    }

    inFlightStopsRequest = (async () => {
        try {
            const response = await fetch(CTM_STOPS_URL);

            if (!response.ok) throw new Error(`Serviço de paradas indisponível (HTTP ${response.status}).`);
            const data: unknown = await response.json();
            if (!Array.isArray(data)) throw new Error("Resposta inválida do serviço de paradas.");

            const validStops: Stop[] = [];
            for (const item of data as CtmStop[]) {
                if (!item) continue;

                const lat = Number(item.lat);
                const lon = Number(item.lon);

                if (
                    !Number.isFinite(lat) ||
                    !Number.isFinite(lon) ||
                    lat < -90 ||
                    lat > 90 ||
                    lon < -180 ||
                    lon > 180
                ) {
                    continue;
                }

                validStops.push({
                    stopId: String(item.id ?? ""),
                    stopName: String(item.name ?? ""),
                    stopLat: lat,
                    stopLon: lon,
                });
            }

            if (validStops.length > 0) {
                cachedStops = validStops;
            }

            return validStops;
        } finally {
            inFlightStopsRequest = null;
        }
    })();

    return inFlightStopsRequest;
}

export async function fetchStops(
    stop_lat?: number,
    stop_long?: number,
    radiusInMeters: number = 300
): Promise<Stop[]> {
    const allStops = await loadAllCtmStops();

    if (
        typeof stop_lat !== "number" ||
        typeof stop_long !== "number" ||
        !Number.isFinite(stop_lat) ||
        !Number.isFinite(stop_long)
    ) {
        return allStops;
    }

    return allStops.filter((stop) => {
        const dist = calculateDistanceInMeters(
            stop_lat,
            stop_long,
            stop.stopLat,
            stop.stopLon
        );
        return dist <= radiusInMeters;
    });
}

export async function fetchPcds(
    dadosFiltro: DadosFiltro
): Promise<Pcd[]> {
    const {
        minAge,
        maxAge,
        gender,
        disability,
        city,
        neighborhood: neigh,
    } = dadosFiltro;

    const params = new URLSearchParams({ minAge: String(minAge), maxAge: String(maxAge), gender, disability, city, neigh });
    let response: Response;
    try {
        response = await fetch(`${API_URL}/pcd/search?${params}`, { headers: authHeaders() });
    } catch {
        throw new Error("Erro de rede ao buscar pessoas.");
    }
    if (response.status === 401) {
        window.dispatchEvent(new Event('session-invalid'));
        throw new Error("Sessão inválida. Faça login novamente.");
    }
    if (response.status === 403) throw new Error("Usuário sem permissão para consultar pessoas.");
    if (response.status === 503) throw new Error("Serviço de pessoas temporariamente indisponível.");
    if (!response.ok) throw new Error(`Erro ao buscar pessoas (HTTP ${response.status}).`);
    const data: unknown = await response.json();
    if (!Array.isArray(data)) throw new Error("Resposta inválida do serviço de pessoas.");
    return data as Pcd[];
}

interface ApiBus {
    busID: string;
    busLat: number;
    busLon: number;
    timeStamp?: string;
    tripHeadsign?: string;
    velocidade?: number;
}

export async function fetchBuses(
    latitude: number,
    longitude: number,
    radius: number = 2000
): Promise<Bus[] | null> {
    void latitude; void longitude; void radius;
    {
        const response = await fastApiFetch('buses');

        const data: ApiBus[] = await response.json();


        if (!Array.isArray(data)) {
            throw new Error("Resposta inválida do serviço de ônibus.");
        }

        const buses: Bus[] = data.map((apiBus) => ({
            bus_id: apiBus.busID,
            latitude: apiBus.busLat,
            longitude: apiBus.busLon,
            velocidade: apiBus.velocidade,
            trip_headsign: apiBus.tripHeadsign,
            recorded_at: apiBus.timeStamp
        }));

        return buses;
    }
}