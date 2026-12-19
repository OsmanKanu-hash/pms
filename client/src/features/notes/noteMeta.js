// Display details for the notes: an icon for each topic and a reading time.
import { Egg, ShieldAlert, SprayCan, Syringe, Thermometer, Wheat } from "lucide-react";

const ICONS = { hygiene: SprayCan, vaccination: Syringe, feeding: Wheat, disease: ShieldAlert, brooding: Thermometer, layers: Egg };
const WORDS_PER_MINUTE = 200;

export const noteIcon = (id) => ICONS[id] ?? SprayCan;
export const readingMinutes = (note) => Math.max(1, Math.round(note.body.split(/\s+/).length / WORDS_PER_MINUTE));
