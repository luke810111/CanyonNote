export type TileLayerId = "osm" | "rudy" | "google-map" | "google-satellite";

export interface TileLayerConfig {
  id: TileLayerId;
  label: string;
  url: string;
  attribution: string;
  maxZoom: number;
}

export const TILE_LAYERS: Record<TileLayerId, TileLayerConfig> = {
  osm: {
    id: "osm",
    label: "OpenStreetMap",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
  rudy: {
    id: "rudy",
    label: "魯地圖",
    url: "https://tile.happyman.idv.tw/map/moi_osm/{z}/{x}/{y}.png",
    attribution: '&copy; <a href="https://rudy.basecamp.tw">魯地圖</a>',
    maxZoom: 18,
  },
  "google-map": {
    id: "google-map",
    label: "Google 地圖",
    url: "https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}",
    attribution: "&copy; Google",
    maxZoom: 20,
  },
  "google-satellite": {
    id: "google-satellite",
    label: "Google 衛星",
    url: "https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
    attribution: "&copy; Google",
    maxZoom: 20,
  },
};

export const DEFAULT_TILE_LAYER: TileLayerId = "rudy";

export const TILE_LAYER_LIST = Object.values(TILE_LAYERS);
