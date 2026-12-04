/** Read current form state from mounted workflow panels before programmatic navigation. */
export function canLeaveInlineWorkflow(){
 if(typeof document==="undefined")return true;
 if(document.querySelector('[data-ps-inline-panel][data-saving="true"]'))return false;
 return !document.querySelector('[data-ps-inline-panel][data-dirty="true"]')||window.confirm("Discard your unsaved changes?");
}
