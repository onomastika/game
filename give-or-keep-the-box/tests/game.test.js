import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTIONS } from '../questions.js';
import {
  createGame, selectTile, answerQuestion, chooseKeep, chooseGive, selectRecipient,
  continueFromFeedback, nextTurn, finishEarly, winners, validateSaved, fullQuestion
} from '../game.js';

const names = n => Array.from({ length: n }, (_, i) => `Team ${i + 1}`);
const fixed = () => 0.37;
const answerFor = q => q.type === 'speaking' ? 0 : q.correct;

test('question bank contains 20 gap-fill questions and four Part 4 speaking prompts', () => {
  assert.equal(QUESTIONS.length, 24);
  assert.equal(new Set(QUESTIONS.map(q => q.id)).size, 24);
  const grammar = QUESTIONS.filter(q => q.type === 'gap-fill');
  const speaking = QUESTIONS.filter(q => q.type === 'speaking');
  assert.equal(grammar.length, 20);
  assert.equal(speaking.length, 4);
  for (const q of grammar) {
    assert.equal(q.answers.length, 4);
    assert.equal(new Set(q.answers).size, 4);
    assert.ok(q.correct >= 0 && q.correct < 4);
    assert.ok(!q.prompt.replace('_____', q.answers[q.correct]).includes('_____'));
  }
  assert.equal(grammar[13].prompt.replace('_____', grammar[13].answers[2]), 'How often does Mia visit her grandma?');
  assert.ok(speaking.every(q => q.prompt.startsWith('Tell me')));
});

test('every game includes all four speaking prompts and preserves equal box counts', () => {
  const speakingIds = new Set(QUESTIONS.filter(q => q.type === 'speaking').map(q => q.id));
  for (const [teamCount, turnCount] of [[2, 20], [3, 18], [4, 20]]) {
    const game = createGame(names(teamCount), fixed);
    assert.equal(game.tiles.length, turnCount);
    assert.equal(new Set(game.tiles.map(t => t.letter)).size, turnCount);
    assert.equal(new Set(game.tiles.map(t => t.questionId)).size, turnCount);
    assert.deepEqual(new Set(game.tiles.filter(t => speakingIds.has(t.questionId)).map(t => t.questionId)), speakingIds);
    assert.equal(game.tiles.filter(t => !speakingIds.has(t.questionId)).length, turnCount - 4);
    assert.equal(game.tiles.reduce((sum, t) => sum + t.boxValue, 0), 0);
    if (teamCount === 3) assert.ok(game.tiles.every(t => Math.abs(t.boxValue) !== 10));
  }
});

test('wrong gap-fill answers consume a letter without opening a box or awarding points', () => {
  let game = createGame(names(2), fixed);
  const tile = game.tiles.find(t => QUESTIONS.find(q => q.id === t.questionId).type === 'gap-fill');
  const q = QUESTIONS.find(x => x.id === tile.questionId);
  game = answerQuestion(selectTile(game, tile.letter), (q.correct + 1) % 4);
  assert.equal(game.phase, 'feedback');
  assert.equal(game.isCorrect, false);
  assert.equal(game.tiles.find(t => t.letter === tile.letter).used, true);
  assert.equal(game.teams.reduce((sum, team) => sum + team.score, 0), 0);
  game = continueFromFeedback(game);
  assert.equal(game.phase, 'board');
  assert.equal(game.activeTeamIndex, 1);
  assert.equal(selectTile(game, tile.letter), game);
});

test('Part 4 speaking response is teacher-confirmed and leads to the box decision', () => {
  let game = createGame(names(2), fixed);
  const tile = game.tiles.find(t => QUESTIONS.find(q => q.id === t.questionId).type === 'speaking');
  const q = QUESTIONS.find(x => x.id === tile.questionId);
  game = selectTile(game, tile.letter);
  assert.equal(fullQuestion(game), q.prompt);
  game = answerQuestion(game, 0);
  assert.equal(game.phase, 'feedback');
  assert.equal(game.isCorrect, true);
  game = continueFromFeedback(game);
  assert.equal(game.phase, 'decision');
});

test('KEEP applies either sign once to the active team', () => {
  for (const value of [300, -300]) {
    let game = createGame(names(2), fixed);
    const tile = game.tiles.find(t => QUESTIONS.find(q => q.id === t.questionId).type === 'gap-fill');
    game = { ...game, tiles: game.tiles.map(t => t.letter === tile.letter ? { ...t, boxValue: value } : t) };
    const q = QUESTIONS.find(x => x.id === tile.questionId);
    game = continueFromFeedback(answerQuestion(selectTile(game, tile.letter), q.correct));
    game = chooseKeep(game);
    assert.equal(game.phase, 'reveal');
    assert.equal(game.teams[0].score, value);
    assert.equal(chooseKeep(game), game);
  }
});

