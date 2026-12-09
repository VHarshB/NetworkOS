import {validateSession} from './engine.js';
const types=new Set(['copied','opened','user_confirmed_sent','skipped','snoozed','suppressed']);
const terminal=new Set(['user_confirmed_sent','skipped','snoozed','suppressed']);
// Reject corrupted extension storage before rendering or executing any action.
export function validatePanelState(state){
 if(!state||typeof state!=='object'||Array.isArray(state))throw Error('Invalid companion state.');
 const b=validateSession(state.bundle,{allowExpired:true}),items=new Map(b.items.map(i=>[i.actionId,i]));
 if(!Array.isArray(state.events)||state.events.length>100||!state.edits||typeof state.edits!=='object'||Array.isArray(state.edits))throw Error('Invalid saved companion data.');
 for(const [id,text] of Object.entries(state.edits))if(!items.has(id)||typeof text!=='string'||text.length>2000)throw Error('Invalid saved draft.');
 const ids=new Set(),done=new Set(),last=new Map(),start=Date.parse(b.createdAt),end=Date.parse(b.expiresAt);
 for(const ev of state.events){const item=items.get(ev?.actionId),at=Date.parse(ev?.at);if(!item||typeof ev.eventId!=='string'||!ev.eventId||ev.eventId.length>300||ids.has(ev.eventId)||done.has(ev.actionId)||ev.revision!==item.revision||!types.has(ev.type)||typeof ev.draft!=='string'||ev.draft.length>2000||ev.type==='user_confirmed_sent'&&!ev.draft.trim()||!Number.isFinite(at)||at<start||at>end||at>Date.now()+60000||at<(last.get(ev.actionId)||0))throw Error('Invalid saved event.');ids.add(ev.eventId);last.set(ev.actionId,at);if(terminal.has(ev.type))done.add(ev.actionId);}
 if(state.sealedAt!==undefined&&(!Number.isFinite(Date.parse(state.sealedAt))||Date.parse(state.sealedAt)<start||Date.parse(state.sealedAt)>Date.now()+60000||state.events.some(ev=>Date.parse(ev.at)>Date.parse(state.sealedAt))))throw Error('Invalid seal timestamp.');
 return state;
}
