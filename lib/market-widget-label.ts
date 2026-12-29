/** Keep the saved widget ID identical across species, but name its measured organism. */
export function marketPriceWidgetTitle(organismGroup?:string):string{
 return organismGroup==="springtail"?"Average Price per Springtail":"Average Price per Pod";
}
