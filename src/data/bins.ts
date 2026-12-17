export type BinId =
  | "plastico"
  | "ordinarios"
  | "organicos"
  | "papel"
  | "vidrio"
  | "metal"
  | "peligrosos";

export type WasteItemKind =
  | "plastic_bottle"
  | "apple"
  | "cardboard"
  | "paper"
  | "glass"
  | "metal"
  | "battery";

export type BinFinishPreset = "satin_color" | "bicolor" | "graphite";

export const MIN_MODEL_CONFIDENCE = 0.55;

export const MODEL_CLASS_TO_BIN: Partial<Record<string, BinId>> = {
  cardboard: "papel",
  glass: "vidrio",
  metal: "metal",
  paper: "papel",
  plastic: "plastico",
  trash: "ordinarios",
};

export interface BinSpec {
  id: BinId;
  keyNumber: string;
  shortLabel: string;
  headerTitle: string;
  headerSubtitle: string;
  colorHex: string;
  lidColorHex: string;
  interiorHex: string;
  capacityLabel: string;
  examples: string[];
  wasteKind: WasteItemKind;
  wasteExampleName: string;
}

export const BIN_SPECS: BinSpec[] = [
  {
    id: "plastico",
    keyNumber: "1",
    shortLabel: "Plástico",
    headerTitle: "Plástico",
    headerSubtitle: "Envases y PET",
    colorHex: "#2063c4",
    lidColorHex: "#2872de",
    interiorHex: "#15448a",
    capacityLabel: "50 L",
    examples: ["Botellas PET", "Tapas plásticas", "Envases limpios"],
    wasteKind: "plastic_bottle",
    wasteExampleName: "Botella PET",
  },
  {
    id: "ordinarios",
    keyNumber: "2",
    shortLabel: "Ordinarios",
    headerTitle: "Ordinarios",
    headerSubtitle: "No aprovechables",
    colorHex: "#19874c",
    lidColorHex: "#209e5a",
    interiorHex: "#105c33",
    capacityLabel: "50 L",
    examples: ["Envolturas usadas", "Servilletas", "Residuos comunes"],
    wasteKind: "paper",
    wasteExampleName: "Envoltura",
  },
  {
    id: "organicos",
    keyNumber: "3",
    shortLabel: "Orgánicos",
    headerTitle: "Orgánicos",
    headerSubtitle: "Compostables",
    colorHex: "#946038",
    lidColorHex: "#aa7144",
    interiorHex: "#633e22",
    capacityLabel: "50 L",
    examples: ["Frutas", "Cáscaras", "Restos vegetales"],
    wasteKind: "apple",
    wasteExampleName: "Manzana",
  },
  {
    id: "papel",
    keyNumber: "4",
    shortLabel: "Papel y Cartón",
    headerTitle: "Papel y Cartón",
    headerSubtitle: "Fibras limpias",
    colorHex: "#525d6d",
    lidColorHex: "#637082",
    interiorHex: "#373f4a",
    capacityLabel: "50 L",
    examples: ["Cajas plegadas", "Cuadernos", "Hojas impresas"],
    wasteKind: "cardboard",
    wasteExampleName: "Caja",
  },
  {
    id: "vidrio",
    keyNumber: "5",
    shortLabel: "Vidrio",
    headerTitle: "Vidrio",
    headerSubtitle: "Envases limpios",
    colorHex: "#0f868f",
    lidColorHex: "#149ea8",
    interiorHex: "#095a61",
    capacityLabel: "50 L",
    examples: ["Botellas", "Frascos", "Tarros"],
    wasteKind: "glass",
    wasteExampleName: "Frasco",
  },
  {
    id: "metal",
    keyNumber: "6",
    shortLabel: "Metal",
    headerTitle: "Metal",
    headerSubtitle: "Latas y aluminio",
    colorHex: "#c47418",
    lidColorHex: "#db8621",
    interiorHex: "#874f0e",
    capacityLabel: "50 L",
    examples: ["Latas", "Tapas metálicas", "Aluminio"],
    wasteKind: "metal",
    wasteExampleName: "Lata",
  },
  {
    id: "peligrosos",
    keyNumber: "7",
    shortLabel: "Peligrosos",
    headerTitle: "Peligrosos",
    headerSubtitle: "Manejo especial",
    colorHex: "#cc2b34",
    lidColorHex: "#e0363f",
    interiorHex: "#8c1c22",
    capacityLabel: "50 L",
    examples: ["Pilas y baterías", "Aerosoles", "Cortopunzantes"],
    wasteKind: "battery",
    wasteExampleName: "Pila",
  },
];

export const FINISH_PRESETS: Record<
  BinFinishPreset,
  {
    label: string;
    bodyHex: string | null;
    plinthHex: string;
    trimHex: string;
    decalMode: "dark" | "light";
  }
> = {
  satin_color: {
    label: "Color satinado",
    bodyHex: null,
    plinthHex: "#20242b",
    trimHex: "#dadde3",
    decalMode: "light",
  },
  bicolor: {
    label: "Bicolor cálido",
    bodyHex: "#f1ede6",
    plinthHex: "#23272e",
    trimHex: "#c9ced6",
    decalMode: "dark",
  },
  graphite: {
    label: "Grafito",
    bodyHex: "#262b33",
    plinthHex: "#15181d",
    trimHex: "#a3aab6",
    decalMode: "light",
  },
};
