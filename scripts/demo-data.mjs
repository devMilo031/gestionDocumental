/**
 * Carga datos de demostración ficticios usando la API real.
 * Requiere el backend arrancado. Si ya se cargaron, termina sin cambiar nada.
 * Uso: docker compose --profile demo run --rm demo-data
 *  o:  node scripts/demo-data.mjs
 */
const BASE_URL = process.env.DEMO_BASE_URL ?? 'http://localhost:8080';
const ADMIN_EMAIL = process.env.DEMO_ADMIN_EMAIL ?? 'admin@gestiondocumental.local';
const ADMIN_PASSWORD = process.env.DEMO_ADMIN_PASSWORD ?? 'Admin12345!';
/** Contraseña de las cuentas de demostración: solo para uso local. */
const DEMO_PASSWORD = 'Demo12345!';

const UPLOADER = {
  fullName: 'Laura Méndez',
  email: 'laura.mendez@gestiondocumental.local',
  role: 'ROLE_UPLOADER',
};
const APPROVER = {
  fullName: 'Andrés Rojas',
  email: 'andres.rojas@gestiondocumental.local',
  role: 'ROLE_APPROVER',
};

const FOLDERS = [
  { key: 'contratos', name: 'Contratos' },
  { key: 'proveedores', name: 'Proveedores', parent: 'contratos' },
  { key: 'clientes', name: 'Clientes', parent: 'contratos' },
  { key: 'rrhh', name: 'Recursos Humanos' },
  { key: 'politicas', name: 'Políticas internas', parent: 'rrhh' },
  { key: 'finanzas', name: 'Finanzas' },
];

/** `flow` indica hasta dónde avanza cada documento. */
const DOCUMENTS = [
  {
    folder: 'proveedores',
    file: 'Contrato de suministro de papelería.pdf',
    flow: 'APPROVED_V2',
    note: 'Contrato anual, con las tarifas nuevas.',
    returned: 'Falta indicar la forma de pago en la cláusula 4.',
    approved: 'Cláusula 4 corregida. Aprobado.',
  },
  {
    folder: 'proveedores',
    file: 'Acuerdo de confidencialidad.pdf',
    flow: 'APPROVED',
    note: 'Modelo estándar, sin cambios.',
    approved: 'Todo en orden.',
  },
  {
    folder: 'proveedores',
    file: 'Contrato de mantenimiento de equipos.pdf',
    flow: 'IN_REVIEW',
    note: 'Necesitamos firmarlo antes de fin de mes.',
  },
  {
    folder: 'proveedores',
    file: 'Orden de compra de mobiliario.pdf',
    flow: 'CHANGES_REQUESTED',
    note: 'Compra para la oficina nueva.',
    returned: 'El total no coincide con la cotización. Revisa las cantidades.',
  },
  {
    folder: 'proveedores',
    file: 'Borrador de renovación de licencias.pdf',
    flow: 'DRAFT',
  },
  {
    folder: 'clientes',
    file: 'Propuesta comercial.pdf',
    flow: 'IN_REVIEW',
    note: 'El cliente espera respuesta esta semana.',
  },
  {
    folder: 'politicas',
    file: 'Política de trabajo remoto.pdf',
    flow: 'IN_REVIEW',
    note: 'Incluye los comentarios del equipo.',
  },
  { folder: 'finanzas', file: 'Informe trimestral.pdf', flow: 'DRAFT' },
];

async function waitForHealth() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      if ((await fetch(`${BASE_URL}/actuator/health`)).ok) {
        return;
      }
    } catch {
      // El backend todavía no está escuchando.
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`El backend no respondió en ${BASE_URL}`);
}

async function request(method, path, { token, body, form } = {}) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  if (body) {
    headers['Content-Type'] = 'application/json';
  }
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: form ?? (body ? JSON.stringify(body) : undefined),
  });
  const text = await response.text();
  if (!response.ok) {
    const error = new Error(`${method} ${path} → ${response.status}: ${text}`);
    error.status = response.status;
    throw error;
  }
  return text ? JSON.parse(text) : null;
}

async function login(identifier, password) {
  const session = await request('POST', '/api/auth/login', {
    body: { identifier, password },
  });
  return session.accessToken;
}

/** PDF de una página, válido y sin dependencias externas. */
function pdf(title, version) {
  const text = (value) => value.replace(/[\\()]/g, '\\$&');
  const content = [
    `BT /F1 20 Tf 60 760 Td (${text(title)}) Tj ET`,
    `BT /F1 12 Tf 60 730 Td (${text(`Versión ${version}. Documento ficticio de demostración.`)}) Tj ET`,
  ].join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  ];

  let output = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = output.length;
    output += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return String(offset).padStart(10, '0');
  });
  const xref = output.length;
  output += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  output += offsets.map((offset) => `${offset} 00000 n \n`).join('');
  output += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

  // latin1: un byte por carácter, así los offsets calculados son correctos.
  return new Blob([Buffer.from(output, 'latin1')], { type: 'application/pdf' });
}

async function createDocument(spec, folderId, reviewerId, tokens) {
  const title = spec.file.replace(/\.pdf$/, '');
  const { uploader, approver } = tokens;

  const form = new FormData();
  form.append('folderId', String(folderId));
  form.append('files[]', pdf(title, 1), spec.file);
  const [{ id }] = await request('POST', '/api/documents', { token: uploader, form });

  const send = (note) =>
    request('POST', `/api/documents/${id}/send-to-review`, {
      token: uploader,
      body: { reviewerId, note },
    });
  const decide = (action, comment) =>
    request('POST', `/api/documents/${id}/${action}`, {
      token: approver,
      body: { comment },
    });

  if (spec.flow !== 'DRAFT') {
    await send(spec.note);
  }
  if (spec.returned) {
    await decide('return', spec.returned);
  }
  if (spec.flow === 'APPROVED_V2') {
    const version = new FormData();
    version.append('file', pdf(title, 2), spec.file);
    await request('POST', `/api/documents/${id}/versions`, {
      token: uploader,
      form: version,
    });
    await send('Corregido según tu comentario.');
  }
  if (spec.approved) {
    await decide('approve', spec.approved);
  }
  console.log(`  ✓ ${spec.file}`);
}

async function main() {
  await waitForHealth();
  const admin = await login(ADMIN_EMAIL, ADMIN_PASSWORD);

  const createUser = (user) =>
    request('POST', '/api/users', {
      token: admin,
      body: { ...user, password: DEMO_PASSWORD },
    });
  try {
    await createUser(UPLOADER);
  } catch (error) {
    if (error.status === 409) {
      console.log('Los datos de demostración ya existen: no se cambia nada.');
      return;
    }
    throw error;
  }
  const reviewer = await createUser(APPROVER);
  const tokens = {
    uploader: await login(UPLOADER.email, DEMO_PASSWORD),
    approver: await login(APPROVER.email, DEMO_PASSWORD),
  };

  const folderIds = {};
  for (const { key, name, parent } of FOLDERS) {
    const folder = await request('POST', '/api/folders', {
      token: tokens.uploader,
      body: { name, parentId: parent ? folderIds[parent] : null },
    });
    folderIds[key] = folder.id;
  }

  for (const spec of DOCUMENTS) {
    await createDocument(spec, folderIds[spec.folder], reviewer.id, tokens);
  }

  console.log(`\nListo: ${FOLDERS.length} carpetas y ${DOCUMENTS.length} documentos.`);
  console.log(`Entra en http://localhost:4200 con la contraseña ${DEMO_PASSWORD}:`);
  console.log(`  Carga:    ${UPLOADER.email}`);
  console.log(`  Revisión: ${APPROVER.email}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
