import {NextRequest, NextResponse} from 'next/server';
import {ADMIN_ROLES, requireAuth} from '@/lib/auth';
import {dbExec, dbGet, dbInsertIgnore} from '@/lib/db';
import {generateId} from '@/lib/crypto';

export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  const body = await req.json();
  const {action} = body;
  const now = new Date().toISOString();

  if (action === 'create_task') {
    const id = generateId('tsk');
    await dbExec(
      `INSERT INTO tasks (id, project_id, client_id, service_category, title, description, priority, status, assigned_to, due_date, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'todo', ?, ?, ?)`,
      [
        id,
        body.projectId,
        body.clientId,
        body.serviceCategory || 'General',
        body.title,
        body.description || '',
        body.priority || 'medium',
        body.assignedTo || null,
        body.dueDate || now.slice(0, 10),
        now,
      ]
    );
    return NextResponse.json({ok: true, id});
  }

  if (action === 'upload_document') {
    const id = generateId('doc');
    await dbExec(
      `INSERT INTO documents (id, client_id, title, doc_type, file_url, file_name, uploaded_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        body.clientId,
        body.title,
        body.docType || 'project_file',
        body.fileUrl || '',
        body.fileName || 'deliverable.pdf',
        authResult.ctx.user.id,
        now,
      ]
    );
    return NextResponse.json({ok: true, id});
  }

  return NextResponse.json({error: 'Unknown project action.'}, {status: 400});
}

export async function PATCH(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  const body = await req.json();
  const {action} = body;
  const now = new Date().toISOString();

  if (action === 'update_service_progress') {
    await dbExec(
      'UPDATE project_services SET status = COALESCE(?, status), progress_percent = COALESCE(?, progress_percent), updated_at = ? WHERE id = ?',
      [
        body.status ?? null,
        body.progressPercent !== undefined ? Number(body.progressPercent) : null,
        now,
        body.serviceId,
      ]
    );
    return NextResponse.json({ok: true});
  }

  if (action === 'update_project') {
    await dbExec(
      'UPDATE projects SET status = COALESCE(?, status), progress_percent = COALESCE(?, progress_percent), notes = COALESCE(?, notes) WHERE id = ?',
      [
        body.status ?? null,
        body.progressPercent !== undefined ? Number(body.progressPercent) : null,
        body.notes ?? null,
        body.projectId,
      ]
    );
    return NextResponse.json({ok: true});
  }

  if (action === 'update_task') {
    const completedAt = body.status === 'completed' ? now : null;
    await dbExec(
      'UPDATE tasks SET status = COALESCE(?, status), completed_at = COALESCE(?, completed_at) WHERE id = ?',
      [body.status ?? null, completedAt, body.taskId]
    );

    if (body.status === 'completed' && body.clientId) {
      const cli = await dbGet<{user_id: string}>('SELECT user_id FROM clients WHERE id = ?', [
        body.clientId,
      ]);
      if (cli) {
        await dbInsertIgnore(
          `notifications (id, user_id, client_id, type, title, body, link_url, is_read, idempotency_key, created_at)
           VALUES (?, ?, ?, 'task_completed', ?, ?, '/client/dashboard?tab=tasks', 0, ?, ?)`,
          [
            generateId('ntf'),
            cli.user_id,
            body.clientId,
            'Milestone Task Completed',
            body.title ? `Completed: ${body.title}` : 'A project task has been marked completed.',
            `tsk_done_${body.taskId}_${now.slice(0, 10)}`,
            now,
          ]
        );
      }
    }
    return NextResponse.json({ok: true});
  }

  return NextResponse.json({error: 'Unknown update action.'}, {status: 400});
}
