import { render, screen } from '@testing-library/react';
import http from '../services/http';
import Profile from '../components/Profile';

jest.mock('../services/http', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() }
}));

describe('Profile', () => {
  beforeEach(() => jest.clearAllMocks());

  test('shows the logged-in teacher with all permissions allowed', async () => {
    http.get.mockResolvedValue({ data: { id: 1, name: 'Demo Teacher', email: 'teacher@test.com', role: 'Teacher', dob: '1985-06-15' } });
    render(<Profile />);
    expect(await screen.findByText('Demo Teacher')).toBeInTheDocument();
    expect(http.get).toHaveBeenCalledWith('/auth/me');
    expect(screen.getByText('teacher@test.com')).toBeInTheDocument();
    expect(screen.getByText('Delete records').closest('li')).toHaveClass('perm-yes');
  });

  test('student profile marks write permissions as not allowed', async () => {
    http.get.mockResolvedValue({ data: { id: 2, name: 'Demo Student', email: 'student@test.com', role: 'Student', dob: '2004-03-10' } });
    render(<Profile />);
    await screen.findByText('Demo Student');
    expect(screen.getByText('View records').closest('li')).toHaveClass('perm-yes');
    expect(screen.getByText('Add records').closest('li')).toHaveClass('perm-no');
    expect(screen.getByText('Delete records').closest('li')).toHaveClass('perm-no');
  });

  test('shows an error when the profile cannot be loaded', async () => {
    http.get.mockRejectedValue({ response: { data: { message: 'User not found.' } } });
    render(<Profile />);
    expect(await screen.findByRole('alert')).toHaveTextContent('User not found.');
  });
});
