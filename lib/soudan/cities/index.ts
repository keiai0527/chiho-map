// 都市別 くらしの相談ナビ データの一覧（公開中の全都市）
import type { CitySoudanData } from "../types";
import { fukuoka } from "./fukuoka";
import { hiroshima } from "./hiroshima";
import { kawasaki } from "./kawasaki";
import { kobe } from "./kobe";
import { kyoto } from "./kyoto";
import { nagoya } from "./nagoya";
import { osaka } from "./osaka";
import { saitama } from "./saitama";
import { sapporo } from "./sapporo";
import { sendai } from "./sendai";
import { yokohama } from "./yokohama";

export const CITY_SOUDAN: Record<string, CitySoudanData> = {
  fukuoka,
  hiroshima,
  kawasaki,
  kobe,
  kyoto,
  nagoya,
  osaka,
  saitama,
  sapporo,
  sendai,
  yokohama,
};

export function getCitySoudan(cityId: string): CitySoudanData | undefined {
  return CITY_SOUDAN[cityId];
}
