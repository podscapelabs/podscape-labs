/**
 * Canonical, user-facing dashboard widget names.
 * Internal IDs and saved layout keys must stay unchanged for existing users.
 * Use these labels in widget libraries, dashboard headings, and edit controls.
 */
export const homeWidgetNames={
 collectionSummary:"My Collection Overview",
 recent:"Recently Updated",
 colony:"My Colony",
 games:"Play a Little",
 progress:"My Progress",
 schedule:"Care Schedule",
 guides:"Field Guide",
 community:"Community",
 pins:"Favorites",
} as const;

export const managerWidgetNames={
 hero:"Manager Overview",
 stats:"Colony Totals",
 care:"Care Schedule",
 tools:"Shortcuts",
 activity:"Recent Care",
 enclosures:"Your Bins",
 insights:"Colony Insights",quickBin:"Quick Bin Actions",substrate:"Substrate Calculator",watch:"Colony Watch",
} as const;

export const shopWidgetNames={featured:"Featured Products",categories:"Shop Categories",recent:"Recently Added Products",availability:"Availability Overview",vendors:"Vendor Discovery",budget:"Mystery Pack",sale:"On Sale",history:"Purchase History"} as const;
