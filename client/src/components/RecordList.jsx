import { useEffect, useState } from 'react';
import { recordService } from '../services/recordService';
import { errorMessage } from '../services/authService';

/**
 * Records table. `isTeacher` drives role-based UI:
 * Teacher = add / edit / delete controls, Student = read only (controls are not rendered).
 * The server enforces the same rule with [Authorize(Roles = "Teacher")].
 */
export default function RecordList({ isTeacher }) {
  const [records, setRecords] = useState([]);
  const [error, setError] = useState(null);
  const [newRec, setNewRec] = useState({ title: '', description: '' });
  const [editing, setEditing] = useState(null); // record being edited

  const load = async () => {
    setError(null);
    try { setRecords(await recordService.getAll()); }
    catch (err) { setError(errorMessage(err, 'Could not load records.')); }
  };

  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    try {
      const created = await recordService.create(newRec);
      setRecords((r) => [...r, created]);
      setNewRec({ title: '', description: '' });
    } catch (err) { setError(errorMessage(err, 'Could not add record.')); }
  };

  const saveEdit = async () => {
    try {
      await recordService.update(editing);
      setRecords((r) => r.map((x) => (x.id === editing.id ? editing : x)));
      setEditing(null);
    } catch (err) { setError(errorMessage(err, 'Could not update record.')); }
  };

  const remove = async (rec) => {
    try {
      await recordService.remove(rec.id);
      setRecords((r) => r.filter((x) => x.id !== rec.id));
    } catch (err) { setError(errorMessage(err, 'Could not delete record.')); }
  };

  return (
    <section>
      <h2>Records</h2>
      {error && <p role="alert" id="recordError" className="error">{error}</p>}

      {isTeacher && (
        <form onSubmit={add} data-testid="add-form">
          <input id="newTitle" placeholder="Title" aria-label="New title" value={newRec.title}
            onChange={(e) => setNewRec({ ...newRec, title: e.target.value })} required />
          <input id="newDescription" placeholder="Description" aria-label="New description" value={newRec.description}
            onChange={(e) => setNewRec({ ...newRec, description: e.target.value })} />
          <button id="addRecord" type="submit">Add record</button>
        </form>
      )}

      <table id="recordsTable">
        <thead>
          <tr><th>Title</th><th>Description</th>{isTeacher && <th>Actions</th>}</tr>
        </thead>
        <tbody>
          {records.map((rec) => (
            <tr key={rec.id} data-testid={`row-${rec.id}`} className="record-row">
              {editing?.id === rec.id ? (
                <>
                  <td><input className="edit-title" aria-label="Edit title" value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></td>
                  <td><input className="edit-description" aria-label="Edit description" value={editing.description || ''}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></td>
                  <td>
                    <button className="save-btn" onClick={saveEdit}>Save</button>
                    <button className="cancel-btn" onClick={() => setEditing(null)}>Cancel</button>
                  </td>
                </>
              ) : (
                <>
                  <td className="rec-title">{rec.title}</td>
                  <td className="rec-description">{rec.description}</td>
                  {isTeacher && (
                    <td>
                      <button className="edit-btn" onClick={() => setEditing({ ...rec })}>Edit</button>
                      <button className="delete-btn" onClick={() => remove(rec)}>Delete</button>
                    </td>
                  )}
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {records.length === 0 && !error && <p>No records yet.</p>}
    </section>
  );
}
