export type SubstrateUnit="metric"|"imperial";
export type DimensionInput={text:string;unit:SubstrateUnit};
export const CM_PER_INCH=2.54;
export const LITRES_PER_US_QUART=0.946352946;
export const SUBSTRATE_UNIT_KEY="podscape-substrate-unit-v1";
export function dimensionInCm(input:DimensionInput):number{
 if(!input.text.trim())return NaN;
 return Number(input.text)*(input.unit==="imperial"?CM_PER_INCH:1);
}
export function dimensionDisplay(input:DimensionInput,unit:SubstrateUnit):string{
 if(input.unit===unit||!input.text.trim())return input.text;
 const cm=dimensionInCm(input);
 if(!Number.isFinite(cm))return "";
 const value=unit==="imperial"?cm/CM_PER_INCH:cm;
 return String(Number(value.toFixed(6)));
}
export function substrateLitres(inputs:readonly DimensionInput[]):number|null{
 const cm=inputs.map(dimensionInCm);
 return cm.length===3&&cm.every(value=>Number.isFinite(value)&&value>0&&value<=1000+1e-8)?cm[0]*cm[1]*cm[2]/1000:null;
}
export function substrateResult(litres:number,unit:SubstrateUnit):string{
 const volume=unit==="imperial"?litres/LITRES_PER_US_QUART:litres;
 return volume.toLocaleString("en-CA",{maximumFractionDigits:2})+(unit==="imperial"?" US qt":" L");
}

/** Read a leading depth or range; keep conditional or open-ended advice manual. */
export function indexDepths(value: string): DimensionInput[] {
 const recommendation = value.trim()
  .replace(/\s*\(\d+(?:\.\d+)?(?:\s*[-–—]\s*\d+(?:\.\d+)?)?\s*(?:cm|inches|in|")\)\s*/i, " ")
  .trim();
 if (/\d[^;]*;|\b(?:at least|minimum|maximum|or deeper|or more|or less|up to)\b/i.test(recommendation)) return [];
 const match = recommendation.match(/^(\d+(?:\.\d+)?)(?:\s*(?:[-–—]|to)\s*(\d+(?:\.\d+)?))?\s*(cm|in|inches|inch|")(?:\s*(?:\([^\d]*\)\.?|(?:of|as|for)\s+[^\d]+|,\s*[^\d]+))?$/i);
 if (!match) return [];
 const unit = match[3].toLowerCase() === "cm" ? "metric" : "imperial";
 const depths: DimensionInput[] = [match[1], match[2]].filter(Boolean).map(text => ({text, unit}));
 const cm = depths.map(dimensionInCm);
 return cm.every(n => n > 0 && n <= 1000) && !(cm[1] < cm[0]) ? depths : [];
}

/** Display a bounded Index recommendation with one shared volume unit. */
export function substrateResultRange(volumes:readonly number[],unit:SubstrateUnit):string{
 const suffix=unit==="imperial"?" US qt":" L";
 const labels=[...new Set(volumes.map(volume=>substrateResult(volume,unit).slice(0,-suffix.length)))];
 return labels.join("–")+suffix;
}