test('GIVE auto-selects an opponent in two-team games and validates the recipient for 3/4 teams', () => {
  let game = createGame(names(2), fixed);
  let tile = game.tiles.find(t => QUESTIONS.find(q => q.id === t.questionId).type === 'gap-fill');
  let q = QUESTIONS.find(x => x.id === tile.questionId);
  game = continueFromFeedback(answerQuestion(selectTile(game, tile.letter), q.correct));
  game = chooseGive(game);
  assert.equal(game.phase, 'reveal');
  assert.equal(game.recipientId, 'team-2');
  for (const n of [3, 4]) {
    game = createGame(names(n), fixed);
    tile = game.tiles.find(t => QUESTIONS.find(q => q.id === t.questionId).type === 'gap-fill');
    q = QUESTIONS.find(x => x.id === tile.questionId);
    game = continueFromFeedback(answerQuestion(selectTile(game, tile.letter), q.correct));
    game = chooseGive(game);
    assert.equal(game.phase, 'recipient');
    assert.equal(selectRecipient(game, 'team-1'), game);
    game = selectRecipient(game, 'team-2');
    assert.equal(game.phase, 'reveal');
    assert.equal(game.recipientId, 'team-2');
  }
});

test('reload-valid snapshots preserve a reveal phase and prevent duplicate scoring', () => {
  let game = createGame(names(2), fixed);
  const tile = game.tiles.find(t => QUESTIONS.find(q => q.id === t.questionId).type === 'gap-fill');
  const q = QUESTIONS.find(x => x.id === tile.questionId);
  game = continueFromFeedback(answerQuestion(selectTile(game, tile.letter), q.correct));
  game = chooseKeep(game);
  assert.ok(validateSaved(JSON.parse(JSON.stringify(game))));
  assert.equal(nextTurn(game).teams[0].score, game.teams[0].score);
  assert.equal(game.scoreApplied, true);
});

test('full run supports tied winners and reaches the existing 20-turn results screen', () => {
  let game = createGame(names(2), fixed);
  while (game.phase !== 'results') {
    if (game.phase === 'board') {
      const tile = game.tiles.find(t => !t.used);
      const q = QUESTIONS.find(x => x.id === tile.questionId);
      game = answerQuestion(selectTile(game, tile.letter), answerFor(q));
    } else if (game.phase === 'question') {
      game = answerQuestion(game, answerFor(QUESTIONS.find(q => q.id === game.tiles.find(t => t.letter === game.selectedTile).questionId)));
    } else if (game.phase === 'feedback') game = continueFromFeedback(game);
    else if (game.phase === 'decision') game = chooseKeep(game);
    else if (game.phase === 'reveal') game = nextTurn(game);
  }
  assert.equal(game.turnNumber, 20);
  assert.equal(game.tiles.length, 20);
  assert.ok(winners(game).length >= 1);
});

test('GIVE awards positive and negative values only to the receiving team; ties are shared', () => {
  for (const n of [2, 3, 4]) for (const value of [250, -250]) {
    let game = createGame(names(n), fixed);
    const tile = game.tiles.find(t => QUESTIONS.find(q => q.id === t.questionId).type === 'gap-fill');
    game = { ...game, tiles: game.tiles.map(t => t.letter === tile.letter ? { ...t, boxValue: value } : t) };
    const q = QUESTIONS.find(x => x.id === tile.questionId);
    game = continueFromFeedback(answerQuestion(selectTile(game, tile.letter), q.correct));
    game = chooseGive(game);
    if (n > 2) {
      assert.equal(game.phase, 'recipient');
      game = selectRecipient(game, 'team-2');
    }
    assert.equal(game.phase, 'reveal');
    assert.equal(game.teams[0].score, 0);
    assert.equal(game.teams[1].score, value);
    if (n > 2) assert.equal(game.teams[2].score, 0);
  }
  const tied = createGame(names(4), fixed);
  assert.deepEqual(winners(tied).map(t => t.id), ['team-1', 'team-2', 'team-3', 'team-4']);
});

test('teacher can confirm an early finish and see current leaders', () => {
  let game = createGame(names(3), fixed);
  game = { ...game, teams: game.teams.map((team, i) => ({ ...team, score: [20, -5, 20][i] })) };
  const ended = finishEarly(game);
  assert.equal(ended.phase, 'results');
  assert.deepEqual(winners(ended).map(team => team.id), ['team-1', 'team-3']);
  assert.equal(finishEarly(ended), ended);
});
