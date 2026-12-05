import type { DistrictId, LocalizedString } from "./types";

export const DISTRICTS: Record<
  DistrictId,
  { id: DistrictId; name: LocalizedString; neighbors: DistrictId[] }
> = {
  almaly: {
    id: "almaly",
    name: { ru: "Алмалы", kk: "Алмалы", en: "Almaly", tr: "Almalı" },
    neighbors: ["bostandyk", "medeu", "jetsu"],
  },
  alatau: {
    id: "alatau",
    name: { ru: "Алатау", kk: "Алатау", en: "Alatau", tr: "Alatau" },
    neighbors: ["turksib", "jetsu", "nauryzbai"],
  },
  auezov: {
    id: "auezov",
    name: { ru: "Ауэзов", kk: "Әуезов", en: "Auezov", tr: "Auezov" },
    neighbors: ["bostandyk", "almaly", "nauryzbai"],
  },
  bostandyk: {
    id: "bostandyk",
    name: {
      ru: "Бостандык",
      kk: "Бостандық",
      en: "Bostandyk",
      tr: "Bostandık",
    },
    neighbors: ["almaly", "medeu", "auezov"],
  },
  jetsu: {
    id: "jetsu",
    name: { ru: "Жетысу", kk: "Жетісу", en: "Zhetysu", tr: "Jetisu" },
    neighbors: ["almaly", "turksib", "alatau"],
  },
  medeu: {
    id: "medeu",
    name: { ru: "Медеу", kk: "Медеу", en: "Medeu", tr: "Medeu" },
    neighbors: ["bostandyk", "almaly"],
  },
  nauryzbai: {
    id: "nauryzbai",
    name: {
      ru: "Наурызбай",
      kk: "Наурызбай",
      en: "Nauryzbai",
      tr: "Nauryzbay",
    },
    neighbors: ["auezov", "alatau"],
  },
  turksib: {
    id: "turksib",
    name: { ru: "Турксиб", kk: "Түрксіб", en: "Turksib", tr: "Türksib" },
    neighbors: ["jetsu", "alatau"],
  },
};

export const DISTRICT_ALIASES: Record<string, DistrictId> = {
  алмалы: "almaly",
  almaly: "almaly",
  алатау: "alatau",
  alatau: "alatau",
  ауэзов: "auezov",
  әуезов: "auezov",
  auezov: "auezov",
  бостандык: "bostandyk",
  бостандық: "bostandyk",
  bostandyk: "bostandyk",
  жетысу: "jetsu",
  жетісу: "jetsu",
  jetsu: "jetsu",
  zhetysu: "jetsu",
  медеу: "medeu",
  medeu: "medeu",
  наурызбай: "nauryzbai",
  nauryzbai: "nauryzbai",
  турксиб: "turksib",
  түрксіб: "turksib",
  turksib: "turksib",
};
