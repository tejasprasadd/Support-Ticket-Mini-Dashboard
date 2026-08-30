import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TicketForm } from './TicketForm';
describe('TicketForm', () => { it('shows validation errors before submitting invalid input', async () => { const save=vi.fn(); render(<TicketForm onSave={save} onCancel={()=>{}}/>); fireEvent.click(screen.getByRole('button',{name:'Save ticket'})); expect(await screen.findByText('Customer name is required.')).toBeInTheDocument(); expect(save).not.toHaveBeenCalled(); }); });
