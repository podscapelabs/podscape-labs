export const libraryCategories=["Collection","Species Mastery","Taxonomic Mastery","Valuation","Breeding","Husbandry","Discovery & Education","Photography","Research & Contribution","Keeper Tools","Customization","Wishlist","Community","Marketplace","Fun Zone","PodBound","Pod Exchange","Loyalty","Progression & Prestige","Secrets & Legacy"] as const;
export type LibraryCategory=typeof libraryCategories[number];
export const familyCategories:Record<string,LibraryCategory>={
 collection_population:"Collection",active_colony_count:"Collection",active_species_diversity:"Collection",
 species_population:"Species Mastery",species_longevity:"Species Mastery",species_breeding:"Breeding",
 collection_value_cad_cents:"Valuation",species_value_cad_cents:"Valuation",species_colony_value_cad_cents:"Valuation",care_days:"Husbandry"
};
export function legacyCategory(key:string):LibraryCategory{
 if(key.startsWith("secret_"))return "Secrets & Legacy";
 if(key.startsWith("ledger_")||key==="field_observer")return "Discovery & Education";
 if(/^collection_(genera|morph|cubaris|armadillidium|porcellio)/.test(key))return "Taxonomic Mastery";
 if(key.startsWith("collection_"))return "Collection";
 if(key.startsWith("wishlist_"))return "Wishlist";
 if(key.startsWith("breeding_"))return "Breeding";
 if(key.startsWith("care_")||key.startsWith("enclosure_"))return "Husbandry";
 if(key.startsWith("exchange_"))return "Pod Exchange";
 if(key.startsWith("puzzle_")||key.startsWith("game_")||key.startsWith("arcade_"))return "Fun Zone";
 if(key.includes("personalized")||key.startsWith("customize_")||key==="onboarding_complete")return "Customization";
 return "Progression & Prestige";
}
export type LibraryEntry={key:string;title:string;description:string;category:LibraryCategory;family:string|null;subjectId:string|null;exp:number;unlockedAt:string|null;rarity:string|null;percentage:number|null;hidden:boolean;progress?:{value:number;target:number;unit:string}|null};
export type LibraryPage={entries:LibraryEntry[];nextCursor:string|null};
export function libraryPageSize(value:number){return Number.isFinite(value)?Math.max(1,Math.min(100,Math.floor(value))):24}
