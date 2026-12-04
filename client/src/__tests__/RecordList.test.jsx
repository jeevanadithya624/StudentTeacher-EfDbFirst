import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RecordList from '../components/RecordList';
import { recordService } from '../services/recordService';

jest.mock('../services/recordService', () => ({
  recordService: { getAll: jest.fn(), create: jest.fn(), update: jest.fn(), remove: jest.fn() }
}));

const data = [
  { id: 1, title: 'Algebra', description: 'Equations', createdAt: '2026-01-01T00:00:00Z' },
  { id: 2, title: 'Physics', description: 'Motion', createdAt: '2026-01-02T00:00:00Z' }
];

const rowTitles = () => screen.getAllByTestId(/^row-/).map((r) => r.querySelector('.rec-title').textContent);

describe('RecordList', () => {
  beforeEach(() => { jest.clearAllMocks(); recordService.getAll.mockResolvedValue(data); });

  // ---- successful API response ----
  test('renders records returned by the API, with summary cards', async () => {
    render(<RecordList isTeacher={false} />);
    expect(await screen.findByText('Algebra')).toBeInTheDocument();
    expect(screen.getByText('Physics', { selector: '.rec-title' })).toBeInTheDocument();
    expect(screen.getByText('2', { selector: '#statTotal' })).toBeInTheDocument();
    expect(screen.getByText('Physics', { selector: '#statLatest' })).toBeInTheDocument();
  });

  // ---- error / failure response ----
  test('shows the server error message when loading fails, and Retry reloads', async () => {
    recordService.getAll.mockRejectedValueOnce({ response: { data: { message: 'A database error occurred.' } } });
    render(<RecordList isTeacher={true} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('A database error occurred.');

    await userEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByText('Algebra')).toBeInTheDocument();
    expect(recordService.getAll).toHaveBeenCalledTimes(2);
  });

  test('shows a fallback message when the error has no body', async () => {
    recordService.getAll.mockRejectedValue(new Error('network down'));
    render(<RecordList isTeacher={false} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load records.');
  });

  // ---- role-based visibility ----
  test('Teacher sees add form and edit/delete buttons', async () => {
    render(<RecordList isTeacher={true} />);
    await screen.findByText('Algebra');
    expect(screen.getByRole('button', { name: /add record/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /edit/i })).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: /delete/i })).toHaveLength(2);
    expect(screen.getByText('Full access')).toBeInTheDocument();
  });

  test('Student sees data but no add/edit/delete controls', async () => {
    render(<RecordList isTeacher={false} />);
    await screen.findByText('Algebra');
    expect(screen.queryByRole('button', { name: /add record/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
    expect(screen.getByText('Read only')).toBeInTheDocument();
  });

  // ---- CRUD behaviour ----
  test('Teacher can add a record', async () => {
    recordService.create.mockResolvedValue({ id: 3, title: 'Chemistry', description: 'Organic', createdAt: '2026-01-03T00:00:00Z' });
    render(<RecordList isTeacher={true} />);
    await screen.findByText('Algebra');
    await userEvent.type(screen.getByLabelText('New title'), 'Chemistry');
    await userEvent.type(screen.getByLabelText('New description'), 'Organic');
    await userEvent.click(screen.getByRole('button', { name: /add record/i }));
    expect(recordService.create).toHaveBeenCalledWith({ title: 'Chemistry', description: 'Organic' });
    expect(await screen.findByText('Chemistry', { selector: '.rec-title' })).toBeInTheDocument();
    expect(await screen.findByRole('status')).toHaveTextContent('Record added.');
  });

  test('add failure shows an error toast', async () => {
    recordService.create.mockRejectedValue({ response: { data: { message: 'Title is required.' } } });
    render(<RecordList isTeacher={true} />);
    await screen.findByText('Algebra');
    await userEvent.type(screen.getByLabelText('New title'), 'X');
    await userEvent.click(screen.getByRole('button', { name: /add record/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Title is required.');
  });

  test('Teacher can edit a record', async () => {
    recordService.update.mockResolvedValue({});
    render(<RecordList isTeacher={true} />);
    await screen.findByText('Algebra');
    await userEvent.click(within(screen.getByTestId('row-1')).getByRole('button', { name: /edit/i }));
    const input = screen.getByLabelText('Edit title');
    await userEvent.clear(input);
    await userEvent.type(input, 'Algebra II');
    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(recordService.update).toHaveBeenCalledWith(expect.objectContaining({ id: 1, title: 'Algebra II' }));
    expect(await screen.findByText('Algebra II')).toBeInTheDocument();
  });

  test('delete asks for confirmation, then removes the row', async () => {
    recordService.remove.mockResolvedValue(1);
    render(<RecordList isTeacher={true} />);
    await screen.findByText('Algebra');
    await userEvent.click(within(screen.getByTestId('row-1')).getByRole('button', { name: /delete/i }));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('Algebra');
    expect(recordService.remove).not.toHaveBeenCalled(); // nothing happens until confirmed

    await userEvent.click(within(dialog).getByRole('button', { name: /delete/i }));
    await waitFor(() => expect(screen.queryByText('Algebra')).not.toBeInTheDocument());
    expect(recordService.remove).toHaveBeenCalledWith(1);
  });

  test('cancelling the confirmation keeps the record', async () => {
    render(<RecordList isTeacher={true} />);
    await screen.findByText('Algebra');
    await userEvent.click(within(screen.getByTestId('row-1')).getByRole('button', { name: /delete/i }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /cancel/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(recordService.remove).not.toHaveBeenCalled();
    expect(screen.getByText('Algebra')).toBeInTheDocument();
  });

  test('delete failure keeps the row and shows the error', async () => {
    recordService.remove.mockRejectedValue({ response: { data: { message: 'A database error occurred.' } } });
    render(<RecordList isTeacher={true} />);
    await screen.findByText('Algebra');
    await userEvent.click(within(screen.getByTestId('row-1')).getByRole('button', { name: /delete/i }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /delete/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('A database error occurred.');
    expect(screen.getByText('Algebra')).toBeInTheDocument();
  });

  // ---- search / sort / pagination ----
  test('search filters by title or description and shows an empty state', async () => {
    render(<RecordList isTeacher={false} />);
    await screen.findByText('Algebra');

    await userEvent.type(screen.getByLabelText('Search records'), 'phys');
    expect(rowTitles()).toEqual(['Physics']);

    await userEvent.clear(screen.getByLabelText('Search records'));
    await userEvent.type(screen.getByLabelText('Search records'), 'zzz');
    expect(screen.queryAllByTestId(/^row-/)).toHaveLength(0);
    expect(screen.getByText(/No records match/)).toBeInTheDocument();
  });

  test('sorting: newest first by default, A–Z on request', async () => {
    render(<RecordList isTeacher={false} />);
    await screen.findByText('Algebra');
    expect(rowTitles()).toEqual(['Physics', 'Algebra']);

    await userEvent.selectOptions(screen.getByLabelText('Sort records'), 'az');
    expect(rowTitles()).toEqual(['Algebra', 'Physics']);
  });

  test('paginates long lists (8 per page)', async () => {
    const many = Array.from({ length: 10 }, (_, i) => ({ id: i + 1, title: `Rec ${i + 1}`, description: '', createdAt: '2026-01-01T00:00:00Z' }));
    recordService.getAll.mockResolvedValue(many);
    render(<RecordList isTeacher={false} />);
    await screen.findByText('Rec 10', { selector: '.rec-title' });
    expect(screen.getAllByTestId(/^row-/)).toHaveLength(8);
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(screen.getAllByTestId(/^row-/)).toHaveLength(2);
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();
  });
});
