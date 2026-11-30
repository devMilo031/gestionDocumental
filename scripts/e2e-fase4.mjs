/**
 * E2E de Fase 4 (§6.2): ADMIN → UPLOADER → APPROVER → ADMIN contra la API real.
 * Requiere PostgreSQL, LocalStack y el backend arrancado en :8080.
 * Uso: node scripts/e2e-fase4.mjs
 */
import { randomUUID } from 'node:crypto';

const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:8080';
const ADMIN_EMAIL =
  process.env.E2E_ADMIN_EMAIL ?? 'admin@gestiondocumental.local';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? 'Admin12345!';
const PASSWORD = 'Password123!';

const suffix = randomUUID().slice(0, 8);
let checks = 0;

function check(condition, message) {
  checks++;
  if (!condition) {
    throw new Error(`Fallo E2E: ${message}`);
  }
  console.log(`  ✓ ${message}`);
}

function equal(actual, expected, message) {
  check(
    actual === expected,
    `${message} (esperado ${JSON.stringify(expected)}, obtenido ${JSON.stringify(actual)})`,
  );
}

async function waitForHealth() {
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const response = await fetch(`${BASE_URL}/actuator/health`);
      if (response.ok) {
        return;
      }
    } catch {
      // El backend todavía no está escuchando.
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`El backend no respondió en ${BASE_URL}/actuator/health`);
}

async function request(method, path, { token, body, form, expected = 200 } = {}) {
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  let payload;
  if (form) {
    payload = form;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: payload,
  });
  const text = await response.text();
  let data = null;
  if (text.length > 0) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (response.status !== expected) {
    throw new Error(
      `${method} ${path} → ${response.status} (esperado ${expected}): ${text}`,
    );
  }
  return data;
}

async function login(identifier, password) {
  const data = await request('POST', '/api/auth/login', {
    body: { identifier, password },
  });
  check(
    typeof data.accessToken === 'string' && data.accessToken.length > 0,
    `login ${identifier} devuelve accessToken`,
  );
  return data;
}

function pdf(name, content) {
  const form = new FormData();
  form.append('folderId', String(content.folderId));
  form.append(
    'files[]',
    new Blob([`%PDF-1.4\n% ${content.marker}\n%%EOF\n`], {
      type: 'application/pdf',
    }),
    name,
  );
  return form;
}

function pdfVersion(name, marker) {
  const form = new FormData();
  form.append(
    'file',
    new Blob([`%PDF-1.4\n% ${marker}\n%%EOF\n`], { type: 'application/pdf' }),
    name,
  );
  return form;
}

