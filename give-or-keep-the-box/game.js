import { QUESTIONS } from './questions.js?v=20261128-5';
export const STORAGE_KEY = 'give-or-keep-box-v1';
export const BOX_VALUES = [10,20,30,50,75,100,150,200,300,500,-10,-20,-30,-50,-75,-100,-150,-200,-300,-500];
export function shuffle(items, rng=Math.random) {
  const result=[...items]; for(let i=result.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[result[i],result[j]]=[result[j],result[i]];} return result;
}
export function createGame(names, rng=Math.random) {
  if(names.length<2||names.length>4) throw new Error('Choose 2 to 4 teams');
  const values=shuffle(names.length===3?BOX_VALUES.filter(v=>Math.abs(v)!==10):BOX_VALUES,rng);
  const speaking=shuffle(QUESTIONS.filter(q=>q.type==='speaking'),rng);
  const gapFill=shuffle(QUESTIONS.filter(q=>q.type==='gap-fill'),rng).slice(0,values.length-speaking.length);
  const questions=shuffle([...speaking,...gapFill],rng);
  return {schemaVersion:1,teams:names.map((name,i)=>({id:`team-${i+1}`,name:name.trim()||`Team ${i+1}`,score:0})),activeTeamIndex:0,tiles:questions.slice(0,values.length).map((question,i)=>({letter:String.fromCharCode(65+i),questionId:question.id,boxValue:values[i],used:false})),phase:'board',selectedTile:null,selectedAnswer:null,isCorrect:null,recipientId:null,scoreApplied:false,turnNumber:0,soundEnabled:true};
}
const questionFor=(s)=>QUESTIONS.find(q=>q.id===s.tiles.find(t=>t.letter===s.selectedTile)?.questionId);
export function fullQuestion(state){const q=questionFor(state);return q?(q.type==='speaking'?q.prompt:q.prompt.replace('_____',q.answers[q.correct])):'';}
export function selectTile(s,letter){if(s.phase!=='board')return s;const tile=s.tiles.find(t=>t.letter===letter&&!t.used);if(!tile)return s;return {...s,phase:'question',selectedTile:letter,selectedAnswer:null,isCorrect:null,recipientId:null,scoreApplied:false,turnNumber:s.turnNumber+1};}
export function answerQuestion(s,index){if(s.phase!=='question'||!Number.isInteger(index)||index<0)return s;const q=questionFor(s);if(q.type==='speaking'&&index!==0)return s;if(q.type!=='speaking'&&index>3)return s;const correct=q.type==='speaking'?true:index===q.correct;return {...s,phase:'feedback',selectedAnswer:index,isCorrect:correct,tiles:s.tiles.map(t=>t.letter===s.selectedTile?{...t,used:true}:t)};}
export function chooseKeep(s){if(s.phase!=='decision')return s;return applyBox(s,s.teams[s.activeTeamIndex].id);}
export function chooseGive(s,recipientId){if(s.phase!=='decision')return s;if(s.teams.length===2)return applyBox(s,s.teams.find(t=>t.id!==s.teams[s.activeTeamIndex].id).id);if(!recipientId)return {...s,phase:'recipient'};if(!s.teams.some(t=>t.id===recipientId&&t.id!==s.teams[s.activeTeamIndex].id))return s;return {...s,phase:'recipient'};}
export function selectRecipient(s,id){if(s.phase!=='recipient'||!s.teams.some(t=>t.id===id&&t.id!==s.teams[s.activeTeamIndex].id))return s;return applyBox(s,id);}
function applyBox(s,id){if(s.scoreApplied)return s;const tile=s.tiles.find(t=>t.letter===s.selectedTile),recipient=s.teams.find(t=>t.id===id);if(!tile||!recipient)return s;return {...s,phase:'reveal',recipientId:id,scoreApplied:true,teams:s.teams.map(t=>t.id===id?{...t,score:t.score+tile.boxValue}:t)};}
export function continueFromFeedback(s){if(s.phase!=='feedback')return s;if(s.isCorrect)return {...s,phase:'decision'};return advanceTurn(s);}
export function nextTurn(s){if(s.phase!=='reveal')return s;return advanceTurn(s);}
export function finishEarly(s){if(s.phase==='results')return s;return {...s,phase:'results'};}
function advanceTurn(s){if(s.turnNumber>=s.tiles.length)return {...s,phase:'results'};return {...s,phase:'board',activeTeamIndex:(s.activeTeamIndex+1)%s.teams.length,selectedTile:null,selectedAnswer:null,isCorrect:null,recipientId:null,scoreApplied:false};}
export function winners(s){const high=Math.max(...s.teams.map(t=>t.score));return s.teams.filter(t=>t.score===high);}
export function validateSaved(s){return !!s&&s.schemaVersion===1&&Array.isArray(s.teams)&&s.teams.length>=2&&s.teams.length<=4&&Array.isArray(s.tiles)&&['board','question','feedback','decision','recipient','reveal','results'].includes(s.phase)&&Number.isInteger(s.activeTeamIndex)&&s.activeTeamIndex>=0&&s.activeTeamIndex<s.teams.length&&s.tiles.every(t=>t&&typeof t.letter==='string'&&QUESTIONS.some(q=>q.id===t.questionId)&&Number.isInteger(t.boxValue)&&typeof t.used==='boolean')&&s.teams.every(t=>t&&typeof t.id==='string'&&typeof t.name==='string'&&Number.isFinite(t.score));}
