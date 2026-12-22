import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyCitizenQuery, detectLanguage, isSafeExternalUrl } from './language';

test('detects Telugu, Hindi, and English scripts', () => {
  assert.equal(detectLanguage('నా పంట భారీ వర్షాల వల్ల నాశనం అయింది.'), 'te');
  assert.equal(detectLanguage('मेरी फसल भारी बारिश से खराब हो गई है।'), 'hi');
  assert.equal(detectLanguage('My crops were destroyed due to heavy rainfall.'), 'en');
});

test('classifies farmer crop damage intent across Telugu, Hindi, and English', () => {
  const te = classifyCitizenQuery('నా పంట భారీ వర్షాల వల్ల నాశనం అయింది. నాకు ప్రభుత్వం నుంచి సహాయం కావాలి.');
  assert.equal(te.category, 'agriculture');
  assert.equal(te.intent, 'farmer_disaster');

  const hi = classifyCitizenQuery('मेरी फसल भारी बारिश से खराब हो गई है।');
  assert.equal(hi.category, 'agriculture');
  assert.equal(hi.intent, 'farmer_disaster');

  const en = classifyCitizenQuery('My crops were destroyed because of heavy rainfall.');
  assert.equal(en.category, 'agriculture');
  assert.equal(en.intent, 'farmer_disaster');
});

test('classifies scholarships, internships, jobs, and certificates', () => {
  assert.equal(classifyCitizenQuery('Looking for B.Tech scholarship').category, 'education');
  assert.equal(classifyCitizenQuery('AI internship for Python student').category, 'internships');
  assert.equal(classifyCitizenQuery('SSC government recruitment exam').category, 'jobs');
  assert.equal(classifyCitizenQuery('Need income certificate via DigiLocker').category, 'certificates');
});

test('validates safe external URLs only', () => {
  assert.equal(isSafeExternalUrl('https://pmfby.gov.in'), true);
  assert.equal(isSafeExternalUrl('http://data.gov.in'), true);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('data:text/html,hi'), false);
  assert.equal(isSafeExternalUrl('not-a-url'), false);
});
