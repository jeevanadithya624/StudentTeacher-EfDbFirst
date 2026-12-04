import http from '../services/http';
import { recordService } from '../services/recordService';

jest.mock('../services/http', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() }
}));

describe('recordService', () => {
  beforeEach(() => jest.clearAllMocks());

  test('getAll returns the records from a successful response', async () => {
    http.get.mockResolvedValue({ data: [{ id: 1, title: 'Algebra' }] });
    const result = await recordService.getAll();
    expect(http.get).toHaveBeenCalledWith('/records');
    expect(result).toEqual([{ id: 1, title: 'Algebra' }]);
  });

  test('getAll propagates a failure response', async () => {
    http.get.mockRejectedValue({ response: { status: 500, data: { message: 'A database error occurred.' } } });
    await expect(recordService.getAll()).rejects.toMatchObject({ response: { status: 500 } });
  });

  test('create posts the record and returns the created one', async () => {
    http.post.mockResolvedValue({ data: { id: 9, title: 'New' } });
    const created = await recordService.create({ title: 'New' });
    expect(http.post).toHaveBeenCalledWith('/records', { title: 'New' });
    expect(created.id).toBe(9);
  });

  test('update puts to /records/:id', async () => {
    http.put.mockResolvedValue({});
    await recordService.update({ id: 3, title: 'Edited' });
    expect(http.put).toHaveBeenCalledWith('/records/3', { id: 3, title: 'Edited' });
  });

  test('remove deletes /records/:id and surfaces 403 for students', async () => {
    http.delete.mockResolvedValueOnce({});
    await expect(recordService.remove(4)).resolves.toBe(4);
    expect(http.delete).toHaveBeenCalledWith('/records/4');

    http.delete.mockRejectedValueOnce({ response: { status: 403 } });
    await expect(recordService.remove(4)).rejects.toMatchObject({ response: { status: 403 } });
  });
});
