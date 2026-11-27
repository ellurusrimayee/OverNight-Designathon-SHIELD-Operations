// SHIELD — Mock Data Engine
'use strict';

const MOCK_SESSIONS = [
  {
    id: 'SHD-2024-001',
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
    applicantName: 'Arjun Mehta',
    dob: '1991-04-12',
    address: '14 Lotus Lane, New Delhi 110001',
    phone: '+91-98765-43210',
    documentType: 'National ID',
    documentNumber: 'VR-4829103-X',
    enteredName: 'Arjun Mehta',
    enteredDob: '1991-04-12',
    selfieImg: 'assets/face_genuine.jpg',
    docImg: 'assets/id_genuine.jpg',
    deviceId: 'DEV-7f3a9b12',
    ipAddress: '203.197.12.45',
    country: 'India',
    signals: {
      livenessScore: 94,
      deepfakeScore: 8,
      documentTamperScore: 5,
      faceMatchScore: 96,
      deviceRiskScore: 12,
      velocityRiskScore: 10,
      syntheticIdScore: 7
    },
    riskScore: 9,
    decision: 'approve',
    explainability: [
      { signal: 'Liveness', value: 94, weight: 'HIGH', status: 'pass', detail: 'Natural blink pattern detected, micro-expressions consistent' },
      { signal: 'Deepfake Detection', value: 8, weight: 'HIGH', status: 'pass', detail: 'No GAN artifacts, natural skin texture and pore distribution' },
      { signal: 'Document Integrity', value: 5, weight: 'HIGH', status: 'pass', detail: 'All fonts consistent, no pixel clone artifacts detected' },
      { signal: 'Face Match', value: 96, weight: 'HIGH', status: 'pass', detail: '147/148 facial landmarks aligned with document photo' },
      { signal: 'Device Risk', value: 12, weight: 'MEDIUM', status: 'pass', detail: 'First-time device, clean reputation score' },
      { signal: 'Velocity Check', value: 10, weight: 'MEDIUM', status: 'pass', detail: 'No prior sessions from this device or IP in 30 days' },
      { signal: 'Synthetic ID', value: 7, weight: 'LOW', status: 'pass', detail: 'No shared attributes with known fraud clusters' }
    ],
    reviewerAction: null,
    reviewerNote: '',
    auditLog: [
      { time: new Date(Date.now() - 3600000 * 2).toISOString(), action: 'Session initiated', actor: 'SYSTEM' },
      { time: new Date(Date.now() - 3600000 * 2 + 15000).toISOString(), action: 'Document scan complete', actor: 'AI_ENGINE' },
      { time: new Date(Date.now() - 3600000 * 2 + 32000).toISOString(), action: 'Liveness check complete', actor: 'AI_ENGINE' },
      { time: new Date(Date.now() - 3600000 * 2 + 48000).toISOString(), action: 'Decision: APPROVED (risk=9)', actor: 'AI_ENGINE' }
    ]
  },
  {
    id: 'SHD-2024-002',
    timestamp: new Date(Date.now() - 3600000 * 1.5).toISOString(),
    applicantName: 'Rahul Verma',
    dob: '1988-07-23',
    address: '78 Greenfield Apartments, Mumbai 400051',
    phone: '+91-77889-00123',
    documentType: 'National ID',
    documentNumber: 'VR-4829103-X',
    enteredName: 'Rahul Verma',
    enteredDob: '1988-07-23',
    selfieImg: 'assets/face_genuine.jpg',
    docImg: 'assets/id_tampered.jpg',
    deviceId: 'DEV-3c8e1f77',
    ipAddress: '45.76.123.88',
    country: 'Unknown',
    signals: {
      livenessScore: 71,
      deepfakeScore: 62,
      documentTamperScore: 87,
      faceMatchScore: 54,
      deviceRiskScore: 76,
      velocityRiskScore: 83,
      syntheticIdScore: 79
    },
    riskScore: 81,
    decision: 'review',
    explainability: [
      { signal: 'Liveness', value: 71, weight: 'HIGH', status: 'warn', detail: 'Irregular blink intervals, possible video replay detected' },
      { signal: 'Deepfake Detection', value: 62, weight: 'HIGH', status: 'warn', detail: 'Moderate GAN artifacts around facial edges, abnormal frequency spectrum' },
      { signal: 'Document Integrity', value: 87, weight: 'HIGH', status: 'fail', detail: 'Font weight mismatch in Name field, pixel cloning near DOB, metadata inconsistency' },
      { signal: 'Face Match', value: 54, weight: 'HIGH', status: 'fail', detail: 'Only 79/148 landmarks aligned, significant lighting mismatch' },
      { signal: 'Device Risk', value: 76, weight: 'MEDIUM', status: 'fail', detail: 'VPN/proxy detected, IP geolocation mismatch with stated address' },
      { signal: 'Velocity Check', value: 83, weight: 'MEDIUM', status: 'fail', detail: 'Document number VR-4829103-X used in prior application (SHD-2024-001)' },
      { signal: 'Synthetic ID', value: 79, weight: 'HIGH', status: 'fail', detail: 'Shared document number with SHD-2024-001; linked to fraud cluster FC-07' }
    ],
    reviewerAction: null,
    reviewerNote: '',
    auditLog: [
      { time: new Date(Date.now() - 3600000 * 1.5).toISOString(), action: 'Session initiated', actor: 'SYSTEM' },
      { time: new Date(Date.now() - 3600000 * 1.5 + 18000).toISOString(), action: 'Document tamper detected — HIGH CONFIDENCE', actor: 'AI_ENGINE' },
      { time: new Date(Date.now() - 3600000 * 1.5 + 35000).toISOString(), action: 'Synthetic ID cluster match found (FC-07)', actor: 'AI_ENGINE' },
      { time: new Date(Date.now() - 3600000 * 1.5 + 51000).toISOString(), action: 'Decision: ROUTE TO REVIEWER (risk=81)', actor: 'AI_ENGINE' }
    ]
  },
  {
    id: 'SHD-2024-003',
    timestamp: new Date(Date.now() - 3600000 * 1).toISOString(),
    applicantName: 'Priya Sharma',
    dob: '1995-11-08',
    address: '32 Silver Oak, Bengaluru 560001',
    phone: '+91-80012-34567',
    documentType: 'Passport',
    documentNumber: 'P-7392041-IN',
    enteredName: 'Priya Sharma',
    enteredDob: '1995-11-08',
    selfieImg: 'assets/face_genuine.jpg',
    docImg: 'assets/id_genuine.jpg',
    deviceId: 'DEV-9a2d4e56',
    ipAddress: '106.51.78.23',
    country: 'India',
    signals: {
      livenessScore: 89,
      deepfakeScore: 14,
      documentTamperScore: 11,
      faceMatchScore: 91,
      deviceRiskScore: 22,
      velocityRiskScore: 18,
      syntheticIdScore: 9
    },
    riskScore: 16,
    decision: 'approve',
    explainability: [
      { signal: 'Liveness', value: 89, weight: 'HIGH', status: 'pass', detail: 'Natural eye movement and micro-expressions confirmed' },
      { signal: 'Deepfake Detection', value: 14, weight: 'HIGH', status: 'pass', detail: 'Natural skin frequency spectrum, no GAN signatures' },
      { signal: 'Document Integrity', value: 11, weight: 'HIGH', status: 'pass', detail: 'All security features intact, no editing artifacts' },
      { signal: 'Face Match', value: 91, weight: 'HIGH', status: 'pass', detail: '139/148 facial landmarks aligned with document photo' },
      { signal: 'Device Risk', value: 22, weight: 'MEDIUM', status: 'pass', detail: 'Known device, minor risk from shared network' },
      { signal: 'Velocity Check', value: 18, weight: 'MEDIUM', status: 'pass', detail: 'Normal application frequency for this device' },
      { signal: 'Synthetic ID', value: 9, weight: 'LOW', status: 'pass', detail: 'No connections to known fraud networks' }
    ],
    reviewerAction: null,
    reviewerNote: '',
    auditLog: [
      { time: new Date(Date.now() - 3600000).toISOString(), action: 'Session initiated', actor: 'SYSTEM' },
      { time: new Date(Date.now() - 3600000 + 12000).toISOString(), action: 'Document scan complete', actor: 'AI_ENGINE' },
      { time: new Date(Date.now() - 3600000 + 29000).toISOString(), action: 'Liveness check complete', actor: 'AI_ENGINE' },
      { time: new Date(Date.now() - 3600000 + 44000).toISOString(), action: 'Decision: APPROVED (risk=16)', actor: 'AI_ENGINE' }
    ]
  },
  {
    id: 'SHD-2024-004',
    timestamp: new Date(Date.now() - 1800000).toISOString(),
    applicantName: 'Amir Khan',
    dob: '1990-03-17',
    address: '5 Crescent Road, Hyderabad 500001',
    phone: '+91-40055-66677',
    documentType: 'Driver License',
    documentNumber: 'DL-TS-2019-00234',
    enteredName: 'Amir Khan',
    enteredDob: '1990-03-17',
    selfieImg: 'assets/face_genuine.jpg',
    docImg: 'assets/id_tampered.jpg',
    deviceId: 'DEV-3c8e1f77',
    ipAddress: '45.76.123.88',
    country: 'Unknown',
    signals: {
      livenessScore: 38,
      deepfakeScore: 91,
      documentTamperScore: 44,
      faceMatchScore: 72,
      deviceRiskScore: 95,
      velocityRiskScore: 97,
      syntheticIdScore: 88
    },
    riskScore: 93,
    decision: 'reject',
    explainability: [
      { signal: 'Liveness', value: 38, weight: 'HIGH', status: 'fail', detail: 'No blink detected in 45s, static image replay confirmed' },
      { signal: 'Deepfake Detection', value: 91, weight: 'HIGH', status: 'fail', detail: 'High-confidence GAN-generated face, spectral artifacts in DCT domain' },
      { signal: 'Document Integrity', value: 44, weight: 'HIGH', status: 'warn', detail: 'Partial editing detected around license class field' },
      { signal: 'Face Match', value: 72, weight: 'HIGH', status: 'warn', detail: 'Moderate match but selfie flagged as synthetic' },
      { signal: 'Device Risk', value: 95, weight: 'MEDIUM', status: 'fail', detail: 'Same device as SHD-2024-002, flagged fraud device' },
      { signal: 'Velocity Check', value: 97, weight: 'MEDIUM', status: 'fail', detail: '4th application from this device in 2 hours' },
      { signal: 'Synthetic ID', value: 88, weight: 'HIGH', status: 'fail', detail: 'Core member of fraud cluster FC-07, shared IP with 3 other applicants' }
    ],
    reviewerAction: null,
    reviewerNote: '',
    auditLog: [
      { time: new Date(Date.now() - 1800000).toISOString(), action: 'Session initiated', actor: 'SYSTEM' },
      { time: new Date(Date.now() - 1800000 + 8000).toISOString(), action: '⚠ Deepfake detected — CRITICAL', actor: 'AI_ENGINE' },
      { time: new Date(Date.now() - 1800000 + 15000).toISOString(), action: 'Device match: flagged fraud device DEV-3c8e1f77', actor: 'AI_ENGINE' },
      { time: new Date(Date.now() - 1800000 + 22000).toISOString(), action: 'Fraud cluster FC-07 confirmed', actor: 'AI_ENGINE' },
      { time: new Date(Date.now() - 1800000 + 25000).toISOString(), action: 'Decision: REJECTED (risk=93)', actor: 'AI_ENGINE' }
    ]
  },
  {
    id: 'SHD-2024-005',
    timestamp: new Date(Date.now() - 900000).toISOString(),
    applicantName: 'Sunita Rao',
    dob: '1983-09-30',
    address: '21 Palm Grove, Chennai 600002',
    phone: '+91-44033-22110',
    documentType: 'National ID',
    documentNumber: 'VR-9910234-B',
    enteredName: 'Sunita Rao',
    enteredDob: '1983-09-30',
    selfieImg: 'assets/face_genuine.jpg',
    docImg: 'assets/id_genuine.jpg',
    deviceId: 'DEV-b1c5d7a9',
    ipAddress: '59.144.231.17',
    country: 'India',
    signals: {
      livenessScore: 82,
      deepfakeScore: 29,
      documentTamperScore: 31,
      faceMatchScore: 85,
      deviceRiskScore: 48,
      velocityRiskScore: 42,
      syntheticIdScore: 35
    },
    riskScore: 38,
    decision: 'reverify',
    explainability: [
      { signal: 'Liveness', value: 82, weight: 'HIGH', status: 'pass', detail: 'Liveness confirmed but lighting inconsistency noted' },
      { signal: 'Deepfake Detection', value: 29, weight: 'HIGH', status: 'pass', detail: 'Low deepfake probability, some compression artifacts from low quality capture' },
      { signal: 'Document Integrity', value: 31, weight: 'HIGH', status: 'warn', detail: 'Minor compression artifact near address field — may be image quality issue' },
      { signal: 'Face Match', value: 85, weight: 'HIGH', status: 'pass', detail: 'Moderate match, reduced confidence due to angle difference' },
      { signal: 'Device Risk', value: 48, weight: 'MEDIUM', status: 'warn', detail: 'Device seen on 2 prior applications — different users, worth noting' },
      { signal: 'Velocity Check', value: 42, weight: 'MEDIUM', status: 'warn', detail: 'Second application this week from same location' },
      { signal: 'Synthetic ID', value: 35, weight: 'LOW', status: 'warn', detail: 'Weak link to marginal cluster — monitoring only' }
    ],
    reviewerAction: null,
    reviewerNote: '',
    auditLog: [
      { time: new Date(Date.now() - 900000).toISOString(), action: 'Session initiated', actor: 'SYSTEM' },
      { time: new Date(Date.now() - 900000 + 20000).toISOString(), action: 'Document quality warning — re-capture requested', actor: 'AI_ENGINE' },
      { time: new Date(Date.now() - 900000 + 42000).toISOString(), action: 'Decision: REQUEST RE-VERIFY (risk=38)', actor: 'AI_ENGINE' }
    ]
  },
  {
    id: 'SHD-2024-006',
    timestamp: new Date(Date.now() - 300000).toISOString(),
    applicantName: 'Vikram Singh',
    dob: '1992-06-14',
    address: '9 Army Quarters, Pune 411001',
    phone: '+91-20087-65432',
    documentType: 'National ID',
    documentNumber: 'VR-6634501-C',
    enteredName: 'Vikram Singh',
    enteredDob: '1992-06-14',
    selfieImg: 'assets/face_genuine.jpg',
    docImg: 'assets/id_genuine.jpg',
    deviceId: 'DEV-f4e3c2b1',
    ipAddress: '117.194.45.90',
    country: 'India',
    signals: {
      livenessScore: 97,
      deepfakeScore: 3,
      documentTamperScore: 4,
      faceMatchScore: 98,
      deviceRiskScore: 8,
      velocityRiskScore: 5,
      syntheticIdScore: 3
    },
    riskScore: 4,
    decision: 'approve',
    explainability: [
      { signal: 'Liveness', value: 97, weight: 'HIGH', status: 'pass', detail: 'Excellent liveness confidence, natural head movement tracked' },
      { signal: 'Deepfake Detection', value: 3, weight: 'HIGH', status: 'pass', detail: 'No synthetic indicators whatsoever' },
      { signal: 'Document Integrity', value: 4, weight: 'HIGH', status: 'pass', detail: 'All security features verified, hologram intact' },
      { signal: 'Face Match', value: 98, weight: 'HIGH', status: 'pass', detail: 'Near-perfect landmark alignment, 148/148 match' },
      { signal: 'Device Risk', value: 8, weight: 'MEDIUM', status: 'pass', detail: 'Clean device, known OS fingerprint' },
      { signal: 'Velocity Check', value: 5, weight: 'MEDIUM', status: 'pass', detail: 'First application, no prior activity' },
      { signal: 'Synthetic ID', value: 3, weight: 'LOW', status: 'pass', detail: 'No connections to any known fraud entity' }
    ],
    reviewerAction: null,
    reviewerNote: '',
    auditLog: [
      { time: new Date(Date.now() - 300000).toISOString(), action: 'Session initiated', actor: 'SYSTEM' },
      { time: new Date(Date.now() - 300000 + 11000).toISOString(), action: 'Document scan complete — CLEAN', actor: 'AI_ENGINE' },
      { time: new Date(Date.now() - 300000 + 22000).toISOString(), action: 'Liveness check complete — EXCELLENT', actor: 'AI_ENGINE' },
      { time: new Date(Date.now() - 300000 + 30000).toISOString(), action: 'Decision: APPROVED (risk=4)', actor: 'AI_ENGINE' }
    ]
  }
];

