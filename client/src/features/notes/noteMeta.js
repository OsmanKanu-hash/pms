// Display details for the notes: an icon and topic for each, a reading time,
// a heading for each paragraph, a short "In short" list, and the pages of the
// app that the note relates to. The note text itself is in notes.js.
import { Egg, ShieldAlert, SprayCan, Syringe, Thermometer, Wheat } from "lucide-react";

const WORDS_PER_MINUTE = 200;

// Topics in display order. The colour of each is set in CSS by [data-topic].
export const TOPICS = [
  { id: "health", label: "Bird health" },
  { id: "feeding", label: "Feeding" },
  { id: "raising", label: "Raising birds" },
];

// sections: one heading per paragraph of the note, in order.
// points: the note's main advice in a line each, taken from its own text.
// related: permission areas of the pages the note is about (see lib/navigation.js).
const DETAILS = {
  hygiene: {
    icon: SprayCan,
    topic: "health",
    sections: ["Water, drinkers and feeders", "Litter and housing", "Disinfecting between batches"],
    points: [
      "Clean drinkers and feeders every day, and replace dirty water straight away.",
      "Remove wet, dirty litter and keep the house dry and well ventilated.",
      "Disinfect equipment and housing between batches with a poultry-safe disinfectant.",
    ],
    related: ["birds", "mortality"],
  },
  vaccination: {
    icon: Syringe,
    topic: "health",
    sections: ["Why vaccinate", "Giving vaccines safely", "Records and follow-up"],
    points: [
      "Follow a schedule from a vet or poultry health professional.",
      "Keep vaccines cold and out of sunlight, and never use expired ones.",
      "Record every vaccination and watch the birds for reactions afterwards.",
    ],
    related: ["vaccines"],
  },
  disease: {
    icon: ShieldAlert,
    topic: "health",
    sections: ["Keeping disease out", "Daily checks and sick birds", "Records and reporting"],
    points: [
      "Limit visitors, and make everyone follow hygiene rules when they enter.",
      "Check the birds daily; separate sick birds and get veterinary advice early.",
      "Record symptoms and deaths, and report a sudden rise in deaths at once.",
    ],
    related: ["mortality", "vaccines"],
  },
  feeding: {
    icon: Wheat,
    topic: "feeding",
    sections: ["The right feed for each stage", "Feeding routine and storage", "Clean water"],
    points: [
      "Use feed made for the birds' age and purpose.",
      "Feed at regular times with enough feeder space, and store feed cool and dry.",
      "Keep clean water available all day, and watch intake in hot weather.",
    ],
    related: ["feeding", "formula"],
  },
  brooding: {
    icon: Thermometer,
    topic: "raising",
    sections: ["Preparing for chicks", "Getting the temperature right", "The first weeks"],
    points: [
      "Clean, disinfect and prepare the brooding area before the chicks arrive.",
      "Watch how the chicks spread out, and check the temperature with a thermometer.",
      "Give clean water and starter feed as soon as the chicks arrive.",
    ],
    related: ["birds", "feeding"],
  },
  layers: {
    icon: Egg,
    topic: "raising",
    sections: ["Feed and water", "Nests, light and comfort", "Collecting eggs and records"],
    points: [
      "Give balanced layer feed with enough calcium, and water all day.",
      "Provide enough nest boxes and keep the lighting schedule steady.",
      "Collect eggs several times a day and keep production records.",
    ],
    related: ["eggs", "feeding"],
  },
};

const FALLBACK = { icon: SprayCan, topic: "health", sections: [], points: [], related: [] };

export const noteDetails = (id) => DETAILS[id] ?? FALLBACK;
export const noteIcon = (id) => noteDetails(id).icon;
export const noteTopic = (id) => TOPICS.find((topic) => topic.id === noteDetails(id).topic) ?? TOPICS[0];
export const readingMinutes = (note) => Math.max(1, Math.round(note.body.split(/\s+/).length / WORDS_PER_MINUTE));

// The note's paragraphs (a blank line starts a new one), each with its heading.
export const noteSections = (note) => {
  const { sections } = noteDetails(note.id);
  return note.body
    .split(/\n\s*\n/)
    .map((text) => text.trim())
    .filter(Boolean)
    .map((text, index) => ({ heading: sections[index], text }));
};
