/** Single interaction contract for editable PodScape dashboards and navigation. */
export const EDIT_HOLD_MS = 700;
export const EDIT_MOVE_CANCEL_PX = 9;
export const EDIT_CLICK_SUPPRESS_MS = 450;

/** Confirmation text uses consistent, user-friendly boundaries and never implies data deletion. */
export function confirmWorkspaceReset(
 area:"market"|"account"|"achievements"|"analytics"|"home"|"index"|"community"|"field-guide"|"podbound"|"colony"|"colonies"|"owner-studio"|"shop"|"fun-zone"|"manager"|"species"|"home-shortcuts"|"manager-shortcuts"|"bottom-navigation"|"portal-shortcuts"
):boolean {
 const messages:Record<typeof area,string>={
  market:"Reset Market widgets? Pricing evidence and regional preferences stay unchanged.",
  account:"Reset Account widgets? Your profile, security and progress stay unchanged.",
  index:"Reset Index widgets? Your species collection and wishlist stay unchanged.",
  "field-guide":"Reset Guides widgets? Your shortcuts and guide content stay unchanged.",
  colonies:"Reset My Colonies widgets? Your bins, records, and shortcuts stay unchanged.",
  colony:"Reset the shared layout and widget sizes for all colonies on this device? Care records and notes will stay unchanged.",
  podbound:"Reset PodBound widgets? Cards, published artwork and shortcuts stay unchanged.",
  community:"Reset Community widgets to their default layout? Your shortcuts and account data stay unchanged.",
  analytics:"Reset Analytics widgets? No statistics or administrative data will change.",
 "achievements":"Reset achievement widgets? Your earned achievements and EXP will stay unchanged.",
 "owner-studio":"Reset Owner Studio widgets? No administrative data or settings will change.",
  shop:"Reset Shop to its default dashboard? Only the widget selection and arrangement will change.",
  home:"Reset Home to its default layout? Optional widgets and their arrangement will change. Your colonies, favorites and account data stay safe.",
  "fun-zone":"Reset Fun Zone to its default layout? Your favourite games, puzzle completions and account progress will stay safe.",
  manager:"Reset Manager widgets to their default layout and sizes? Your shortcuts, colonies and care records will stay unchanged.",
  species:"Reset the Species Dashboard layout for all species? Your collection and species information will stay safe.",
  "home-shortcuts":"Reset your Home shortcuts to their defaults? This won't change the rest of your dashboard or delete any data.",
  "manager-shortcuts":"Reset Manager Quick Tools to their defaults? Your colonies and care records will stay safe.",
  "bottom-navigation":"Reset your bottom navigation shortcuts to their defaults? Your dashboards and account data will not change.",
  "portal-shortcuts":"Reset these portal shortcuts to their defaults? Your widgets, collections and account data will stay unchanged."
 };
 return typeof window!=="undefined" && window.confirm(messages[area]);
}
