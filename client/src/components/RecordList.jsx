import { useCallback, useEffect, useMemo, useState } from 'react';
import { recordService } from '../services/recordService';
import { errorMessage } from '../services/authService';
import { downloadCsv, filterRecords, formatDate, paginate, sortRecords, toCsv } from '../utils/records';
import ConfirmDialog from './ConfirmDialog';
import Toast from './Toast';

const PAGE_SIZE = 8;

/**
 * Records dashboard. `isTeacher` drives role-based UI:
 * Teacher = add / edit / delete controls, Student = read only (controls are not rendered).
 * The server enforces the same rule with [Authorize(Roles = "Teacher")].
 */
export default function RecordList({ isTeacher }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [toast, setToast] = useState(null);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [newRec, setNewRec] = useState({ title: '', description: '' });
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);       // record being edited
  const [pendingDelete, setPendingDelete] = useState(null); // record awaiting confirmation

  const closeToast = useCallback(() => setToast(null), []);
  const notify = (type, message) => setToast({ type, message });

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try { setRecords(await recordService.getAll()); }
    catch (err) { setLoadError(errorMessage(err, 'Could not load records.')); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const visible = useMemo(() => sortRecords(filterRecords(records, query), sort), [records, query, sort]);
  const view = paginate(visible, page, PAGE_SIZE);
  const latest = useMemo(() => (records.length ? records.reduce((a, b) => (b.id > a.id ? b : a)) : null), [records]);

  const add = async (e) => {
    e.preventDefault();
    if (adding) return;
    setAdding(true);
    try {
      const created = await recordService.create({ title: newRec.title.trim(), description: newRec.description.trim() });
      setRecords((r) => [...r, created]);
      setNewRec({ title: '', description: '' });
      setQuery('');
      setPage(1);
      notify('ok', 'Record added.');
    } catch (err) {
      notify('error', errorMessage(err, 'Could not add record.'));
    } finally {
      setAdding(false);
    }
  };

  const saveEdit = async () => {
    if (!editing.title.trim()) { notify('error', 'Title is required.'); return; }
    try {
      await recordService.update(editing);
      setRecords((r) => r.map((x) => (x.id === editing.id ? { ...x, ...editing } : x)));
      setEditing(null);
      notify('ok', 'Record updated.');
    } catch (err) {
      notify('error', errorMessage(err, 'Could not update record.'));
    }
  };

  const confirmDelete = async () => {
    const rec = pendingDelete;
    setPendingDelete(null);
    try {
      await recordService.remove(rec.id);
      setRecords((r) => r.filter((x) => x.id !== rec.id));
      notify('ok', `Deleted "${rec.title}".`);
    } catch (err) {
      notify('error', errorMessage(err, 'Could not delete record.'));
    }
  };

  const exportCsv = () => downloadCsv('records.csv', toCsv(visible));

  const colCount = isTeacher ? 4 : 3;

  return (
    <section aria-labelledby="recordsHeading">
      <div className="page-head">
        <div>
          <h2 id="recordsHeading">Records</h2>
          <p className="muted">{isTeacher ? 'Add, edit and remove records.' : 'Browse the records shared by your teachers.'}</p>
        </div>
      </div>

      <div className="stats" aria-label="Summary">
        <div className="stat"><span className="stat-label">Total records</span><span id="statTotal" className="stat-value">{records.length}</span></div>
        <div className="stat"><span className="stat-label">Latest addition</span><span id="statLatest" className="stat-value stat-text">{latest ? latest.title : '—'}</span></div>
        <div className="stat"><span className="stat-label">Your access</span><span id="statAccess" className="stat-value stat-text">{isTeacher ? 'Full access' : 'Read only'}</span></div>
      </div>

      {loadError && (
        <div role="alert" id="recordError" className="banner banner-error">
          <span>{loadError}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={load}>Retry</button>
        </div>
      )}

      {isTeacher && (
        <form onSubmit={add} data-testid="add-form" className="card add-form">
          <input id="newTitle" placeholder="Title" aria-label="New title" value={newRec.title}
            onChange={(e) => setNewRec({ ...newRec, title: e.target.value })} required maxLength={200} />
          <input id="newDescription" placeholder="Description" aria-label="New description" value={newRec.description}
            onChange={(e) => setNewRec({ ...newRec, description: e.target.value })} maxLength={1000} />
          <button id="addRecord" type="submit" className="btn btn-primary" disabled={adding}>Add record</button>
        </form>
      )}

      <div className="toolbar">
        <input id="searchInput" type="search" className="search" placeholder="Search records…" aria-label="Search records"
          value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} />
        <select id="sortSelect" aria-label="Sort records" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="az">Title A–Z</option>
          <option value="za">Title Z–A</option>
        </select>
        <button type="button" id="exportCsv" className="btn btn-ghost" onClick={exportCsv} disabled={visible.length === 0}>Export CSV</button>
      </div>

      <div className="table-wrap">
        <table id="recordsTable">
          <thead>
            <tr><th>Title</th><th>Description</th><th>Added</th>{isTeacher && <th className="col-actions">Actions</th>}</tr>
          </thead>
          <tbody>
            {loading && [0, 1, 2].map((i) => (
              <tr key={`sk-${i}`} className="skeleton-row" aria-hidden="true">
                <td colSpan={colCount}><span className="skeleton" /></td>
              </tr>
            ))}

            {!loading && view.items.map((rec) => (
              <tr key={rec.id} data-testid={`row-${rec.id}`} className="record-row">
                {editing?.id === rec.id ? (
                  <>
                    <td><input className="edit-title" aria-label="Edit title" value={editing.title}
                      onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></td>
                    <td><input className="edit-description" aria-label="Edit description" value={editing.description || ''}
                      onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></td>
                    <td className="rec-date">{formatDate(rec.createdAt)}</td>
                    <td className="col-actions">
                      <button type="button" className="btn btn-primary btn-sm save-btn" onClick={saveEdit}>Save</button>
                      <button type="button" className="btn btn-ghost btn-sm cancel-btn" onClick={() => setEditing(null)}>Cancel</button>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="rec-title">{rec.title}</td>
                    <td className="rec-description">{rec.description}</td>
                    <td className="rec-date">{formatDate(rec.createdAt)}</td>
                    {isTeacher && (
                      <td className="col-actions">
                        <button type="button" className="btn btn-soft btn-sm edit-btn" onClick={() => setEditing({ ...rec })}>Edit</button>
                        <button type="button" className="btn btn-danger-soft btn-sm delete-btn" onClick={() => setPendingDelete(rec)}>Delete</button>
                      </td>
                    )}
                  </>
                )}
              </tr>
            ))}

            {!loading && !loadError && view.total === 0 && (
              <tr className="empty-row">
                <td colSpan={colCount}>
                  <div className="empty" id="emptyState">
                    {records.length === 0
                      ? (isTeacher ? 'No records yet. Add your first one above.' : 'No records yet.')
                      : `No records match “${query.trim()}”.`}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {view.totalPages > 1 && (
        <div className="pager" aria-label="Pagination">
          <button type="button" id="prevPage" className="btn btn-ghost btn-sm" disabled={view.page <= 1} onClick={() => setPage(view.page - 1)}>Previous</button>
          <span id="pageInfo">Page {view.page} of {view.totalPages}</span>
          <button type="button" id="nextPage" className="btn btn-ghost btn-sm" disabled={view.page >= view.totalPages} onClick={() => setPage(view.page + 1)}>Next</button>
        </div>
      )}

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete this record?"
        message={pendingDelete ? `“${pendingDelete.title}” will be permanently removed.` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
      <Toast toast={toast} onClose={closeToast} />
    </section>
  );
}
