/**
 * Data-driven cases for List Allowed Values (CLLG-491817).
 * keep simple: each row is one assertion scenario.
 */

const CHAR_80 = 'A'.repeat(80);
const CHAR_81 = 'A'.repeat(81);
const HINT_500 = 'H'.repeat(500);
const HINT_501 = 'H'.repeat(501);

/** Happy-path creates — expect saved on grid */
const createOk = [
  { tc: 'TC-490385', value: 'Medium', weightage: '65', usageHint: 'hint-ok', note: 'valid value+hint+weight' },
  { tc: 'TC-490385', value: 'BoundaryMax', weightage: '100', usageHint: '', note: 'weightage 100' },
  { tc: 'TC-490385', value: 'BoundaryMin', weightage: '0', usageHint: '', note: 'weightage 0' },
  { tc: 'TC-490385', value: 'HintMax', weightage: '10', usageHint: HINT_500, note: 'usage hint 500 chars' },
  { tc: 'TC-490465', value: CHAR_80, weightage: '1', usageHint: '', note: 'value 80 chars' },
];

/** Rejected creates — expect NOT on grid (or trimmed form not saved as typed) */
const createReject = [
  { tc: 'TC-490385', value: 'BadWeightHigh', weightage: '135', usageHint: '', note: 'weightage > 100' },
  { tc: 'TC-490385', value: 'BadWeightNeg', weightage: '-23', usageHint: '', note: 'weightage negative' },
  { tc: 'TC-490385', value: 'BadWeightAbc', weightage: 'ABC', usageHint: '', note: 'weightage non-numeric' },
  { tc: 'TC-490385', value: 'BadHint', weightage: '10', usageHint: HINT_501, note: 'usage hint > 500' },
  { tc: 'TC-490465', value: CHAR_81, weightage: '1', usageHint: '', note: 'value 81 chars' },
  { tc: 'TC-490465', value: '', weightage: '1', usageHint: '', note: 'empty value' },
  { tc: 'TC-490465', value: '   ', weightage: '1', usageHint: '', note: 'spaces only' },
  { tc: 'TC-490465', value: 'Bad/Slash', weightage: '1', usageHint: '', note: 'special /' },
  { tc: 'TC-490465', value: 'Bad:Colon', weightage: '1', usageHint: '', note: 'special :' },
  { tc: 'TC-490465', value: 'Bad*Star', weightage: '1', usageHint: '', note: 'special *' },
];

/** Trim — typed value vs expected grid caption */
const trimCases = [
  { tc: 'TC-490388', typed: ' Low ', expectValue: 'Low', weightage: '5', note: 'trim spaces' },
];

/** Duplicate attempts after seedValue exists */
const duplicateAdd = [
  { tc: 'TC-490387', seed: 'Medium', typed: 'Medium', note: 'exact duplicate' },
  { tc: 'TC-490387', seed: 'Medium', typed: 'Medium ', note: 'trailing space duplicate' },
  { tc: 'TC-490387', seed: 'Medium', typed: ' Medium', note: 'leading space duplicate' },
  { tc: 'TC-490387', seed: 'Medium', typed: 'medium', note: 'case-insensitive duplicate' },
  { tc: 'TC-490387', seed: 'Medium', typed: 'MEDIUM', note: 'case-insensitive duplicate upper' },
];

/** Edit duplicate — seed two values, edit one to match the other */
const duplicateEdit = [
  { tc: 'TC-490475', from: 'NeedNow', to: 'Highest', note: 'edit to existing value' },
  { tc: 'TC-490475', from: 'NeedNow', to: 'Highest ', note: 'edit to existing with trailing space' },
  { tc: 'TC-490475', from: 'NeedNow', to: 'highest', note: 'edit to existing case-insensitive' },
];

/** Edit happy path */
const editOk = [
  { tc: 'TC-490394', from: 'EditMe', to: 'Edited', usageHint: 'updated-hint', weightage: '20', note: 'edit value+hint' },
];

/** Arrange — seed order then actions */
const arrangeSeed = ['Charlie', 'Alpha', 'Bravo'];
const arrangeCases = [
  { tc: 'TC-514965', select: 'Bravo', action: 'up', note: 'move up' },
  { tc: 'TC-514965', select: 'Alpha', action: 'top', note: 'move to top' },
  { tc: 'TC-514965', select: 'Charlie', action: 'bottom', note: 'move to bottom' },
  { tc: 'TC-514965', select: 'Alpha', action: 'alpha', expectOrder: ['Alpha', 'Bravo', 'Charlie'], note: 'arrange alphabetically' },
];

module.exports = {
  createOk,
  createReject,
  trimCases,
  duplicateAdd,
  duplicateEdit,
  editOk,
  arrangeSeed,
  arrangeCases,
  CHAR_80,
  CHAR_81,
};