async function main() {
  await waitForHealth();
  console.log(`E2E Fase 4 contra ${BASE_URL} (sufijo ${suffix})`);

  const startedAt = new Date(Date.now() - 60_000).toISOString();
  const returnComment = `Falta la cláusula 3 (${suffix})`;
  const approvalComment = `Aprobado tras corrección (${suffix})`;

  console.log('\n1) ADMIN: login y creación de UPLOADER/APPROVER');
  const admin = await login(ADMIN_EMAIL, ADMIN_PASSWORD);
  equal(admin.user.role, 'ROLE_ADMIN', 'ADMIN tiene el rol esperado');

  const uploaderEmail = `uploader-${suffix}@gestiondocumental.local`;
  const approverEmail = `approver-${suffix}@gestiondocumental.local`;
  const uploader = await request('POST', '/api/users', {
    token: admin.accessToken,
    expected: 201,
    body: {
      fullName: `Cargador ${suffix}`,
      email: uploaderEmail,
      password: PASSWORD,
      role: 'ROLE_UPLOADER',
    },
  });
  const approver = await request('POST', '/api/users', {
    token: admin.accessToken,
    expected: 201,
    body: {
      fullName: `Revisor ${suffix}`,
      email: approverEmail,
      password: PASSWORD,
      role: 'ROLE_APPROVER',
    },
  });
  equal(uploader.role, 'ROLE_UPLOADER', 'usuario UPLOADER creado');
  equal(approver.role, 'ROLE_APPROVER', 'usuario APPROVER creado');

  console.log('\n2) UPLOADER: carpeta y documento v1');
  const uploaderSession = await login(uploaderEmail, PASSWORD);
  const folder = await request('POST', '/api/folders', {
    token: uploaderSession.accessToken,
    expected: 201,
    body: { name: `Carpeta E2E ${suffix}`, parentId: null },
  });
  check(folder.id > 0, 'carpeta creada');

  const v1Name = `contrato-v1-${suffix}.pdf`;
  const uploaded = await request('POST', '/api/documents', {
    token: uploaderSession.accessToken,
    expected: 201,
    form: pdf(v1Name, { folderId: folder.id, marker: `v1-${suffix}` }),
  });
  const documentId = uploaded[0]?.id;
  check(documentId > 0, 'documento v1 creado');
  equal(uploaded[0].status, 'DRAFT', 'v1 nace en DRAFT');
  equal(uploaded[0].currentVersion, 1, 'v1 tiene currentVersion 1');

  console.log('\n3) UPLOADER: envío a revisión');
  const sentV1 = await request(
    'POST',
    `/api/documents/${documentId}/send-to-review`,
    {
      token: uploaderSession.accessToken,
      body: { reviewerId: approver.id, note: `Revisar v1 ${suffix}` },
    },
  );
  equal(sentV1.status, 'IN_REVIEW', 'v1 pasa a IN_REVIEW');
  equal(sentV1.assignedReviewerId, approver.id, 'revisor asignado');

  console.log('\n4) APPROVER: devolución con comentario');
  const approverSession = await login(approverEmail, PASSWORD);
  const returned = await request(
    'POST',
    `/api/documents/${documentId}/return`,
    {
      token: approverSession.accessToken,
      body: { comment: returnComment },
    },
  );
  equal(returned.status, 'CHANGES_REQUESTED', 'v1 pasa a CHANGES_REQUESTED');

  console.log('\n5) UPLOADER: nueva versión y segundo envío');
  const v2 = await request('POST', `/api/documents/${documentId}/versions`, {
    token: uploaderSession.accessToken,
    expected: 201,
    form: pdfVersion(`contrato-v2-${suffix}.pdf`, `v2-${suffix}`),
  });
  equal(v2.versionNumber, 2, 'versión 2 creada');
  const draftV2 = await request('GET', `/api/documents/${documentId}`, {
    token: uploaderSession.accessToken,
  });
  equal(draftV2.status, 'DRAFT', 'v2 vuelve a DRAFT');
  equal(draftV2.currentVersion, 2, 'currentVersion es 2');
  equal(draftV2.assignedReviewerId, null, 'revisor liberado al crear v2');

  const sentV2 = await request(
    'POST',
    `/api/documents/${documentId}/send-to-review`,
    {
      token: uploaderSession.accessToken,
      body: { reviewerId: approver.id, note: `Revisar v2 ${suffix}` },
    },
  );
  equal(sentV2.status, 'IN_REVIEW', 'v2 pasa a IN_REVIEW');
  equal(sentV2.currentVersion, 2, 'segundo envío conserva la versión 2');

  console.log('\n6) APPROVER: aprobación con comentario');
  const approved = await request(
    'POST',
    `/api/documents/${documentId}/approve`,
    {
      token: approverSession.accessToken,
      body: { comment: approvalComment },
    },
  );
  equal(approved.status, 'APPROVED', 'documento aprobado');
  equal(approved.currentVersion, 2, 'se aprueba la versión 2');

  console.log('\n7) ADMIN: auditoría global y del documento');
  const auditPage = await request('GET', '/api/audit', {
    token: admin.accessToken,
  });
  const globalEntries = auditPage.content.filter(
    (entry) => entry.documentId === documentId,
  );
  check(globalEntries.length >= 8, 'la auditoría global contiene los eventos del documento');

  const timeline = await request('GET', `/api/documents/${documentId}/audit`, {
    token: admin.accessToken,
  });
  check(timeline.length >= 8, 'la auditoría del documento devuelve el historial');

  const chronological = [...timeline]
    .reverse()
    .map((entry) => entry.actionType);
  const expectedActions = [
    'UPLOAD',
    'SENT_TO_REVIEW',
    'REJECTED',
    'COMMENT',
    'NEW_VERSION',
    'SENT_TO_REVIEW',
    'APPROVED',
    'COMMENT',
  ];
  check(
    expectedActions.every((action, index) => chronological[index] === action),
    `secuencia de auditoría ${expectedActions.join(' → ')} (obtenida ${chronological.join(' → ')})`,
  );

  const rejected = timeline.find(
    (entry) =>
      entry.actionType === 'REJECTED' && entry.userRole === 'ROLE_APPROVER',
  );
  equal(
    rejected?.metadata?.comment_text,
    returnComment,
    'el evento REJECTED conserva el comentario de devolución',
  );
  const approvedEntry = timeline.find(
    (entry) => entry.actionType === 'APPROVED',
  );
  equal(
    approvedEntry?.metadata?.comment,
    approvalComment,
    'el evento APPROVED conserva el comentario',
  );
  const uploadedEntry = timeline.find(
    (entry) => entry.actionType === 'UPLOAD',
  );
  equal(
    uploadedEntry?.userRole,
    'ROLE_UPLOADER',
    'el evento UPLOAD registra el rol del cargador',
  );

  check(
    auditPage.page === 0 && auditPage.size === 20,
    'paginación de auditoría global con valores por defecto',
  );
  check(
    new Date(auditPage.content[0].occurredAt).toISOString() >= startedAt,
    'los eventos son recientes',
  );

  console.log(`\nE2E Fase 4 OK: ${checks} comprobaciones (documento ${documentId}).`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
