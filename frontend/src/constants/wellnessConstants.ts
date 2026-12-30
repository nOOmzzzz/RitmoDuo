import { CheckCircle2, Dumbbell, Scale, Utensils } from "lucide-react";
import { CategoryType, FrequencyType } from "@/types/wellnessTypes";

export const AVATAR_COLORS = [
  { name: "Esmeralda", value: "#00A884" },
  { name: "Coral", value: "#F05438" },
  { name: "Azul", value: "#2563EB" },
  { name: "Ámbar", value: "#D97706" },
  { name: "Grafito", value: "#374151" },
];

export const WEEKDAY_CHIPS = [
  { id: 0, short: "L", label: "Lun" },
  { id: 1, short: "M", label: "Mar" },
  { id: 2, short: "X", label: "Mié" },
  { id: 3, short: "J", label: "Jue" },
  { id: 4, short: "V", label: "Vie" },
  { id: 5, short: "S", label: "Sáb" },
  { id: 6, short: "D", label: "Dom" },
];

export const CATEGORY_META: Record<
  CategoryType,
  {
    label: string;
    placeholder: string;
    defaultUnit: string;
    valueLabel: string;
    badge: string;
    icon: typeof Dumbbell;
  }
> = {
  exercise: {
    label: "Ejercicio",
    placeholder: "Ej. Corrí 5 km o rutina de fuerza",
    defaultUnit: "min",
    valueLabel: "Duración / Cantidad",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: Dumbbell,
  },
  nutrition: {
    label: "Comida",
    placeholder: "Ej. Pollo con arroz y ensalada",
    defaultUnit: "kcal",
    valueLabel: "Cantidad (kcal / g)",
    badge: "bg-orange-50 text-orange-700 border-orange-200",
    icon: Utensils,
  },
  weight: {
    label: "Peso",
    placeholder: "Ej. Pesaje matutino",
    defaultUnit: "kg",
    valueLabel: "Peso registrado",
    badge: "bg-sky-50 text-sky-700 border-sky-200",
    icon: Scale,
  },
  habit: {
    label: "Hábito",
    placeholder: "Ej. 2.5L de agua o 8h de sueño",
    defaultUnit: "vasos",
    valueLabel: "Cantidad",
    badge: "bg-zinc-100 text-zinc-700 border-zinc-200",
    icon: CheckCircle2,
  },
};

export const FREQUENCY_LABEL: Record<FrequencyType, string> = {
  daily: "Diario",
  weekly: "Semanal",
  milestone: "Meta",
};