// Graph data for synthetic identity visualization
const GRAPH_DATA = {
  nodes: [
    { id: 'SHD-2024-001', label: 'Arjun Mehta', risk: 9, decision: 'approve', group: 'clean' },
    { id: 'SHD-2024-002', label: 'Rahul Verma', risk: 81, decision: 'review', group: 'fraud' },
    { id: 'SHD-2024-003', label: 'Priya Sharma', risk: 16, decision: 'approve', group: 'clean' },
    { id: 'SHD-2024-004', label: 'Amir Khan', risk: 93, decision: 'reject', group: 'fraud' },
    { id: 'SHD-2024-005', label: 'Sunita Rao', risk: 38, decision: 'reverify', group: 'suspect' },
    { id: 'SHD-2024-006', label: 'Vikram Singh', risk: 4, decision: 'approve', group: 'clean' },
    { id: 'SHD-2024-007', label: 'Ghost User 1', risk: 95, decision: 'reject', group: 'fraud' },
    { id: 'SHD-2024-008', label: 'Ghost User 2', risk: 88, decision: 'reject', group: 'fraud' },
    { id: 'SHD-2024-009', label: 'Ghost User 3', risk: 76, decision: 'review', group: 'fraud' },
    { id: 'FC-07', label: 'Fraud Ring FC-07', risk: 100, decision: 'cluster', group: 'cluster' },
    { id: 'DEV-3c8e1f77', label: 'Shared Device', risk: 90, decision: 'device', group: 'device' },
    { id: 'IP-45.76', label: 'Shared IP', risk: 85, decision: 'ip', group: 'device' }
  ],
  links: [
    { source: 'SHD-2024-002', target: 'FC-07', label: 'doc number', strength: 0.9 },
    { source: 'SHD-2024-004', target: 'FC-07', label: 'device+IP', strength: 1.0 },
    { source: 'SHD-2024-007', target: 'FC-07', label: 'IP', strength: 0.8 },
    { source: 'SHD-2024-008', target: 'FC-07', label: 'face cluster', strength: 0.85 },
    { source: 'SHD-2024-009', target: 'FC-07', label: 'doc pattern', strength: 0.75 },
    { source: 'SHD-2024-002', target: 'DEV-3c8e1f77', label: 'shared device', strength: 0.9 },
    { source: 'SHD-2024-004', target: 'DEV-3c8e1f77', label: 'shared device', strength: 0.9 },
    { source: 'SHD-2024-002', target: 'IP-45.76', label: 'shared IP', strength: 0.8 },
    { source: 'SHD-2024-004', target: 'IP-45.76', label: 'shared IP', strength: 0.8 },
    { source: 'SHD-2024-007', target: 'IP-45.76', label: 'shared IP', strength: 0.7 },
    { source: 'SHD-2024-002', target: 'SHD-2024-001', label: 'doc number', strength: 0.95 },
    { source: 'SHD-2024-005', target: 'SHD-2024-009', label: 'location', strength: 0.4 }
  ]
};

const LIVENESS_CHALLENGES = [
  { type: 'action', instruction: 'Please blink three times slowly', icon: '👁️', duration: 5 },
  { type: 'action', instruction: 'Turn your head to the left', icon: '↩️', duration: 4 },
  { type: 'action', instruction: 'Turn your head to the right', icon: '↪️', duration: 4 },
  { type: 'action', instruction: 'Smile for the camera', icon: '😊', duration: 3 },
  { type: 'action', instruction: 'Show two fingers to the camera', icon: '✌️', duration: 3 },
  { type: 'action', instruction: 'Raise your eyebrows', icon: '🤨', duration: 3 },
  { type: 'knowledge', instruction: 'What are the last 4 digits of your document number?', icon: '🔢', answer: null },
  { type: 'knowledge', instruction: 'What year were you born?', icon: '📅', answer: null },
];

window.SHIELD_DATA = { MOCK_SESSIONS, GRAPH_DATA, LIVENESS_CHALLENGES };
