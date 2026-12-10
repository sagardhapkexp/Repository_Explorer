/**
 * Loads testData.json (or TEST_DATA_CONFIG) and stamps unique names per run.
 */
const fs = require('fs');
const path = require('path');
const { uniqueCaption } = require('../shared');

const TEST_DATA_PATH =
  process.env.TEST_DATA_CONFIG || path.join(__dirname, 'testData.json');

function loadTestData() {
  const raw = JSON.parse(fs.readFileSync(TEST_DATA_PATH, 'utf8'));
  const stamp = Date.now().toString().slice(-6);

  if (raw.project_name) {
    raw.project_name = `${raw.project_name}_${stamp}`;
  }
  if (raw.project_code) {
    raw.project_code = `${raw.project_code}_${stamp}`;
  }
  if (raw.user_story_name_full) {
    raw.user_story_name_full = uniqueCaption(
      raw.user_story_name_full.replace(/\s+/g, '_'),
    );
  }

  return raw;
}

module.exports = { loadTestData, TEST_DATA_PATH };
