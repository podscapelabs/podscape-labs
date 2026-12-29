export const feedbackTitle="Your Feedback has been resolved";
const prefix="Your feedback:\n";
const divider="\n\nWhat we fixed:\n";
const noDetails="Marked as resolved. No specific fix details were recorded.";
export function makeFeedbackResolution(feedback:string,fix:string){
 return prefix+feedback.trim()+divider+fix.trim();
}
export function feedbackResolution(body:string,original?:string){
 if(body.startsWith(prefix)){
  const rest=body.slice(prefix.length);
  const split=original!==undefined&&rest.startsWith(original.trim()+divider)?original.trim().length:rest.indexOf(divider);
  if(split>=0)return {feedback:original?.trim()||rest.slice(0,split),fix:rest.slice(split+divider.length).trim()||noDetails};
 }
 const match=/^Thank you for submitting your feedback! We've resolved your (?:bug report|idea submission|feedback) from [\s\S]*?\. ([\s\S]*?)If you encounter any further issues, please submit new feedback directly from the affected page\. Happy keeping!$/.exec(body);
 return {feedback:original?.trim()||"Original feedback is unavailable.",fix:match?.[1].trim()||noDetails};
}
