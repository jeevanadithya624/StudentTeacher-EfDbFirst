import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RecordList from '../components/RecordList';
import { recordService } from '../services/recordService';

jest.mock('../services/recordService', () => ({
  recordService: { getAll: jest.fn(), create: jest.fn(), update: jest.fn(), remove: jest.fn() }
}));

const data = [
  { id: 1, title: 'Algebra', description: 'Equations' },
  { id: 2, title: 'Physics', description: 'Motion' }
];

describe('RecordList', () => {
  beforeEach(() => { jest.clearAllMocks(); recordService.getAll.mockResolvedValue(data); });

  // ---- successful API response ----
  test('renders records returned by the API', async () => {
    render(<RecordList isTeacher={false} />);
    expect(await screen.findByText('Algebra')).toBeInTheDocument();
    expect(screen.getByText('Physics')).toBeInTheDocument();
  });

  // ---- error / failure response ----
  test('shows the server error message when loading fails', async () => {
    recordService.getAll.mockRejectedValue({ response: { data: { message: 'A database error occurred.' } } });
    render(<RecordList isTeacher={true} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('A database error occurred.');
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
  });

  test('Student sees data but no add/edit/delete controls', async () => {
    render(<RecordList isTeacher={false} />);
    await screen.findByText('Algebra');
    expect(screen.queryByRole('button', { name: /add record/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
  });

  // ---- CRUD behaviour ----
  test('Teacher can add a record', async () => {
    recordService.create.mockResolvedValue({ id: 3, title: 'Chemistry', description: 'Organic' });
    render(<RecordList isTeacher={true} />);
    await screen.findByText('Algebra');
    await userEvent.type(screen.getByLabelText('New title'), 'Chemistry');
    await userEvent.type(screen.getByLabelText('New description'), 'Organic');
    await userEvent.click(screen.getByRole('button', { name: /add record/i }));
    expect(recordService.create).toHaveBeenCalledWith({ title: 'Chemistry', description: 'Organic' });
    expect(await screen.findByText('Chemistry')).toBeInTheDocument();
  });

  test('Teacher can delete a record', async () => {
    recordService.remove.mockResolvedValue(1);
    render(<RecordList isTeacher={true} />);
    await screen.findByText('Algebra');
    await userEvent.click(screen.getAllByRole('button', { name: /delete/i })[0]);
    await waitFor(() => expect(screen.queryByText('Algebra')).not.toBeInTheDocument());
    expect(recordService.remove).toHaveBeenCalledWith(1);
  });

  test('Teacher can edit a record', async () => {
    recordService.update.mockResolvedValue({});
    render(<RecordList isTeacher={true} />);
    await screen.findByText('Algebra');
    await userEvent.click(screen.getAllByRole('button', { name: /edit/i })[0]);
    const input = screen.getByLabelText('Edit title');
    await userEvent.clear(input);
    await userEvent.type(input, 'Algebra II');
    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(recordService.update).toHaveBeenCalledWith(expect.objectContaining({ id: 1, title: 'Algebra II' }));
    expect(await screen.findByText('Algebra II')).toBeInTheDocument();
  });

  test('delete failure keeps the row and shows the error', async () => {
    recordService.remove.mockRejectedValue({ response: { data: { message: 'A database error occurred.' } } });
    render(<RecordList isTeacher={true} />);
    await screen.findByText('Algebra');
    await userEvent.click(screen.getAllByRole('button', { name: /delete/i })[0]);
    expect(await screen.findByRole('alert')).toHaveTextContent('A database error occurred.');
    expect(screen.getByText('Algebra')).toBeInTheDocument();
  });
});
