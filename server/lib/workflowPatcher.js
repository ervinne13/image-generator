const fs = require('fs');
const path = require('path');

const WORKFLOW_PATH = path.join(__dirname, '../../workflow.json');

function loadWorkflow() {
  return JSON.parse(fs.readFileSync(WORKFLOW_PATH, 'utf8'));
}

function findNodeByTitle(workflow, title) {
  return Object.entries(workflow).find(([, node]) => node._meta?.title === title);
}

function patchWorkflow({ prompt, negativePrompt, image1Name, image2Name, seed, profileId }) {
  const workflow = loadWorkflow();

  const set = (title, field, value) => {
    const entry = findNodeByTitle(workflow, title);
    if (entry) entry[1].inputs[field] = value;
  };

  set('input_positive_prompt', 'value', prompt);
  set('input_negative_prompt', 'value', negativePrompt || '');
  set('output_file_prefix', 'value', `api/generated-${String(profileId).padStart(5, '0')}`);
  set('input_seed', 'seed', seed);
  set('input_image_1', 'image', image1Name);

  if (image2Name) {
    set('input_image_2', 'image', image2Name);
  } else {
    const entry = findNodeByTitle(workflow, 'input_image_2');
    if (entry) entry[1].mode = 4;
  }

  return workflow;
}

module.exports = { patchWorkflow };
